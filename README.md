# Ramp metering at the I-405 southbound Ventura Boulevard on-ramp

A simulation case study of one real on-ramp: I-405 southbound from Ventura Boulevard at
Sepulveda Boulevard, Sherman Oaks, Los Angeles. It compares the metering rules in actual
use (a fixed time-of-day rate, and Caltrans' local traffic-responsive plan with queue
override) and ALINEA with no meter and with each other, on a calibrated microscopic
model, and checks how the effects hold when one condition at a time is changed.

UCLA CEE 281, Fall 2026, individual project (manpazito). Plan:
[study design](docs/study_design.md). Course requirements and their status:
[requirement map](docs/research/scope_and_assumptions.md).

## Quick start

```bash
uv sync --locked          # Python 3.14 and pinned packages; use uv only
uv run pytest             # 156 tests
uv run arm-study --config configs/i405_ablation.yaml --output results/rule-ablation  # main study (D024), ~2 h on 12 cores
scripts/run_final_study.sh  # the same study on the revised model (D029) with its predictions scored, ~2.6 h; then `... replication` (25 min)
```

The PeMS data the code reads are in the repository (see [data/README.md](data/README.md)),
so no PeMS login is needed. Every parameter in [configs/i405.yaml](configs/i405.yaml) is
labeled with its source (`[sketch]`, `[PeMS]`, `[Caltrans]`, `[calibrated]`, `[model]`,
`[assumed]`). Each run folder holds one row per run, paired differences with 95 %
intervals, figures, the configuration and file hashes.

## Contents

| Part                                                     | Record                                                                                                 | Command                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Data: PeMS station data, screened for observed intervals | [data/README.md](data/README.md)                                                                        | `uv run arm-pems` (needs a PeMS login)                      |
| Site: what limits flow at the ramp                       | [ramp_mainline_mix.md](experiments/ramp_mainline_mix.md#site-characterization-pems-observed)            | `uv run python scripts/bottleneck_check.py`                 |
| Model: IDM, merging, meter, loop detectors, four rules   | [site record](docs/i405_ablation.md), [engine](docs/micro_demo.md), [equations](docs/mathematical_model/) | `uv run arm-micro` (engine test scenario)                   |
| Calibration, checked on held-out days                    | [calibration.md](experiments/calibration.md)                                                            | `uv run python scripts/calibrate_fd.py`                     |
| Yield rule revised, calibration repeated; site meter release | [yield_revision.md](experiments/yield_revision.md), [release_check.md](experiments/release_check.md) | `uv run arm-study --config configs/i405_validation_yield.yaml` |
| Main study: four rules, one-factor changes               | [rule_ablation.md](experiments/rule_ablation.md)                                                        | see Quick start                                               |
| Final study: the main study on the revised model, with its validation and replication | [final_study.md](experiments/final_study.md) | `scripts/run_final_study.sh` |
| Queue rule as the lecture states it: the results do not depend on its form | [queue_rule_check.md](experiments/queue_rule_check.md) | `uv run arm-study --config configs/i405_queue_rule_check.yaml` |
| Ramp and mainline demand scaled separately               | [ramp_mainline_mix.md](experiments/ramp_mainline_mix.md)                                                | `uv run arm-ablation --config configs/i405_mix.yaml`        |
| Which driver trait matters                               | [driver_traits.md](experiments/driver_traits.md)                                                        | `uv run arm-study --config configs/i405_driver_traits.yaml` |
| Driver populations (before calibration)                  | [driver_populations.md](experiments/driver_populations.md)                                              | `uv run arm-drivers`                                        |
| Queue estimate and forecast                              | [estimate_and_forecast.md](experiments/estimate_and_forecast.md)                                        | `uv run python scripts/forecast_check.py`                   |
| Final pathway: signal control on an isolated intersection | [signal_control.md](experiments/signal_control.md), [model](docs/mathematical_model/signal_control.md) | `uv run arm-signal` (~4 min; `--analytic` for the formulas) |
| Decisions, dated                                         | [decisions.md](docs/decisions.md)                                                                       |                                                               |

Code: `src/adaptive_ramp_metering/` (`simulation/micro.py` engine, `control/metering.py`
rules, `simulation/ablation.py` site scenario, `simulation/drivers.py` case studies,
`data/pems.py` acquisition, `simulation/intersection.py` and `control/signal.py` for
the signal pathway), `scripts/`, `tests/`. Every experiment record states its
predictions before its runs.

## Reproduce the mid-report

```bash
uv run python scripts/mid_report_figures.py      # figures, from the tables in docs/mid_report/data/
cd docs/mid_report && latexmk -pdf mid_report.tex
```

The tables come from the commands above: the bottleneck check (Table 5), calibration
step 1 (Table 6), `arm-study --config configs/i405_validation.yaml` then
`scripts/validation_table.py` (Figure 5), `arm-study --config configs/i405_ablation.yaml --analytic` (Table 7), the main study (Table 8, Figures 7–9; run
`20261119T200447_267513Z`), the mix study (Figure 11, run on the model before
calibration) and the forecast check (Section 3.8). Team number and repository link:
`docs/mid_report/submission.tex`.

## Reproduce the final report and presentation

Final pathway: signal control ([record](experiments/signal_control.md), D026). From the
repository root:

```bash
uv run arm-signal --analytic                    # discharge check, Webster plans, HCM delay (Table 2, HCM column)
uv run arm-signal                               # the 400-run study, ~4 min; Tables 2-4, Figure 4 data
uv run arm-signal --config configs/intersection_step025.yaml   # time-step check (0.25 s), Section 4
uv run python scripts/final_report_figures.py   # Figures 1 (left)-5, from docs/final_report/data/signal_study/
uv run python scripts/signal_demo.py            # the interactive demo, docs/final_presentation/signal_demo.html
cd docs/final_report && latexmk -pdf final_report.tex
```

`docs/final_report/data/signal_study/` is a copy of run `20261201T195525_152637Z`
(tables, run metadata and the seed-1 traces), made on the committed code and identical
to the study's first run, `20261130T012104_127388Z`; the time-step check is copied in
`signal_study_step025/` (D033). Figure 1 (right) is a static drawing,
`docs/mid_report/fig/site_geometry.png`. The ramp numbers of Section 2 come from
`scripts/run_final_study.sh` (above). The demo is one self-contained HTML file:
open it in a browser, no server needed. The slides carry a 55-second video of both demos,
`docs/final_presentation/demo.mp4`, recorded frame by frame from the two pages by
`uv run --no-project --with playwright python scripts/record_demo_video.py` (needs
Chrome and ffmpeg). The slides are built by
`docs/final_presentation/build_deck.js` (Node with `pptxgenjs`; command in its header);
`build_deck_ramp_signal.js` builds the deck that presents the ramp study and the signal
pathway together (`final_presentation_ramp_signal.pptx`; the `.pdf` beside it is the
same deck as rendered and checked slide by slide, without the speaker notes).
The ramp-metering deck of 2026-11-29 is kept as `docs/final_presentation/ramp_only_2026-11-29.pptx`.

## Status and limits

- **Final pathway:** traffic-signal control (D026) on a two-phase intersection the
  project built, because no scaffold was supplied. The intersection is synthetic and
  not calibrated to a real one.
- **Model:** one modeled freeway lane; a downstream boundary taken from observed flow;
  demand is a lower bound once the freeway is congested; this ramp's metering plan is
  unpublished and assumed; the merge rule, `b` and `s0` are not calibrated. Only
  October 2022 has both stations observed.
- **Final study (D029):** the main study repeated on the revised model, run on
  2026-11-30 with a replication on new seeds and a second day. At the observed demand
  no rule differs from no meter; ALINEA's gains below saturation repeat, smaller than in
  the mid-report. Predictions, results and what changed:
  [final_study.md](experiments/final_study.md).
- Results are simulated what-ifs, not site findings. Passing tests shows the code does
  what its design says, not that the traffic model is valid.
