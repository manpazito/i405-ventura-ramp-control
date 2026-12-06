// Questions a reviewer may ask, one block per slide in deck order (25 slides).
// build_deck_ramp_signal.js appends each block to that slide's speaker notes.
// Every number is taken from the slide itself or from the record named in the answer
// (experiments/*.md, docs/mathematical_model/*.md, docs/i405_ablation.md). Where an
// explanation was not checked by a run, the answer says so.
module.exports = [
  // 1. Title
  `Q: Why two parts? Is ramp metering not enough?
A: The course guide requires a final pathway, and ramp metering alone does not complete it. The ramp study is the shared foundation (simulation, detectors, closed loop). The signal pathway reuses the same loop and the same IDM vehicles.

Q: What is the finding in one sentence?
A: Feedback control helps only where there is capacity to reallocate. No metering rule changes the observed morning at this ramp; actuated control halves delay after a demand shift at the intersection.

Q: What do the two parts share?
A: The control loop (detector records in, a bounded decision out, a fallback, a logged reason), the IDM vehicle model, and the evidence rule: predictions written before each run, paired seeds, 95 % intervals.

Q: Is this field evidence?
A: No. Both parts are simulated comparisons. The ramp model is calibrated in part against PeMS; the intersection is synthetic and not calibrated.`,

  // 2. Motivation
  `Q: Why this ramp?
A: It is a real metered loop ramp with little room: about 25 vehicles of storage, 85 m to merge, and a mainline below 20 m/s for about four hours. PeMS has a mainline station (717816) and an on-ramp station (716744) here. The Caltrans design figure, storage for 7 % of the peak-hour volume, would be about 64 vehicles.

Q: Where does "25 vehicles" come from?
A: 3 lanes x 72.5 m upstream of the stop line, at 29 ft (8.84 m) per stored vehicle, the Caltrans design figure. Lengths are measured from my AutoCAD sketch of the ramp.

Q: How is "persistent congestion" defined?
A: At the simulated mainline station upstream of the gore: 30 s intervals with speed below 20 m/s (45 mph) or occupancy above the critical 15.8 %, for at least 5 minutes in a row. 20 m/s is the line used to read congestion in PeMS at this station.

Q: Why 5 minutes as the threshold for a difference?
A: A project choice made before the runs: one PeMS interval. A difference also needs a 95 % paired interval that excludes zero.

Q: What does theory say should happen here?
A: Lecture 05B: a meter keeps the merge at capacity, and metering is discontinued when the ramp queue reaches the street (n >= n_max, slide 22). With the course formulas, the capping strategy can hold only about 7 minutes at the observed demand before 25 spaces are full. So little effect was expected.

Q: Which day is the "4 h"?
A: PeMS, Tuesday 11 October 2022: the station is below 20 m/s from 06:05 to 10:00 (235 minutes). That is the day that is simulated.`,

  // 3. Model
  `Q: How does the simulation work, step by step?
A: Every 0.5 s: (1) vehicles arrive at the freeway and ramp boundaries as Poisson arrivals with rates from PeMS 5-minute counts; (2) each vehicle accelerates by IDM from its speed, its gap and its speed difference to the leader; (3) ramp vehicles must merge within the acceleration lane and take a gap only if it passes the MOBIL safety criterion; (4) loops add up count, occupancy and speed over 30 s; (5) the controller reads those loop records only and sets a rate; (6) the meter releases at that rate. A run is 05:00 to 10:00.

Q: What does each IDM term mean?
A: a[1 - (v/v0)^delta] is free acceleration toward the desired speed v0. (s*/s)^2 is braking when the gap s is shorter than the desired gap s*. s* = standstill gap s0 + time-gap distance vT + a term that grows when closing on the leader. b is comfortable braking.

Q: Why a microscopic model and IDM, not a macroscopic one like CTM?
A: The question is about a 25-vehicle queue, a merge and loop detectors, which need individual vehicles. IDM has few parameters, and three of them (v0, T, delta) can be read from the fundamental diagram. No second model was compared; the CEE 281 requirement is met with calibration and validation evidence instead.

Q: How do five freeway lanes become one?
A: Lane balance: downstream of the merge the modeled lane carries (mainline + ramp)/5, and its through traffic is that share minus the ramp flow. It is an assumption and is not validated. The alternative, the outer lane's own count plus the ramp, asks one lane for about 2,000 veh/h at 6 m/s; that case is run as a bound ("shoulder lane").

Q: What does "the exit passes the observed flow" mean?
A: In intervals where PeMS shows the station below 20 m/s, the downstream end lets out exactly the observed merge-lane flow. This stands for the queue that comes from downstream. It does not react to the meter, which is a limit; cases with the exit at -10 %, +10 % and free bound it.

Q: Is the demand known?
A: No. Counts are what was served, so they are a lower bound on demand once the freeway is congested. That is why demand is varied by 10 % and 25 %.

Q: What happens to vehicles that cannot enter?
A: They wait outside the boundary (on Ventura Blvd for the ramp) and are counted in the street queue and in time per vehicle. Every run checks that every vehicle is accounted for.

Q: Are all drivers the same?
A: At the baseline, yes. Two cases give drivers a spread: it adds 4.2 min per vehicle [3.4, 5.1] and does not reorder the rules.`,

  // 4. Control strategy
  `Q: Explain ALINEA term by term.
A: r(k) = r(k-1) + K_R [o_set - o(k)]. r is the metering rate; o(k) is the occupancy at the merge loop over the last 30 s; o_set is the critical occupancy, 15.8 %; K_R is the gain, 54 veh/h per percentage point. It is integral feedback: occupancy below the set value raises the rate, above it lowers the rate. Checked against Lecture 05B slide 26 and Papageorgiou et al. (1991), Eq. 14.

Q: Where does 15.8 % come from?
A: It is the occupancy at capacity of the calibrated fundamental diagram as a 1.83 m loop sees it: density at capacity (1,980 veh/h at 23.8 m/s) times vehicle length plus loop length. A test recomputes it. Changing it by 20 % makes no counted difference.

Q: Why K_R = 54 when the paper uses 70?
A: It was kept from the earlier design. The paper says results are insensitive to the gain over a wide range, and here half and double the gain make no counted difference (+1.0 and +0.1 min).

Q: Where do the Caltrans plan's numbers come from?
A: The form (a 15-level table from mainline occupancy to rate, a queue override, a 30 s update) is from Caltrans documents. The values follow the published SR-99 Mack Road plan. The plan for this ramp is unpublished, so the values are assumed; the slide says so.

Q: How is the ramp queue estimated?
A: Vehicles counted in at the queue loop minus vehicles counted out at the stop line. It cannot see more than fits between the two loops (23.4 vehicles). The final model therefore adds a second trigger: the queue loop covered for half of an interval.

Q: What is ALINEA's queue rule and what is its source?
A: The rate that returns the estimated queue to its target within one interval: (queue - target)/interval + measured ramp arrivals; the larger of this and ALINEA's rate applies. It follows descriptions of ALINEA/Q (Smaragdis and Papageorgiou 2003); I could not obtain that paper, so the formula is unverified. With only the lecture's rule (stop metering when the queue reaches the entrance, slide 22) the results are the same in a 120-run check.

Q: Why bounds of 480 to 1,800 veh/h, and why 960 for the fixed rate?
A: Caltrans Ramp Metering Design Manual: 240 to 900 veh/h per lane, two metered lanes. 960 is 8 vehicles a minute per lane, a District 7 time-of-day example; assumed for this ramp.

Q: What stops the integrator from winding up?
A: ALINEA integrates from the last applied, bounded rate, not from the unbounded computed one.

Q: Does the controller see anything a real controller could not?
A: No. It gets completed 30 s loop records only, and its command applies one step later.`,

  // 5. Calibration
  `Q: Did you calibrate before or after the experiments?
A: Before. Step 1 (fundamental diagram, no simulation) and step 2 (acceleration) were done on 19 November, before the 1,400-run study, and the rule for choosing the acceleration was written before the validation run. After I revised the yield rule and the release on 29 November, step 2 was repeated before the final study, and it selected the same value. Disclosure: a two-seed probe on one calibration day was seen before the rule was written.

Q: Which parameters were calibrated, and from what?
A: v0 = 29.1 m/s from the free-flow branch (least squares on points above 55 mph). T = 1.51 s so that the IDM capacity equals the largest observed 5-minute flow, 1,978 veh/h per lane. delta = 20 from the shape of the free-flow branch. a = 2.5 m/s2 from ramp vehicles served.

Q: Why delta = 20 when the textbook value is 4?
A: With 4 the model reaches capacity at 17 m/s, below the 20 m/s congestion line; the observed speed at the highest flows is 27 m/s. With 20 it is 23.8 m/s. The rule: the smallest delta whose flow error is within 5 % of the best.

Q: Why not fit a, b and s0 as well?
A: Loop data cannot identify them. a and b do not enter the equilibrium curve, and the data hold no standstill for s0. So a is chosen among three values inside the range the IDM authors call realistic (1.5, 2.0, 2.5), and b = 2 m/s2 and s0 = 2 m are sourced values that the study varies.

Q: What is calibration and what is validation here?
A: Calibration days: 10, 11, 12 October. Held-out days: 3, 14, 25 October, never used to choose a value. The model is driven by each day's flows, so it is scored on what it has to produce: vehicles through the merge lane, ramp vehicles among them, and congested minutes.

Q: What are the criteria?
A: FHWA's example criteria: within 15 %, and GEH below 5 for flows. GEH = sqrt(2(M - C)^2 / (M + C)) on hourly flows. Held-out days: within 3 %, 5 % and 10 %; GEH at most 1.3.

Q: In the graph the simulation is below the observation on most days. Why?
A: The model passes slightly fewer vehicles on five of six days and is congested for fewer minutes, even with a at the top of its range. The remaining shortfall points at the merge rule (ramp vehicles drive to the end of the lane and force their way in), which loop data cannot calibrate.

Q: What is the model not valid for?
A: Speed inside the queue. The congested branch gives about 470 veh/h too much flow at a given density; fitting it would need a 5.6 m standstill gap. Also, PeMS does not measure speed at this station; it derives it from flow and occupancy with a fixed length.

Q: Why only three held-out days when step 1 used five?
A: On 24 and 28 October the mainline station has imputed intervals in the 05:00 to 10:00 window.

Q: What do the 155 tests check?
A: The code, not the traffic: conservation, positive gaps, equilibrium relations, ALINEA by hand, Webster's lecture example, rejected configurations.`,

  // 6. Nominal results
  `Q: Why do all four rules look alike?
A: Storage. The responsive rules cut to the 480 veh/h minimum at 06:00, the 25 spaces fill within about 20 minutes, and from then on the queue rule or the override sets the rate: 464 and 441 of 600 intervals. The ramp queue decides the rate, not the freeway.

Q: Panel (b): why is the Caltrans plan flat at 1,800 after about 06:20?
A: Its queue override adds 120 veh/h per lane at each 30 s update while the queue loop is covered. The loop stays covered, so the rate climbs to the maximum and stays there.

Q: Panel (b): why does ALINEA sit near 1,000 veh/h?
A: The plot is a 5-minute mean. The command alternates between ALINEA's low rate and the queue rule's high rate.

Q: Panel (c): simulated speed before 06:00 is about 28 m/s, PeMS shows 36. Why?
A: v0 = 29.1 m/s is a least-squares fit of the whole free-flow branch over three days; the early-morning speed at low flow is higher. PeMS speed here is also derived, not measured.

Q: Panel (c): in congestion the model is at 10 to 15 m/s, PeMS at 5 to 8. Why?
A: The congested branch is not calibrated: one IDM time gap cannot fit both the capacity and the spacing in the queue. The model is scored on throughput and congested minutes, which are within 10 %.

Q: Why is ALINEA's speed flat at 2 m/s from about 06:24 to 06:48?
A: With both approaches queued and identical drivers, the merge passes ramp and freeway cars in equal numbers: 1,440 veh/h in total, 27 % below the static capacity. For those 40 minutes the modeled merge is the limit, not the exit. Checked on seed 1.

Q: Why is the fixed rate faster around 07:00 to 07:40?
A: It has no queue rule, so it keeps holding vehicles on the street; its queue is the longest. Its 9-minute lead over ALINEA goes away with the site's 2-per-green release (Appendix E).

Q: How does this compare with the course formulas?
A: The deterministic queue against a static capacity of 1,980 veh/h leaves no queue at the observed demand, because demand touches capacity in one interval only. The queue the simulation leaves is the cost of the merge. The lecture's rule, stop metering when the queue reaches the street, is what is active for three quarters of the morning.

Q: 97.1 % served: where is the rest?
A: Still in the system or waiting at the boundary at 10:00. They are counted, not dropped.`,

  // 7. Changed demand and failure
  `Q: Why does ALINEA help with less demand but not at the observed demand?
A: With 10 % less demand the merge is near but below capacity and the held vehicles fit on the ramp, so the meter can keep the merge from breaking down. At the observed demand the ramp is full and the queue rule releases.

Q: When does a bar "count"?
A: The difference is paired by seed (both rules get the same arrivals). It counts when its 95 % t interval over 10 seeds excludes zero and its mean is at least 5 minutes.

Q: The chart shows the mid-report study. Did it survive the model revision?
A: The main results did. On the revised model: demand -10 % gives -7.9 [-14.8, -1.0] and through traffic -25 % gives -8.8 [-14.5, -3.1]; both repeat on new seeds and on 14 October. Ramp -25 % (-4.9) and the free exit (-3.6) no longer count.

Q: Why does the Caltrans plan never count?
A: Not established. What is known: it reads the station upstream of the merge while ALINEA reads the merge, and its override sets the rate in 441 of 600 intervals. In the replication the plan did count twice, and whether ALINEA beats it is not settled (its lead counts in five of ten rows, never reversed).

Q: With over a hundred comparisons, are some results chance?
A: Possibly; 105 rule-against-no-meter comparisons were made per measure. A difference counted in one case alone is a candidate. That is why the key cases were replicated on ten new seeds and a second day.

Q: Does ALINEA reduce total travel time?
A: No. Time per vehicle is lower in none of the counted reductions. With demand -10 %: +0.18 min per ramp vehicle, -0.03 per freeway vehicle, +0.07 overall. The meter moves the wait.

Q: What is the detector fault case?
A: ALINEA's merge detector is silent from 06:30 to 07:30. It holds its last rate for 60 s, then uses the fixed rate (118 of 120 intervals). Result: -1.1 [-6.9, +4.7], no harm.

Q: Why is "demand +10 %" not helped?
A: It is saturated: the course formulas leave 537 vehicles unserved at 10:00, and storage is full at 05:49.`,

  // 8. Analysis
  `Q: How do I read the figure?
A: Each point is one case: mean of 10 seeds with 95 % intervals. Horizontal: congested minutes at the station. Vertical: peak queue on Ventura Blvd (left) and time per vehicle (right). The baseline cluster sits near 210 minutes. A point moves left only by moving up: less freeway congestion is paid with a longer street queue and more time per vehicle.

Q: ALINEA without its queue rule removes 172 of 211 minutes. Why not use it?
A: It holds 127 more vehicles on Ventura Blvd, adds 1.7 min per vehicle overall and serves 95.6 % instead of 97.1 %.

Q: Theory says metering avoids the capacity drop and saves total time. Why not here?
A: That needs the merge to be the active bottleneck. In the peak the limit is downstream: the exit passes a fixed flow, so holding ramp vehicles does not raise the outflow and leaves part of it unused. This result depends on the imposed exit, which is a stated limit.

Q: What is the point "ALINEA, s0 = 3 m"?
A: A failure the study exposed. With a 3 m standstill gap only 20.4 vehicles fit between the loops, the estimate rarely reaches the target of 20, and ALINEA acts as if it had no queue rule (-134 min, +71 vehicles). In the final model the target is 80 % of what the loops can count and a loop-occupancy trigger is added; the case then gives -0.5 min and no longer street queue.

Q: Why do driving parameters matter more than the rule?
A: The time gap sets capacity (20 % longer: 1,697 instead of 1,980 veh/h) and the acceleration sets what the merge passes after breakdown: +8.4 and +5.8 min per vehicle, against 0.12 for the largest rule effect. Loop data cannot identify a, so the comparison of rules is more reliable than the absolute delays.

Q: Why can congested minutes mislead?
A: They saturate. With the longer time gap, congested minutes fall (186 against 211) while time per vehicle more than doubles and 399 vehicles wait on the street. Above saturation, read time per vehicle and the street queue with it.`,

  // 9. Signal methodology
  `Q: Why did you build the intersection yourself?
A: The guide refers to a supplied scaffold; none was supplied. This is the smallest one that meets the guide's list. It is not the I-405 interchange and is not calibrated to a site.

Q: Walk me through Webster's plan.
A: y = v/s per critical approach = 500/1,909 = 0.26, so Y = 0.52. Lost time L = 2 x 4.17 = 8.3 s. C = (1.5L + 5)/(1 - Y) = 36.8 s, raised to the 40 s lower bound. Green is split in proportion to y: 14.5 s each. A test reproduces the lecture's example (Y = 0.726, L = 12 s, C = 83.9 s).

Q: How do gap-out and max-out work?
A: After the 8 s minimum green, each vehicle on the detector resets a gap timer. The green ends when no vehicle arrives for 2.0 s (gap-out) or 40 s after the conflicting call (max-out). With no conflicting call the phase rests in green.

Q: Where do yellow and all-red come from?
A: Lecture 06, slide 37. Yellow = 1.0 + v/(2a) = 1.0 + 13.4/(2 x 3.0) = 3.2, rounded up to 3.5 s. All-red = (W + L)/v = 25/13.4 = 1.9, rounded up to 2.0 s.

Q: Why a time gap of 1.0 s here and 1.51 s on the freeway?
A: So that a standing queue discharges at 1,909 veh/h, the lecture's base saturation flow of 1,900. With 1.51 s it would be 1,500.

Q: How does the simulation compare with the HCM delay formula?
A: Fixed plans: nominal 16.6 s against 14.5 (+14 %); heavy 371.6 against 370.7; the 150 s plan 99.7 against 98.1. The 2 s at nominal may come from accelerating back to the desired speed past the box; that is not checked.

Q: What is the start-up lost time?
A: 0.67 s, against the HCM default of 2 s, because IDM has no reaction delay. Lost time comes almost entirely from the intergreen: a known limit.

Q: What is left out?
A: Turns, pedestrians, more than one lane per approach, advance detectors.`,

  // 10. Signal results
  `Q: Why is there no gain at nominal demand?
A: Webster's plan is close to optimal for balanced, steady demand (X = 0.66). Actuated runs a longer mean cycle, 55 s against 40 s, for no gain: +0.3 s [-0.2, 0.8]. This is the textbook expectation.

Q: Why does actuated beat the time-of-day plan, which knows the schedule?
A: After the shift the time-of-day plan gives N/S only the 8 s minimum green: N/S delay is 30.9 s against 19.3 s under actuated. I had predicted "within 2 s"; actuated is better by 3.9 s [0.7, 7.0], so that prediction is contradicted in part.

Q: Why is the fixed plan's error bar so wide in the shift scenario?
A: After the shift E/W runs at X = 0.93. That close to capacity the queue depends strongly on the random arrivals, so the seeds differ.

Q: Why is the heavy scenario on its own scale?
A: 900 veh/h per approach is above the capacity of every plan with a cycle of 150 s or less (X = 1.19 for the fixed plan). Queues grow all hour and delays are about ten times larger.

Q: How is delay measured?
A: The integral of (1 - v/v0) over time for every vehicle on the approach and exit, plus the wait at the boundary, divided by all arrivals, served or not. Residual queues therefore count.

Q: Why does throughput change only in the heavy scenario?
A: Below capacity everything that arrives is served within the hour, so throughput equals demand.

Q: When does a difference count here?
A: Its 95 % paired interval over 10 seeds excludes zero and its mean is at least 1 s per vehicle.`,

  // 11. Signal analysis
  `Q: Why does a 150 s fixed cycle beat actuated control in heavy demand?
A: Every phase change costs 5.5 s of yellow and all-red. With a 40 s maximum green the cycle is about 92 s, so there are more changes per hour than with 150 s, and a smaller share of the hour is green: 3,236 against 3,430 veh/h.

Q: How do I read the figure?
A: (a) fixed plan: 14.5 s greens. (b) actuated: every green runs to its 40 s maximum. (c) queues by phase over the hour: the fixed plan grows to nearly 400, actuated to about 200, the time-of-day plan stays between about 50 and 100 (X = 1.00).

Q: Why do the queues in panel (c) oscillate?
A: A queue builds on red and discharges on green, so the period is the cycle: about 92 s for actuated, 150 s for the time-of-day plan.

Q: Why is a dead detector not diagnosed?
A: It reports valid zeros, which look like an empty road. The two diagnostics are missing records, and a zone covered for 180 s with no new vehicle. W's calls still bring the E/W green back, which limits the damage. The revision, an alarm when a detector is silent while its partner is busy, is not built.

Q: Why does a missing detector cost the other street?
A: Its phase goes on maximum recall: E/W gets 40 s every cycle whether needed or not, the cycle grows to 71 s, and N/S waits 6.4 s more. A 25 s maximum green cuts that to +0.6 s.

Q: Why not simply raise the maximum green?
A: 60 s recovers 74 s per vehicle in heavy demand but makes a missing detector cost more (23.3 s per vehicle). It is a trade-off.`,

  // 12. Demonstration
  `Q: Is the video the simulation or an animation?
A: The simulation. It is recorded frame by frame from the two interactive pages, which replay simulation output for seed 1. Nothing is drawn that the pages do not draw, apart from the caption bar (scripts/record_demo_video.py).

Q: Which model does the ramp part run?
A: The mid-report model (one car per green, lanes alternating), which the site configuration keeps as its default so that the recorded studies reproduce. The final study's revised model changes the numbers, not the picture.

Q: Why one seed?
A: It is a demonstration. The evidence is the paired study over 10 seeds; seed 1 is the first seed of that study.

Q: On the observed day, why does the freeway look the same with and without ALINEA?
A: By about 06:20 the ramp is full, and the queue rule then sets ALINEA's rate. See the nominal results slide.

Q: Can you run it live?
A: Yes: "uv run python scripts/live_demo.py" for the ramp, and docs/final_presentation/signal_demo.html for the signal.`,

  // 13. Conclusions
  `Q: Would you tell Caltrans to change this ramp's metering?
A: Not from this. It is a simulation, the ramp's real plan is unpublished, and ALINEA is not in use there. Within the model no rule changes the observed peak; ALINEA is never worse than the plan by a counted amount and has a safe fallback, which is why I would adopt it.

Q: Then what would help this site?
A: In the model, capacity and demand move the outcome, not the rule: 10 % more room at the exit removes 86 congested minutes without any meter, and 10 % less demand removes 163. Anything beyond that (coordinated metering upstream, for example) is outside this project.

Q: What is the biggest limitation?
A: Ramp: one modeled freeway lane with an imposed exit that does not react to the meter; one observed day for the full study and two for the key cases; an uncalibrated merge rule. Signal: a synthetic intersection with through traffic only.

Q: Which of your predictions were wrong?
A: Mid-report: the fixed rate led at the observed demand (it went away with the site's release). Final study: 3 of 12 contradicted in part; ALINEA's lead over the plan with 10 % less demand did not count. Signal: 2 of 8 in part. All are recorded under experiments/.

Q: Is "control helps only where there is capacity to reallocate" a general result?
A: No. It is a reading of two models, consistent with the lecture's statement that metering is deactivated in oversaturated conditions.

Q: What comes next?
A: A dead-detector alarm, a maximum green that follows demand, more observed days, and the real District 7 plan if it can be obtained.`,

  // 14. Appendix A: site data
  `Q: How do you know the queue comes from downstream?
A: Lane-level PeMS on 8 weekdays: both stations downstream (1.5 and 2.4 km) are below 20 m/s from 06:30 to 10:00 on all 8 days. The Chen, Skabardonis and Varaiya bottleneck test (congested upstream, free downstream) is met on none.

Q: In the graph both stations drop at the same time. Could the merge itself break down first?
A: At onset, yes: Ventura drops first on 6 of 8 days, so a local breakdown at onset is not ruled out. The data resolve 5 minutes.

Q: Why does flow fall while speed falls?
A: That is the congested branch of the fundamental diagram: flow per lane peaks at 1,978 veh/h at 05:40, then flow and speed fall together. It is a queue, not low demand.

Q: Is PeMS speed measured here?
A: No. Occupancy divided by density is 10.2 m in every speed band, so the reported speed is flow times a fixed length over occupancy.

Q: What does the ramp flow tell you?
A: 680 to 890 veh/h still enter from 07:00 to 08:55: the ramp is not shut out, and the ramp and the mainline take turns at the merge. In one seed without a meter the model lets no ramp vehicle out from 06:10 to 06:20 where PeMS shows 480 and 708 veh/h: a known weakness of the merge rule.

Q: Why 11 October?
A: Both stations pass the data screening on that day with no imputed interval between 05:00 and 10:00.`,

  // 15. Appendix B: experiment design
  `Q: Why change one thing at a time instead of a factorial design?
A: So that each difference has one cause. A test checks that every case differs from the baseline in one setting. The cost: interactions are not measured.

Q: Why paired intervals?
A: Within a seed every rule gets the same arrivals, so the difference between two rules removes the arrival noise. The interval is a t interval over the 10 differences.

Q: Were the predictions really written first?
A: Yes, in experiments/rule_ablation.md before the run, with a list of what would contradict each. The contradicted ones are reported (Appendix C).

Q: What are the waves and the shoulder-lane case?
A: Waves: demand modulated by 50 % with a 10- or 60-minute period. The 10-minute wave is absorbed (+0.8 min per vehicle [-0.5, +2.0]); the 60-minute wave adds 3.0. Shoulder lane: the outer lane's own count plus the ramp, as an upper bound on through traffic.

Q: Why 10 seeds?
A: A choice. The intervals show what ten seeds resolve, and the final study repeats the key cases on ten new seeds.`,

  // 16. Appendix C: ramp predictions
  `Q: Prediction 1 was contradicted. What happened?
A: No rule differed from no meter, but the fixed rate had less congestion than ALINEA (8.9 min) and the plan (9.6). It has no queue rule, so it holds vehicles on the street. With the site's 2-per-green release that lead goes away (Appendix E).

Q: Prediction 4 held only in part. Why?
A: A longer time gap lowered congested minutes (-9.9, interval includes zero) while time per vehicle rose by 10.5 min. Congested minutes saturate above capacity, because vehicles that cannot enter wait outside the lane.

Q: Prediction 6?
A: ALINEA without its queue rule: -174.3 minutes, as predicted. The plan without its override: -4.8, which is not a counted difference.

Q: Why show predictions that failed?
A: The course asks for negative results, and a prediction that can fail is what makes the supported ones worth something.`,

  // 17. Appendix D: trajectories
  `Q: How do I read the plot?
A: Each line is one vehicle in the freeway lane: time across, distance up, color for speed. Lines that start between the gore and the end of the taper are ramp vehicles merging in. The dark band there is the slow merge area; dark lines below the gore are the queue reaching upstream.

Q: What is the difference between the two panels?
A: Without a meter the queue covers the lane upstream of the gore until about 06:21; with ALINEA it clears by 06:17. Mean speed upstream of the gore: 10.4 against 16.0 m/s.

Q: What are the white gaps?
A: Time with no vehicle at that place: gaps in the arrivals.

Q: Why one seed?
A: It is an illustration (demand -10 %, seed 4). The evidence is the interval over 10 seeds: -13.2 [-19.1, -7.2].`,

  // 18. Appendix E: release on site
  `Q: How do you know the meter releases two per green?
A: From the sign posted at the meter and from driving through it. It is one visit, not the timing plan, and the spacing within a pair is assumed.

Q: Why would the release matter if the hourly rate is the same?
A: Both releases keep the commanded veh/h. What changes is how vehicles reach the merge. The result: the fixed rate's lead at the observed demand goes away (ALINEA minus fixed +1.6 [-3.4, +6.7]). The mechanism was not isolated.

Q: What holds under both releases?
A: ALINEA's reductions with 10 % less demand and with a free exit count under both in this check; at the observed demand no rule differs from no meter.`,

  // 19. Appendix F: yield rule and recalibration
  `Q: What was wrong with the yield rule?
A: A freeway driver who yielded followed the merging vehicle only and ignored its own leader. Now it brakes for whichever of the two needs more.

Q: How much did the fix change?
A: Little. Without a meter the two yield rules differ by 2.0 congested minutes, with an interval that includes zero [-4.9, +0.9]. The calibration step selects a = 2.5 m/s2 again and the held-out days still pass.

Q: Is recalibrating after seeing results a way to get the answer you want?
A: The selection rule was written before the first run and was applied unchanged; it picked the same value, so no parameter changed.

Q: Which results are fragile?
A: The fixed rate at the observed demand and ALINEA with a free exit: they change with model details. The 10 % less demand result holds.`,

  // 20. Appendix G: final study
  `Q: Why do the mid-report and final columns differ?
A: Three model changes: the posted 2-per-green release, the revised yield rule, and a queue target tied to what the loops can count plus a loop-occupancy trigger. The calibration step was repeated first.

Q: What repeats in every column?
A: At the observed demand nothing counts. ALINEA's reductions count with demand -10 % (-7.9, -13.1, -13.0), through traffic -25 % (-8.8, -8.8, -11.5) and exit +10 % (-10.1, -9.9, -24.7).

Q: What does not repeat?
A: The free-exit gain counts only on 14 October. The fixed rate has no result that repeats everywhere. ALINEA's lead over the plan counts in five of ten rows.

Q: Why are some intervals so wide, for example -7.7 [-23.8, +8.4]?
A: Seeds differ. In two cases of the study one seed just under saturation gave ALINEA about 95 minutes while the other nine lay between -19.5 and +8.0. The mean hides that; the interval shows it. For this row the cause was not traced.

Q: Twelve predictions, three contradicted in part. Which?
A: 4: ALINEA's lead over the plan with 10 % less demand did not count. 6: ALINEA did count with 10 % more exit, where I predicted no rule would. 11: time per freeway vehicle fell in only four of eight counted reductions.

Q: Why 14 October as the second day?
A: It is a held-out day of the calibration with both stations fully observed.`,

  // 21. Appendix H: signal phase timeline
  `Q: How do I read the figure?
A: (a) and (b): the indication of each phase from 30 to 35 minutes, fixed and actuated. (c): queued vehicles by phase over the hour, 1-minute moving mean. The shift to E/W 700 and N/S 300 veh/h happens at 20 minutes.

Q: Why does the fixed plan's E/W queue keep growing?
A: Its 14.5 s green was sized for 500 veh/h. At 700 the E/W approaches run at X = 0.93, close to capacity, so queues build with every burst of arrivals; N/S runs at X = 0.4 with green to spare.

Q: Why are the actuated greens unequal and irregular?
A: E/W keeps extending while cars arrive (29 s on average); N/S gaps out early (15 s on average). The cycle follows the arrivals: 56 s on average.

Q: What is "phase imbalance"?
A: The difference between the two phases' delay per vehicle: 5.1 s under actuated, 27.5 s fixed, 17.2 s time-of-day.`,

  // 22. Appendix I: signal ablation
  `Q: How do I read the figure?
A: Each point is one setting changed against the actuated design (2.0 s passage time, 40 s maximum green): mean change in delay with its 95 % interval over 10 seeds. Filled points count. Each panel has its own scale.

Q: Why does passage time matter below capacity and maximum green at capacity?
A: Below capacity greens end by gap-out, so the passage time is the green wasted after the last car: 1.0 s saves 1.6 s per vehicle, 3.0 s costs 1.8. At capacity the detector zone stays covered and greens end at the maximum, so only the maximum green matters.

Q: Is a 1.0 s passage time always best?
A: In this model, yes. It is specific to an 18 m presence zone at the stop bar with no advance detector: discharging vehicles keep the zone covered, so a short gap mostly ends greens that serve sparse late arrivals.

Q: Why does volume-density make no difference?
A: Its allowed gap only starts to shrink 10 s after the conflicting call and takes 20 s to reach 1.0 s. In these scenarios that made no counted difference; the reason was not examined further.

Q: Which prediction failed?
A: I predicted passage time would not matter in heavy demand; 1.0 s still counts there (-2.1 s [-4.0, -0.2]).`,

  // 23. Appendix J: signal predictions
  `Q: Were these written before the run?
A: Predictions 6 to 8 were written without any run of those settings. Predictions 1 to 5 were written after one smoke run (seed 1) that checked the code ran; that is disclosed in the record.

Q: Which were contradicted?
A: Two, in part. 2: actuated did not stay within 2 s of the time-of-day plan; it beat it by 3.9 s. 6: a 1.0 s passage time still counts in heavy demand.

Q: How does prediction 3 compare with the HCM formula?
A: The order matches: HCM gives 371 s for the fixed plan and 98 s for the 150 s plan; the simulation gives 371.6 and 99.7, with actuated between at 187.2.`,

  // 24. Appendix K: signal full results
  `Q: Why are the fixed and time-of-day columns identical in three scenarios?
A: In nominal and in both detector scenarios the demand is the design demand, so the time-of-day plan is the same Webster plan; and neither reads a detector, so a failed detector cannot change them.

Q: What is the residual queue?
A: Vehicles at the end of the hour that have not crossed the stop line, including those held at the boundary. They are in the delay figure too.

Q: Were there any unsafe states?
A: No step with conflicting greens, no step with both phases in the box, no red run and no non-positive gap in 400 runs. These are checks of the intergreen logic, not a safety claim.`,

  // 25. Appendix L: AI use and sources
  `Q: What did you do, and what did the AI do?
A: I set up the repository, chose the site, the question and the signal pathway, drew the AutoCAD sketch, read the sign and drove the meter. Claude Code wrote most of the code, tests, figures, the deck and the demos, and drafted the study designs and reports from my requests.

Q: How did you verify what the AI wrote?
A: Methods against the lectures and the original papers (Lecture 06 for every signal formula, Lecture 05B and the 1991 paper for ALINEA). Hand checks in tests: ALINEA's law by hand, Webster's lecture example, the 1,909 veh/h discharge. Every run checks vehicle conservation. I accepted each set of predictions before its runs.

Q: Is there a source you did not read?
A: Yes: the ALINEA/Q paper (Smaragdis and Papageorgiou 2003) could not be obtained; it is marked "cited, not obtained". The originals behind the signal formulas (Webster, HCM, NCHRP 812, ITE) are cited from Lecture 06.

Q: Can someone reproduce this?
A: Yes: the code, the configurations, the seeds and the run records are in the repository; "uv run arm-study" and "uv run arm-signal" rerun the studies.`,
];
