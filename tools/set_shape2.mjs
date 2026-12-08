// Set VectorShape.Shape from box id pattern sh<N> in widget names, one Page record
// at a time with a fresh re-read after each replace (offsets shift after replaceRecord).
import { readFileSync, writeFileSync } from 'node:fs';
import { readRecords, encodeRecord, replaceRecord } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload, encodePayload } from '../toolchain/scripts/parse-payload.mjs';

const src = process.argv[2], dst = process.argv[3];
let file = readFileSync(src);
let total = 0;
for (let iter = 0; iter < 20; iter++) {
  const records = readRecords(file);
  let patched = false;
  for (const r of records) {
    if (!r.strings || !r.className.includes('Page')) continue;
    let parsed;
    try { parsed = parsePayload(r); } catch { continue; }
    const edits = [];
    for (const [, obj] of parsed.objects) {
      if (obj.className !== 'Axure:DiagramObject:VectorShape') continue;
      const nb = obj.body?.entries?.find(([k]) => k.text === 'name-block')?.[1];
      const name = nb?.entries?.find(([k]) => k.text === 'text')?.[1]?.text ?? '';
      const m = name.match(/_sh(\d+)[_-]/);
      if (!m) continue;
      const shapeEntry = obj.body.entries.find(([k]) => k.text === 'Shape');
      if (!shapeEntry) throw new Error(`no Shape entry on ${name}`);
      if (shapeEntry[1].value !== Number(m[1])) edits.push([shapeEntry, Number(m[1])]);
    }
    if (!edits.length) continue;
    for (const [e, v] of edits) e[1].value = v;
    const raw = encodeRecord(r, r.strings, encodePayload(parsed.roots));
    file = replaceRecord(file, r, raw);
    total += edits.length;
    patched = true;
    break; // re-read after every replace
  }
  if (!patched) break;
}
if (!total) throw new Error('no sh<N> boxes found');
writeFileSync(dst, file);
console.log(`patched ${total} boxes -> ${dst} (${file.length} bytes)`);

// verify
const rec2 = readRecords(file);
for (const r of rec2) {
  if (!r.strings || !r.className.includes('Page')) continue;
  const p = parsePayload(r);
  const out = [];
  for (const [, obj] of p.objects) {
    if (obj.className !== 'Axure:DiagramObject:VectorShape') continue;
    const nb = obj.body?.entries?.find(([k]) => k.text === 'name-block')?.[1];
    const name = nb?.entries?.find(([k]) => k.text === 'text')?.[1]?.text ?? '';
    const m = name.match(/_sh(\d+)[_-]/);
    if (!m) continue;
    const s = obj.body.entries.find(([k]) => k.text === 'Shape')?.[1]?.value;
    out.push(`${name.replace(/^grp-/, '').split('-')[0]}=>${s}`);
  }
  if (out.length) console.log(`record ${r.index}:`, out.join(' '));
}
