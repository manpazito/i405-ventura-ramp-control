"""Isolated two-phase intersection: the signal pathway's scaffold and its study.

No scaffold was supplied (D026), so this module builds the smallest one the guide asks
for: four single-lane through approaches with Poisson arrivals held at the boundary
when the entry is blocked, IDM car following (`micro.Driver`), a stop line that acts
as a standing obstacle on red and on yellow for drivers who can stop, a conflict box,
stop-bar presence detectors reported through the shared observation records, and
the controllers of `control/signal.py`. Equations, sources and limits:
docs/mathematical_model/signal_control.md. Run: `uv run arm-signal`.
"""

import argparse
import copy
import hashlib
import json
import math
import os
import platform
import subprocess
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from datetime import UTC, datetime
from functools import cache
from pathlib import Path

import numpy as np
import pandas as pd
import yaml

from adaptive_ramp_metering.control.signal import (
    PHASES,
    SignalController,
    hcm_delay,
    intergreen,
    los,
    webster,
)
from adaptive_ramp_metering.simulation.drivers import interval
from adaptive_ramp_metering.simulation.micro import (
    MAX_DECEL_MPS2,
    Driver,
    ballistic_step,
    plt,
)

APPROACHES = {"E": "EW", "W": "EW", "N": "NS", "S": "NS"}  # approach -> phase
QUEUE_SPEED_MPS = (
    2.0  # a vehicle below this speed upstream of the line is queued [assumed]
)
COLORS = {"G": "#1baf7a", "Y": "#eda100", "R": "#d64545"}
CONTROL_COLORS = {
    "fixed": "#7a7a7a",
    "fixed_tod": "#2a2a2a",
    "actuated": "#2a78d6",
    "volume_density": "#eb6834",
}


@dataclass(slots=True)
class Car:
    vid: int
    x: float  # front bumper, m from the approach start
    v: float
    go: bool | None = None  # decision at the yellow onset: True = proceed
    crossed: bool = False


def timing(cfg: dict) -> dict:
    """Yellow and all-red from the approach speed and the box width."""
    return intergreen(
        cfg["vehicle"]["desired_speed_mps"],
        cfg["signal"]["intergreen"],
        cfg["geometry"]["box_m"],
        cfg["vehicle"]["length_m"],
    )


@cache
def _discharge(idm: tuple, v0: float, length: float, h: float, n: int) -> tuple:
    p = dict(idm)
    driver = Driver(**p)
    spacing = p["s0_m"] + length
    x = np.array([-p["s0_m"] - i * spacing for i in range(n)])  # stop line at 0
    v = np.zeros(n)
    crossing = [math.nan] * n
    t = 0.0
    while math.isnan(crossing[-1]) and t < 600:
        lead_x = np.concatenate(([math.inf], x[:-1] - length))
        lead_v = np.concatenate(([v0], v[:-1]))
        gap = np.maximum(lead_x - x, 0.1)
        acc = np.maximum(driver.acceleration(v, v0, gap, v - lead_v), -MAX_DECEL_MPS2)
        x_new, v = ballistic_step(x, v, acc, h)
        for i in np.flatnonzero((x < 0) & (x_new >= 0)):
            crossing[i] = t + h * (-x[i]) / (x_new[i] - x[i])
        x, t = x_new, t + h
    return tuple(crossing)


def discharge(cfg: dict) -> dict:
    """Queue discharge check (slides 44-45): saturation headway and start-up lost time.

    A standing queue of `n` identical vehicles at jam spacing, green at t = 0. The
    saturation headway is the mean headway from the fifth vehicle on; the start-up lost
    time is the excess of the first four headways over it (HCM convention).
    """
    d = cfg["discharge_check"]
    veh = cfg["vehicle"]
    times = _discharge(
        tuple(sorted(veh["idm"].items())),
        veh["desired_speed_mps"],
        veh["length_m"],
        cfg["step_s"],
        d["vehicles"],
    )
    headways = np.diff((0.0, *times))
    hs = float(np.mean(headways[4:]))
    return {
        "headways_s": [round(float(x), 3) for x in headways],
        "saturation_headway_s": hs,
        "saturation_flow_veh_h": 3600 / hs,
        "startup_lost_s": float(np.sum(headways[:4] - hs)),
    }


def plan_for(cfg: dict, veh_per_h: dict[str, float]) -> dict:
    """Webster plan for one demand (veh/h by approach), from the model's own discharge."""
    dis = discharge(cfg)
    ig = timing(cfg)
    sig = cfg["signal"]
    s = dis["saturation_flow_veh_h"]
    ratio = {
        p: max(q for a, q in veh_per_h.items() if APPROACHES[a] == p) / s
        for p in PHASES
    }
    inter = ig["yellow_s"] + ig["all_red_s"]
    # t_L = l1 + l2 with l2 = I - e (slide 44); e from the configuration [HCM default].
    lost = dis["startup_lost_s"] + inter - sig["green_extension_s"]
    plan = webster(ratio, lost, inter, sig["min_green_s"], tuple(sig["cycle_bounds_s"]))
    return {**plan, **ig, "flow_ratio": ratio, "lost_per_phase_s": lost}


class Intersection:
    def __init__(
        self, cfg: dict, scenario: dict, controller: str, seed: int, trace: bool = False
    ):
        self.cfg, self.scenario, self.seed = cfg, scenario, seed
        # Vehicle snapshots for the demonstration (scripts/signal_demo.py), off in studies.
        self.frames: list[dict] | None = [] if trace else None
        self.h = cfg["step_s"]
        geo, veh = cfg["geometry"], cfg["vehicle"]
        self.stop, self.box = geo["approach_m"], geo["box_m"]
        self.end = self.stop + self.box + geo["exit_m"]
        self.length, self.v0 = veh["length_m"], veh["desired_speed_mps"]
        self.driver = Driver(**veh["idm"])
        self.b_yellow = cfg["signal"]["intergreen"]["yellow_decel_mps2"]
        self.zone = cfg["detectors"]["zone_m"]
        spec = cfg["controllers"][controller]
        self.name = controller
        sig = {
            **cfg["signal"],
            **{k: v for k, v in spec.items() if k not in ("mode", "plan")},
        }
        design = next(s for s in cfg["scenarios"] if s["id"] == cfg["design_scenario"])
        # A time-of-day plan (`plan: scenario`) is Webster's for each period's demand and
        # starts at the first green of its period; otherwise the design demand's plan.
        self.plans = [
            plan_for(
                cfg,
                (p if spec.get("plan") == "scenario" else design["periods"][0])[
                    "veh_per_h"
                ],
            )
            for p in scenario["periods"]
        ]
        self.plan = self.plans[0]
        self.control = SignalController(
            sig,
            spec["mode"],
            self.plan,
            {f"{a}_stopbar": p for a, p in APPROACHES.items()},
        )
        self.rng = {
            a: np.random.default_rng([seed, i]) for i, a in enumerate(APPROACHES)
        }
        self.cars: dict[str, list[Car]] = {a: [] for a in APPROACHES}
        self.waiting = dict.fromkeys(APPROACHES, 0)
        self.n = {
            k: dict.fromkeys(APPROACHES, 0)
            for k in ("requested", "entered", "departed", "exited", "max_queue")
        }
        self.delay = dict.fromkeys(APPROACHES, 0.0)
        self.det = {a: {"count": 0, "occupied": 0.0, "speed": 0.0} for a in APPROACHES}
        self.records: dict[str, list[dict]] = {f"{a}_stopbar": [] for a in APPROACHES}
        self.next_id = 0
        self.index = 0
        self.checks = dict.fromkeys(
            (
                "conflicting_green_steps",
                "box_conflict_steps",
                "red_runs",
                "nonpositive_gaps",
            ),
            0,
        )
        self.min_gap = math.inf
        self.timeline: list[tuple[float, str, str]] = []
        self.queue_trace: list[tuple] = []

    @property
    def time(self) -> float:
        return self.index * self.h

    # -- observation: the stop-bar presence detectors ------------------------
    def _observe(self, t: float) -> dict[str, dict | None]:
        fault = self.scenario.get("detector_fault")
        latest = {}
        for a in APPROACHES:
            sensor = f"{a}_stopbar"
            acc = self.det[a]
            occ = acc["occupied"] / self.h
            bad = (
                bool(fault)
                and fault["sensor_id"] == sensor
                and fault["from_s"] <= t < fault["until_s"]
            )
            rec = {
                "sensor_id": sensor,
                "interval_start_s": t - self.h,
                "interval_end_s": t,
                "available_time_s": t,
                "count": acc["count"],
                "mean_speed_mps": acc["speed"] / acc["count"] if acc["count"] else None,
                "occupancy_fraction": min(1.0, occ),
                "quality_flag": "valid",
            }
            if bad and fault["mode"] == "missing":
                rec.update(count=None, mean_speed_mps=None, occupancy_fraction=None)
                rec["quality_flag"] = "missing"
            elif bad and fault["mode"] == "stuck_on":
                rec.update(count=0, mean_speed_mps=None, occupancy_fraction=1.0)
            elif bad and fault["mode"] == "stuck_off":  # dead loop: valid-looking zeros
                rec.update(count=0, mean_speed_mps=None, occupancy_fraction=0.0)
            elif bad:
                raise ValueError(f"unknown detector fault mode {fault['mode']}")
            self.records[sensor].append(rec)
            latest[sensor] = rec
            acc.update(count=0, occupied=0.0, speed=0.0)
        return latest

    # -- one step --------------------------------------------------------------
    def step(self) -> None:
        t, h = self.time, self.h
        if self.index:
            self.control.update(t, self._observe(t))
        light = self.control.indication()
        if self.index % round(self.cfg["snapshot_interval_s"] / h) == 0:
            self.timeline.append((t, light["EW"], light["NS"]))
        if sum(s in "GY" for s in light.values()) > 1:
            self.checks["conflicting_green_steps"] += 1
        k_period = next(
            i for i, p in enumerate(self.scenario["periods"]) if t < p["until_s"]
        )
        period = self.scenario["periods"][k_period]
        if self.plans[k_period] is not self.plan:
            self.plan = self.control.next_plan = self.plans[k_period]
        for a in APPROACHES:
            k = int(self.rng[a].poisson(period["veh_per_h"][a] / 3600 * h))
            self.n["requested"][a] += k
            self.waiting[a] += k
            self._enter(a)
            self._move(a, light[APPROACHES[a]])
        in_box = {
            p
            for a, p in APPROACHES.items()
            for c in self.cars[a]
            if c.x > self.stop and c.x - self.length < self.stop + self.box
        }
        if len(in_box) > 1:
            self.checks["box_conflict_steps"] += 1
        queue = {}
        for a in APPROACHES:
            queue[a] = self.waiting[a] + sum(
                1 for c in self.cars[a] if not c.crossed and c.v < QUEUE_SPEED_MPS
            )
            self.n["max_queue"][a] = max(self.n["max_queue"][a], queue[a])
            self.delay[a] += h * self.waiting[a]
            inside = len(self.cars[a])
            if self.n["requested"][a] != self.waiting[a] + inside + self.n["exited"][a]:
                raise RuntimeError(f"vehicle conservation violated on {a} at {t}s")
        self.index += 1
        if self.index % round(self.cfg["snapshot_interval_s"] / h) == 0:
            self.queue_trace.append((self.time, *queue.values()))
            if self.frames is not None:
                self.frames.append(
                    {
                        "t": self.time,
                        "light": light,
                        "cars": {
                            a: [(c.vid, c.x, c.v) for c in self.cars[a]]
                            for a in APPROACHES
                        },
                        "exited": dict(
                            self.n["exited"]
                        ),  # cars[a][j] is the (exited + j)-th
                        "waiting": dict(self.waiting),
                        "queue": queue,
                        "delay_veh_s": sum(self.delay.values()),
                        "requested": sum(self.n["requested"].values()),
                        "departed": sum(self.n["departed"].values()),
                    }
                )

    def _enter(self, a: str) -> None:
        cars = self.cars[a]
        if not self.waiting[a]:
            return
        p = self.cfg["vehicle"]["idm"]
        if cars:
            last = cars[-1]
            room = last.x - self.length  # rear of the last vehicle, entry at x = 0
            v = min(self.v0, last.v)
            if room < p["s0_m"] + v * p["time_gap_s"]:
                return
        else:
            v = self.v0
        cars.append(Car(self.next_id, 0.0, v))
        self.next_id += 1
        self.waiting[a] -= 1
        self.n["entered"][a] += 1

    def _move(self, a: str, light: str) -> None:
        cars, h = self.cars[a], self.h
        if not cars:
            return
        x = np.array([c.x for c in cars])
        v = np.array([c.v for c in cars])
        lead_x = np.concatenate(([math.inf], x[:-1] - self.length))
        lead_v = np.concatenate(([self.v0], v[:-1]))
        for i, c in enumerate(cars):
            if c.crossed:
                continue
            if light == "G":
                c.go = None
            elif light == "Y" and c.go is None:
                # Proceed when stopping would need more than the yellow's deceleration.
                c.go = c.v**2 / (2 * max(self.stop - c.x, 1e-3)) > self.b_yellow
            if light == "R" or (light == "Y" and not c.go):
                if light == "R" and c.go:
                    continue  # committed on yellow; counted if it crosses on red
                if self.stop < lead_x[i]:
                    lead_x[i], lead_v[i] = self.stop, 0.0
        gap = lead_x - x
        self.checks["nonpositive_gaps"] += int(np.sum(gap <= 0))
        self.min_gap = min(self.min_gap, float(gap.min()))
        gap = np.maximum(gap, 0.1)
        acc = np.maximum(
            self.driver.acceleration(v, self.v0, gap, v - lead_v), -MAX_DECEL_MPS2
        )
        x_new, v_new = ballistic_step(x, v, acc, h)
        self.delay[a] += float(h * np.sum(1 - v / self.v0))
        # Detector zone [stop - zone, stop]: count fronts entering, time any body covers.
        z0 = self.stop - self.zone
        det = self.det[a]
        entered = (x < z0) & (x_new >= z0)
        det["count"] += int(entered.sum())
        det["speed"] += float(v_new[entered].sum())
        if np.any((x_new >= z0) & (x_new - self.length < self.stop)):
            det["occupied"] += h
        keep = []
        for i, c in enumerate(cars):
            c.x, c.v = float(x_new[i]), float(v_new[i])
            if not c.crossed and c.x >= self.stop:
                c.crossed = True
                self.n["departed"][a] += 1
                self.checks["red_runs"] += light == "R"
            if c.x >= self.end:
                self.n["exited"][a] += 1
            else:
                keep.append(c)
        self.cars[a] = keep

    def run(self) -> dict:
        for _ in range(round(self.cfg["duration_s"] / self.h)):
            self.step()
        dur = self.cfg["duration_s"]
        req, dep = self.n["requested"], self.n["departed"]
        residual = {
            a: self.waiting[a] + sum(1 for c in self.cars[a] if not c.crossed)
            for a in APPROACHES
        }
        per = {a: self.delay[a] / max(1, req[a]) for a in APPROACHES}
        phase_delay = {
            p: sum(self.delay[a] for a in APPROACHES if APPROACHES[a] == p)
            / max(1, sum(req[a] for a in APPROACHES if APPROACHES[a] == p))
            for p in PHASES
        }
        reasons = [c["reason"] for c in self.control.commands]
        greens = [c for c in self.control.commands if c["action"] == "start_yellow"]
        metrics = {
            "requested_veh": sum(req.values()),
            "departed_veh": sum(dep.values()),
            "throughput_veh_h": sum(dep.values()) * 3600 / dur,
            "boundary_end_veh": sum(self.waiting.values()),
            "residual_queue_veh": sum(residual.values()),
            "max_queue_veh": max(self.n["max_queue"].values()),
            "delay_veh_s": sum(self.delay.values()),
            "delay_per_veh_s": sum(self.delay.values()) / max(1, sum(req.values())),
            "service_imbalance_s": max(phase_delay.values())
            - min(phase_delay.values()),
            "cycles": sum(1 for c in greens if c["value"] == PHASES[-1]),
            "mean_cycle_s": dur
            / max(1, sum(1 for c in greens if c["value"] == PHASES[-1])),
            "gap_outs": reasons.count("gap_out"),
            "max_outs": reasons.count("max_out"),
            "fallback_changes": reasons.count("fallback_fixed_plan"),
            "min_gap_m": self.min_gap,
            **self.checks,
        }
        for a in APPROACHES:
            metrics[f"delay_per_veh_{a}_s"] = per[a]
            metrics[f"requested_{a}_veh"] = req[a]
            metrics[f"departed_{a}_veh"] = dep[a]
            metrics[f"residual_{a}_veh"] = residual[a]
            metrics[f"max_queue_{a}_veh"] = self.n["max_queue"][a]
        for p in PHASES:
            metrics[f"delay_per_veh_{p}_s"] = phase_delay[p]
        return {
            "scenario_id": self.scenario["id"],
            "controller": self.name,
            "seed": self.seed,
            "metrics": metrics,
            "commands": self.control.commands,
            "timeline": self.timeline,
            "queues": self.queue_trace,
            "frames": self.frames,
        }


def validate(cfg: dict) -> None:
    if cfg.get("schema_version") != "intersection-v1":
        raise ValueError("schema_version must be intersection-v1")
    ids = [s["id"] for s in cfg["scenarios"]]
    if len(set(ids)) != len(ids) or cfg["design_scenario"] not in ids:
        raise ValueError("scenario ids must be unique and include design_scenario")
    for s in cfg["scenarios"]:
        if s["periods"][-1]["until_s"] < cfg["duration_s"]:
            raise ValueError(f"{s['id']}: periods must cover duration_s")
        for p in s["periods"]:
            if set(p["veh_per_h"]) != set(APPROACHES):
                raise ValueError(f"{s['id']}: veh_per_h needs {sorted(APPROACHES)}")
        fault = s.get("detector_fault")
        if fault and fault["mode"] not in ("missing", "stuck_on", "stuck_off"):
            raise ValueError(f"{s['id']}: unknown detector fault mode {fault['mode']}")
    sig = cfg["signal"]
    if not 0 < sig["min_green_s"] <= sig["max_green_s"]:
        raise ValueError("need 0 < min_green_s <= max_green_s")
    for name, spec in cfg["controllers"].items():
        if spec["mode"] not in ("fixed", "actuated", "volume_density"):
            raise ValueError(f"{name}: unknown mode {spec['mode']}")


def simulate(
    cfg: dict, scenario_id: str, controller: str, seed: int, trace: bool = False
) -> dict:
    validate(cfg)
    scenario = next(s for s in cfg["scenarios"] if s["id"] == scenario_id)
    return Intersection(cfg, scenario, controller, seed, trace).run()


def analytic(cfg: dict) -> pd.DataFrame:
    """Before-run table: Webster plans and HCM delay of the fixed plans (no simulation)."""
    validate(cfg)
    dis = discharge(cfg)
    s_h = dis["saturation_flow_veh_h"]
    design = next(s for s in cfg["scenarios"] if s["id"] == cfg["design_scenario"])
    rows = []
    for scen, (k, period) in (
        (s, kp) for s in cfg["scenarios"] for kp in enumerate(s["periods"])
    ):
        q = period["veh_per_h"]
        start = scen["periods"][k - 1]["until_s"] if k else 0
        for label, basis in (("fixed", design["periods"][0]), ("fixed_tod", period)):
            plan = plan_for(cfg, basis["veh_per_h"])
            total = weighted = 0.0
            row = {
                "scenario": scen["id"],
                "period_s": f"{start:g}-{period['until_s']:g}",
                "plan": label,
                "cycle_s": plan["cycle_s"],
            }
            for a, p in APPROACHES.items():
                d = hcm_delay(q[a], s_h, plan["effective_green_s"][p], plan["cycle_s"])
                row[f"X_{a}"] = d["X"]
                row[f"hcm_delay_{a}_s"] = d["delay_s"]
                total += q[a]
                weighted += q[a] * d["delay_s"]
            for p in PHASES:
                row[f"green_{p}_s"] = plan["green_s"][p]
            row["Y"] = sum(r for r in plan["flow_ratio"].values())
            row["hcm_delay_s"] = weighted / total
            row["los"] = los(weighted / total)
            row["stationary"] = len(scen["periods"]) == 1
            rows.append(row)
    return pd.DataFrame(rows)


# -- study ------------------------------------------------------------------------
def _run(task: tuple) -> dict:
    cfg, scenario_id, controller, seed = task
    out = simulate(cfg, scenario_id, controller, seed)
    if seed != cfg["seeds"][0]:
        out.update(commands=[], timeline=[], queues=[])
    return out


def _git() -> str:
    """HEAD commit, marked `-dirty` when the working tree has uncommitted changes."""
    try:
        run = lambda *a: subprocess.run(  # noqa: E731
            ["git", *a], capture_output=True, text=True, check=True
        ).stdout.strip()
        return run("rev-parse", "HEAD") + (
            "-dirty" if run("status", "--porcelain") else ""
        )
    except OSError, subprocess.CalledProcessError:
        return "unknown"


def run_study(
    cfg: dict, config_path: Path, output_root: Path, workers: int | None
) -> Path:
    validate(cfg)
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S_%fZ")
    out = output_root / stamp
    (out / "traces").mkdir(parents=True)
    raw = config_path.read_bytes()
    (out / "config.yaml").write_bytes(raw)
    tasks = [
        (cfg, s["id"], c, seed)
        for s in cfg["scenarios"]
        for c in cfg["controllers"]
        for seed in cfg["seeds"]
    ]
    with ProcessPoolExecutor(max_workers=workers or os.cpu_count()) as pool:
        results = list(pool.map(_run, tasks, chunksize=2))
    rows = []
    for r in results:
        rows.append(
            {
                "scenario": r["scenario_id"],
                "controller": r["controller"],
                "seed": r["seed"],
                **r["metrics"],
            }
        )
        if r["commands"]:
            key = f"{r['scenario_id']}__{r['controller']}"
            pd.DataFrame(r["commands"]).to_csv(
                out / "traces" / f"{key}_commands.csv", index=False
            )
            pd.DataFrame(r["timeline"], columns=["time_s", "EW", "NS"]).to_csv(
                out / "traces" / f"{key}_timeline.csv", index=False
            )
            pd.DataFrame(r["queues"], columns=["time_s", *APPROACHES]).to_csv(
                out / "traces" / f"{key}_queues.csv", index=False
            )
    pd.DataFrame(rows).to_csv(out / "evaluation.csv", index=False)
    analytic(cfg).to_csv(out / "analytic.csv", index=False)
    meta = {
        "run_id": stamp,
        "config": str(config_path),
        "config_sha256": hashlib.sha256(raw).hexdigest(),
        "git_commit": _git(),
        "python": platform.python_version(),
        "runs": len(tasks),
        "discharge": discharge(cfg),
        "intergreen": timing(cfg),
        "plans": {
            f"{s['id']}@{p['until_s']}": {
                k: v
                for k, v in plan_for(cfg, p["veh_per_h"]).items()
                if k in ("cycle_s", "green_s", "Y", "L_s")
            }
            for s in cfg["scenarios"]
            for p in s["periods"]
        },
    }
    (out / "run.json").write_text(json.dumps(meta, indent=2))
    report(out)
    return out


METRICS = {
    "delay_per_veh_s": "Delay per arriving vehicle (s)",
    "throughput_veh_h": "Throughput (veh/h)",
    "residual_queue_veh": "Residual queue at the end (veh)",
    "max_queue_veh": "Largest approach queue (veh)",
    "service_imbalance_s": "Phase delay difference (s/veh)",
}


def report(out: Path) -> pd.DataFrame:
    """Paired differences against the fixed plan over seeds, and the figures."""
    cfg = yaml.safe_load((out / "config.yaml").read_text())
    ev = pd.read_csv(out / "evaluation.csv")
    rule = cfg["report"][
        "decision"
    ]  # counts: interval excludes 0 and |mean| >= at_least
    rows = []
    for against in [cfg["baseline"], *cfg["report"].get("also_against", [])]:
        for (scen, ctrl), g in ev.groupby(["scenario", "controller"], sort=False):
            ref = ev[(ev.scenario == scen) & (ev.controller == against)].set_index(
                "seed"
            )
            g = g.set_index("seed")
            for m in METRICS:
                mean, lo, hi = interval(g[m] - ref.loc[g.index, m])
                counts = (lo > 0 or hi < 0) and abs(mean) >= rule["at_least"].get(m, 0)
                rows.append(
                    {
                        "scenario": scen,
                        "controller": ctrl,
                        "against": against,
                        "metric": m,
                        "value": g[m].mean(),
                        "reference": ref[m].mean(),
                        "difference": mean,
                        "low": lo,
                        "high": hi,
                        "differs": bool(counts) if ctrl != against else False,
                    }
                )
    table = pd.DataFrame(rows)
    table.to_csv(out / "differences.csv", index=False)
    _summary_figure(ev, cfg, out)
    for scen in ev.scenario.unique():
        _scenario_figure(out, cfg, scen)
    return table


def _summary_figure(ev: pd.DataFrame, cfg: dict, out: Path) -> None:
    scenarios = list(dict.fromkeys(ev.scenario))
    ctrls = list(cfg["controllers"])
    fig, ax = plt.subplots(figsize=(11, 4.5))
    width = 0.8 / len(ctrls)
    for j, c in enumerate(ctrls):
        g = ev[ev.controller == c].groupby("scenario")["delay_per_veh_s"]
        mean, sd, n = g.mean(), g.std(), g.count()
        y = [mean.get(s, np.nan) for s in scenarios]
        err = [1.96 * sd.get(s, 0) / math.sqrt(n.get(s, 1)) for s in scenarios]
        ax.bar(
            np.arange(len(scenarios)) + j * width,
            y,
            width,
            yerr=err,
            capsize=2,
            label=c,
            color=CONTROL_COLORS.get(c, None),
        )
    ax.set_xticks(np.arange(len(scenarios)) + width * (len(ctrls) - 1) / 2)
    ax.set_xticklabels(scenarios, rotation=20, ha="right")
    ax.set_ylabel("Delay per arriving vehicle (s)")
    ax.set_title(
        f"Signal controllers, mean of {len(cfg['seeds'])} seeds, 95 % interval"
    )
    ax.legend(ncol=2, fontsize=8, frameon=False)
    ax.grid(axis="y", alpha=0.3)
    fig.tight_layout()
    fig.savefig(out / "delay_by_scenario.png", dpi=150)
    plt.close(fig)


def _scenario_figure(out: Path, cfg: dict, scen: str) -> None:
    """Phase timeline (first window) and approach queues, fixed plan against actuated."""
    shown = [c for c in ("fixed", "actuated") if c in cfg["controllers"]]
    window = cfg["report"]["timeline_window_s"]
    fig, axes = plt.subplots(
        len(shown) + 1,
        1,
        figsize=(11, 2 + 1.6 * len(shown) + 2.5),
        gridspec_kw={"height_ratios": [1] * len(shown) + [2.5]},
    )
    for ax, c in zip(axes, shown):
        tl = pd.read_csv(out / "traces" / f"{scen}__{c}_timeline.csv")
        tl = tl[(tl.time_s >= window[0]) & (tl.time_s < window[1])]
        dt = cfg["snapshot_interval_s"]
        for row, p in enumerate(PHASES):
            for state, color in COLORS.items():
                sel = tl[tl[p] == state].time_s
                ax.broken_barh(
                    [(t, dt) for t in sel], (row - 0.4, 0.8), color=color, lw=0
                )
        ax.set_yticks(
            range(len(PHASES)),
            [f"{p} ({'2+6' if p == 'EW' else '4+8'})" for p in PHASES],
        )
        ax.set_xlim(*window)
        ax.set_title(f"{scen}: phase timeline, {c}", fontsize=9, loc="left")
    ax = axes[-1]
    for c in shown:
        q = pd.read_csv(out / "traces" / f"{scen}__{c}_queues.csv")
        for a, ls in zip(APPROACHES, ("-", "--", ":", "-.")):
            ax.plot(
                q.time_s / 60, q[a], ls, color=CONTROL_COLORS[c], lw=1, label=f"{c} {a}"
            )
    ax.set_xlabel("Time (min)")
    ax.set_ylabel("Queue incl. boundary (veh)")
    ax.legend(ncol=4, fontsize=7, frameon=False)
    ax.grid(alpha=0.3)
    fig.tight_layout()
    fig.savefig(out / f"timeline_{scen}.png", dpi=150)
    plt.close(fig)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--config", type=Path, default=Path("configs/intersection.yaml")
    )
    parser.add_argument("--output", type=Path, default=Path("results/signal"))
    parser.add_argument("--workers", type=int, help="processes; default all cores")
    parser.add_argument(
        "--replot", type=Path, help="redo the tables and figures of a run folder"
    )
    parser.add_argument(
        "--analytic",
        action="store_true",
        help="print the discharge check, Webster plans and HCM delay; no simulation",
    )
    args = parser.parse_args(argv)
    try:
        if args.replot:
            out = args.replot
            report(out)
        else:
            cfg = yaml.safe_load(args.config.read_text(encoding="utf-8"))
            if args.analytic:
                print(json.dumps({**discharge(cfg), **timing(cfg)}, indent=1))
                print(analytic(cfg).round(2).to_string(index=False))
                return
            out = run_study(copy.deepcopy(cfg), args.config, args.output, args.workers)
    except (OSError, ValueError, KeyError, yaml.YAMLError) as exc:
        parser.error(str(exc))
    table = pd.read_csv(out / "differences.csv")
    table = table[table.metric == "delay_per_veh_s"]
    print(
        table[
            [
                "scenario",
                "controller",
                "against",
                "value",
                "difference",
                "low",
                "high",
                "differs",
            ]
        ]
        .round(1)
        .to_string(index=False)
    )
    print(f"Signal study (simulated, not calibrated for arterials): {out.resolve()}")


if __name__ == "__main__":
    main()
