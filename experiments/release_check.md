# Release check: two vehicles per green, first come first served

## Question

The author reported on 2026-11-29 how the meter at this ramp releases vehicles: two
vehicles per green per lane, and the green goes to the lane whose vehicle got to the
stop line first. Source: the author read the sign posted at the meter and drove through
it (an on-site observation, not a Caltrans document). The model released one
vehicle per green and alternated lanes (D024). Do the rule comparisons of the rule
ablation hold when the meter releases the way it was reported?

## Design

`configs/i405_release.yaml`, run with
`uv run arm-study --config configs/i405_release.yaml --output results/release-check`.
Three pairs of cases (the observed day, demand ×0.9 and the free exit), and in each pair
the second case uses the reported release (`micro.meter.vehicles_per_green: 2`,
`micro.meter.lane_order: first_come`). Four rules, seeds 1 to 10, 240 runs. Both
releases keep the commanded rate in veh/h: after a green of two vehicles the next green
waits two headways. A follower is released with its leader if it is within two
release windows (24 m) of the line, which is an assumption. Without a meter there is no
green, so the no-meter runs of a pair are the same. Rule effects (rule minus no meter,
paired by seed) are compared between the members of each pair.

## Predictions, written before the run

1. No rule's effect on minutes of persistent congestion changes by more than 5 minutes
   between the two releases at the observed day, because the queue rule and the
   override set the rate most of the morning and the rate is unchanged.
2. ALINEA's reduction with demand ×0.9 and with the free exit still counts (interval
   excludes zero and mean of at least 5 minutes).
3. Pairs of vehicles disturb the merge more than single vehicles, so with the reported
   release time per vehicle under a meter is the same or slightly higher (within
   0.2 minutes).

## Results

Run `20261130T005550_466824Z` (`results/release-check/`, not committed), 240 runs, every
vehicle accounted for, no overlapping vehicles. The cases with the old release repeat the
rule ablation's values exactly (D024), so the default path is unchanged. Rule minus no
meter, minutes of persistent congestion, mean [95 % interval] over 10 paired seeds:

| Case | Release | Fixed rate | Caltrans plan | ALINEA |
| --- | --- | --- | --- | --- |
| Observed day | 1 per green, alternate | −6.3 [−14.3, +1.6] | +3.2 [−0.5, +7.0] | +2.5 [−0.7, +5.8] |
| Observed day | 2 per green, first come | +2.2 [−0.3, +4.7] | +3.0 [−1.9, +7.9] | +3.8 [−0.7, +8.4] |
| Demand ×0.9 | 1 per green, alternate | −4.6 [−11.4, +2.3] | −3.4 [−6.7, −0.1] | −13.2 [−19.1, −7.2] |
| Demand ×0.9 | 2 per green, first come | −4.7 [−10.8, +1.5] | −3.0 [−6.4, +0.3] | −12.4 [−19.1, −5.7] |
| Free exit | 1 per green, alternate | −30.0 [−43.6, −16.4] | −5.3 [−11.7, +1.2] | −10.2 [−18.7, −1.8] |
| Free exit | 2 per green, first come | −25.3 [−37.5, −13.1] | −3.5 [−7.8, +0.7] | −9.7 [−18.9, −0.4] |

1. Contradicted for the fixed rate, supported for the other two. ALINEA's effect moves
   by 1.3 minutes and the plan's by 0.2, but the fixed rate's moves by 8.5, from −6.3 to
   +2.2. With the reported release the fixed rate no longer has less congestion than
   ALINEA (+1.6 [−3.4, +6.7]) or than the plan (+0.8 [−3.7, +5.3]): at the observed day
   no rule differs from no meter or from another rule. The one counted difference at the
   baseline of the rule ablation (its prediction 1) depends on the release.
2. Supported. ALINEA's reduction still counts with demand ×0.9 and with the free exit.
   ALINEA against the plan still counts with demand ×0.9 (−9.3 [−17.0, −1.7]) but no
   longer with the free exit (−6.1 [−14.0, +1.8]).
3. Supported for ALINEA and the plan (changes of −0.03 to +0.16 minutes per vehicle),
   contradicted for the fixed rate with the free exit, whose cost falls from +0.78 to
   +0.09 minutes per vehicle.

Why the fixed rate changes is not established; the mechanism is a candidate for a
check of the stop-line discharge under both releases. Limits: the release comes from one
site visit and the posted sign, not from the timing plan; the pair spacing is assumed; the plan table and rate bounds stay
assumed, and only three cases were run.
