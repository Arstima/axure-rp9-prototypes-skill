// 对比两个 .rp 文件里每个中继器的 RepeaterStyle 关键属性（1200/1201/1202/1203/1208/1209/1210）。
// 用法：node diff_repeater_props.mjs <探针文件> <用户改后发回的文件>
import { readRecords } from '../toolchain/scripts/rp-records.mjs';
import { parsePayload, field } from '../toolchain/scripts/parse-payload.mjs';
import { readFileSync } from 'node:fs';

const KEYS = [1200, 1201, 1202, 1203, 1208, 1209, 1210];
function propsOf(file) {
  const out = [];
  const buf = readFileSync(file);
  for (const rec of readRecords(buf)) {
    if (rec.className !== 'Axure:Page') continue;
    const g = parsePayload(rec);
    for (const o of g.objects.values()) {
      if (o.className !== 'Axure:DiagramObject:Repeater') continue;
      const style = g.objects.get(field(o.body, 'RepeaterStyle').value);
      const props = {};
      for (const n of field(style.body, 'PropList').items) {
        const k = field(n, 'DOAName').value & 0x3fffffff;
        if (KEYS.includes(k)) props[k] = field(n, 'Value').value;
      }
      out.push(props);
    }
  }
  return out;
}
const [a, b] = process.argv.slice(2).map(propsOf);
console.log('探针:', JSON.stringify(a));
console.log('改后:', JSON.stringify(b));
for (let i = 0; i < Math.max(a.length, b.length); i++) {
  for (const k of KEYS) {
    if (a[i]?.[k] !== b[i]?.[k]) console.log(`repeater ${i} prop ${k}: ${a[i]?.[k]} -> ${b[i]?.[k]}`);
  }
}
console.log('diff done');
