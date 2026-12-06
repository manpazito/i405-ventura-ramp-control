"""Checks of the signal pathway: lecture formulas, controller logic and the scaffold."""

import copy
from pathlib import Path

import pandas as pd
import pytest
import yaml

from adaptive_ramp_metering.control.signal import (
    SignalController,
    hcm_delay,
    intergreen,
    los,
    webster,
)
from adaptive_ramp_metering.simulation import intersection as ix

CFG = yaml.safe_load(Path("configs/intersection.yaml").read_text())
PLAN = {"yellow_s": 3.0, "all_red_s": 1.0, "green_s": {"EW": 10.0, "NS": 20.0}}
CTRL = {
    "min_green_s": 5.0,
    "max_green_s": 20.0,
    "passage_time_s": 2.0,
    "max_presence_s": 30.0,
    "volume_density": {"max_gap_s": 3.0, "min_gap_s": 1.0, "tbr_s": 10, "ttr_s": 20},
}
SENSORS = {"E": "EW", "W": "EW", "N": "NS", "S": "NS"}


def rec(count=0, occ=0.0, flag="valid"):
    return {"count": count, "occupancy_fraction": occ, "quality_flag": flag}


def run(ctrl, mode, demand, until, h=0.5, plan=PLAN):
    """Tick a controller; `demand(t)` maps sensor -> record."""
    c = SignalController(ctrl, mode, plan, SENSORS)
    t = h
    while t <= until:
        c.update(t, demand(t))
        t += h
    return c


def test_webster_reproduces_lecture_example():
    # Lecture 06 slides 52-55: Y = 0.726, L = 3 x 4 s, C_opt = 83.9 s.
    plan = webster({"1": 0.171, "2": 0.338, "3": 0.217}, 4.0, 4.0, 0.0, (0, 200))
    assert plan["Y"] == pytest.approx(0.726)
    assert plan["cycle_s"] == pytest.approx(84.0, abs=0.2)
    assert plan["green_s"]["2"] > plan["green_s"]["3"] > plan["green_s"]["1"]


def test_webster_bounds_and_minimum_green():
    over = webster({"a": 0.6, "b": 0.5}, 4, 4, 8, (40, 150))  # Y >= 1: longest cycle
    assert over["cycle_s"] == pytest.approx(150, abs=1)
    plan = webster({"a": 0.01, "b": 0.5}, 4, 5, 8, (40, 150))
    assert plan["green_s"]["a"] == 8
    assert plan["cycle_s"] == sum(plan["green_s"].values()) + 2 * 5


def test_hcm_delay_and_los():
    d = hcm_delay(600, 1800, 30, 60)
    assert d["X"] == pytest.approx(2 / 3)
    assert d["d1_s"] == pytest.approx(11.25)
    assert d["d2_s"] == pytest.approx(3.98, abs=0.01)
    assert [los(x) for x in (10, 10.1, 35, 80, 80.1)] == ["A", "B", "C", "E", "F"]


def test_intergreen_kinematic():
    ig = intergreen(
        13.4, {"reaction_s": 1.0, "yellow_decel_mps2": 3.0, "round_s": 0.5}, 20, 5
    )
    assert ig == {"yellow_s": 3.5, "all_red_s": 2.0}


def test_fixed_time_sequence():
    c = run(CTRL, "fixed", lambda t: {}, 70)
    seq = [(x["action"], x["value"], x["ended_duration_s"]) for x in c.commands]
    assert seq[:6] == [
        ("start_yellow", "EW", 10.0),
        ("start_all_red", "EW", 3.0),
        ("start_green", "NS", 1.0),
        ("start_yellow", "NS", 20.0),
        ("start_all_red", "NS", 3.0),
        ("start_green", "EW", 1.0),
    ]


def test_actuated_rests_in_green_without_a_call():
    c = run(CTRL, "actuated", lambda t: {s: rec() for s in SENSORS}, 100)
    assert c.commands == [] and c.indication() == {"EW": "G", "NS": "R"}


def test_actuated_gaps_out_after_minimum_green():
    # A call on N at t = 1 s and nothing on EW: green ends at min green (5 s).
    demand = lambda t: {s: rec(occ=1.0 if s == "N" else 0.0) for s in SENSORS}  # noqa: E731
    c = run(CTRL, "actuated", demand, 6)
    assert c.commands[0]["reason"] == "gap_out"
    assert c.commands[0]["green_s"] == pytest.approx(5.0)


def test_actuated_extends_then_maxes_out():
    # Continuous EW demand and an N call at t = 0.5 s: max-out 20 s after the call.
    demand = lambda t: {s: rec(count=1, occ=1.0) for s in SENSORS}  # noqa: E731
    c = run(CTRL, "actuated", demand, 25)
    first = c.commands[0]
    assert first["reason"] == "max_out"
    assert first["call_wait_s"] == pytest.approx(20.0)


def test_volume_density_reduces_the_gap():
    c = SignalController(CTRL, "volume_density", PLAN, SENSORS)
    assert c._gap_limit(5) == 3.0
    assert c._gap_limit(20) == pytest.approx(2.0)
    assert c._gap_limit(100) == 1.0
    assert SignalController(CTRL, "actuated", PLAN, SENSORS)._gap_limit(100) == 2.0


def test_missing_detector_places_its_phase_on_recall():
    # E missing and no vehicle on EW: the failed detector keeps extending EW, so EW
    # runs to max-out after N calls instead of gapping out at min green.
    def demand(t):
        d = {s: rec() for s in SENSORS}
        d["E"] = rec(flag="missing") | {"count": None, "occupancy_fraction": None}
        d["N"] = rec(occ=1.0)
        return d

    c = run(CTRL, "actuated", demand, 25)
    assert c.commands[0]["reason"] == "max_out"
    assert c.commands[0]["fallback_state"] == "max_recall"
    assert "E:missing" in c.commands[0]["failed_sensors"]


def test_stuck_on_diagnosed_only_without_new_vehicles():
    c = SignalController(CTRL, "actuated", PLAN, SENSORS)
    for t in range(1, 40):
        c._diagnose(t, {s: rec(count=1 if s == "W" else 0, occ=1.0) for s in SENSORS})
    assert "E" in c.failed and c.failed["E"] == "stuck_on"
    assert "W" not in c.failed  # covered, but vehicles keep entering: a moving queue


def test_all_detectors_failed_falls_back_to_fixed_plan():
    missing = lambda t: {s: rec(flag="missing") for s in SENSORS}  # noqa: E731
    c = run(CTRL, "actuated", missing, 60)
    reasons = {x["reason"] for x in c.commands}
    assert "fallback_fixed_plan" in reasons
    assert any(x["fallback_state"] == "fixed_plan" for x in c.commands)


# -- the scaffold -----------------------------------------------------------------
@pytest.fixture
def short():
    cfg = copy.deepcopy(CFG)
    cfg["duration_s"] = 600
    cfg["seeds"] = [1, 2]
    return cfg


def test_discharge_matches_lecture_base_saturation_flow():
    d = ix.discharge(CFG)
    assert 1850 < d["saturation_flow_veh_h"] < 1950
    assert 0 <= d["startup_lost_s"] < 2.0  # IDM has no start-up reaction (limit)


@pytest.mark.parametrize(
    "controller", ["fixed", "fixed_tod", "actuated", "volume_density"]
)
@pytest.mark.parametrize("scenario", ["nominal", "heavy", "fault_missing"])
def test_safety_and_conservation(short, controller, scenario):
    m = ix.simulate(short, scenario, controller, 1)["metrics"]  # conservation raises
    for k in (
        "conflicting_green_steps",
        "box_conflict_steps",
        "red_runs",
        "nonpositive_gaps",
    ):
        assert m[k] == 0, k
    assert m["requested_veh"] >= m["departed_veh"] + m["boundary_end_veh"]


def test_vehicles_held_at_the_boundary_count_as_delay(short):
    sim = ix.Intersection(short, short["scenarios"][0], "fixed", 1)
    sim.waiting["E"] = sim.n["requested"]["E"] = 3  # more than one step can admit
    sim.step()  # one vehicle enters at the desired speed (no delay); the rest wait
    assert sim.waiting["E"] >= 2
    assert sim.delay["E"] == pytest.approx(sim.h * sim.waiting["E"])


def test_same_arrivals_under_every_controller(short):
    req = {
        c: ix.simulate(short, "heavy", c, 3)["metrics"]["requested_veh"]
        for c in ("fixed", "actuated")
    }
    assert len(set(req.values())) == 1


def test_minimum_green_and_intervals_enforced(short):
    out = ix.simulate(short, "nominal", "actuated", 2)
    ig = ix.timing(short)
    for c in out["commands"]:
        if c["ended_interval"] == "green" and c["issue_time_s"] > 0:
            assert c["ended_duration_s"] >= short["signal"]["min_green_s"] - 1e-9
        if c["ended_interval"] == "yellow":
            assert c["ended_duration_s"] == pytest.approx(ig["yellow_s"])
        if c["ended_interval"] == "all_red":
            assert c["ended_duration_s"] == pytest.approx(ig["all_red_s"])


def test_time_of_day_plan_changes_with_the_period(short):
    short["duration_s"] = 1800
    out = ix.simulate(short, "shift", "fixed_tod", 1)
    ew = [
        c["ended_duration_s"]
        for c in out["commands"]
        if c["ended_interval"] == "green" and c["value"] == "EW"
    ]
    assert min(ew) < max(ew)  # 14.5 s balanced, longer after the shift


def test_dead_detector_starves_its_approach(short):
    short["duration_s"] = 1800
    ok = ix.simulate(short, "nominal", "actuated", 1)["metrics"]
    dead = ix.simulate(short, "fault_dead", "actuated", 1)["metrics"]
    assert dead["delay_per_veh_E_s"] > ok["delay_per_veh_E_s"]


def test_validate_rejects_bad_fault(short):
    short["scenarios"][3]["detector_fault"]["mode"] = "melted"
    with pytest.raises(ValueError):
        ix.validate(short)


def test_study_writes_records(short, tmp_path):
    short["duration_s"] = 300
    short["controllers"] = {k: short["controllers"][k] for k in ("fixed", "actuated")}
    short["scenarios"] = short["scenarios"][:2]
    path = tmp_path / "cfg.yaml"
    path.write_text(yaml.safe_dump(short))
    out = ix.run_study(short, path, tmp_path / "out", workers=1)
    ev = pd.read_csv(out / "evaluation.csv")
    assert len(ev) == 2 * 2 * 2
    diff = pd.read_csv(out / "differences.csv")
    assert set(diff.controller) == {"fixed", "actuated"}
    assert set(diff.against) == {"fixed", "actuated"}
    own = diff[diff.controller == diff.against]
    assert (own.difference == 0).all() and not own.differs.any()
    assert (out / "timeline_nominal.png").exists()
    assert (out / "traces" / "nominal__actuated_commands.csv").exists()
