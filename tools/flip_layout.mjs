// 把编译好的 .rp 里中继器的 RepeaterStyle 改成横向换行。
// 实测值（用户在真 Axure 里改 Horizontal + 网格排布 + 每行 4 个后发回的文件）：
//   1201: true -> false   布局方向（true=垂直，false=水平）
//   1200: -1   -> 4       每行项数量（-1=不换行）
//   1202: 列间距 f64（与 1203 行间距成对；用户文件里 行12->1203=12、列0->1202=0）
// 用法：node flip_layout.mjs <输入.rp> <输出.rp> <每行个数> <列间距>
import { readRecords, encodeRecord, replaceRecord } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload, encodePayload, field } from '../toolchain/scripts/parse-payload.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const [inFile, outFile, perRow, colGap] = process.argv.slice(2);
const buf = readFileSync(inFile);
const records = readRecords(buf);
let done = false;
for (const record of records) {
  if (record.className !== 'Axure:Page' || done) continue;
  const graph = parsePayload(record);
  const strings = [...record.strings];
  const str = text => { let i = strings.indexOf(text); if (i < 0) { i = strings.length; strings.push(text); } return { tag: 8, value: i + 1, text }; };
  const map = obj => ({ tag: 1, entries: Object.entries(obj).map(([k, v]) => [str(k), v]) });
  const setProp = (object, key, value) => {
    const props = field(object.body, 'PropList').items;
    const index = props.findIndex(n => (field(n, 'DOAName').value & 0x3fffffff) === key);
    const node = map({ DOAName: { tag: 5, value: 0xc0000000 + key }, Value: value });
    if (index < 0) props.push(node); else props[index] = node;
  };
  let hit = false;
  for (const o of graph.objects.values()) {
    if (o.className !== 'Axure:DiagramObject:Repeater') continue;
    const repStyle = graph.objects.get(field(o.body, 'RepeaterStyle').value);
    setProp(repStyle, 1201, { tag: 25, value: false });
    setProp(repStyle, 1200, { tag: 5, value: Number(perRow) });
    setProp(repStyle, 1202, { tag: 6, value: Number(colGap) });
    hit = true;
  }
  if (hit) {
    const out = replaceRecord(buf, record, encodeRecord(record, strings, encodePayload(graph.roots)));
    writeFileSync(outFile, out);
    console.log('patched 1 repeater ->', outFile);
    done = true;
  }
}
if (!done) { console.error('no repeater found'); process.exit(1); }
