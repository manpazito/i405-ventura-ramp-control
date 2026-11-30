"""Record the two interactive demonstrations into one video for the slides.

The video replays what the live demonstration showed, frame by frame, so it is the same
simulation output: the ramp page of `scripts/live_demo.py` (observed day, then demand
x0.9; no meter above ALINEA, seed 1, the model of D024 that the page runs) and the signal
page `docs/final_presentation/signal_demo.html` (directional shift, then heavy demand;
fixed time beside actuated, seed 1). Each page is stepped through simulated time and
photographed; nothing is drawn that the pages do not draw, apart from the caption bar.

Needs Chrome, ffmpeg and Playwright, which is not a project dependency:

    uv run --no-project --with playwright python scripts/record_demo_video.py
    uv run --no-project --with playwright python scripts/record_demo_video.py --stills DIR

Writes docs/final_presentation/demo.mp4 (about 55 s, 1920x1080, H.264, no sound) and
demo_cover.png. `--stills` saves the first frame of each part and stops.
"""

import argparse
import os
import shutil
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PRES = ROOT / "docs" / "final_presentation"
FPS = 30
HOLD_S = 1.5  # the first frame of each part stays this long, so its caption can be read
# Both give 1920 x 1080 frames. The ramp page has a fixed height and needs all of it;
# the signal page grows with its width, so it is drawn narrower and scaled up.
RAMP_VIEW = {"viewport": {"width": 1920, "height": 1080}, "device_scale_factor": 1}
SIGNAL_VIEW = {"viewport": {"width": 1600, "height": 900}, "device_scale_factor": 1.2}
RAMP_URL = "http://localhost:8405"

CAPTION = """(html) => {
  let bar = document.getElementById("caption");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "caption";
    bar.style.cssText = "position:fixed;left:0;top:0;right:0;height:3.1vw;z-index:99;" +
      "background:#1f2b33;color:#fff;font:600 1.3vw/3.1vw Calibri,Carlito,Arial,sans-serif;" +
      "padding:0 1.2vw;white-space:nowrap;overflow:hidden";
    document.body.appendChild(bar);
    document.body.style.paddingTop = "3.5vw";
  }
  bar.innerHTML = html;
}"""


# Shrink the page's own content so that all of it fits under the caption bar.
FIT = """() => {
  const parts = [...document.body.children].filter((el) => el.id !== "caption");
  parts.forEach((el) => (el.style.zoom = 1));
  const top = parseFloat(getComputedStyle(document.body).paddingTop);
  const zoom = Math.min(1, (innerHeight - top - 6) / (document.documentElement.scrollHeight - top));
  parts.forEach((el) => (el.style.zoom = zoom));
}"""


def clock_to_frame(clock: str, snapshot_s: int) -> int:
    """Index of the ramp page's snapshot at a time of day; the run starts at 05:00."""
    hours, minutes = (int(x) for x in clock.split(":"))
    return (hours * 3600 + minutes * 60 - 5 * 3600) // snapshot_s - 1


def ramp_part(page, case: str, start: str, end: str, step: int):
    """Run one demand case on the ramp page; yield a JS statement per video frame."""
    page.select_option("#case", case)
    page.click("#go")
    page.wait_for_function(
        "document.getElementById('status').textContent.includes('ready') && "
        f"document.getElementById('status').textContent.includes('{case}')",
        timeout=300_000,
    )
    snapshot_s = page.evaluate("meta.snapshot_s")
    first, last = (clock_to_frame(c, snapshot_s) for c in (start, end))
    return [f"frame = {i}; draw();" for i in range(first, last + 1, step)]


def signal_part(page, scenario: str, start_s: float, end_s: float, step_s: float):
    page.select_option("#scenario", scenario)
    page.evaluate("scen = document.getElementById('scenario').value; buildPanels();")
    count = round((end_s - start_s) / step_s)
    return [f"t = {start_s + i * step_s:.3f}; draw();" for i in range(count + 1)]


def record(
    page, frames: Path, counter: list[int], statements, stills: Path | None, name
):
    """Photograph the page after each statement; the first frame is held."""
    for k, statement in enumerate(statements):
        page.evaluate(statement)
        path = frames / f"f{counter[0]:05d}.png"
        page.screenshot(path=str(path))
        counter[0] += 1
        if k == 0:
            if stills:
                shutil.copy(path, stills / f"{name}.png")
                return
            for _ in range(round(HOLD_S * FPS) - 1):
                os.link(path, frames / f"f{counter[0]:05d}.png")
                counter[0] += 1


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stills", type=Path, help="save one frame per part and stop")
    parser.add_argument("--chrome", default="/usr/bin/google-chrome")
    args = parser.parse_args(argv)
    if args.stills:
        args.stills.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen(
        ["uv", "run", "python", "scripts/live_demo.py"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    frames = Path(tempfile.mkdtemp(prefix="demo_frames_"))
    counter = [0]
    try:
        for _ in range(60):  # the server needs a few seconds to import the engine
            try:
                urllib.request.urlopen(RAMP_URL + "/meta", timeout=1)
                break
            except OSError:
                time.sleep(0.5)
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=args.chrome)
            page = browser.new_page(**RAMP_VIEW)

            page.goto(RAMP_URL)
            page.evaluate(CAPTION, "")
            page.add_style_tag(content="footer { display: none }")
            for name, case, start, end, text in (
                (
                    "1_ramp_observed",
                    "historical",
                    "05:55",
                    "07:05",
                    "1 / 4 &nbsp; Ramp, observed day: by about 06:20 the ramp is full and cars wait "
                    "on Ventura Blvd; the queue rule then sets ALINEA's rate, and the freeway "
                    "looks the same",
                ),
                (
                    "2_ramp_less_demand",
                    "x0.9",
                    "05:55",
                    "06:35",
                    "2 / 4 &nbsp; Ramp, demand &minus;10 %: ALINEA holds vehicles at the "
                    "meter and the detector recovers sooner (top: no meter, below: ALINEA)",
                ),
            ):
                statements = ramp_part(page, case, start, end, step=2)
                page.evaluate(CAPTION, text)
                record(page, frames, counter, statements, args.stills, name)

            page.close()
            page = browser.new_page(**SIGNAL_VIEW)
            page.goto((PRES / "signal_demo.html").as_uri())
            page.evaluate(CAPTION, "")
            page.add_style_tag(content="footer { display: none }")
            for name, scenario, start_s, end_s, text in (
                (
                    "3_signal_shift",
                    "shift",
                    38.5 * 60,
                    43 * 60,
                    "3 / 4 &nbsp; Signal, after demand shifted to E/W at 20 min: the fixed "
                    "plan (left) holds an E/W queue; actuated (right) stretches E/W green",
                ),
                (
                    "4_signal_heavy",
                    "heavy",
                    49 * 60,
                    51.25 * 60,
                    "4 / 4 &nbsp; Signal, heavy demand: every actuated green runs to its "
                    "maximum, and both queues keep growing",
                ),
            ):
                statements = signal_part(page, scenario, start_s, end_s, step_s=0.5)
                page.evaluate(CAPTION, text)
                page.evaluate(FIT)
                record(page, frames, counter, statements, args.stills, name)
            browser.close()
        if args.stills:
            print(f"stills: {args.stills}")
            return
        shutil.copy(frames / "f00000.png", PRES / "demo_cover.png")
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS)]
            + ["-i", str(frames / "f%05d.png")]
            + ["-vf", "scale=1920:1080:flags=lanczos,format=yuv420p"]
            + ["-c:v", "libx264", "-preset", "slow", "-crf", "20"]
            + ["-movflags", "+faststart", "-an", str(PRES / "demo.mp4")],
            check=True,
        )
        print(f"{counter[0]} frames, {counter[0] / FPS:.1f} s: {PRES / 'demo.mp4'}")
    finally:
        server.terminate()
        shutil.rmtree(frames, ignore_errors=True)


if __name__ == "__main__":
    main()
