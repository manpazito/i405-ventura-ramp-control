# Signal control on an isolated intersection (final pathway B)

Status: implemented 2026-11-29 (D026) in `simulation/intersection.py` (the scaffold)
and `control/signal.py` (controllers and formulas). Every formula below was checked
against Lecture 06 (*Traffic Signal Control*, CEE 181/281, 147 slides); slide numbers
refer to that PDF. The original sources in the last table have not yet been read
against their text in this project; check them before quoting them in the report.
Nothing here is calibrated to an observed intersection.

## Why a project-built scaffold

The guide (p. 6) asks for a "supplied isolated-intersection scaffold" that supplies
"geometry and basic intersection mechanics, not the student's final control logic".
None was supplied (the author, 2026-11-29). The scaffold here is the smallest one that
meets the guide's list: approach arrivals and queues, stop-line discharge, phase-
dependent movement permission, compatible movements, minimum/maximum green, intergreen,
detector inputs through the shared observation records, a fallback, and logging.
It is not the I-405 interchange and makes no claim about it.

## Geometry, phases and vehicles

Four approaches (E, W, N, S), one through lane each, 250 m from boundary to stop line
(storage of about 35 vehicles at 7 m), a 20 m box, 100 m of exit. No turns, no
pedestrians, no lane changes: the guide does not require them, and no claim is made
about them. Two phases with NEMA numbering (slides 58-59): EW = phases 2+6, NS = 4+8.
Opposing throughs are the only compatible pairs, so the dual ring reduces to one
sequence EW → yellow → all-red → NS → yellow → all-red.

Vehicles follow IDM (`micro.Driver`, as on the freeway) with `a`, `b`, `s0` and the
length from the site model. The time gap is set to `T = 1.0 s` so that a standing queue
discharges at 1,909 veh/h, the lecture's base saturation flow of 1,900 pc/h/ln (slide
33); the freeway's calibrated `T = 1.51 s` gives 1,500 veh/h. `delta = 4` (Treiber's
default) replaces the freeway fit of 20. Desired speed 13.4 m/s (30 mph). Arrivals are
Poisson per approach, one random stream per approach and seed, so every controller
sees the same arrivals; an arrival that cannot enter waits at the boundary and is
counted (D009).

**Signal response.** On red the stop line is a standing obstacle for IDM. At the yellow
onset each driver still upstream decides once: proceed if stopping needs more than the
yellow's design deceleration $v^2/(2d) > 3.0$ m/s², otherwise stop. A driver who
proceeds and is still upstream when red starts is counted as a red run.

## Discharge check (slides 44-45)

A queue of 20 vehicles at jam spacing is released at the start of green. Saturation
headway $h$ = mean headway from the fifth vehicle on; saturation flow $s = 3600/h$;
start-up lost time $l_1 = \sum_{i=1}^{4}(h_i - h)$. Result: $h = 1.886$ s,
$s = 1{,}909$ veh/h, $l_1 = 0.67$ s. IDM has no start-up reaction delay, so $l_1$ is
below the HCM default of 2 s: a known limit, which makes the model's lost time come
almost entirely from the intergreen.

## Intergreen (slide 37)

Yellow $= t_{pr} + v/(2a)$ with $t_{pr} = 1.0$ s and $a = 3.0$ m/s² (10 ft/s²);
all-red $= (W + L)/v$. Rounded up to 0.5 s: yellow 3.5 s, all-red 2.0 s,
$I = 5.5$ s. Lost time per phase $t_L = l_1 + l_2$ with $l_2 = I - e$, $e = 2$ s:
$t_L = 4.17$ s (slide 44).

## Fixed-time baseline: Webster (slides 53-57)

$y_i = (v/s)$ of the phase's critical approach, $Y = \sum y_i$, $L = \sum t_L$.

$$C_{opt} = \frac{1.5L + 5}{1 - Y},\qquad g_i = (C - L)\frac{y_i}{Y},\qquad G_i = g_i + t_L - I.$$

$C$ is bounded to 40-150 s and rounded up to a whole second; $G_i \ge$ min green.
The test `test_webster_reproduces_lecture_example` reproduces the lecture's
$Y = 0.726$, $L = 12$ s, $C_{opt} = 83.9$ s. Two fixed baselines:

- `fixed`: Webster for the design demand (500 veh/h per approach): $C = 40$ s (the
  formula gives 36.8 s, raised to the lower bound), $G = 14.5$ s per phase.
- `fixed_tod`: time-of-day plans (slide 126): Webster for each demand period,
  switched at the first green of the period. It knows the schedule in advance, so it
  is a strong baseline, not an artificially poor one.

## Analytical comparison: HCM delay (slides 64-76)

$$d_1 = \frac{0.5\,C(1 - g/C)^2}{1 - \min(1, X)\,g/C},\qquad
d_2 = 900T\left[(X - 1) + \sqrt{(X - 1)^2 + \frac{8kIX}{cT}}\right]$$

with $c = s\,g/C$, $X = v/c$, $T = 1$ h, $k = 0.5$ (pretimed), $I = 1$ (isolated),
$PF = 1$ (random arrivals), and no initial-queue term $d_3$. Approach delays are
weighted by flow (slides 74-75). LOS from slide 76. `uv run arm-signal --analytic`
prints the table before any simulation.

## Detectors and the observation interface

Each approach has a stop-bar presence zone of 18 m. Every 0.5 s step it reports the
shared record (`sensor_id`, `interval_start_s`, `interval_end_s`, `available_time_s`,
`count` of fronts entering, `mean_speed_mps`, `occupancy_fraction`, `quality_flag`).
The controller gets these records only, never vehicle positions or queues.

Fault modes (scenario `detector_fault`): `missing` (records flagged missing),
`stuck_on` (valid, always covered, no counts), `stuck_off` (valid zeros: a dead loop).

## Controllers (slides 85-90)

All share min green 8 s, max green 40 s and the intergreen above. The state machine
enforces min green, the full yellow and all-red, and one phase green at a time.

- **Actuated** (fully actuated, slides 85-88). The phase rests in green while no
  conflicting call exists. A call on the other phase is latched. Each actuation (count
  or occupancy in the tick) resets the gap timer. After min green the phase ends by
  **gap-out** (no actuation for the passage time, 2.0 s) or by **max-out** (max green
  measured from the conflicting call).
- **Volume-density** (slide 90). As actuated, but the allowed gap falls linearly from
  3.0 s to 1.0 s, starting 10 s (time before reduction) after the first conflicting
  call and taking 20 s (time to reduce).
- **Fallback** (slide 88, recall). A detector is failed when its record is missing,
  or when it stays covered for more than 180 s with no vehicle entering. A standing
  queue also covers the zone, but a moving queue brings new fronts in, so it is not
  diagnosed. A failed detector's phase is placed on maximum recall (constant call and
  extension). With every detector failed, the fixed plan runs. A dead loop
  (`stuck_off`) reports valid zeros and is **not** diagnosed: a known gap, tested in
  the `fault_dead` scenario.

Every interval change is logged as a command record: `issue_time_s`, `apply_time_s`,
`actuator_id`, `action` (start_green / start_yellow / start_all_red), `value` (phase),
`reason` (gap_out, max_out, fixed_split, fallback_fixed_plan, yellow_timed,
clearance_timed), the duration of the interval that ended, the gap and its limit, the
wait of the conflicting call, the min/max green bounds, the fallback state and the
failed detectors.

## Checks every run makes

Vehicle conservation per approach every step (raises on failure); steps with more than
one phase green or yellow; steps with vehicles of both phases inside the box; red runs;
non-positive gaps. Over the 400 runs of the study all four counts are zero.

## Metrics

Delay is $\int (1 - v/v_0)\,dt$ for every vehicle on the approach and exit, plus the
time spent waiting at the boundary; per vehicle it is divided by all arrivals,
served or not, so residual queues count. Also: throughput at the stop line, residual
queue at the end (boundary plus not yet crossed), largest queue (vehicles under
2 m/s upstream of the line plus the boundary), and service imbalance (difference of
the two phases' delay per vehicle).

## Sources

| Design element | Source used | Original to check |
| --- | --- | --- |
| Saturation flow, lost time, capacity, v/c | Lecture 06, slides 31-49 | HCM 6th/7th ed., signalized intersections chapter |
| Webster cycle and splits | Lecture 06, slides 53-57 | Webster, F. V. (1958), *Traffic Signal Settings*, Road Research Technical Paper 39 |
| HCM delay d1 + d2, LOS | Lecture 06, slides 64-76 | HCM, as above |
| Yellow and all-red | Lecture 06, slide 37 (definitions) | ITE, *Guidelines for Determining Traffic Signal Change and Clearance Intervals* |
| Actuated, volume-density, recall | Lecture 06, slides 85-90 | Urbanik et al. (2015), *Signal Timing Manual*, 2nd ed., NCHRP Report 812 |
| NEMA phases, dual ring | Lecture 06, slides 58-59 | NEMA TS 2 |
| Car following | Treiber, Hennecke and Helbing (2000), as in [car following](car_following.md) | — |

## Limits

One lane per approach, through movements only, no pedestrians or bicycles, no
start-up reaction delay, one approach speed, presence detection at the stop bar only
(no advance detectors), an hour that starts empty, demand that is synthetic. Results
are model comparisons, not field evidence, and no safety benefit is claimed: the box
and red-run counts are numerical checks of the intergreen, not surrogate safety
measures.
