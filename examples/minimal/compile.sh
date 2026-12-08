#!/usr/bin/env bash
# Smoke test: compile the minimal 3-page example with the bundled toolchain
# and validate the output. Run from anywhere; paths resolve from this file.
#   bash examples/minimal/compile.sh
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export AXURE_BLANK_TEMPLATE_RP9="$ROOT/toolchain/template/blank-rp9.rp"
OUT="$ROOT/examples/minimal/example.rp"
rm -f "$OUT"
echo "== compile (prototype-worker) =="
printf '%s' '{"type":"generate-prototype","inputHashes":{},"arguments":{"source":"'"$ROOT"'/examples/minimal/example.json","output":"'"$OUT"'","template":"'"$ROOT"'/toolchain/template/blank-rp9.rp"}}' \
  | node "$ROOT/toolchain/scripts/prototype-worker.mjs"
echo "== restore flowchart Shape values =="
node "$ROOT/tools/set_shape2.mjs" "$OUT" "$OUT.tmp.rp" && mv "$OUT.tmp.rp" "$OUT"
echo "== validate (rp-read) =="
node "$ROOT/toolchain/bin/axure.mjs" rp-read "$OUT"
# clean build side-effects (keep only the spec, the script, the README and the .rp)
rm -rf "$ROOT/examples/minimal/.example.build-"* "$ROOT/examples/minimal/example.rp.baseline.json"
echo "SMOKE TEST OK: $OUT"
