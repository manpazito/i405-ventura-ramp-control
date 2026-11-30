"""Figures of the final report's signal pathway (docs/final_report/final_report.tex).

    uv run python scripts/final_report_figures.py                 # every figure
    uv run python scripts/final_report_figures.py --only ablation  # one of them

Run from the repository root. Source: docs/final_report/data/signal_study/, a copy of
the study run `20261130T012104_127388Z` (`uv run arm-signal`; tables, run.json and the
seed-1 traces of five scenarios under three controllers). The ramp-metering figures are
the mid-report's (scripts/mid_report_figures.py). Simulated values only.
"""

import argparse
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import yaml
from matplotlib.patches import FancyArrowPatch, Rectangle

DATA = Path("docs/final_report/data/signal_study")
FIG = Path("docs/final_report/fig")
WIDTH = 6.5  # text width of the report, inches
INK, MUTED, GRID = "#0b0b0b", "#52514e", "#d9d8d2"
# Controller identity: the four categorical slots of the mid-report palette (validated
# there for color-vision separation), in fixed order; the marker repeats the identity.
CTRL = {
    "fixed": ("Fixed (Webster)", "#6f6e69", "D"),
    "fixed_tod": ("Time-of-day plans", "#eb6834", "^"),
    "actuated": ("Actuated", "#2a78d6", "o"),
    "volume_density": ("Volume-density", "#1baf7a", "s"),
}
LIGHT = {"G": "#1baf7a", "Y": "#f2a900", "R": "#d64545"}  # the indication's own colors
SCEN = {
    "nominal": "Nominal",
    "shift": "Shift",
    "heavy": "Heavy",
    "fault_missing": "Detector\nmissing",
    "fault_dead": "Detector\ndead",
}

plt.rcParams.update(
    {
        "font.family": "serif",
        "font.serif": ["Times New Roman", "Nimbus Roman", "DejaVu Serif"],
        "font.size": 9,
        "axes.edgecolor": MUTED,
        "axes.labelcolor": INK,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "savefig.dpi": 300,
        "savefig.bbox": "tight",
    }
)


def _grid(ax, axis="y"):
    ax.grid(axis=axis, color=GRID, lw=0.6)
    ax.set_axisbelow(True)


def layout(cfg: dict) -> plt.Figure:
    """Plan view of the scaffold: approaches, stop lines, detectors, phases, dimensions."""
    geo = cfg["geometry"]
    fig, ax = plt.subplots(figsize=(WIDTH * 0.55, WIDTH * 0.55))
    arm, box, zone = 120, geo["box_m"], cfg["detectors"]["zone_m"]
    half, lane = box / 2, box / 4
    ax.add_patch(Rectangle((-arm, -half), 2 * arm, box, color="#3a4247", lw=0))
    ax.add_patch(Rectangle((-half, -arm), box, 2 * arm, color="#3a4247", lw=0))
    for xs, ys in (
        ((-arm, -half), (0, 0)),
        ((half, arm), (0, 0)),
        ((0, 0), (-arm, -half)),
        ((0, 0), (half, arm)),
    ):
        ax.plot(xs, ys, color="#e8ecee", lw=0.6, ls=(0, (4, 4)))
    # inbound lanes: E (westbound, north half), W (south half), N (southbound, west half), S
    inbound = {
        "E": ((half, lane), (1, 0), "EW"),
        "W": ((-half, -lane), (-1, 0), "EW"),
        "N": ((-lane, half), (0, 1), "NS"),
        "S": ((lane, -half), (0, -1), "NS"),
    }
    for a, ((x0, y0), (ux, uy), phase) in inbound.items():
        zx, zy = x0 + ux * zone / 2, y0 + uy * zone / 2
        w, h = (zone, lane * 1.4) if ux else (lane * 1.4, zone)
        ax.add_patch(
            Rectangle((zx - w / 2, zy - h / 2), w, h, color="#2f6fb0", alpha=0.55, lw=0)
        )
        color = LIGHT["G"] if phase == "EW" else LIGHT["R"]
        sw, sh = (1.6, lane * 1.8) if ux else (lane * 1.8, 1.6)
        ax.add_patch(Rectangle((x0 - sw / 2, y0 - sh / 2), sw, sh, color=color, lw=0))
        tail = (x0 + ux * 95, y0 + uy * 95)
        head = (x0 + ux * 40, y0 + uy * 40)
        ax.add_patch(
            FancyArrowPatch(
                tail, head, arrowstyle="-|>", mutation_scale=9, color="white", lw=1
            )
        )
        lx, ly = x0 + ux * 108 + (0 if ux else -uy * 0), y0 + uy * 108
        ax.text(
            lx + (0 if ux else (-26 if a == "N" else 14)),
            ly + (14 if a == "E" else -14 if a == "W" else 0),
            f"{a}\n{cfg['scenarios'][0]['periods'][0]['veh_per_h'][a]} veh/h",
            ha="center",
            va="center",
            fontsize=7.5,
            color=INK,
        )
    ax.annotate(
        "",
        xy=(half + 8, -40),
        xytext=(half + 108, -40),
        arrowprops={"arrowstyle": "<->", "color": MUTED, "lw": 0.7},
    )
    ax.text(
        half + 10,
        -47,
        f"approach {geo['approach_m']} m\n(100 m shown)",
        ha="left",
        va="top",
        fontsize=7,
        color=MUTED,
    )
    ax.set_xlim(-arm, arm)
    ax.set_ylim(-arm, arm)
    ax.set_aspect("equal")
    ax.axis("off")
    return fig


def _timeline(ax, tl: pd.DataFrame, window, label):
    tl = tl[(tl.time_s >= window[0]) & (tl.time_s < window[1])]
    for row, p in enumerate(("EW", "NS")):
        for state, color in LIGHT.items():
            t = tl[tl[p] == state].time_s
            ax.broken_barh(
                [(x, 1.0) for x in t], (1 - row - 0.38, 0.76), color=color, lw=0
            )
    ax.set_yticks([1, 0], ["EW", "NS"])
    ax.set_xlim(*window)
    ax.set_ylim(-0.6, 1.6)
    ax.tick_params(axis="y", length=0)
    ax.spines["left"].set_visible(False)
    ax.set_title(label, loc="left", fontsize=8.5, color=INK)


def timeline(scen: str, window: tuple[int, int]) -> plt.Figure:
    """Phase timelines (fixed and actuated) and the E/W and N/S queues over the hour."""
    tr = DATA / "traces"
    fig = plt.figure(figsize=(WIDTH, 3.9))
    gs = fig.add_gridspec(3, 1, height_ratios=[0.75, 0.75, 2.1], hspace=0.65)
    for i, c in enumerate(("fixed", "actuated")):
        ax = fig.add_subplot(gs[i])
        tl = pd.read_csv(tr / f"{scen}__{c}_timeline.csv")
        _timeline(
            ax,
            tl,
            window,
            f"({'ab'[i]}) {CTRL[c][0]}: indications, {window[0] // 60}-{window[1] // 60} min",
        )
        ax.set_xticks(
            range(window[0], window[1] + 1, 60),
            [f"{x // 60}" for x in range(window[0], window[1] + 1, 60)],
        )
    ax = fig.add_subplot(gs[2])
    for c in ("fixed", "fixed_tod", "actuated"):
        q = pd.read_csv(tr / f"{scen}__{c}_queues.csv")
        q["EW"], q["NS"] = q.E + q.W, q.N + q.S
        roll = q.rolling(60, min_periods=1).mean()  # 1 min moving mean
        name, color, _ = CTRL[c]
        ax.plot(q.time_s / 60, roll.EW, color=color, lw=1.4, label=f"{name}, E+W")
        ax.plot(
            q.time_s / 60,
            roll.NS,
            color=color,
            lw=1.0,
            ls=(0, (3, 2)),
            label=f"{name}, N+S",
        )
    ax.axvspan(window[0] / 60, window[1] / 60, color=GRID, alpha=0.5, lw=0)
    ax.set_xlabel("Time (min)")
    ax.set_ylabel("Queued vehicles\n(1 min mean)")
    ax.set_xlim(0, 60)
    ax.set_ylim(bottom=0)
    ax.set_title(
        "(c) Queues by phase, seed 1 (shaded: the window above)",
        loc="left",
        fontsize=8.5,
    )
    ax.legend(ncol=3, fontsize=7, frameon=False, loc="upper left")
    _grid(ax)
    return fig


def delay_summary(ev: pd.DataFrame) -> plt.Figure:
    """Delay per arriving vehicle, four controllers, five scenarios, mean and 95 % interval."""
    fig, (a1, a2) = plt.subplots(
        1,
        2,
        figsize=(WIDTH, 2.6),
        gridspec_kw={"width_ratios": [4, 1.3], "wspace": 0.25},
    )
    ctrls = list(CTRL)
    width = 0.8 / len(ctrls)
    for ax, scens in (
        (a1, ["nominal", "shift", "fault_missing", "fault_dead"]),
        (a2, ["heavy"]),
    ):
        for j, c in enumerate(ctrls):
            name, color, marker = CTRL[c]
            for i, s in enumerate(scens):
                d = ev[(ev.scenario == s) & (ev.controller == c)].delay_per_veh_s
                half = 2.262 * d.std(ddof=1) / math.sqrt(len(d))  # t(0.975, 9)
                x = i + (j - (len(ctrls) - 1) / 2) * width
                ax.bar(
                    x,
                    d.mean(),
                    width * 0.88,
                    color=color,
                    label=name if i == 0 else None,
                )
                ax.errorbar(x, d.mean(), yerr=half, color=INK, lw=0.7, capsize=1.5)
        ax.set_xticks(range(len(scens)), [SCEN[s] for s in scens])
        _grid(ax)
    a1.set_ylabel("Delay per arriving vehicle (s)")
    a1.set_ylim(0, 40)
    a2.set_xticks([0], ["Heavy\n(own scale)"])
    handles, labels = a1.get_legend_handles_labels()
    fig.legend(
        handles,
        labels,
        ncol=4,
        fontsize=7.5,
        frameon=False,
        loc="upper center",
        bbox_to_anchor=(0.5, 1.04),
    )
    return fig


ABLATION = {
    "volume_density": "Volume-density",
    "actuated_gap1": "Passage 1.0 s",
    "actuated_gap3": "Passage 3.0 s",
    "actuated_max25": "Max green 25 s",
    "actuated_max60": "Max green 60 s",
}


def ablation(diff: pd.DataFrame) -> plt.Figure:
    """Paired difference against actuated (2.0 s, 40 s), mean and 95 % interval."""
    d = diff[(diff.metric == "delay_per_veh_s") & (diff.against == "actuated")]
    scens = list(SCEN)
    fig, axes = plt.subplots(
        1, len(scens), figsize=(WIDTH, 2.5), sharey=True, gridspec_kw={"wspace": 0.12}
    )
    for ax, s in zip(axes, scens):
        for i, (c, label) in enumerate(ABLATION.items()):
            r = d[(d.scenario == s) & (d.controller == c)].iloc[0]
            color = (
                CTRL["volume_density"][1]
                if c == "volume_density"
                else CTRL["actuated"][1]
            )
            filled = bool(r.differs)
            ax.errorbar(
                r.difference,
                i,
                xerr=[[r.difference - r.low], [r.high - r.difference]],
                fmt="o",
                ms=4,
                color=color,
                mfc=color if filled else "white",
                lw=0.9,
                capsize=1.5,
            )
        ax.axvline(0, color=MUTED, lw=0.7)
        ax.set_title(SCEN[s].replace("\n", " "), fontsize=8.5)
        _grid(ax, "x")
        if s == "heavy":
            ax.set_xlim(-90, 20)
    axes[0].set_yticks(range(len(ABLATION)), list(ABLATION.values()))
    axes[0].invert_yaxis()
    fig.supxlabel(
        "Change in delay per vehicle against actuated (s); filled = counts by the decision rule",
        fontsize=8.5,
        y=-0.04,
    )
    return fig


FIGURES = {
    "intersection_layout": lambda cfg, ev, diff: layout(cfg),
    "shift_timeline": lambda cfg, ev, diff: timeline("shift", (1800, 2100)),
    "heavy_timeline": lambda cfg, ev, diff: timeline("heavy", (2700, 3000)),
    "delay_summary": lambda cfg, ev, diff: delay_summary(ev),
    "ablation": lambda cfg, ev, diff: ablation(diff),
}


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", choices=list(FIGURES), nargs="+")
    args = parser.parse_args(argv)
    cfg = yaml.safe_load((DATA / "config.yaml").read_text())
    ev = pd.read_csv(DATA / "evaluation.csv")
    diff = pd.read_csv(DATA / "differences.csv")
    FIG.mkdir(parents=True, exist_ok=True)
    for name in args.only or FIGURES:
        fig = FIGURES[name](cfg, ev, diff)
        fig.savefig(FIG / f"{name}.png")
        plt.close(fig)
        print(f"wrote {FIG / name}.png")


if __name__ == "__main__":
    main()
