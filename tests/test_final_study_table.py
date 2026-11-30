"""The scoring of the final study's predictions, on a made-up table of runs."""

import importlib.util
from pathlib import Path

import pandas as pd
import pytest
import yaml

spec = importlib.util.spec_from_file_location("table", "scripts/final_study_table.py")
table = importlib.util.module_from_spec(spec)
spec.loader.exec_module(table)

FLAT = {
    "requested_ramp_veh": 10,
    "requested_mainline_veh": 20,
    "exited_veh": 25,
    "internal_veh": 3,
    "boundary_ramp_veh": 2,
    "boundary_mainline_veh": 0,
    "nonpositive_gap_events": 0,
    "congested_min": 200.0,
    "time_per_veh_min": 5.0,
    "time_per_ramp_veh_min": 8.0,
    "time_per_mainline_veh_min": 2.0,
    "boundary_ramp_max_veh": 100,
    "fallback_count": 0,
}


@pytest.fixture
def rows():
    """Every case of the study file, four rules, three seeds, and nothing differs."""
    study = yaml.safe_load(Path("configs/i405_final_study.yaml").read_text())
    return pd.DataFrame(
        {"case": case["id"], "controller": controller, "seed": seed, **FLAT}
        for case in study["cases"]
        for controller in study["controllers"]
        for seed in (1, 2, 3)
    )


def score(rows, tmp_path):
    rows.to_csv(tmp_path / "evaluation.csv", index=False)
    scored = table.predictions(table.Run(tmp_path), root=tmp_path)
    return {number: supported for number, supported, _ in scored}


def test_predictions_follow_their_contradiction_rules(rows, tmp_path):
    flat = score(rows, tmp_path)
    assert list(flat) == [str(n) for n in range(1, 13)]
    # Nothing differs: the predictions of no difference hold, those of an effect fail.
    assert flat["1"] and flat["2"] and flat["3"] and flat["8"] and flat["11"]
    assert not (flat["4"] or flat["5"] or flat["6"] or flat["9"] or flat["12"])
    assert not flat["10"]  # no recorded check to compare with

    def with_change(case, controller, **values):
        changed = rows.copy()
        mask = (changed["case"] == case) & (changed["controller"] == controller)
        for key, value in values.items():
            changed.loc[mask, key] = value
        return score(changed, tmp_path)

    assert not with_change("baseline", "none", exited_veh=24)["1"]  # a lost vehicle
    assert not with_change("baseline", "alinea", congested_min=190.0)["2"]
    assert with_change("baseline", "alinea", congested_min=196.0)[
        "2"
    ]  # under 5 minutes
    assert not with_change("baseline", "fixed", congested_min=190.0)["3"]
    # A counted reduction that does not move the wait to the ramp contradicts 11.
    assert not with_change("T_low", "fixed", congested_min=150.0)["11"]
    moved = with_change(
        "T_low",
        "fixed",
        congested_min=150.0,
        time_per_ramp_veh_min=9.0,
        time_per_mainline_veh_min=1.5,
    )
    assert moved["11"]


def test_counts_needs_an_interval_off_zero_and_five_minutes():
    assert table.counts((-6.0, -9.0, -3.0))
    assert not table.counts((-6.0, -13.0, 1.0))  # interval includes zero
    assert not table.counts((-4.0, -5.0, -3.0))  # under 5 minutes
    assert table.show((-6.04, -9.0, 3.0)) == "−6.0 [−9.0, +3.0]"
