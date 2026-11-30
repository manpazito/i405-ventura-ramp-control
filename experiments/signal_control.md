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
