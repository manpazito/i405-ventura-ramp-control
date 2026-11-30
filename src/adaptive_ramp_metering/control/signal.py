"""Two-phase signal controllers and the course timing formulas (Lecture 06).

Phases follow NEMA numbering with through movements only: phase "EW" is 2+6 and phase
"NS" is 4+8 (slides 58-59). The controller sees detector records only (the shared
observation interface); the simulator applies the indication it returns. Formulas and
sources: docs/mathematical_model/signal_control.md.
"""

import math

PHASES = ("EW", "NS")


def intergreen(speed_mps: float, ctrl: dict, box_m: float, length_m: float) -> dict:
    """Yellow change and red clearance (ITE kinematic form; Lecture 06 slide 37).

    yellow = t_pr + v / (2 a); all-red = (W + L) / v; each rounded up to `round_s`.
    """
    step = ctrl["round_s"]
    up = lambda x: math.ceil(x / step - 1e-9) * step  # noqa: E731
    yellow = ctrl["reaction_s"] + speed_mps / (2 * ctrl["yellow_decel_mps2"])
    return {"yellow_s": up(yellow), "all_red_s": up((box_m + length_m) / speed_mps)}


def webster(
    flow_ratio: dict[str, float],
    lost_per_phase_s: float,
    intergreen_s: float,
    min_green_s: float,
    cycle_bounds_s: tuple[float, float],
) -> dict:
    """Webster's cycle and green split (Lecture 06 slides 53-57).

    `flow_ratio` is (v/s) of each phase's critical approach. C = (1.5 L + 5)/(1 - Y),
    bounded; effective green g_i = (C - L) y_i / Y; displayed green G_i = g_i + t_L - I
    (slide 44: g = G + Y - t_L), at least the minimum green.
    """
    y = sum(flow_ratio.values())
    lost = lost_per_phase_s * len(flow_ratio)
    lo, hi = cycle_bounds_s
    cycle = hi if y >= 1 else min(hi, max(lo, (1.5 * lost + 5) / (1 - y)))
    cycle = math.ceil(cycle)
    greens = {}
    for p, yi in flow_ratio.items():
        g_eff = (cycle - lost) * (yi / y if y > 0 else 1 / len(flow_ratio))
        greens[p] = max(min_green_s, round(g_eff + lost_per_phase_s - intergreen_s, 1))
    cycle = sum(greens.values()) + intergreen_s * len(greens)
    return {
        "Y": y,
        "L_s": lost,
        "cycle_s": cycle,
        "green_s": greens,
        "effective_green_s": {
            p: g + intergreen_s - lost_per_phase_s for p, g in greens.items()
        },
    }


def hcm_delay(
    v_veh_h: float, s_veh_h: float, g_s: float, cycle_s: float, t_h: float = 1.0
) -> dict:
    """HCM control delay d1 + d2 for a pretimed isolated lane group (slides 64-76).

    k = 0.5 (pretimed), I = 1 (isolated), PF = 1 (random arrivals), no initial queue.
    """
    c = s_veh_h * g_s / cycle_s
    x = v_veh_h / c
    gc = g_s / cycle_s
    d1 = 0.5 * cycle_s * (1 - gc) ** 2 / (1 - min(1.0, x) * gc)
    d2 = 900 * t_h * ((x - 1) + math.sqrt((x - 1) ** 2 + 8 * 0.5 * 1.0 * x / (c * t_h)))
    return {"capacity_veh_h": c, "X": x, "d1_s": d1, "d2_s": d2, "delay_s": d1 + d2}


def los(delay_s: float) -> str:
    """Signalized-intersection level of service from control delay (slide 76)."""
    for grade, upper in zip("ABCDE", (10, 20, 35, 55, 80)):
        if delay_s <= upper:
            return grade
    return "F"


class SignalController:
    """Fixed-time, fully actuated or volume-density control of a two-phase signal.

    `update` is called every tick with the latest available record of each detector
    and returns a command record when an interval changes. Actuated phases rest in
    green without a conflicting call, extend on each actuation, and end by gap-out
    after the minimum green or by max-out (slides 85-90). Volume-density reduces the
    allowed gap from `max_gap_s` to `min_gap_s` after `tbr_s` over `ttr_s`, timed
    from the first conflicting call (slide 90). A detector that is missing, or covered
    for longer than `max_presence_s` with no vehicle entering it, is failed: its phase is placed on maximum recall
    (slide 88). With every detector failed, the fixed plan runs.
    """

    def __init__(self, ctrl: dict, mode: str, plan: dict, sensors: dict[str, str]):
        if mode not in ("fixed", "actuated", "volume_density"):
            raise ValueError(f"unknown signal mode {mode}")
        self.ctrl, self.mode, self.plan, self.sensors = ctrl, mode, plan, sensors
        self.phase, self.interval, self.start = 0, "green", 0.0
        self.last_actuation = 0.0
        self.call_time: dict[str, float | None] = dict.fromkeys(PHASES)
        self.covered_since: dict[str, float | None] = dict.fromkeys(sensors)
        self.failed: dict[str, str] = {}
        self.commands: list[dict] = []
        self.next_plan: dict | None = None

    # The indication of every phase: G, Y or R.
    def indication(self) -> dict[str, str]:
        state = {"green": "G", "yellow": "Y", "all_red": "R"}[self.interval]
        return {p: state if i == self.phase else "R" for i, p in enumerate(PHASES)}

    def _diagnose(self, t: float, obs: dict[str, dict | None]) -> None:
        limit = self.ctrl["max_presence_s"]
        for sensor in self.sensors:
            rec = obs.get(sensor)
            if rec is None or rec["quality_flag"] != "valid":
                self.failed[sensor] = "missing"
                self.covered_since[sensor] = None
                continue
            # Stuck on: covered with no vehicle entering. A standing queue also covers the
            # zone, but a queue that moves brings new fronts into it (counts).
            if rec["occupancy_fraction"] >= 1 - 1e-9 and not rec["count"]:
                since = self.covered_since[sensor]
                self.covered_since[sensor] = since = t if since is None else since
                if t - since > limit:
                    self.failed[sensor] = "stuck_on"
            elif rec["occupancy_fraction"] < 1 - 1e-9:
                self.covered_since[sensor] = None
                self.failed.pop(sensor, None)
            else:
                self.covered_since[sensor] = None

    def _demand(self, phase: str, obs: dict[str, dict | None]) -> bool:
        """An actuation on the phase in this tick; a failed detector always calls."""
        for sensor, p in self.sensors.items():
            if p != phase:
                continue
            if sensor in self.failed:
                return True
            rec = obs[sensor]
            if rec["count"] > 0 or rec["occupancy_fraction"] > 0:
                return True
        return False

    def _gap_limit(self, waited: float) -> float:
        if self.mode != "volume_density":
            return self.ctrl["passage_time_s"]
        vd = self.ctrl["volume_density"]
        if waited <= vd["tbr_s"]:
            return vd["max_gap_s"]
        share = min(1.0, (waited - vd["tbr_s"]) / vd["ttr_s"])
        return vd["max_gap_s"] - share * (vd["max_gap_s"] - vd["min_gap_s"])

    def _change(self, t: float, interval: str, reason: str, **extra) -> dict:
        ended = self.interval
        if interval == "green":
            if self.next_plan is not None:  # a new time-of-day plan starts with a green
                self.plan, self.next_plan = self.next_plan, None
            self.phase = (self.phase + 1) % len(PHASES)
            self.call_time[PHASES[self.phase]] = None
            self.last_actuation = t
        duration = t - self.start
        self.interval, self.start = interval, t
        command = {
            "issue_time_s": t,
            "apply_time_s": t,
            "actuator_id": "signal",
            "action": f"start_{interval}",
            "value": PHASES[self.phase],
            "units": "phase",
            "reason": reason,
            "ended_interval": ended,
            "ended_duration_s": duration,
            "min_value": self.ctrl["min_green_s"],
            "max_value": self.ctrl["max_green_s"],
            "mode": self.mode,
            "fallback_state": "fixed_plan"
            if self._all_failed()
            else ("max_recall" if self.failed else "nominal"),
            "failed_sensors": ";".join(
                f"{k}:{v}" for k, v in sorted(self.failed.items())
            ),
            **extra,
        }
        self.commands.append(command)
        return command

    def _all_failed(self) -> bool:
        return self.mode != "fixed" and len(self.failed) == len(self.sensors)

    def update(self, t: float, obs: dict[str, dict | None]) -> dict | None:
        elapsed = t - self.start
        if self.interval == "yellow":
            if elapsed >= self.plan["yellow_s"] - 1e-9:
                return self._change(t, "all_red", "yellow_timed")
            return None
        if self.interval == "all_red":
            if elapsed >= self.plan["all_red_s"] - 1e-9:
                return self._change(t, "green", "clearance_timed")
            return None
        phase = PHASES[self.phase]
        other = PHASES[(self.phase + 1) % len(PHASES)]
        if self.mode == "fixed" or self._all_failed():
            if self.mode != "fixed":
                self._diagnose(t, obs)
            if elapsed >= self.plan["green_s"][phase] - 1e-9:
                reason = (
                    "fixed_split" if self.mode == "fixed" else "fallback_fixed_plan"
                )
                return self._change(t, "yellow", reason, green_s=elapsed)
            return None
        self._diagnose(t, obs)
        if self._demand(other, obs) and self.call_time[other] is None:
            self.call_time[other] = t
        if self._demand(phase, obs):
            self.last_actuation = t
        call = self.call_time[other]
        if call is None or elapsed < self.ctrl["min_green_s"] - 1e-9:
            return None  # rest in green, or minimum green still timing
        waited = t - max(self.start, call)
        gap = t - self.last_actuation
        limit = self._gap_limit(waited)
        extra = {
            "green_s": elapsed,
            "gap_s": gap,
            "gap_limit_s": limit,
            "call_wait_s": waited,
        }
        if waited >= self.ctrl["max_green_s"] - 1e-9:
            return self._change(t, "yellow", "max_out", **extra)
        if gap >= limit - 1e-9:
            return self._change(t, "yellow", "gap_out", **extra)
        return None
