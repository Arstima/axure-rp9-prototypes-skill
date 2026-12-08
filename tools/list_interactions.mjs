// List every widget that owns an InteractionMap in an .rp, with its
// container (page or panel(state)) and event types. Ground truth for
// whether in-panel-state OnClicks survive the native build — the count
// here is stricter than rp-read's summary interactions line, because it
// counts widgets inside PanelState records too.
//
// The toolchain is bundled in this package at ../toolchain (no env vars or
// baked into this script):
//   node tools/list_interactions.mjs <file.rp>
import { readFileSync } from 'node:fs';

import { readRecords } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload, field } from '../toolchain/scripts/parse-payload.mjs';

const file = process.argv[2];
if (!file) throw new Error('Usage: node list_interactions.mjs <file.rp>');
const records = readRecords(readFileSync(file));
for (const rec of records) {
  if (!['Axure:Page', 'Axure:PanelState'].includes(rec.className)) continue;
  const g = parsePayload(rec);
  for (const o of g.objects.values()) {
    if (!o.className?.startsWith('Axure:DiagramObject:')) continue;
    const im = field(o.body ?? {}, 'InteractionMap');
    if (!im || im.value === 3) continue; // 3 = null ref in this encoding
    const name = field(field(o.body, 'name-block') ?? {}, 'text')?.text ?? '';
    const mapObj = g.objects.get(im.value);
    let events = '?';
    try {
      const tree = mapObj && field(mapObj.body, 'tree')?.value;
      events = tree !== undefined ? `treeRef=${tree}` : 'no-tree';
    } catch { events = 'err'; }
    console.log(`${rec.className}#${rec.index} | ${o.className.split(':').pop()} id=${o.id} name=${name} | InteractionMap ref=${im.value} ${events}`);
  }
}
