# Queue-rule check: the rule as Lecture 05B states it

Status: predictions written on 2026-11-30 before the run; run the same day; all four
supported.

## Why

ALINEA's queue rule in this project follows ALINEA/Q as secondary sources describe it.
Its source (Smaragdis and Papageorgiou 2003) could not be obtained: three searches and
two open repositories on 2026-11-29 and 30 gave no copy, so that formula stays
unverified. The author supplied the course's own source on 2026-11-30, Lecture 05B
("Traffic Control via Flow Optimization", 38 slides), and it was read again for the
queue rule:

- Slide 22, capping strategy: "If the on-ramp queue threatens to spill over to the
  secondary network (number of waiting vehicles n ≥ n_max), discontinue ramp metering."
- Slide 23 (Fig. 21.3): "As long as 0 < n < n_max, the ramp metering is active".
- Slide 25: "In order to prevent follow-up breakdowns and gridlocks in the secondary
  network, ramp metering is generally deactivated in oversaturated situations."
- Slide 26, ALINEA: r(k) = r(k−1) + K_R [ô − o_out(k)], which is the law in
  `control/metering.py` (checked before, D022).

The lecture gives no formula for a queue controller. Its rule is a switch: meter below
n_max, stop metering at n_max. The second trigger of D029 is that switch in a stepped
form (while the queue loop is covered the rate rises by 240 veh/h per 30 s). The count
rule (the rate that returns the estimated queue to a target in one interval) is the
part with no source read by the author.

## Question

Does the final study's answer depend on that unverified count rule? If ALINEA is given
the lecture's rule and nothing else, do the three results that matter repeat?

## Design

`configs/i405_queue_rule_check.yaml`, the model of the final study, seeds 1 to 10, no
meter and ALINEA, six cases, 120 runs. In the three `lecture` cases ALINEA has no count
rule (a target never reached), and a queue loop covered for half of an interval sets the
maximum rate in one step (`step_veh_per_s` equal to the maximum rate): metering is
discontinued while n ≥ n_max, with "n ≥ n_max" read as "the queue has reached the queue
loop". When the loop clears, ALINEA resumes from the applied rate. The cases: the
observed day, 10 % less demand, and `s0` = 3 m, where the fixed target of D024 failed.
Decision rule as in the final study.

## Predictions, written before the run

1. At the observed demand ALINEA with the lecture's rule does not differ from no meter
   by a counted amount, and does not differ from ALINEA with the final study's rule.
2. With 10 % less demand its reduction against no meter counts, and it does not differ
   from the final study's ALINEA by a counted amount.
3. With `s0` = 3 m it does not differ from no meter by a counted amount and holds fewer
   than 20 more vehicles on Ventura Blvd at the peak (the lecture's rule does not depend
   on how many vehicles the loops can count).
4. No run has unaccounted vehicles or a non-positive gap.

Reason for 1 to 3: in the final study each half of the queue rule could be taken away
at the baseline without changing congested minutes, because whichever rule is active
asks for more than the merge lets the ramp discharge.

## Results

Run `results/queue-rule-check/20261130T153716_897756Z` (not in Git; tables copied to
`docs/final_report/data/ramp_final_study/queue_rule_check/`), 120 runs, every vehicle
accounted for, no non-positive gap. The three cases with the final study's rule repeat
that study's values. Means over ten paired seeds with 95 % t intervals; bold counts.

| Case | Queue rule | ALINEA − no meter, congested min | Peak street queue, veh | Min per vehicle | Decisions by the override / the count rule, of 600 |
| --- | --- | --- | --- | --- | --- |
| Observed day | final study | −0.2 [−4.5, +4.0] | −8.5 [−20.8, +3.8] | −0.29 [−0.67, +0.10] | 440 / 23 |
| Observed day | lecture | −0.1 [−4.5, +4.3] | −8.4 [−20.9, +4.1] | −0.29 [−0.68, +0.11] | 440 / 0 |
| Demand ×0.9 | final study | **−7.9 [−14.8, −1.0]** | +0.2 [−2.1, +2.5] | +0.07 [+0.01, +0.13] | 26 / 76 |
| Demand ×0.9 | lecture | **−10.2 [−18.1, −2.2]** | +1.6 [−2.1, +5.3] | +0.08 [+0.01, +0.15] | 30 / 0 |
| `s0` = 3 m | final study | −0.5 [−4.6, +3.6] | −8.1 [−24.1, +7.9] | −0.27 [−0.80, +0.26] | 447 / 23 |
| `s0` = 3 m | lecture | −0.4 [−4.5, +3.7] | −8.4 [−24.3, +7.5] | −0.28 [−0.81, +0.25] | 447 / 0 |

ALINEA with the lecture's rule minus ALINEA with the final study's rule, congested
minutes: observed day +0.1 [−0.2, +0.5]; demand ×0.9 −2.2 [−5.2, +0.7]; `s0` = 3 m +0.1
[−0.1, +0.3].

1. **Supported.** Observed day: −0.1 [−4.5, +4.3] against no meter, +0.1 [−0.2, +0.5]
   against the final study's ALINEA.
2. **Supported.** Demand ×0.9: −10.2 [−18.1, −2.2] against no meter counts; −2.2
   [−5.2, +0.7] against the final study's ALINEA does not.
3. **Supported.** `s0` = 3 m: −0.4 [−4.5, +3.7] against no meter and −8.4 [−24.3, +7.5]
   vehicles on the street.
4. **Supported.**

## What this settles and what it does not

The three results the final report rests on (nothing at the observed demand, a gain
with 10 % less demand, no failure at `s0` = 3 m) are the same when ALINEA uses only the
queue rule the course lecture states. They do not depend on the count rule whose source
is unread. With 10 % less demand the count rule is the more active part of the final
study's rule (76 decisions against 26) and removing it leaves the reduction at least as
large.

Not settled: whether the count rule here is the formula of Smaragdis and Papageorgiou
(2003). That paper is still unread, so the project should describe its queue rule as
"the lecture's spillover rule, with a count rule after secondary descriptions of
ALINEA/Q", not as ALINEA/Q verified against its source. Three cases and one observed
day; "n ≥ n_max" is read as a covered queue loop, which is this project's reading of the
lecture's sentence.
