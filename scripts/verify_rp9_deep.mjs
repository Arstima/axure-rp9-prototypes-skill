#!/usr/bin/env node
// scripts/verify_rp9_deep.mjs — Universal Deep RP9 Crash-Safety & Integrity Verifier (v5)
// Usage: node scripts/verify_rp9_deep.mjs <file.rp> [--scroll-panel <panelName>]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TC_SCRIPTS = join(resolve(HERE, '..'), 'toolchain', 'scripts');
const loadTc = async f => import(pathToFileURL(join(TC_SCRIPTS, f)).href);
const { readRecords } = await loadTc('rp-records.mjs');
const { parsePayload, field } = await loadTc('parse-payload.mjs');
const { readRp } = await loadTc('rp-read.mjs');

const args = process.argv.slice(2);
const rpFile = args[0];
if (!rpFile) {
  console.error('Usage: node scripts/verify_rp9_deep.mjs <file.rp> [--scroll-panel <panelName>]');
  process.exit(2);
}
const spIdx = args.indexOf('--scroll-panel');
const scrollPanelName = spIdx >= 0 ? args[spIdx + 1] : null;

const buf = readFileSync(rpFile);
const summary = readRp(buf, { path: rpFile });
const recs = readRecords(buf);
const graphs = new Map();
for (const r of recs) { try { graphs.set(r.index, parsePayload(r)); } catch {} }

const guidsOf = g => g?.roots?.find(n => n.tag === 30)?.values ?? [];
const pkgGuidOf = g => guidsOf(g)[(g?.roots?.find(n => n.tag === 18)?.value ?? 2) - 1];
const errors = [];

// 1. Three-zeros structural check
if (summary.problems.length !== 0) errors.push(`problems=${summary.problems.length}`);
if ((summary.counts.danglingRefs ?? 0) !== 0) errors.push(`danglingRefs=${summary.counts.danglingRefs}`);
if ((summary.counts.sentinelSlotsNonZero ?? 0) !== 0) errors.push(`sentinelSlotsNonZero=${summary.counts.sentinelSlotsNonZero}`);

// 2. DesignDocument Panel Registry 1-to-1 Check (prevents RP9 kFkg.kFka crash)
const docRec = recs.find(r => r.className === 'Axure:DesignDocument');
const doc = graphs.get(docRec.index);
const dg = guidsOf(doc);

const pageRecByGuid = new Map();
const stateRecByGuid = new Map();
for (const r of recs) {
  const g = graphs.get(r.index);
  if (!g) continue;
  if (r.className === 'Axure:Page') pageRecByGuid.set(pkgGuidOf(g), { r, g });
  if (r.className === 'Axure:PanelState') stateRecByGuid.set(pkgGuidOf(g), { r, g });
}

let checkedPanels = 0;
for (const inf of doc.objects.values()) {
  if (inf.className !== 'Axure:PackageInfo') continue;
  const pType = docRec.strings[field(inf.body, 'package-id').values[0] - 1];
  if (pType !== 'Axure:Page') continue;
  const pGuid = dg[field(inf.body, 'package-id').values[1] - 1];
  const pName = field(inf.body, 'package-name')?.text;
  const pageEntry = pageRecByGuid.get(pGuid);
  if (!pageEntry) { errors.push(`Missing Page record for "${pName}"`); continue; }

  const realPanels = [...pageEntry.g.objects.values()].filter(o => o.className === 'Axure:DiagramObject:DynamicPanel');
  const regItems = field(inf.body, 'root-panel-infos')?.items ?? [];
  if (realPanels.length !== regItems.length) {
    errors.push(`Panel count mismatch on "${pName}": real=${realPanels.length}, registered=${regItems.length}`);
  }
  const seen = new Set();
  for (const it of regItems) {
    const dpi = doc.objects.get(it.value);
    const regName = field(dpi?.body ?? {}, 'name')?.text ?? '';
    if (!regName || seen.has(regName)) errors.push(`Invalid/duplicate DynamicPanelInfo "${regName}" on "${pName}"`);
    seen.add(regName);
    const matching = realPanels.find(p => field(field(p.body, 'name-block') ?? {}, 'text')?.text === regName);
    if (!matching) {
      errors.push(`CRASH RISK (kFkg.kFka): Registered panel "${regName}" missing on "${pName}"`);
      continue;
    }
    const pGuids = guidsOf(pageEntry.g);
    const realStGuids = (field(matching.body, 'panel-diagrams')?.items ?? []).map(x => pGuids[x.values[1] - 1]);
    const regStItems = field(dpi.body, 'panel-diagram-infos')?.items ?? [];
    if (realStGuids.length !== regStItems.length) errors.push(`State count mismatch on "${pName}/${regName}"`);
    regStItems.forEach((rsi, idx) => {
      const pdi = doc.objects.get(rsi.value);
      const regStGuid = dg[field(pdi.body, 'PackageId').values[1] - 1];
      const regStName = field(pdi.body, 'name')?.text;
      if (regStGuid !== realStGuids[idx]) errors.push(`State GUID mismatch on "${pName}/${regName}[${idx}]"`);
      const stEntry = stateRecByGuid.get(regStGuid);
      if (!stEntry) errors.push(`Missing PanelState record for "${pName}/${regName}/${regStName}"`);
      else {
        const pd = [...stEntry.g.objects.values()].find(o => o.className === 'Axure:PanelDiagram');
        if (field(pd?.body ?? {}, 'Name')?.text !== regStName) errors.push(`State name mismatch on "${pName}/${regName}"`);
      }
    });
    checkedPanels++;
  }
}

// 3. Orphan Axure:Node check across ALL records (catches --replace-event corruption)
let checkedNodes = 0;
for (const r of recs) {
  const g = graphs.get(r.index);
  if (!g) continue;
  for (const rn of g.roots) {
    if (rn.tag === 9 && rn.className === 'Axure:Node') {
      checkedNodes++;
      const parentRef = field(rn.body, 'parent-node')?.value;
      if (parentRef) {
        const pObj = g.objects.get(parentRef);
        const ch = (field(pObj?.body ?? {}, 'children')?.items ?? []).map(x => x.value);
        if (!ch.includes(rn.id)) errors.push(`ORPHAN Axure:Node id=${rn.id} in record#${r.index} (${r.className})`);
      }
    }
  }
}

// 4. Optional scrollable panel check
let scrollValue = null;
if (scrollPanelName) {
  for (const { g } of pageRecByGuid.values()) {
    const p = [...g.objects.values()].find(o =>
      o.className === 'Axure:DiagramObject:DynamicPanel' &&
      field(field(o.body, 'name-block') ?? {}, 'text')?.text === scrollPanelName
    );
    if (p) scrollValue = field(p.body, 'scrollbars')?.value;
  }
  if (scrollValue !== 2) errors.push(`Scrollable panel "${scrollPanelName}" expected scrollbars=2, got ${scrollValue}`);
}

console.log(JSON.stringify({
  ok: errors.length === 0,
  pages: summary.counts.pages,
  widgets: summary.counts.widgets,
  dynamicPanels: summary.counts.dynamicPanels,
  panelStates: summary.counts.panelStates,
  interactions: summary.counts.interactions,
  actions: summary.counts.actions,
  globalVariables: summary.counts.globalVariables,
  checkedPanels,
  checkedNodes,
  ...(scrollPanelName ? { scrollPanelName, scrollValue } : {}),
  errors,
}, null, 2));

if (errors.length > 0) process.exit(1);
