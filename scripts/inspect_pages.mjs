#!/usr/bin/env node
// scripts/inspect_pages.mjs — Dump binary .rp page geometry, styles, rich text & embedded images for visual inspection
// Usage: node scripts/inspect_pages.mjs <file.rp> <out_dir> "<Page1,Page2,...>"
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TC_SCRIPTS = join(resolve(HERE, '..'), 'toolchain', 'scripts');
const { readRecords } = await import(pathToFileURL(join(TC_SCRIPTS, 'rp-records.mjs')).href);
const { parsePayload, field } = await import(pathToFileURL(join(TC_SCRIPTS, 'parse-payload.mjs')).href);

const [rpPath, outDir, pageListStr] = process.argv.slice(2);
if (!rpPath || !outDir) {
  console.error('Usage: node scripts/inspect_pages.mjs <file.rp> <out_dir> ["Page1,Page2"]');
  process.exit(2);
}
const targetPages = pageListStr ? pageListStr.split(',').map(s => s.trim()).filter(Boolean) : null;
mkdirSync(outDir, { recursive: true });

const recs = readRecords(readFileSync(rpPath));
const graphs = new Map();
for (const r of recs) { try { graphs.set(r.index, parsePayload(r)); } catch {} }
const guidsOf = g => g?.roots?.find(n => n.tag === 30)?.values ?? [];

const docRec = recs.find(r => r.className === 'Axure:DesignDocument');
const doc = graphs.get(docRec.index);
const docGuids = guidsOf(doc);

const pageMap = new Map();
for (const inf of doc.objects.values()) {
  if (inf.className !== 'Axure:PackageInfo') continue;
  const pid = field(inf.body, 'package-id');
  if (docRec.strings[pid.values[0] - 1] === 'Axure:Page') {
    pageMap.set(docGuids[pid.values[1] - 1], field(inf.body, 'package-name')?.text);
  }
}

const stateByGuid = new Map();
for (const r of recs) {
  if (r.className !== 'Axure:PanelState') continue;
  const g = graphs.get(r.index);
  const pd = [...g.objects.values()].find(o => o.className === 'Axure:PanelDiagram');
  stateByGuid.set(guidsOf(g)[1], { graph: g, name: field(pd?.body ?? {}, 'Name')?.text ?? '' });
}

function parseStyleProps(styleObj) {
  const res = {};
  if (!styleObj) return res;
  for (const p of field(styleObj.body, 'PropList')?.items ?? []) {
    const key = field(p, 'DOAName').value & 0x3fffffff;
    const val = field(p, 'Value');
    if (key === 101) res.loc = { x: field(val, 'X')?.value ?? 0, y: field(val, 'Y')?.value ?? 0 };
    else if (key === 105) res.size = { w: field(val, 'Width')?.value ?? 0, h: field(val, 'Height')?.value ?? 0 };
    else if (key === 70) res.opacity = val?.value ?? 1;
    else if (key === 71) res.radius = val?.value ?? 0;
    else if (key === 7 && field(val, 'fill-type')?.text === 'solid') res.fill = field(val, 'fill-color')?.value >>> 0;
    else if (key === 8 && field(val, 'fill-type')?.text === 'solid') res.stroke = field(val, 'fill-color')?.value >>> 0;
    else if (key === 15) res.strokeWidth = val?.value ?? 0;
    else if (key === 80) res.borderSides = val?.value ?? 15;
    else if (key === 10) res.vAlign = val?.value ?? 0;
    else if (key === 27 && field(val, 'Stream')?.value) {
      res.image = { base64: field(val, 'Stream').value, ext: field(val, 'Extension')?.text || '.png' };
    }
  }
  return res;
}

function extractRichText(obj) {
  const rtb = field(obj.body, 'RichTextBlock');
  if (!rtb) return null;
  const paras = field(field(rtb, 'attributed-string'), 'Paragraphs')?.items ?? [];
  return paras.map(p => ({
    hAlign: field(p, 'HorizontalAlignment')?.value ?? 0,
    runs: (field(p, 'Inlines')?.items ?? []).map(r => ({
      text: field(r, 'Text')?.text ?? '',
      sizePx: Math.round((field(r, 'Size')?.value ?? 10.5) / 0.75),
      weight: field(r, 'Weight')?.value ?? 400,
      color: (field(r, 'Color')?.value ?? 0xff000000) >>> 0,
      strikethrough: Boolean(field(r, 'Strikethrough')?.value),
    })),
  }));
}

function dumpDiagram(graph, diagramObj, imgOutDir, prefix = '') {
  const guids = guidsOf(graph);
  const widgets = [];
  const visited = new Set();

  function visit(objId) {
    if (visited.has(objId)) return;
    visited.add(objId);
    const obj = graph.objects.get(objId);
    if (!obj) return;
    const cls = obj.className.replace('Axure:DiagramObject:', '');
    if (cls === 'Layer') {
      for (const ch of field(obj.body, 'DiagramObjects')?.items ?? []) visit(ch.value);
      return;
    }
    const name = field(field(obj.body, 'name-block') ?? {}, 'text')?.text ?? '';
    const style = parseStyleProps(graph.objects.get(field(obj.body, 'MyStyle')?.value));
    let imageFile = null;
    if (style.image?.base64) {
      imageFile = `${(prefix + '_' + name).replace(/[^a-zA-Z0-9_-]/g, '_')}${style.image.ext}`;
      writeFileSync(join(imgOutDir, imageFile), Buffer.from(style.image.base64, 'base64'));
      delete style.image;
    }
    const wInfo = {
      id: objId, cls, name,
      visible: field(obj.body, 'VisibleFromSettings')?.value !== false,
      ...style, imageFile,
      richText: extractRichText(obj),
      shape: field(obj.body, 'Shape')?.value ?? 0,
      hintText: field(obj.body, 'PlaceholderText')?.text ?? field(obj.body, 'HintText')?.text ?? null,
    };
    if (cls === 'DynamicPanel') {
      wInfo.states = [];
      for (const pdRef of field(obj.body, 'panel-diagrams')?.items ?? []) {
        const st = stateByGuid.get(guids[(pdRef.values?.[1] ?? 0) - 1]);
        if (st) {
          const pdObj = [...st.graph.objects.values()].find(o => o.className === 'Axure:PanelDiagram');
          wInfo.states.push({ name: st.name, widgets: dumpDiagram(st.graph, pdObj, imgOutDir, `${prefix}_${name}_${st.name}`) });
        }
      }
    }
    widgets.push(wInfo);
  }
  for (const it of field(diagramObj.body, 'diagram-objects')?.items ?? []) visit(it.value);
  return widgets;
}

const imgDir = join(outDir, 'images');
mkdirSync(imgDir, { recursive: true });
const dumped = [];
for (const r of recs) {
  if (r.className !== 'Axure:Page') continue;
  const g = graphs.get(r.index);
  const name = pageMap.get(guidsOf(g)[1]);
  if (!name || (targetPages && !targetPages.includes(name))) continue;
  const pageObj = [...g.objects.values()].find(o => o.className === 'Axure:Page');
  const diagram = g.objects.get(field(pageObj.body, 'diagram').value);
  dumped.push({ name, recordIndex: r.index, widgets: dumpDiagram(g, diagram, imgDir, name) });
}
writeFileSync(join(outDir, 'dump.json'), JSON.stringify({ dumped }, null, 2));
console.log('Dumped:', dumped.map(d => `${d.name}(${d.widgets.length})`).join(', '));
