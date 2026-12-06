# Signal pathway: actuated control against a Webster fixed-time plan (D026)

Status: predictions written 2026-11-29 before the study run; results below them.

## Question

On an isolated two-phase intersection, does a detector-based actuated controller
reduce delay relative to a justified fixed-time plan when demand changes, and what
happens when demand exceeds capacity or a detector fails? CEE 281 part: which actuated
settings (passage time, maximum green, gap reduction) carry the result.

## Set-up

`configs/intersection.yaml`; `uv run arm-signal` (study), `uv run arm-signal --analytic`
(formulas only). Model and sources: [signal control](../docs/mathematical_model/signal_control.md).
Four single-lane through approaches (E, W, N, S), two phases (EW = NEMA 2+6, NS = 4+8),
stop-bar presence detectors of 18 m, IDM vehicles, one hour, seeds 1 to 10. A seed gives
every controller the same arrivals.

Controllers: `fixed` (Webster's plan for the balanced design demand, 40 s cycle,
14.5 s greens), `fixed_tod` (a Webster plan for each demand period, switched at the
first green of the period: knows the schedule), `actuated` (min green 8 s, passage
time 2.0 s, max green 40 s), `volume_density` (gap from 3.0 s to 1.0 s after 10 s over
20 s), and four one-change ablations of `actuated`: passage time 1.0 s and 3.0 s, max
green 25 s and 60 s.

Scenarios: `nominal` (500 veh/h per approach), `shift` (balanced 20 min, then E/W 700
and N/S 300), `heavy` (900 per approach; above the capacity of every plan with a
cycle of 150 s or less), `fault_missing` (E detector records missing from 10 to 50
min: detected, E/W on maximum recall), `fault_dead` (E detector reports valid zeros
over the same window: not detected).

Decision rule: a paired difference over the 10 seeds counts when its 95 % t interval
excludes zero and its mean reaches 1 s of delay per arriving vehicle.

## Before the run

Model checks: the queue discharges at 1,909 veh/h (headway 1.89 s) against the
lecture's 1,900 base; start-up lost time 0.67 s (IDM has no reaction delay, HCM
default 2 s); yellow 3.5 s and all-red 2.0 s. HCM delay of the fixed plans
(`--analytic`): nominal 14.5 s/veh (LOS B, X = 0.66); shift after 20 min 28.8 s
(X = 0.93 on E/W) against 13.2 s for the time-of-day plan; heavy 371 s (X = 1.19)
against 98 s with the 150 s plan (X = 1.00).

Disclosure: predictions 1 to 5 were written after one smoke run (seed 1) of the four
main controllers on the five scenarios, used to check that the code ran; predictions
6 to 8 (the ablation and volume-density) were written without any run of those
settings.

1. Nominal: actuated does not beat the fixed plan by the decision rule. Webster's plan
   is close to optimal for balanced, stationary demand.
2. Shift: actuated and volume-density reduce delay against the fixed plan by more than
   5 s/veh, and come within 2 s/veh of the time-of-day plan.
3. Heavy: every controller ends with a residual queue and vehicles held at the
   boundary. The time-of-day plan (150 s cycle) has less delay than actuated (max
   green 40 s, about a 91 s cycle), which has less than the fixed plan.
4. Missing E detector: actuated delay rises against its nominal by at least 1 s/veh;
   the N/S approaches carry most of the rise because E/W runs to max green. The fixed
   plan is unaffected (identical to nominal).
5. Dead E detector: the E approach's delay rises against nominal under actuated control;
   no fallback is logged, because nothing diagnoses valid-looking zeros.
6. Passage time: 1.0 s lowers nominal delay against 2.0 s by the decision rule; 3.0 s
   raises it. In heavy, passage time makes no difference by the rule (queues keep the
   zone covered, so phases max out).
7. Max green: in heavy, 60 s has less delay than 40 s and 25 s has more, both by the
   rule. At nominal neither differs from 40 s by the rule (few max-outs).
8. Volume-density does not differ from actuated by the rule at nominal or shift.

## Results

Run `20261130T012104_127388Z` (400 runs: 5 scenarios × 8 controllers × 10 seeds;
`results/signal/`, not versioned). The code was uncommitted at run time on top of
`408405f` (`run.json` predates the `-dirty` marker). After the run, the `report:`
section of the run folder's `config.yaml` was extended (the decision threshold and the
second reference), and the tables were redone with `--replot`. The simulated sections
are unchanged, so the folder's config hash differs from `run.json`.

**Checks.** Conservation held in every step of every run. Across all 400 runs there
were zero steps with conflicting greens, zero steps with both phases in the box, zero
red runs and zero non-positive gaps; the smallest gap was 2.0 m (`s0`).

**Analytical comparison (fixed plans, stationary demand).** Simulated against HCM
d1 + d2: nominal 16.6 against 14.5 s/veh (+14 %); heavy, fixed plan 371.6 against
370.7; heavy, 150 s plan 99.7 against 98.1. The HCM's oversaturated term matches
closely. At nominal the model has about 2 s more delay, which may come from the
acceleration back to `v0` beyond the box. That attribution is unchecked.

Delay per arriving vehicle (s), mean of 10 seeds:

| Scenario | fixed | fixed_tod | actuated | volume_density | act. gap 1 s | act. gap 3 s | act. max 25 | act. max 60 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nominal | 16.6 | 16.6 | 16.9 | 17.2 | 15.3 | 18.7 | 16.1 | 17.1 |
| shift | 31.7 | 20.0 | 16.1 | 16.4 | 14.6 | 17.4 | 15.8 | 16.5 |
| heavy | 371.6 | 99.7 | 187.2 | 187.8 | 185.1 | 188.5 | 200.1 | 113.2 |
| fault_missing | 16.6 | 16.6 | 20.1 | 19.7 | 19.1 | 20.8 | 17.2 | 23.3 |
| fault_dead | 16.6 | 16.6 | 18.1 | 17.9 | 16.8 | 19.2 | 17.6 | 18.2 |

Paired differences with 95 % intervals are in `differences.csv`; the ones the
predictions need are quoted below.

1. **Supported.** Nominal: actuated − fixed = +0.3 s [−0.2, 0.8]. Actuated runs a
   longer mean cycle (55 s against 40 s) for no gain.
2. **Partly contradicted.** Shift: actuated − fixed = −15.6 s [−20.3, −10.9] and
   volume-density −15.4 s [−20.1, −10.7], as predicted. Actuated did not stay
   "within 2 s" of the time-of-day plan: it beat it by 3.9 s [0.7, 7.0]. The
   time-of-day plan gives N/S only the 8 s minimum green after the shift, and N/S
   delay is 30.9 s against 19.3 s under actuated.
3. **Supported.** Heavy: every controller ends with vehicles held at the boundary
   (fixed 621, actuated 243, time-of-day 61 on average) and residual queues
   (735 / 350 / 157). Time-of-day 99.7 < actuated 187.2 < fixed 371.6.
4. **Supported.** Missing E detector: actuated 20.1 against 16.9 at nominal (same
   arrivals); N/S delay rises from 16.9 to 23.3 s while E/W stays at 16.9 s. The fixed
   plan is identical to nominal. 177 of 310 logged changes carry `max_recall`.
5. **Supported.** Dead E detector: E delay 25.1 s against 16.8 s at nominal under
   actuated; no fallback is logged. W's actuations still bring the phase back, which
   limits the damage.
6. **Partly contradicted.** Against actuated at nominal: passage time 1.0 s −1.6 s
   [−2.1, −1.2] and 3.0 s +1.8 s [1.4, 2.2], as predicted. In heavy, 1.0 s still
   counts (−2.1 s [−4.0, −0.2]), against the prediction; 3.0 s does not (+1.4 s
   [−0.3, 3.0]).
7. **Supported.** Heavy: max green 60 s −73.9 s [−80.7, −67.2], 25 s +13.0 s
   [11.5, 14.5]. Nominal: 25 s −0.8 s and 60 s +0.2 s, neither counts.
8. **Supported.** Volume-density − actuated: nominal +0.3 s [−0.0, 0.6], shift +0.2 s
   [−0.1, 0.6].

## Interpretation and cases where the design needs revision

- Actuated control pays off when demand changes (shift), not at balanced stationary
  demand, where Webster's plan already fits. This is the textbook expectation.
- **Heavy demand: max green is the binding setting.** At 40 s the actuated controller
  maxes out every phase and serves 3,236 veh/h against 3,430 for the 150 s plan. Lost
  time per hour, not responsiveness, decides the result. Revision: raise max green
  with demand (60 s recovers most of the gap), or use time-of-day max greens.
- **Missing detector: max recall is safe but costly** to the other phase (+6.4 s/veh
  on N/S), more so with a longer max green (60 s: 23.3 s/veh). Revision: a shorter
  max green for a phase on recall, or a fallback to the fixed plan per phase.
- **Dead detector: undiagnosed.** A dead loop looks like no traffic. Revision: a
  no-actuation diagnostic (for example, no count for several minutes while the
  phase's other detector is active).
- A 1.0 s passage time is best in every scenario here. With an 18 m stop-bar zone,
  vehicles discharging from the queue keep the zone covered, so a short gap mostly
  ends greens that serve sparse late arrivals. This is specific to presence
  detection at the stop bar without advance detectors.

Limits: [signal control](../docs/mathematical_model/signal_control.md#limits). The
results are comparisons within a synthetic, uncalibrated intersection model.

## Final run and time-step check (2026-12-01, D033)

**Final run.** The study was run again on the committed code (`27e8735`; the working
tree differed only in the slide files), run `20261201T195525_152637Z`, 2.5 min on
12 cores. `evaluation.csv`, `differences.csv`, `analytic.csv` and the seed-1 traces
are identical byte for byte to run `20261130T012104_127388Z`, so every number above
and in the final report is reproduced from committed code. Its `run.json` replaces
the earlier one in `docs/final_report/data/signal_study/`; its config hash matches
`configs/intersection.yaml`.

**Time-step check.** The same 400 runs with `step_s` 0.25 s in place of 0.5 s
(`configs/intersection_step025.yaml`; run `20261201T200602_210713Z`; copied to
`docs/final_report/data/signal_study_step025/`). The discharge check gives 1,909 veh/h
at both steps (start-up lost time 0.67 and 0.59 s). Conservation and every safety
check hold in all runs; the smallest gap is 2.0 m.

Every answer to the question repeats (actuated − fixed, s/veh, 0.5 s → 0.25 s):
nominal +0.3 [−0.2, 0.8] → +0.7 [0.2, 1.2] (below the 1 s threshold, so no difference
by the rule at either step); shift −15.6 [−20.3, −10.9] → −13.4 [−17.8, −9.0]; actuated
against the time-of-day plan after the shift −3.9 [−7.0, −0.7] → −3.0 [−4.5, −1.4];
heavy −184.5 → −190.9, and time-of-day − actuated −87.4 → −80.7; missing detector
+3.5 → +3.5; dead detector +1.5 → +1.7. Every reading of the question is the same.

The agreement with the HCM formula is looser at the smaller step (simulated against
HCM d1 + d2, s/veh; the HCM value moves with the measured saturation flow): nominal
16.4 against 14.4; heavy fixed plan 384.2 against 359.6 (+7 %, against +0.2 % at
0.5 s); heavy 150 s plan 112.5 against 96.7 (+16 %, against +1.6 %). The close match
of the oversaturated cases at 0.5 s is therefore partly fortunate; the cause is
likely the same as below (vehicles that clear on yellow), not checked.

Two ablation values do not repeat:

- **Heavy, maximum green 25 s:** +13.0 [11.5, 14.5] → +115.3 [111.1, 119.4] s/veh
  against actuated; throughput 3,207 → 3,010 veh/h at the same 62 s cycle. Cause,
  traced on seed 1: with identical drivers the saturated discharge repeats exactly
  every cycle, so the first vehicle not across the line at the onset of yellow is in
  the same state every time. At 0.25 s the platoon starts 0.25 s later after the green
  (first crossing 1.25 s against 1.00 s), so at the onset of yellow that vehicle is
  about 14 m from the line instead of 10 m. Measured after the onset step it needs
  4.6 m/s² to stop at 0.5 s and 3.2 m/s² at 0.25 s, against the 3.0 m/s² of the
  stop-or-go rule: at 0.5 s it always proceeds, at 0.25 s it almost always stops
  (225 crossings on yellow in the hour against 4, seed 1, all approaches). One vehicle per
  approach per cycle more or less is about 7 % of capacity, which oversaturation turns
  into about 100 s/veh. The sign is robust; the size is not. This is a property of
  identical drivers at a deterministic threshold, not a coding error.
- **Heavy, passage time 1.0 s:** −2.1 [−4.0, −0.2] → −1.2 [−4.0, 1.7]: it no longer
  counts, which turns prediction 6 from "partly contradicted" to "supported" at the
  smaller step. Neither reading is relied on.

**Calibration.** None was changed. The intersection is synthetic; the only value set
to a target, `T` = 1.0 s for a saturation flow of 1,900 veh/h, gives 1,909 at both
steps, and no field data exist for it.

## Number check and deliberate breaks (2026-12-05, D034)

**Numbers.** Every value typed in the final report for the signal pathway (Tables 2 to 4,
the predictions table, the results text and the time-step paragraph) was recomputed
from `evaluation.csv`, `differences.csv`, `analytic.csv` and `run.json` of
`docs/final_report/data/signal_study/` and `signal_study_step025/`. Four did not match
and were corrected in the report: the fixed plans against HCM in heavy demand are within
2 % (+0.9 and +1.6 s/veh), not within 1 s/veh; the actuated cycle in heavy demand is
92.6 s, written 93 s, not 92; N/S under the time-of-day plan after the shift pays
30.9 s/veh, written 31, not 32 (32.3 is the N approach alone); the nominal values of
prediction 7 are now in the order of its heavy values (60 s, then 25 s). The slides keep
"92 s" for the cycle.

**Deliberate breaks.** The report says ten deliberate breaks of the controller and
scaffold each made a test fail; the breaks of 2026-11-29 were not recorded, so ten
were chosen and listed before running, each applied alone to a copy of the code and run
against `tests/test_signal.py`:

| Break (one line) | Test that failed |
| --- | --- |
| Yellow without the factor 2 (`t_pr + v/a`) | `test_intergreen_kinematic` |
| Webster's cycle without the + 5 | `test_webster_reproduces_lecture_example` |
| HCM `d1` without the square | `test_hcm_delay_and_los` |
| Minimum green not enforced | `test_actuated_gaps_out_after_minimum_green` |
| Max-out disabled | `test_actuated_extends_then_maxes_out` |
| An actuation does not reset the gap timer | `test_actuated_extends_then_maxes_out` |
| A failed detector places no call | `test_missing_detector_places_its_phase_on_recall` |
| All-red skipped | `test_fixed_time_sequence` |
| Red is not an obstacle | `test_safety_and_conservation` |
| Vehicles held at the boundary add no delay | none at first; `test_vehicles_held_at_the_boundary_count_as_delay`, added for it |

Nine of ten failed a test as the code stood. The tenth did not: no test covered the
boundary term of the delay, the part that makes residual queues count. One test was
added (156 tests) and the break now fails it. The study results do not change: no
simulation code was edited.
