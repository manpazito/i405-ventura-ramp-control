# The final study: the rule ablation on the revised model (D029)

Status: design and predictions written on 2026-11-29, before any run named here. The
validation ran on 2026-11-29 and passed. The study ran on the night of 2026-11-29 and
the replication after it; results are below each set of predictions.

The tables of the three runs (one row per run, the paired differences, the scored
predictions, the configuration and the file hashes) are copied to
`docs/final_report/data/ramp_final_study/`; the run folders under `results/` are not in
Git.

## Question

Unchanged from the [rule ablation](rule_ablation.md) (D024): what do the metering rules
in use and ALINEA do at the I-405 southbound on-ramp at Ventura Blvd, and under which
conditions does the answer change? This study repeats that ablation on the model as it
stands after the mid-report's open items, so that the final report rests on one model
and one run.

## What changed in the model

Every case shares the `model` block of `configs/i405_final_study.yaml`. The site file
`configs/i405.yaml` keeps the settings of D024 as its defaults, so the recorded studies
and the live demonstration reproduce (checked on 2026-11-29: 24 runs with the default
settings, seeds 1 and 2 of the baseline, `demand_0.9` and `free_exit`, repeat in every
column the recorded runs of the yield check's old-rule cases, which repeat the rule
ablation's).

| Setting | D024 | Final study | Source |
| --- | --- | --- | --- |
| Yield rule | a yielding driver follows the merging vehicle only | it brakes for the merging vehicle or its own leader, whichever needs more | mid-report plan; D028, [record](yield_revision.md) |
| Meter release | one vehicle per green, lanes in turn | two per green, the lane whose vehicle arrived first | the sign at the meter, read by the author; D025, [record](release_check.md) |
| ALINEA's queue target | 20 vehicles (80 % of the whole storage) | 80 % of the vehicles that fit between the queue loop and the stop line at the model's standstill spacing: 18.7 at the baseline | mid-report plan; the rule ablation showed that the fixed target fails when fewer vehicles fit (`s0_high`) |
| ALINEA's second queue trigger | none | while the queue loop is covered for half of an interval the rate steps up by 2 vehicles a minute per metered lane, as in the Caltrans plan's override | mid-report plan |

The two changes to ALINEA's queue rule have no source beyond the mid-report's plan and
the Caltrans override they copy; both are assumptions about a rule this ramp does not
run.

New measures: time in the system per ramp vehicle and per freeway vehicle (the
mid-report's "delay by origin"), next to time per vehicle and the peak queue on Ventura
Blvd, which the reports already carried.

New variant setting: `exit_factor` multiplies the allowance of the downstream exit in
the intervals where it restricts (the mid-report's bound on the imposed exit).

## Step 1: the validation, repeated for this model

`configs/i405_validation_final.yaml`: step 2 of the calibration exactly as in
[calibration.md](calibration.md) (six observed weekdays, `a` in 1.5, 2.0 and 2.5 m/s²,
seeds 1 to 5, the Caltrans rule, 90 runs), with the revised yield rule and the posted
release together. The yield rule alone was validated in D028; the release never was.
ALINEA's queue rule plays no part in these runs. Selection rule and criteria as in D023:
the `a` with the smallest mean absolute error in ramp vehicles served on 10, 11 and
12 October, scored on 3, 14 and 25 October against FHWA's example criteria (merge-lane
vehicles, ramp vehicles and congested minutes each within 15 %, GEH below 5 for both
flows).

**Decision rule.** The final study runs on this model only if the selected `a` meets
every held-out criterion. If a different `a` is selected, the study's `model` block
takes that value before the run. If no value passes, the release goes back to a case
(`release_two_first_come`) and the study runs on the model of D028.

### Predictions, written before the run

- V1. No run records a non-positive gap.
- V2. `a` = 2.5 is selected again and meets every held-out criterion.
- V3. The fit hardly moves: the mean absolute error in ramp vehicles served on the
  calibration days stays between 2.1 % and 4.1 % (3.1 % with the revised yield rule
  alone). Reason: the release keeps the commanded rate, and in the release check the
  Caltrans plan's effect moved by 0.2 minutes.

### Results

Run `results/validation-final/20261130T043607_013663Z` (not in Git), 90 runs, every
vehicle accounted for, scored with `scripts/validation_table.py`. Simulated mean of five
seeds against PeMS, in per cent (merge-lane vehicles / ramp vehicles / congested
minutes), for `a` = 2.5; the last two columns repeat the earlier validations.

| Day | Split | Final model | Revised yield rule alone (D028) | D023 |
| --- | --- | --- | --- | --- |
| 10 Oct | calibration | +0.5 / 0.0 / −5.2 | +0.5 / 0.0 / −6.5 | +0.5 / 0.0 / −4.1 |
| 11 Oct | calibration | −2.6 / −5.5 / −9.7 | −2.6 / −5.5 / −10.0 | −2.7 / −5.6 / −9.1 |
| 12 Oct | calibration | −2.1 / −3.8 / −9.3 | −2.2 / −3.9 / −8.3 | −2.2 / −3.8 / −9.6 |
| 3 Oct | held out | −2.9 / −4.7 / −9.4 | −3.0 / −4.9 / −9.5 | −2.9 / −4.6 / −10.3 |
| 14 Oct | held out | −1.6 / −1.0 / −2.7 | −1.6 / −1.0 / −3.7 | −1.6 / −1.0 / −3.2 |
| 25 Oct | held out | −2.7 / −5.1 / −11.8 | −2.7 / −5.1 / −12.6 | −2.7 / −5.1 / −10.2 |

Mean absolute error in ramp vehicles served on the calibration days: 23.0 % (`a` = 1.5),
8.5 % (2.0), 3.1 % (2.5).

- V1. **Supported.** No run records a non-positive gap; the smallest gap is 1.04 m.
- V2. **Supported.** `a` = 2.5 is selected again. On the held-out days merge-lane
  vehicles are within 2.9 % (GEH 0.6 to 1.1), ramp vehicles within 5.1 % (GEH 0.2 to
  1.3) and congested minutes within 11.8 %: every criterion is met.
- V3. **Supported.** 3.1 %, the value with the revised yield rule alone.

**Decision.** The final study runs on this model with `a` = 2.5, the value already in
the site file. The model still passes slightly fewer vehicles than observed on five of
the six days, as in D023 and D028; neither revision is the cause.

## Step 2: the study

`configs/i405_final_study.yaml`, run with `scripts/run_final_study.sh` or

```bash
uv run arm-study --config configs/i405_final_study.yaml --output results/final-study
```

41 cases, four rules (no meter, fixed rate, Caltrans plan, ALINEA), seeds 1 to 10,
1,640 runs, about 2.5 to 3 hours on this machine (the crash test took 5.7 s per run on 12 cores). The 35 cases of D024 are kept, with
one redefined: `alinea_no_queue_rule` now removes both queue rules. Six are new:

| Case | Change |
| --- | --- |
| `exit_0.9`, `exit_1.1` | the exit's allowance 10 % below and above the observed flow |
| `alinea_fixed_queue_target` | ALINEA's target back to 20 vehicles |
| `alinea_no_occupancy_trigger` | ALINEA's count rule alone |
| `yield_nearest` | the yield rule of D023 |
| `release_one_alternate` | the release of D024 |

Scoring: `scripts/final_study_table.py <run folder>` prints the evidence for each
prediction and a verdict that applies the list under "What would contradict them" and
nothing else. It was written and tested on made-up numbers before the run; the run
script saves its output as `predictions.md` in the run folder.

Measures and decision rule as in D024: a paired difference over the ten seeds counts
when its 95 % t interval excludes zero and its mean reaches 5 minutes of persistent
congestion at the mainline station. Time per vehicle (total, ramp, freeway) and the peak
queue on Ventura Blvd are read next to it; for those an interval that excludes zero is
reported without a threshold.

### Before the run: what the course formulas give

`uv run arm-study --config configs/i405_final_study.yaml --analytic` (no simulation;
static capacity 1,980 veh/h, deterministic queue against the exit's allowance):

| Case | Vehicles unserved at 10:00 (D/D/1) | Capping strategy holds for |
| --- | --- | --- |
| `baseline` | 0 | 7.2 min |
| `exit_0.9` | 517 | 15.5 min, storage full at 06:13 |
| `exit_1.1` | 0 | 7.2 min |
| `demand_1.1` (for scale) | 537 | 10.0 min, storage full at 05:49 |

By these formulas an exit that takes 10 % less is as severe as 10 % more demand, and one
that takes 10 % more changes nothing, because the observed day asks for exactly what the
exit took.

### What was known when the predictions were written

The rule ablation (D024); the release check (D025: three cases, the posted release with
the old yield rule); the yield check (D028: three cases, the revised yield rule with the
old release); and, from the reproduction check of 2026-11-29, time per ramp and per
freeway vehicle for seeds 1 and 2 of three cases of the **old** model. No run with the
combined model or with the new queue rule had been made. A crash test of the study and
replication files (seeds 98 and 99, outside both) was run after the predictions were
written (376 runs: every vehicle accounted for, no non-positive gap); only its run
count, conservation and gap columns and the count of override decisions were read.

### Predictions

1. **Integrity.** Every run accounts for every vehicle, and no step has a non-positive
   gap.
2. **At the observed demand the responsive rules change nothing.** Neither the Caltrans
   plan nor ALINEA differs from no meter by a counted amount at the baseline, and they
   do not differ from each other. Reason: this held in D024 and in both model checks.
3. **The fixed rate's lead at the observed demand is gone.** At the baseline the fixed
   rate does not differ from no meter by a counted amount. Reason: the posted release
   removed it in the release check. This is the weakest of the predictions: the revised
   yield rule alone made the same difference count (−10.4).
4. **ALINEA still helps with 10 % less demand, by no more than before.** In `demand_0.9`
   ALINEA's reduction against no meter counts and its mean lies between −5 and −13.2
   minutes (D024's value), and ALINEA has less congestion than the plan by a counted
   amount. Reason: the result survived both checks; a lower queue target and a second
   trigger can only make ALINEA give way sooner.
5. **With a free exit only the fixed rate helps.** In `free_exit` the fixed rate's
   reduction counts and is at least 15 minutes; ALINEA's does not count. Reason: the
   yield check (−5.5 [−13.8, +2.8]), and the second trigger moves ALINEA toward the plan,
   whose effect never counted there.
6. **The exit's allowance matters more than the rule.** Without a meter, `exit_0.9` has
   at least 2 minutes more time per vehicle than the baseline, and `exit_1.1` has less
   time per vehicle than the baseline with an interval that excludes zero. In neither
   case does a responsive rule differ from no meter by a counted amount. Reason: the
   table above for `exit_0.9`; for `exit_1.1` the simulated merge passes less than the
   static capacity (1,440 veh/h with both approaches queued), so the model, unlike the
   formulas, has a queue that a larger allowance can drain.
7. **The queue rule now works where it failed.** In `s0_high` ALINEA holds fewer than
   20 more vehicles on Ventura Blvd than no meter at the peak, and cuts congestion by
   less than 30 minutes (D024: 71 more vehicles and 134 minutes, "as if it had no queue
   rule"). Reason: the target follows what the loops count (16.4 vehicles at that
   spacing, of 20.4 that fit) and the covered loop is a second trigger.
8. **Each half of the new queue rule matters little at the baseline.** ALINEA in
   `alinea_fixed_queue_target` and in `alinea_no_occupancy_trigger` does not differ
   from ALINEA at the baseline by a counted amount. Reason: at the baseline 23.4
   vehicles fit, so both the target of 20 and that of 18.7 are reached, and the count
   rule already hands the ramp back.
9. **Without any queue rule ALINEA removes most of the congestion and pays for it on
   the street**, as in D024: in `alinea_no_queue_rule` its reduction against no meter is
   more than 100 minutes and its peak street queue more than 100 vehicles higher.
10. **Taking a model revision back repeats the model checks.** For no meter, the fixed
    rate and the plan (which the new queue rule does not touch), `release_one_alternate`
    repeats the revised-yield rows of the [yield check](yield_revision.md) exactly, and
    `yield_nearest` repeats the two-per-green rows of the
    [release check](release_check.md) exactly. This is a check of the implementation,
    not of the site.
11. **A meter moves the wait from freeway vehicles to ramp vehicles.** In every case
    where a rule's reduction of congestion counts, that rule's time per ramp vehicle is
    higher than without a meter and its time per freeway vehicle is lower, each with an
    interval that excludes zero, and its time per vehicle overall is not lower. Reason:
    finding 2 of D024, which the split by origin now tests directly.
12. **The conclusions of D024 that do not depend on the meter repeat.** Without a
    meter, time per vehicle rises from `a_high` to `a_low` by more than 1 minute and
    from `T_low` to `T_high` by more than 1 minute, each with an interval that excludes
    zero; ALINEA is insensitive to its gain and set value (no counted difference from
    the baseline's ALINEA in the four cases); with its detector missing every ALINEA run
    records fallback decisions.

### What would contradict them

1. A run with unaccounted vehicles or a non-positive gap.
2. A counted difference between the plan or ALINEA and no meter, or between the two, at
   the baseline.
3. A counted difference between the fixed rate and no meter at the baseline.
4. No counted reduction for ALINEA in `demand_0.9`, a mean outside −5 to −13.2, or no
   counted lead over the plan.
5. A fixed-rate reduction in `free_exit` that does not count or is under 15 minutes, or
   a counted reduction for ALINEA there.
6. A rise under 2 minutes per vehicle in `exit_0.9`; an interval including zero or a
   rise in `exit_1.1`; a counted difference between a responsive rule and no meter in
   either.
7. Twenty or more extra vehicles on the street, or 30 or more minutes cut, for ALINEA
   in `s0_high`.
8. A counted difference from the baseline's ALINEA in either case.
9. A reduction of 100 minutes or less, or 100 or fewer extra vehicles.
10. Any value that differs from the recorded check in the columns both runs have.
11. A case with a counted reduction in which the rule's time per ramp vehicle is not
    higher, its time per freeway vehicle is not lower, or its overall time per vehicle
    is lower (interval excluding zero).
12. Either rise at 1 minute or less or with an interval including zero; a counted
    difference in one of the four ALINEA cases; an ALINEA run without fallback decisions
    in `detector_fault`.

### Results (run of 2026-11-29 to 30)

Run `results/final-study/20261130T052310_518187Z` (not in Git), 1,640 runs in 2 h 35 min
on 12 processes; the code is the working tree on top of commit `408405f`, committed
unchanged afterwards as `82368ad`, with the SHA-256 of every source file in the run's
`run.json`. Scored by
`scripts/final_study_table.py`; its output is `predictions.md` in the run folder and the
two tables below are copied from it. Simulated, on a model calibrated in part, for one
observed day. Differences are means of ten paired seeds with 95 % t intervals; bold
counts.

Rule minus no meter, minutes of persistent congestion (cases in which only one rule's
own setting changes are left out where the row repeats the baseline):

| Case | Fixed rate | Caltrans plan | ALINEA |
| --- | --- | --- | --- |
| `baseline` | +0.6 [−2.2, +3.4] | +1.4 [−3.3, +6.2] | −0.2 [−4.5, +4.0] |
| `demand_0.9` | −1.9 [−8.6, +4.7] | −2.4 [−6.9, +2.1] | **−7.9 [−14.8, −1.0]** |
| `demand_1.1` | −2.2 [−4.4, +0.0] | −1.2 [−4.1, +1.6] | −1.9 [−4.4, +0.6] |
| `ramp_0.75` | −1.3 [−3.5, +0.9] | −5.0 [−10.8, +0.8] | −4.9 [−8.6, −1.2] |
| `ramp_1.25` | −4.1 [−11.0, +2.8] | −0.2 [−2.5, +2.0] | +1.1 [−1.3, +3.6] |
| `mainline_0.75` | −3.8 [−10.2, +2.6] | −2.2 [−7.1, +2.7] | **−8.8 [−14.5, −3.1]** |
| `mainline_1.25` | −0.1 [−0.2, +0.1] | −0.1 [−0.2, +0.1] | −0.1 [−0.2, +0.1] |
| `shoulder_lane` | −0.2 [−0.9, +0.5] | −0.4 [−2.1, +1.3] | +1.5 [−0.7, +3.7] |
| `wave_10min` | −2.4 [−5.9, +1.2] | +2.0 [−1.5, +5.5] | −1.1 [−6.4, +4.3] |
| `wave_60min` | −4.7 [−19.8, +10.4] | +5.0 [−4.3, +14.4] | −1.1 [−8.4, +6.1] |
| `free_exit` | **−24.4 [−34.8, −14.1]** | −3.2 [−8.4, +1.9] | −3.6 [−11.3, +4.1] |
| `exit_0.9` | +2.1 [−1.0, +5.3] | +1.1 [−1.7, +4.0] | +1.1 [−2.5, +4.6] |
| `exit_1.1` | **−16.1 [−23.4, −8.7]** | +1.5 [−8.4, +11.4] | **−10.1 [−17.3, −2.9]** |
| `T_low` | −3.4 [−7.0, +0.2] | −1.2 [−9.5, +7.1] | −11.3 [−32.8, +10.2] |
| `T_high` | +0.1 [−0.1, +0.3] | +0.5 [−0.6, +1.6] | +0.5 [−0.6, +1.6] |
| `a_low` | +5.1 [−3.2, +13.4] | +4.7 [−3.2, +12.5] | +3.0 [−4.8, +10.8] |
| `a_high` | −1.1 [−4.0, +1.9] | +0.8 [−2.7, +4.2] | −2.9 [−10.3, +4.6] |
| `b_low` | −0.8 [−3.6, +2.1] | +0.8 [−0.2, +1.9] | +1.2 [−2.7, +5.2] |
| `b_high` | −0.9 [−4.7, +2.8] | −2.5 [−5.2, +0.1] | +0.8 [−3.9, +5.5] |
| `s0_low` | −0.4 [−3.7, +2.9] | −2.1 [−6.9, +2.7] | −9.9 [−32.3, +12.4] |
| `s0_high` | −1.1 [−5.5, +3.4] | −0.3 [−4.3, +3.7] | −0.5 [−4.6, +3.6] |
| `v0_low` | −2.2 [−5.2, +0.8] | −2.7 [−5.3, −0.1] | −2.4 [−6.1, +1.3] |
| `v0_high` | −2.1 [−4.1, −0.2] | −0.2 [−3.1, +2.7] | −0.5 [−2.4, +1.5] |
| `delta_4` | +0.3 [−1.4, +2.1] | +0.3 [−1.7, +2.3] | +0.0 [−2.0, +2.0] |
| `drivers_normal` | −0.8 [−4.5, +3.0] | +2.8 [+0.0, +5.6] | −0.9 [−6.3, +4.4] |
| `drivers_field` | −2.5 [−8.1, +3.2] | −3.9 [−11.0, +3.3] | −4.0 [−9.6, +1.6] |
| `detector_fault` | | | −0.2 [−4.5, +4.0] |
| `alinea_gain_half`, `_gain_double` | | | +0.8 [−4.1, +5.6], −0.1 [−4.7, +4.5] |
| `alinea_target_low`, `_target_high` | | | −0.6 [−4.7, +3.5], −0.3 [−4.5, +3.9] |
| `alinea_no_queue_rule` | | | **−169.9 [−177.4, −162.4]** |
| `alinea_fixed_queue_target` | | | −0.2 [−4.5, +4.0] |
| `alinea_no_occupancy_trigger` | | | −0.5 [−4.5, +3.6] |
| `caltrans_early`, `_late`, `_no_override` | | −0.8 [−4.8, +3.2], +1.8 [−2.8, +6.3], −3.0 [−7.5, +1.5] | |
| `fixed_6_per_min`, `fixed_12_per_min` | **−137.4 [−151.0, −123.9]**, +0.9 [−2.0, +3.9] | | |
| `yield_nearest` | +2.2 [−0.3, +4.7] | +3.0 [−1.9, +7.9] | +3.0 [−0.3, +6.4] |
| `release_one_alternate` | **−10.4 [−17.5, −3.3]** | +0.5 [−4.9, +5.9] | −0.5 [−4.5, +3.5] |

Cell means (none / fixed / Caltrans plan / ALINEA):

| Case | Congested minutes | Time per vehicle, min | Per ramp vehicle | Per freeway vehicle | Peak queue on Ventura Blvd, veh |
| --- | --- | --- | --- | --- | --- |
| `baseline` | 212.7 / 213.3 / 214.2 / 212.5 | 7.03 / 6.82 / 6.90 / 6.74 | 12.02 / 11.87 / 11.92 / 11.86 | 2.14 / 1.87 / 1.99 / 1.75 | 154 / 149 / 151 / 145 |
| `demand_0.9` | 46.1 / 44.2 / 43.7 / 38.2 | 0.96 / 1.05 / 0.98 / 1.04 | 1.25 / 1.41 / 1.30 / 1.43 | 0.68 / 0.69 / 0.66 / 0.65 | 7 / 7 / 9 / 7 |
| `demand_1.1` | 213.6 / 211.4 / 212.3 / 211.7 | 17.66 / 17.55 / 17.53 / 17.49 | 32.40 / 32.37 / 32.38 / 32.38 | 3.38 / 3.20 / 3.14 / 3.08 | 689 / 685 / 685 / 684 |
| `mainline_0.75` | 27.3 / 23.5 / 25.1 / 18.5 | 0.87 / 1.07 / 0.88 / 1.02 | 1.10 / 1.47 / 1.11 / 1.36 | 0.58 / 0.56 / 0.57 / 0.56 | 3 / 13 / 3 / 4 |
| `free_exit` | 93.6 / 69.2 / 90.4 / 90.0 | 2.54 / 2.70 / 2.50 / 2.66 | 3.72 / 4.27 / 3.89 / 4.01 | 1.39 / 1.16 / 1.16 / 1.34 | 110 / 118 / 111 / 113 |
| `exit_0.9` | 217.3 / 219.4 / 218.4 / 218.3 | 13.67 / 13.93 / 13.72 / 13.76 | 24.74 / 24.77 / 24.72 / 24.77 | 2.86 / 3.33 / 2.96 / 2.99 | 514 / 522 / 515 / 516 |
| `exit_1.1` | 127.3 / 111.2 / 128.8 / 117.2 | 3.13 / 3.15 / 3.16 / 3.12 | 4.72 / 5.00 / 4.87 / 4.95 | 1.57 / 1.34 / 1.49 / 1.34 | 110 / 119 / 115 / 110 |
| `s0_high` | 214.9 / 213.9 / 214.6 / 214.4 | 11.07 / 10.52 / 10.53 / 10.80 | 19.50 / 19.02 / 19.04 / 19.34 | 2.83 / 2.20 / 2.21 / 2.46 | 300 / 285 / 284 / 292 |
| `alinea_no_queue_rule` (ALINEA) | 42.8 | 8.66 | 16.27 | 1.22 | 276 |
| `fixed_6_per_min` (fixed) | 75.3 | 11.43 | 21.59 | 1.51 | 478 |

### The predictions

Nine supported, three contradicted in part (4, 6 and 11).

| # | Outcome | Evidence (congested minutes unless stated) |
| --- | --- | --- |
| 1 | **Supported** | 1,640 runs; unaccounted vehicles in none; no step with a non-positive gap (smallest gap 0.31 m) |
| 2 | **Supported** | Baseline: plan +1.4 [−3.3, +6.2], ALINEA −0.2 [−4.5, +4.0], ALINEA − plan −1.7 [−4.7, +1.3] |
| 3 | **Supported** | Baseline: fixed +0.6 [−2.2, +3.4] |
| 4 | **Contradicted in part** | `demand_0.9`: ALINEA −7.9 [−14.8, −1.0] counts and lies in the predicted range; ALINEA − plan −5.5 [−11.8, +0.8] does not count |
| 5 | **Supported** | `free_exit`: fixed −24.4 [−34.8, −14.1], ALINEA −3.6 [−11.3, +4.1] |
| 6 | **Contradicted in part** | No meter, min per vehicle against the baseline: `exit_0.9` +6.64 [+6.20, +7.08], `exit_1.1` −3.90 [−4.39, −3.42], both as predicted. Plan and ALINEA against no meter: `exit_0.9` +1.1 [−1.7, +4.0] and +1.1 [−2.5, +4.6]; `exit_1.1` +1.5 [−8.4, +11.4] and **−10.1 [−17.3, −2.9]**: ALINEA's reduction counts |
| 7 | **Supported** | `s0_high`, ALINEA − no meter: peak street queue −8.1 [−24.1, +7.9] vehicles, congestion −0.5 [−4.6, +3.6] (D024: +71 vehicles, −134 minutes) |
| 8 | **Supported** | ALINEA against the baseline's ALINEA: `alinea_fixed_queue_target` +0.0 [+0.0, +0.0], `alinea_no_occupancy_trigger` −0.2 [−0.7, +0.3] |
| 9 | **Supported** | `alinea_no_queue_rule`, ALINEA − no meter: −169.9 [−177.4, −162.4]; peak street queue +122.2 [+100.3, +144.1] vehicles |
| 10 | **Supported** | `release_one_alternate` and `yield_nearest`, no meter, fixed rate and plan: 30 runs each compared with the recorded checks, no column differs |
| 11 | **Contradicted in part** | Eight counted reductions. Time per ramp vehicle is higher in seven and time per freeway vehicle lower in four, by intervals that exclude zero; time per vehicle overall is lower in none. Detail below |
| 12 | **Supported** | No meter, min per vehicle: `a_low` − `a_high` +7.52 [+6.38, +8.66], `T_high` − `T_low` +10.54 [+10.01, +11.07]. ALINEA against the baseline's ALINEA: gain halved +1.0 [−1.3, +3.3], doubled +0.1 [−0.3, +0.6], set value −20 % −0.3 [−1.6, +0.9], +20 % −0.1 [−0.2, +0.1]. 118 fallback decisions in every ALINEA run of `detector_fault` |

The eight counted reductions of prediction 11, rule minus no meter, minutes per vehicle:

| Case, rule | Per ramp vehicle | Per freeway vehicle | Per vehicle | Peak street queue, veh |
| --- | --- | --- | --- | --- |
| `demand_0.9`, ALINEA | +0.18 [+0.08, +0.28] | −0.03 [−0.06, −0.00] | +0.07 [+0.01, +0.13] | +0.2 [−2.1, +2.5] |
| `mainline_0.75`, ALINEA | +0.26 [+0.21, +0.31] | −0.02 [−0.04, +0.00] | +0.14 [+0.11, +0.18] | +1.4 [+0.4, +2.4] |
| `free_exit`, fixed | +0.55 [+0.37, +0.73] | −0.23 [−0.49, +0.04] | +0.16 [+0.03, +0.28] | +8.6 [+3.9, +13.3] |
| `exit_1.1`, fixed | +0.29 [+0.18, +0.39] | −0.23 [−0.50, +0.04] | +0.03 [−0.08, +0.13] | +9.1 [+4.2, +14.0] |
| `exit_1.1`, ALINEA | +0.23 [+0.08, +0.38] | −0.24 [−0.51, +0.03] | −0.01 [−0.14, +0.13] | +0.1 [−2.8, +3.0] |
| `alinea_no_queue_rule`, ALINEA | +4.25 [+3.44, +5.05] | −0.92 [−1.29, −0.55] | +1.63 [+1.12, +2.14] | +122.2 [+100.3, +144.1] |
| `fixed_6_per_min`, fixed | +9.57 [+8.32, +10.81] | −0.63 [−1.04, −0.23] | +4.40 [+3.81, +4.99] | +324.1 [+286.8, +361.4] |
| `release_one_alternate`, fixed | −0.18 [−0.49, +0.14] | −0.43 [−0.80, −0.05] | −0.30 [−0.64, +0.03] | +4.4 [−8.5, +17.3] |

### What the run shows

Candidates, on one observed day and a model calibrated in part.

1. **At the observed demand no rule changes the outcome, on the revised model as on the
   old one.** Against no meter the three rules are within 1.4 congested minutes and
   0.3 min per vehicle, each with an interval that includes zero, and no rule differs
   from another. The ramp decides the rate: the plan's override is logged in 439 of the
   600 intervals and ALINEA's in 440, with its count rule in 23 more.
2. **ALINEA's gain below saturation is smaller than in D024 and no longer separates it
   from the plan.** With 10 % less demand: −7.9 [−14.8, −1.0] against −13.2 in D024,
   and ALINEA minus the plan −5.5 [−11.8, +0.8], which does not count. With 25 % less
   through traffic it counts (−8.8 [−14.5, −3.1]) and ALINEA beats the plan (−6.6
   [−10.4, −2.8]) and the fixed rate (−5.0 [−9.6, −0.4]). With 25 % less ramp traffic
   it falls just under the line (−4.9 [−8.6, −1.2]; D024: −6.5). In no case does the
   plan beat ALINEA by a counted amount; the plan itself counts in none of the 26
   conditions.
3. **A little more room at the exit is where a meter helps most; the meter does nothing
   when the exit takes less.** With the allowance 10 % up the fixed rate cuts 16.1
   minutes and ALINEA 10.1, at no cost in time per vehicle (+0.03 and −0.01 min, both
   intervals include zero); with 10 % down no rule differs from no meter and time per
   vehicle doubles (13.7 against 7.0 min). The level of the imposed exit moves the
   unmetered outcome more than any rule: −85.5 [−102.0, −68.9] congested minutes with
   10 % more, and −119.1 with a free exit. ALINEA's effect is not monotone in the exit:
   it counts at +10 % and not with a free exit (−3.6 [−11.3, +4.1]).
4. **The fixed rate's reductions depend on the release.** With the posted release it
   counts with a free exit (−24.4) and with 10 % more exit (−16.1) and nowhere else
   among the conditions that leave its rate alone; in D024 it counted in seven. Taking
   the release back restores its 10-minute reduction at the observed demand (−10.4
   [−17.5, −3.3]), exactly as the yield check recorded.
5. **The queue rule tied to the loops works where the fixed target failed, and at the
   baseline neither half of it matters.** With `s0` = 3 m ALINEA now behaves as the
   other rules do (−0.5 minutes, −8 vehicles on the street against no meter) where D024
   had −134 minutes and +71 vehicles. At the baseline the fixed target of 20 gives the
   same congested minutes in every seed, and the count rule alone gives −0.2
   [−0.7, +0.3]: whichever queue rule is active, it asks for more than the merge lets
   the ramp discharge. With the merge detector silent for an hour and ALINEA on the
   fixed rate, congested minutes are again the same as the baseline's. This reading (the
   meter does not bind while a queue rule is active) is consistent with these three
   cases and was not checked directly. Which half repairs `s0_high` was not separated.
6. **A meter that helps the freeway costs the ramp, and the total does not improve.**
   Prediction 11 asked for more than the data resolve: in the eight counted reductions
   time per ramp vehicle rises in seven, time per freeway vehicle falls by an interval
   that excludes zero in four, and time per vehicle overall falls in none and rises in
   five. The exception on the ramp side is the fixed rate under the old release, where
   nothing differs but freeway time.
7. **Holding harder still buys the freeway and charges the street**, as in D024: ALINEA
   without a queue rule −169.9 minutes, +122 vehicles on Ventura Blvd, +1.63 min per
   vehicle; the fixed rate at 6 vehicles a minute per lane −137.4 minutes, +324
   vehicles, +4.40 min per vehicle.
8. **How people drive still moves the outcome far more than the rule**: time per vehicle
   without a meter moves by 7.5 min between `a_low` and `a_high` and by 10.5 min between
   the two time gaps, against a largest rule effect of 0.3 min at the baseline.
9. **Two cases show one seed in which ALINEA removes about 95 minutes, and the reason
   is the study's main finding.** `T_low` and `s0_low`, seed 10: −94.5 and −98.5 minutes
   against no meter, where the other nine seeds lie between −19.5 and +8.0, which is why
   the intervals are wide (−11.3 [−32.8, +10.2] and −9.9 [−32.3, +12.4]). Checked after
   the run from the recorded table and by rerunning seeds 9 and 10 of both cases with the
   station's congestion and the commands summed per 15 minutes. Seed 10 is the lightest
   of the ten realizations (6,766 arrivals, the second fewest; at the baseline its
   unmetered street queue peaks at 58 vehicles where the others reach 117 to 204). With
   the extra capacity of a shorter time gap or standstill gap, its unmetered day has
   almost no street queue (21 and 4 vehicles at the peak) and the ramp rarely fills, so
   ALINEA's override steps in during 106 and 108 of the 600 intervals instead of 176
   to 448, the commanded rate stays between 700 and 1,050 veh/h after 07:30 instead of
   the 1,800 maximum, and in `T_low` the station is congested for 7.3 minutes per
   quarter hour after 07:00 against 12.8 without a meter. In seed 9 of `T_low` the override
   is active in 427 intervals and ALINEA changes nothing. The second largest effect in
   `T_low` (seed 1, −19.5) is the realization with the second smallest street queue.
   So this is the same mechanism as findings 1 and 2, in one realization that sits just
   under saturation; it is not a numerical fault (every vehicle is accounted for in
   those runs). A mean over ten seeds hides it, and the interval shows it.
10. **The model revisions each move the unmetered day by little.** The old yield rule:
    −2.0 [−4.9, +0.9] congested minutes and −0.17 [−0.57, +0.23] min per vehicle; the
    old release changes nothing without a meter, since there is no green.

### Against the findings of D024

Repeated: no rule changes the observed day; ALINEA helps only below saturation and the
plan never beats it; holding harder trades the freeway for the street; driving behavior
dominates; ALINEA is insensitive to its gain and set value and falls back as designed.
Changed: ALINEA's gain with 10 % less demand is smaller and no longer separates it from
the plan; its gains with 25 % less ramp traffic and with a free exit no longer count;
the fixed rate's lead at the observed demand and most of its counted reductions are gone
with the posted release; ALINEA with `s0` = 3 m no longer acts as if it had no queue
rule. New: the exit's level (cases `exit_0.9`, `exit_1.1`) and the split of time by
origin.

## Step 3: the replication

`configs/i405_replication.yaml`: the baseline, `demand_0.9` and `free_exit` on the
observed day with seeds 11 to 20, and the same three on a second day (Friday 14 October
2022, a held-out day of the calibration); 240 runs, 15 minutes. Four cases were added on
2026-11-30 (400 runs, 25 minutes), as described under the predictions. The mid-report planned
it because each measure carries more than a hundred comparisons of a rule with no meter,
so a counted difference in one case is a candidate. Before this run is read, add to the
file any other case whose result counts in the study.

### Predictions

- R1. With seeds 11 to 20, each of predictions 2, 4 and 5 has the same outcome as with
  seeds 1 to 10 (counts or does not count, same sign).
- R2. On 14 October neither responsive rule differs from no meter by a counted amount at
  the observed demand, and ALINEA's reduction counts with 10 % less demand.

Added on 2026-11-30, after the study and the first replication run (six cases, 240 runs)
were read and before the four cases below were run. The run script started the
replication as soon as the study ended, so the cases that turned out to count in the
study were not in it; they are added here and the whole file is run again (400 runs).

- R3. In `mainline_0.75` ALINEA's reduction against no meter counts with seeds 11 to 20
  and on 14 October. Reason: it counted in D024 (−15.7) and in the study (−8.8).
- R4. In `exit_1.1` the fixed rate's reduction counts with seeds 11 to 20 and on
  14 October, and ALINEA's counts in at least one of the two. Reason: the fixed rate's
  reduction with a free exit counted in every run so far on 11 October; ALINEA's with a
  free exit did not repeat across seeds and days, so its result here is less certain.

### Results (2026-11-30)

Run `results/replication/20261130T081451_743915Z` (not in Git), 400 runs, every vehicle
accounted for, no non-positive gap. Its first six cases repeat the first run
(`20261130T075811_726922Z`, 240 runs) in every column. Rule minus no meter, minutes of
persistent congestion, mean [95 % interval] over seeds 11 to 20; bold counts. The last
column is ALINEA minus the plan.

| Day | Case | Fixed rate | Caltrans plan | ALINEA | ALINEA − plan |
| --- | --- | --- | --- | --- | --- |
| 11 Oct | observed demand | +1.2 [−3.9, +6.3] | −3.0 [−9.8, +3.7] | −7.7 [−23.8, +8.4] | −4.7 [−14.3, +5.0] |
| 11 Oct | `demand_0.9` | −4.8 [−10.0, +0.3] | **−7.1 [−10.1, −4.1]** | **−13.1 [−18.1, −8.1]** | −6.0 [−12.1, +0.1] |
| 11 Oct | `free_exit` | **−11.7 [−17.4, −6.0]** | −4.3 [−11.4, +2.8] | −2.5 [−11.3, +6.2] | +1.8 [−6.1, +9.6] |
| 11 Oct | `mainline_0.75` | −2.1 [−11.1, +6.8] | −0.8 [−4.9, +3.2] | **−8.8 [−16.8, −0.7]** | **−7.9 [−13.3, −2.5]** |
| 11 Oct | `exit_1.1` | **−7.3 [−12.5, −2.2]** | −3.0 [−8.8, +2.7] | **−9.9 [−15.5, −4.4]** | **−6.9 [−11.7, −2.1]** |
| 14 Oct | observed demand | +6.8 [−7.9, +21.5] | −2.6 [−9.1, +3.9] | −10.2 [−22.6, +2.1] | −7.7 [−15.9, +0.6] |
| 14 Oct | `demand_0.9` | −2.8 [−7.0, +1.4] | −5.1 [−10.3, +0.1] | **−13.0 [−17.8, −8.2]** | **−7.9 [−13.3, −2.5]** |
| 14 Oct | `free_exit` | −1.5 [−7.6, +4.6] | −4.3 [−12.8, +4.1] | **−20.2 [−32.1, −8.3]** | **−15.8 [−26.5, −5.2]** |
| 14 Oct | `mainline_0.75` | **−7.7 [−11.6, −3.7]** | **−7.1 [−11.1, −3.1]** | **−11.5 [−16.8, −6.2]** | −4.4 [−9.5, +0.7] |
| 14 Oct | `exit_1.1` | −3.9 [−11.6, +3.9] | −7.7 [−15.3, +0.0] | **−24.7 [−41.6, −7.8]** | **−17.1 [−27.2, −6.9]** |

- R1. **Supported.** With seeds 11 to 20 on 11 October: at the observed demand neither
  responsive rule counts and they do not differ (prediction 2); with 10 % less demand
  ALINEA's reduction counts and its lead over the plan does not (prediction 4, the
  study's outcome); with a free exit the fixed rate's reduction counts and ALINEA's does
  not (prediction 5), though the fixed rate's is 11.7 minutes, under the 15 that
  prediction 5 named.
- R2. **Supported.** On 14 October neither responsive rule counts at the observed demand,
  and ALINEA's reduction with 10 % less demand counts.
- R3. **Supported.** `mainline_0.75`: ALINEA −8.8 [−16.8, −0.7] with the new seeds and
  −11.5 [−16.8, −6.2] on 14 October.
- R4. **Contradicted in part.** `exit_1.1`: ALINEA's reduction counts in both (−9.9 and
  −24.7); the fixed rate's counts with the new seeds (−7.3 [−12.5, −2.2]) and not on
  14 October (−3.9 [−11.6, +3.9]).

**What the replication adds.** Candidates.

1. **ALINEA's three counted reductions of the study repeat in every replication**: 10 %
   less demand (−7.9, −13.1, −13.0), 25 % less through traffic (−8.8, −8.8, −11.5) and
   10 % more exit (−10.1, −9.9, −24.7), on two days and two sets of seeds.
2. **At the observed demand nothing counts on either day or seed set.** ALINEA's means
   are negative in all three (−0.2, −7.7, −10.2) with intervals that include zero; time
   per vehicle does not differ (seeds 11 to 20: −0.20 [−0.77, +0.37] on 11 October,
   −0.13 [−0.54, +0.28] on 14 October).
3. **ALINEA's result with a free exit depends on the day**: it counts on 14 October
   (−20.2) and not on 11 October with either seed set (−3.6, −2.5). It stays fragile.
4. **The fixed rate has no result that repeats everywhere**: with a free exit it counts
   on 11 October (−24.4, −11.7) and not on 14 October (−1.5).
5. **Whether ALINEA beats the plan is not settled**: its lead counts in five of the ten
   rows and never has the opposite sign by a counted amount; with 10 % less demand it
   counts on 14 October and not on 11 October with either seed set. The plan's own
   reduction counts twice (11 October with 10 % less demand, 14 October with 25 % less
   through traffic), which it never did in D024 or in the study.
6. **Time per vehicle is lower in none of ALINEA's counted reductions here either.**
   With less demand or less through traffic it is higher by 0.06 to 0.13 min, with time
   per ramp vehicle up by 0.19 to 0.24 min (intervals exclude zero, both days); with
   10 % more exit nothing differs per vehicle (+0.09 [−0.09, +0.27] and −0.05
   [−0.36, +0.26]).

## Limits

One observed day for the study and two for the replication. The exit is imposed and does
not react to the meter; `exit_0.9` and `exit_1.1` bound its level, not its reaction. The
merge rule itself (ramp vehicles drive to the end of the lane) is uncalibrated: loop data
cannot identify it. The release comes from one site visit and the posted sign, with an
assumed spacing within a pair; this ramp's plan table, rate bounds and queue trigger stay
assumed. ALINEA is not in use at this ramp, and its queue rule here is a design of this
project. One freeway lane is modeled.
