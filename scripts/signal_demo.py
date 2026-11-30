"""Interactive demonstration of the signal pathway: fixed plan against actuated control.

    uv run python scripts/signal_demo.py            # writes docs/final_presentation/signal_demo.html
    uv run python scripts/signal_demo.py --seed 2 --scenarios shift heavy

Runs the study's engine and configuration (configs/intersection.yaml) for each scenario
under two controllers with the same seed, so both panels see the same arrivals, and
writes one self-contained HTML page that replays them side by side: vehicles colored by
speed, the indication at each stop line, queues, delay so far, the phase timeline and
the controller's last decision with its reason. Open the file in any browser; it needs
no server and no network.
"""

import argparse
import json
from pathlib import Path

import yaml

from adaptive_ramp_metering.simulation import intersection as ix

LABELS = {
    "fixed": "Fixed time (Webster, 40 s cycle)",
    "fixed_tod": "Time-of-day plans (Webster per period)",
    "actuated": "Fully actuated (gap-out / max-out)",
    "volume_density": "Volume-density",
}
TITLES = {
    "nominal": "Nominal: 500 veh/h on every approach",
    "shift": "Directional shift at 20 min: E/W 700, N/S 300 veh/h",
    "heavy": "Heavy: 900 veh/h on every approach (over capacity)",
    "fault_missing": "E detector missing 10-50 min (max recall)",
    "fault_dead": "E detector dead 10-50 min (valid zeros, not diagnosed)",
}


def encode(out: dict) -> dict:
    """Compact integer arrays: positions in dm; speeds follow from consecutive frames."""
    fr = out["frames"]
    return {
        "scenario": out["scenario_id"],
        "controller": out["controller"],
        "label": LABELS.get(out["controller"], out["controller"]),
        "t": [f["t"] for f in fr],
        "light": [f["light"]["EW"] + f["light"]["NS"] for f in fr],
        # Cars of an approach keep their order (no overtaking), so a car is identified by
        # its approach and entry rank: rank = exited[a] + position in the list.
        "cars": [
            [[round(x * 10) for _, x, _ in f["cars"][a]] for a in ix.APPROACHES]
            for f in fr
        ],
        "exited": [[f["exited"][a] for a in ix.APPROACHES] for f in fr],
        "waiting": [[f["waiting"][a] for a in ix.APPROACHES] for f in fr],
        "queue": [[f["queue"][a] for a in ix.APPROACHES] for f in fr],
        "delay": [round(f["delay_veh_s"]) for f in fr],
        "req": [f["requested"] for f in fr],
        "dep": [f["departed"] for f in fr],
        "commands": [
            [
                c["issue_time_s"],
                c["action"].removeprefix("start_"),
                c["value"],
                c["reason"],
                c.get("green_s"),
                c.get("gap_s"),
                c["fallback_state"],
                c["failed_sensors"],
            ]
            for c in out["commands"]
        ],
        "metrics": {
            k: round(v, 1)
            for k, v in out["metrics"].items()
            if k
            in (
                "delay_per_veh_s",
                "throughput_veh_h",
                "residual_queue_veh",
                "max_queue_veh",
                "mean_cycle_s",
                "gap_outs",
                "max_outs",
            )
        },
    }


def build(cfg: dict, scenarios: list[str], controllers: list[str], seed: int) -> dict:
    runs = {}
    for s in scenarios:
        runs[s] = [
            encode(ix.simulate(cfg, s, c, seed, trace=True)) for c in controllers
        ]
    geo = cfg["geometry"]
    return {
        "seed": seed,
        "dt": cfg["snapshot_interval_s"],
        "duration": cfg["duration_s"],
        "geometry": {
            **geo,
            "zone_m": cfg["detectors"]["zone_m"],
            "length_m": cfg["vehicle"]["length_m"],
        },
        "v0": cfg["vehicle"]["desired_speed_mps"],
        "titles": {s: TITLES.get(s, s) for s in scenarios},
        "faults": {
            s["id"]: s.get("detector_fault")
            for s in cfg["scenarios"]
            if s["id"] in scenarios
        },
        "runs": runs,
    }


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--config", type=Path, default=Path("configs/intersection.yaml")
    )
    parser.add_argument(
        "--output", type=Path, default=Path("docs/final_presentation/signal_demo.html")
    )
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument(
        "--scenarios", nargs="+", default=["shift", "heavy", "fault_missing", "nominal"]
    )
    parser.add_argument("--controllers", nargs=2, default=["fixed", "actuated"])
    args = parser.parse_args(argv)
    cfg = yaml.safe_load(args.config.read_text(encoding="utf-8"))
    data = build(cfg, args.scenarios, args.controllers, args.seed)
    template = (Path(__file__).parent / "signal_demo_template.html").read_text()
    html = template.replace("/*DATA*/null", json.dumps(data, separators=(",", ":")))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(html, encoding="utf-8")
    print(f"wrote {args.output} ({args.output.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
