#!/usr/bin/env bash
# The final study and its replication (D029, experiments/final_study.md), in order.
# About 2.5 to 3 hours and 25 minutes on 12 cores. Stops at the first failure. The machine is
# kept awake while it runs (it slept twice during the rule ablation of D024).
#   scripts/run_final_study.sh               # the tests, then the study
#   scripts/run_final_study.sh replication   # after the study is read: put every case
#                                            # whose result counts into
#                                            # configs/i405_replication.yaml first
# The replication is a separate step on purpose. On 2026-11-30 it ran straight after
# the study, before the study was read, and had to be run again with two more cases.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p results
log="results/final_study_$(date -u +%Y%m%dT%H%M%SZ).log"

awake() { # no sleep or idle suspend while the command runs, where systemd is present
  if command -v systemd-inhibit >/dev/null; then
    systemd-inhibit --what=sleep:idle --who=arm-study --why="final study" "$@"
  else
    "$@"
  fi
}

check() { # the lock file, the tests, and that the predictions were written first
  uv sync --locked
  uv run pytest -q
  grep -q "^### Predictions" experiments/final_study.md
}

score() { # the evidence for each prediction, next to the run's own tables
  local run
  run="$(ls -d "results/$1"/*/ | tail -1)"
  uv run python scripts/final_study_table.py "$run" | tee "${run}predictions.md"
}

study() {
  awake uv run arm-study --config configs/i405_final_study.yaml --output results/final-study
  score final-study
}

replication() {
  awake uv run arm-study --config configs/i405_replication.yaml --output results/replication
  score replication
}

steps=("${@:-check study}")
for step in ${steps[@]}; do
  echo "== $step: $(date)" | tee -a "$log"
  "$step" 2>&1 | tee -a "$log"
done
echo "== done: $(date). Log: $log" | tee -a "$log"
echo "Next: copy predictions.md of each run folder into the result sections of"
echo "  experiments/final_study.md; the run's own tables are differences.csv,"
echo "  controller_effect.csv and rule_differences.csv in the same folder."
