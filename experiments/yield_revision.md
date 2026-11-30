# Yield-rule revision and a repeat of the step-2 calibration and validation (D028)

Status: predictions written on 2026-11-29 before the run; results below them.

## Why

The mid-report (Section "Open, with the plan") found that a freeway vehicle that yields
to a merging ramp vehicle takes that vehicle as its only leader and ignores the leader
in its own lane. Its plan: let the yielding driver take the lower of the two IDM
accelerations, repeat the validation on the six days, and keep the change only if the
held-out criteria are still met. Requested by manpazito on 2026-11-29.

## Change

`lane_change.yield_rule` in the engine (`simulation/micro.py`):

- `nearest` (the rule of D023 and every earlier run, still the default): inside the
  merge zone, a freeway vehicle that yields replaces its own leader with the ramp
  vehicle.
- `min_both` (the revision): the yielding vehicle evaluates IDM against its own leader
  and against the ramp vehicle and applies the lower acceleration. When it yields is
  unchanged (following the ramp vehicle needs a deceleration of at most `b_safe`, or it
  can still stop behind it at `b_safe`, and the ramp vehicle is the nearer of the two).

## Design

Step 2 of the calibration repeated as written in [calibration.md](calibration.md):
`configs/i405_validation_yield.yaml`, the same 18 cases (six observed weekdays, `a` in
1.5, 2.0 and 2.5 m/s²), seeds 1 to 5, the Caltrans rule, with `yield_rule: min_both`.
The same selection rule: the `a` with the smallest mean absolute error in ramp vehicles
served over the three calibration days (10, 11, 12 October), scored on the three
held-out days (3, 14, 25 October) against FHWA's example criteria: each of merge-lane
vehicles, ramp vehicles and congested minutes within 15 %, GEH below 5 for both flows.
Step 1 (`v0`, `T`, `delta` from the fundamental diagram) does not involve the merge and
is not repeated. `b`, `s0` and the congested branch stay uncalibrated: loop data do not
identify them.

**Decision rule.** The revision becomes the site baseline only if the selected `a`
meets every held-out criterion. If it does, the rule ablation (D024, 1,400 runs) is
still on the old rule until it is rerun; that rerun is a separate step.

## Predictions, written before the run

1. No run records a non-positive gap (the revision can only lower a yielder's
   acceleration).
2. The held-out criteria are still met for the selected `a`.
3. From the mid-report timeline: `a` = 2.0 fits ramp vehicles served on the calibration
   days as well as 2.5 did with the old rule (mean absolute error at most 3.2 %).

Added after the validation run and before the rule check below
(`configs/i405_yield_check.yaml`, three pairs of cases as in the release check, 240 runs):

4. ALINEA's reductions with demand ×0.9 and with the free exit still count under the
   revised rule, and at the observed day no rule's effect against no meter changes by
   5 minutes or more.

## Results

### Validation (step 2 repeated)

Run `results/validation-yield/20261130T021207_182346Z` (not in Git), 90 runs, scored with
`scripts/validation_table.py`. Simulated mean of five seeds against PeMS, in per cent
(merge-lane vehicles / ramp vehicles / congested minutes); the last column repeats the
old-rule values of D023.

| Day | Split | `a` = 2.5, revised rule | old rule (D023) |
| --- | --- | --- | --- |
| 10 Oct | calibration | +0.5 / 0.0 / −6.5 | +0.5 / 0.0 / −4.1 |
| 11 Oct | calibration | −2.6 / −5.5 / −10.0 | −2.7 / −5.6 / −9.1 |
| 12 Oct | calibration | −2.2 / −3.9 / −8.3 | −2.2 / −3.8 / −9.6 |
| 3 Oct | held out | −3.0 / −4.9 / −9.5 | −2.9 / −4.6 / −10.3 |
| 14 Oct | held out | −1.6 / −1.0 / −3.7 | −1.6 / −1.0 / −3.2 |
| 25 Oct | held out | −2.7 / −5.1 / −12.6 | −2.7 / −5.1 / −10.2 |

Mean absolute error in ramp vehicles served on the calibration days: 23.1 % (`a` = 1.5),
8.4 % (2.0), 3.1 % (2.5).

1. **Supported.** No run records a non-positive gap; the smallest gap in the 90 runs is
   1.04 m.
2. **Supported.** `a` = 2.5 is selected again, and on the held-out days it meets every
   criterion: merge-lane vehicles within 3.0 % (GEH 0.6 to 1.1), ramp vehicles within
   5.1 % (GEH 0.2 to 1.3), congested minutes within 12.6 %.
3. **Contradicted.** `a` = 2.0 misses ramp vehicles by 8.4 % on the calibration days,
   against 3.2 % for 2.5 with the old rule. The revision does not let `a` come down from
   the top of its range.

**Decision.** The criteria are met, so the revised rule is accepted as the site baseline
(D028). The configuration default stays `nearest` until the rule ablation is rerun with
`min_both`, so that every recorded study and the live demo still reproduce. The fit hardly moves: the yield rule was not the cause of the model passing
slightly fewer vehicles than observed. What remains is the other half of the merge rule
(ramp vehicles drive to the end of the lane and force their way in, and none get in
while the freeway lane flows near capacity), which loop data cannot calibrate.

### Rule check under the revised rule

Run `results/yield-check/20261130T022220_295184Z` (not in Git), 240 runs, every vehicle
accounted for, no non-positive gaps. The old-rule cases repeat the rule ablation's values
exactly. Rule minus no meter, minutes of persistent congestion, mean [95 % interval] over
10 paired seeds:

| Case | Yield rule | Fixed rate | Caltrans plan | ALINEA |
| --- | --- | --- | --- | --- |
| Observed day | old | −6.3 [−14.3, +1.6] | +3.2 [−0.5, +7.0] | +2.5 [−0.7, +5.8] |
| Observed day | revised | −10.4 [−17.5, −3.3] | +0.5 [−4.9, +5.9] | −0.7 [−4.5, +3.1] |
| Demand ×0.9 | old | −4.6 [−11.4, +2.3] | −3.4 [−6.7, −0.1] | −13.2 [−19.1, −7.2] |
| Demand ×0.9 | revised | −2.1 [−8.5, +4.3] | −0.7 [−4.9, +3.5] | −15.7 [−24.2, −7.1] |
| Free exit | old | −30.0 [−43.6, −16.4] | −5.3 [−11.7, +1.2] | −10.2 [−18.7, −1.8] |
| Free exit | revised | −29.4 [−40.7, −18.0] | −1.9 [−9.3, +5.5] | −5.5 [−13.8, +2.8] |

4. **Contradicted in part.** ALINEA's reduction with demand ×0.9 still counts (−15.7),
   and ALINEA still beats the plan there (−15.0 [−22.5, −7.4]). With the free exit its
   reduction no longer counts (−5.5 [−13.8, +2.8]). At the observed day no rule's effect
   moves by 5 minutes or more (fixed 4.1, plan 2.8, ALINEA 3.3), but the fixed rate's
   reduction now counts (−10.4 [−17.5, −3.3]), still with the fixed rate holding more
   vehicles than the responsive rules (ALINEA − fixed +9.7 [3.0, 16.4]).

**What this means for the findings.** Robust to both model checks (this one and the
site release, [release check](release_check.md)): at the observed demand the responsive
rules do not differ from no meter; ALINEA cuts congestion with 10 % less demand and is
better than the Caltrans plan there. Fragile: whether the fixed rate differs from no
meter at the observed day (it counts with the revised rule, vanishes with the site
release) and whether ALINEA's gain with a free exit counts. A rerun of the full rule
ablation with the revised rule (about 2 hours) would settle the remaining cases.
