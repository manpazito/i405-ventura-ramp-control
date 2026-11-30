"""The evidence for each prediction of the final study (D029), from one run folder.

Written before the study ran, so that the scoring cannot follow the results. Every line
is a paired difference over seeds with its 95 % t interval, as in the study's own tables;
"counts" is the study's decision rule (interval excludes zero and a mean of at least 5
minutes of persistent congestion). The verdict printed for each prediction applies the
"What would contradict them" list of experiments/final_study.md and nothing else.

    uv run python scripts/final_study_table.py results/final-study/<timestamp>
    uv run python scripts/final_study_table.py results/replication/<timestamp>   # effects only
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import yaml

from adaptive_ramp_metering.simulation.drivers import interval

CONGESTION, AT_LEAST = "congested_min", 5.0
RULES = ("fixed", "caltrans", "alinea")
# Recorded model checks that two cases of the study must repeat exactly (prediction 10):
# case of the study -> (folder of the check, case there).
REPEATS = {
    "release_one_alternate": ("results/yield-check", "yield_min_both"),
    "yield_nearest": ("results/release-check", "release_2_first_come"),
}


class Run:
    def __init__(self, folder: Path):
        self.rows = pd.read_csv(folder / "evaluation.csv")
        self.cases = list(dict.fromkeys(self.rows["case"]))
        self.cell = self.rows.set_index(["case", "controller", "seed"]).sort_index()

    def values(self, case: str, controller: str, metric: str) -> pd.Series:
        return self.cell.loc[(case, controller), metric]

    def rule(self, case: str, a: str, b: str = "none", metric: str = CONGESTION):
        """Rule `a` minus rule `b` in one case: mean, low, high."""
        return interval(self.values(case, a, metric) - self.values(case, b, metric))

    def case(self, case: str, controller: str, metric: str, against: str = "baseline"):
        """One case minus another under one rule: mean, low, high."""
        difference = self.values(case, controller, metric) - self.values(
            against, controller, metric
        )
        return interval(difference)


def differs(d) -> bool:
    return d[1] > 0 or d[2] < 0


def counts(d) -> bool:
    return differs(d) and abs(d[0]) >= AT_LEAST


def show(d, digits: int = 1) -> str:
    text = f"{d[0]:+.{digits}f} [{d[1]:+.{digits}f}, {d[2]:+.{digits}f}]"
    return text.replace("-", "−")


def _equal(a: pd.Series, b: pd.Series) -> bool:
    if pd.api.types.is_numeric_dtype(a) and pd.api.types.is_numeric_dtype(b):
        return bool(np.allclose(a, b, rtol=0, atol=1e-9, equal_nan=True))
    return bool((a.astype(str) == b.astype(str)).all())


def effects(run: Run) -> str:
    """Each rule minus no meter in every case, minutes of persistent congestion."""
    lines = [
        "| Case | Fixed rate | Caltrans plan | ALINEA |",
        "| --- | --- | --- | --- |",
    ]
    for case in run.cases:
        cells = []
        for name in RULES:
            d = run.rule(case, name)
            cells.append(f"**{show(d)}**" if counts(d) else show(d))
        lines.append(f"| `{case}` | " + " | ".join(cells) + " |")
    return "\n".join(lines)


def predictions(run: Run, root: Path = Path(".")) -> list[tuple[str, bool, str]]:
    """(prediction, supported, evidence) for the twelve predictions of the record."""
    rows, out = run.rows, []

    def add(number: str, supported: bool, evidence: str) -> None:
        out.append((number, bool(supported), evidence))

    def against_none(case: str, names=RULES) -> str:
        return ", ".join(f"{n} {show(run.rule(case, n))}" for n in names)

    lost = (
        rows["requested_ramp_veh"]
        + rows["requested_mainline_veh"]
        - rows["exited_veh"]
        - rows["internal_veh"]
        - rows["boundary_ramp_veh"]
        - rows["boundary_mainline_veh"]
    )
    gaps = int(rows["nonpositive_gap_events"].sum())
    add(
        "1",
        (lost == 0).all() and gaps == 0,
        f"{len(rows)} runs; unaccounted vehicles in {int((lost != 0).sum())} runs; "
        f"{gaps} steps with a non-positive gap",
    )

    plan, alinea = run.rule("baseline", "caltrans"), run.rule("baseline", "alinea")
    pair = run.rule("baseline", "alinea", "caltrans")
    add(
        "2",
        not (counts(plan) or counts(alinea) or counts(pair)),
        f"baseline: plan {show(plan)}, ALINEA {show(alinea)}, ALINEA − plan {show(pair)}",
    )

    fixed = run.rule("baseline", "fixed")
    add("3", not counts(fixed), f"baseline: fixed {show(fixed)}")

    alinea, pair = (
        run.rule("demand_0.9", "alinea"),
        run.rule("demand_0.9", "alinea", "caltrans"),
    )
    add(
        "4",
        counts(alinea) and -13.2 <= alinea[0] <= -5 and counts(pair) and pair[0] < 0,
        f"demand_0.9: ALINEA {show(alinea)}, ALINEA − plan {show(pair)}",
    )

    fixed, alinea = run.rule("free_exit", "fixed"), run.rule("free_exit", "alinea")
    add(
        "5",
        counts(fixed) and fixed[0] <= -15 and not counts(alinea),
        f"free_exit: fixed {show(fixed)}, ALINEA {show(alinea)}",
    )

    less = run.case("exit_0.9", "none", "time_per_veh_min")
    more = run.case("exit_1.1", "none", "time_per_veh_min")
    responsive = [run.rule(c, n) for c in ("exit_0.9", "exit_1.1") for n in RULES[1:]]
    add(
        "6",
        less[0] >= 2 and more[2] < 0 and not any(counts(d) for d in responsive),
        f"no meter, min per vehicle against the baseline: exit_0.9 {show(less, 2)}, "
        f"exit_1.1 {show(more, 2)}; plan and ALINEA against no meter: "
        f"exit_0.9 {against_none('exit_0.9', RULES[1:])}; "
        f"exit_1.1 {against_none('exit_1.1', RULES[1:])}",
    )

    street = run.rule("s0_high", "alinea", metric="boundary_ramp_max_veh")
    cut = run.rule("s0_high", "alinea")
    add(
        "7",
        street[0] < 20 and cut[0] > -30,
        f"s0_high, ALINEA − no meter: peak street queue {show(street)} veh, "
        f"congestion {show(cut)}",
    )

    halves = {
        c: run.case(c, "alinea", CONGESTION)
        for c in ("alinea_fixed_queue_target", "alinea_no_occupancy_trigger")
    }
    add(
        "8",
        not any(counts(d) for d in halves.values()),
        "ALINEA against the baseline's ALINEA: "
        + ", ".join(f"{c} {show(d)}" for c, d in halves.items()),
    )

    cut = run.rule("alinea_no_queue_rule", "alinea")
    street = run.rule("alinea_no_queue_rule", "alinea", metric="boundary_ramp_max_veh")
    add(
        "9",
        cut[0] < -100 and street[0] > 100,
        f"alinea_no_queue_rule, ALINEA − no meter: congestion {show(cut)}, "
        f"peak street queue {show(street)} veh",
    )

    same, notes = True, []
    for case, (folder, there) in REPEATS.items():
        folders = sorted((root / folder).glob("*/evaluation.csv"))
        if not folders:
            same = False
            notes.append(f"{case}: no recorded run under {folder}")
            continue
        old = pd.read_csv(folders[-1])
        keys = ["controller", "seed"]
        old = old[(old["case"] == there) & (old["controller"] != "alinea")]
        new = rows[(rows["case"] == case) & (rows["controller"] != "alinea")]
        both = new.merge(old, on=keys, suffixes=("", "_old"))
        shared = [
            c for c in old.columns if c in new.columns and c not in (*keys, "case")
        ]
        unequal = [c for c in shared if not _equal(both[c], both[c + "_old"])]
        same &= len(both) == len(old) and not unequal
        notes.append(
            f"{case}: {len(both)} runs compared, columns that differ: {unequal or 'none'}"
        )
    add("10", same, "; ".join(notes))

    broken, checked = [], 0
    for case in run.cases:
        for name in RULES:
            d = run.rule(case, name)
            if not (counts(d) and d[0] < 0):
                continue
            checked += 1
            ramp = run.rule(case, name, metric="time_per_ramp_veh_min")
            main = run.rule(case, name, metric="time_per_mainline_veh_min")
            total = run.rule(case, name, metric="time_per_veh_min")
            if not (ramp[1] > 0 and main[2] < 0 and not total[2] < 0):
                broken.append(
                    f"{case}/{name}: ramp {show(ramp, 2)}, freeway {show(main, 2)}, "
                    f"all {show(total, 2)}"
                )
    add(
        "11",
        not broken,
        f"{checked} counted reductions; exceptions: {'; '.join(broken) or 'none'}",
    )

    a = run.case("a_low", "none", "time_per_veh_min", against="a_high")
    gap = run.case("T_high", "none", "time_per_veh_min", against="T_low")
    tuning = {
        c: run.case(c, "alinea", CONGESTION)
        for c in (
            "alinea_gain_half",
            "alinea_gain_double",
            "alinea_target_low",
            "alinea_target_high",
        )
    }
    fault = run.values("detector_fault", "alinea", "fallback_count")
    add(
        "12",
        a[0] > 1
        and a[1] > 0
        and gap[0] > 1
        and gap[1] > 0
        and not any(counts(d) for d in tuning.values())
        and (fault > 0).all(),
        f"no meter, min per vehicle: a_low − a_high {show(a, 2)}, T_high − T_low "
        f"{show(gap, 2)}; ALINEA against the baseline's ALINEA: "
        + ", ".join(f"{c} {show(d)}" for c, d in tuning.items())
        + f"; fallback decisions per ALINEA run in detector_fault: {int(fault.min())} "
        f"to {int(fault.max())}",
    )
    return out


def main(argv: list[str] | None = None) -> None:
    folder = Path((argv or sys.argv[1:])[0])
    run = Run(folder)
    study = yaml.safe_load((folder / "config.yaml").read_text())["study"]
    print(f"Run {folder} ({len(run.rows)} runs, seeds {study['seeds']}), simulated.\n")
    print(
        "Rule minus no meter, minutes of persistent congestion, mean [95 % interval];"
    )
    print("bold counts.\n")
    print(effects(run))
    if "exit_0.9" not in run.cases:  # the replication: its predictions are read by hand
        return
    print("\n| # | Outcome | Evidence |\n| --- | --- | --- |")
    for number, supported, evidence in predictions(run):
        print(
            f"| {number} | {'Supported' if supported else '**Contradicted**'} | {evidence} |"
        )


if __name__ == "__main__":
    main()
