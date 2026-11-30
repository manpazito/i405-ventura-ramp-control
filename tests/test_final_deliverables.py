"""Checks of the final deliverables' scripts: the demo encoding and the report figures."""

import copy
import importlib.util
import json
from pathlib import Path

import matplotlib.pyplot as plt
import pytest
import yaml

from adaptive_ramp_metering.simulation import intersection as ix


def _load(name):
    spec = importlib.util.spec_from_file_location(name, f"scripts/{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


demo = _load("signal_demo")
figures = _load("final_report_figures")
CFG = yaml.safe_load(Path("configs/intersection.yaml").read_text())


@pytest.fixture
def short():
    cfg = copy.deepcopy(CFG)
    cfg["duration_s"] = 120
    return cfg


def test_trace_is_off_by_default_and_matches_the_metrics(short):
    assert ix.simulate(short, "nominal", "actuated", 1)["frames"] is None
    out = ix.simulate(short, "nominal", "actuated", 1, trace=True)
    last = out["frames"][-1]
    assert last["t"] == pytest.approx(short["duration_s"])
    assert last["requested"] == out["metrics"]["requested_veh"]
    assert last["departed"] == out["metrics"]["departed_veh"]


def test_demo_identifies_cars_by_entry_rank(short):
    """cars[a][j] is the (exited[a] + j)-th car: the rule the replay interpolates by."""
    out = ix.simulate(short, "heavy", "fixed", 2, trace=True)
    for f in out["frames"]:
        for a in ix.APPROACHES:
            vids = [vid for vid, _, _ in f["cars"][a]]
            assert vids == sorted(vids)  # first in, first out
    run = demo.encode(out)
    assert len(run["cars"]) == len(run["t"]) == len(run["exited"])
    assert all(
        len(lights) == 2 and set(lights) <= set("GYR") for lights in run["light"]
    )


def test_demo_page_is_self_contained(short, tmp_path):
    out = tmp_path / "demo.html"
    data = demo.build(short, ["nominal"], ["fixed", "actuated"], 1)
    template = Path("scripts/signal_demo_template.html").read_text()
    assert template.count("/*DATA*/null") == 1
    html = template.replace("/*DATA*/null", json.dumps(data))
    out.write_text(html)
    assert "<script src" not in html and "http" not in html.split("<script>")[1]
    assert set(data["runs"]["nominal"][0]["metrics"]) >= {
        "delay_per_veh_s",
        "throughput_veh_h",
    }


@pytest.mark.parametrize("name", list(figures.FIGURES))
def test_report_figures_build_from_the_recorded_tables(name):
    import pandas as pd

    data = figures.DATA
    cfg = yaml.safe_load((data / "config.yaml").read_text())
    ev, diff = (
        pd.read_csv(data / "evaluation.csv"),
        pd.read_csv(data / "differences.csv"),
    )
    fig = figures.FIGURES[name](cfg, ev, diff)
    assert fig.axes
    plt.close(fig)
