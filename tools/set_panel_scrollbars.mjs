// Set a native DynamicPanel's `scrollbars` field (0=none, 1=horizontal,
// 2=vertical, 3=both — the same values Axure's own RP9 Tour file uses: its
// scrollable panel has scrollbars=2, field tag 5).
//
// The toolchain is bundled in this package at ../toolchain (no env vars or
// baked into this script):
//   node tools/set_panel_scrollbars.mjs source.rp new.rp spec.json
//
// spec.json: {"record": <page record index>, "widgetId": <panel object id>,
//             "scrollbars": 2}
// Find the record index and widget id with tools/list_interactions.mjs or
// from the build log. The output path must not exist yet (the script
// refuses to overwrite); use a fresh path per call.
//
// After writing, VERIFY the value landed: read the panel back with a
// record dump — this script only writes the field, and a silent failure
// here would ship a feed that does not scroll.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readRecords, encodeRecord, replaceRecord } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload, encodePayload, field } from '../toolchain/scripts/parse-payload.mjs';

export function setPanelScrollbars(input, { record: index, widgetId, scrollbars }) {
  if (![0, 1, 2, 3].includes(scrollbars)) throw new Error('scrollbars must be 0, 1, 2 or 3');
  const record = readRecords(input).find(record => record.index === index && ['Axure:Page', 'Axure:PanelState', 'Axure:Master'].includes(record.className));
  if (!record) throw new Error('record must identify an existing Page, PanelState or Master');
  const graph = parsePayload(record), widget = graph.objects.get(widgetId);
  const sb = field(widget?.body ?? {}, 'scrollbars');
  if (widget?.className !== 'Axure:DiagramObject:DynamicPanel' || !sb)
    throw new Error('widgetId must identify a native DynamicPanel with a scrollbars field');
  sb.value = scrollbars;
  return { file: replaceRecord(input, record, encodeRecord(record, record.strings, encodePayload(graph.roots))),
    report: { record: index, widgetId, scrollbars, fieldTag: sb.tag } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [source, output, spec] = process.argv.slice(2);
  if (!spec) throw new Error('Usage: node set_panel_scrollbars.mjs source.rp new.rp spec.json');
  const result = setPanelScrollbars(readFileSync(source), JSON.parse(readFileSync(spec, 'utf8')));
  writeFileSync(output, result.file, { flag: 'wx' });
  console.log(JSON.stringify(result.report, null, 2));
}
