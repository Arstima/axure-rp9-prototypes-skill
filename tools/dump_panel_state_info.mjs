// Dump every SetPanelStateInfo in a .rp file: set-state-type, repeat,
// repeat-interval, and the target state ref. This is how an auto-cycle
// record is verified: a file with auto-cycle must contain exactly one
// record with set-state-type=1 (next), repeat=true, and the wanted
// repeat-interval (for example 3000 for a 3-second cycle); every other
// set-panel-state action has set-state-type=0 (explicit state),
// repeat=false, and the default repeat-interval of 1000.
//
// This script scans ALL Page and PanelState records. It does not match
// pages by name: page-name lookup through the payload fields is fragile,
// and a missed match silently prints nothing, which looks like "no
// auto-cycle" when the record is really there.
//
// The toolchain is bundled in this package at ../toolchain (no env vars or
// baked into this script):
//   node tools/dump_panel_state_info.mjs <file.rp> [record-index]
import { readFileSync } from 'node:fs';

import { readRecords } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload } from '../toolchain/scripts/parse-payload.mjs';

function entriesDict(body) {
  const d = {};
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v.entries)) {
      for (const [k, val] of v.entries) {
        const key = k?.text ?? k?.value;
        if (typeof key === 'string') d[key] = val?.value ?? val?.text ?? '';
        walk(k); walk(val);
      }
    }
    if (Array.isArray(v.items)) v.items.forEach(walk);
    if (Array.isArray(v.values)) v.values.forEach(walk);
  };
  walk(body);
  return d;
}

const file = process.argv[2];
const onlyRecord = process.argv[3] !== undefined ? Number(process.argv[3]) : null;
if (!file) throw new Error('Usage: node dump_panel_state_info.mjs <file.rp> [record-index]');
const records = readRecords(readFileSync(file));
let total = 0;
const types = {};
let auto = 0;
for (const rec of records) {
  if (!['Axure:Page', 'Axure:PanelState'].includes(rec.className)) continue;
  if (onlyRecord !== null && rec.index !== onlyRecord) continue;
  const g = parsePayload(rec);
  for (const o of g.objects.values()) {
    if (o.className !== 'Axure:SetPanelStateInfo') continue;
    total++;
    const d = entriesDict(o.body);
    const t = d['set-state-type'];
    types[t] = (types[t] || 0) + 1;
    if (d['repeat'] === true) {
      auto++;
      console.log(`rec#${rec.index} AUTO-CYCLE set-state-type=${t} repeat=${d['repeat']} repeat-interval=${d['repeat-interval']} state-value=${d['state-value']}`);
    }
  }
}
console.log(`SetPanelStateInfo total=${total} set-state-type histogram=${JSON.stringify(types)} auto-cycle records=${auto}`);
