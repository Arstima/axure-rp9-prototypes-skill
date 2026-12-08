// scripts/mp_kit.mjs — Universal WeChat Mini Program UI Kit & Lossless RP9 Splice Library (v5)
// Zero hardcoded paths: resolves ../toolchain and ../seeds relative to this file.

import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const PKG_ROOT = resolve(HERE, '..');
const TC_SCRIPTS = join(PKG_ROOT, 'toolchain', 'scripts');

// Auto-configure blank RP9 template & seeds if not explicitly set by caller
if (!process.env.AXURE_BLANK_TEMPLATE_RP9) {
  process.env.AXURE_BLANK_TEMPLATE_RP9 = join(PKG_ROOT, 'toolchain', 'template', 'blank-rp9.rp');
}
if (!process.env.AXURE_APP_RP9) {
  const defaultSeeds = join(PKG_ROOT, 'seeds', 'Axure RP 9.app');
  if (existsSync(defaultSeeds)) process.env.AXURE_APP_RP9 = defaultSeeds;
}

const loadTc = async file => import(pathToFileURL(join(TC_SCRIPTS, file)).href);
const { readRecords, encodeRecord, replaceRecord } = await loadTc('rp-records.mjs');
const { parsePayload, encodePayload, field } = await loadTc('parse-payload.mjs');
const { createBlankProject } = await loadTc('create-blank-project.mjs');
const { writeNativeScene } = await loadTc('native-scene.mjs');
const { createPanel } = await loadTc('create-panel-clone.mjs');
const { fillPanelState } = await loadTc('fill-panel-state.mjs');
const { cloneLibraryWidget } = await loadTc('clone-library-widget.mjs');
const { setWidgetText } = await loadTc('set-widget-text.mjs');
const { addInteractions } = await loadTc('ix-actions.mjs');
const { readRp } = await loadTc('rp-read.mjs');
const { installRoot } = await loadTc('version.mjs');

export { createPanel, fillPanelState, addInteractions, readRp };

// ---- 1. Color & Native Scene Primitives ----
export function hexColor(hex, alphaOverride) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const a = alphaOverride !== undefined
    ? alphaOverride
    : (clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1);
  return { r, g, b, a };
}

export function box({
  name, x, y, w, h, fill = null, stroke = null, strokeWidth = 1, radius = 0,
  opacity = 1, visible = true, text = null, runs = null,
  fontSize = 14, fontWeight = 400, color = '#111827',
  hAlign = 0, vAlign = 1, family = 'PingFang SC',
}) {
  const item = {
    itemType: 1, type: 0, name, visible, opacity,
    rect: { location: { x, y }, size: { width: w, height: h } },
    corners: [radius, radius, radius, radius],
    backgroundFills: fill ? [{ type: 1, enabled: true, color: hexColor(fill) }] : [],
    strokes: stroke ? [{ fill: { type: 1, color: hexColor(stroke) } }] : [],
    strokeThickness: stroke ? strokeWidth : 0,
    borderSides: stroke ? 15 : 0,
    textAlignment: vAlign, // 1 = vertical center (DOA 10)
  };
  if (runs && runs.length) {
    item.text = {
      paragraphs: [{
        horizontalAlignment: hAlign, lineSpacing: 0,
        inlines: runs.map(rn => ({
          text: rn.text, family: rn.family || family, size: rn.size ?? fontSize,
          weight: rn.weight ?? fontWeight, style: 0,
          underline: Boolean(rn.underline), strikethrough: Boolean(rn.strikethrough),
          textColor: hexColor(rn.color || color),
        })),
      }],
    };
  } else if (text !== null && text !== undefined) {
    item.text = {
      paragraphs: [{
        horizontalAlignment: hAlign, lineSpacing: 0,
        inlines: [{
          text: String(text), family, size: fontSize, weight: fontWeight, style: 0,
          underline: false, strikethrough: false, textColor: hexColor(color),
        }],
      }],
    };
  }
  return item;
}

export function img({ name, x, y, w, h, asset, assetsDir, opacity = 1, visible = true }, imageMap) {
  if (!imageMap[asset]) {
    imageMap[asset] = readFileSync(join(assetsDir, asset)).toString('base64');
  }
  return {
    itemType: 1, type: 0, name, visible, opacity,
    rect: { location: { x, y }, size: { width: w, height: h } },
    corners: [0, 0, 0, 0],
    backgroundFills: [{ type: 3, enabled: true, image: asset }],
    strokes: [], strokeThickness: 0, textAlignment: 1,
  };
}

export const hotspot = (name, x, y, w, h, visible = true) => box({ name, x, y, w, h, visible });

// ---- 2. Reusable WeChat Mini Program Chrome (402 x 874) ----
export function emitStatusAndNav(items, imageMap, prefix, {
  assetsDir, mode = 'dark', title = '', hasBack = false, whiteBg = true, showCapsule = true,
}) {
  const isLight = mode === 'light';
  if (whiteBg && !isLight) {
    items.push(box({ name: `${prefix}_nav_bg`, x: 0, y: 0, w: 402, h: 88, fill: '#FFFFFF' }));
    items.push(box({ name: `${prefix}_nav_div`, x: 0, y: 87, w: 402, h: 1, fill: '#E8EEEC' }));
  }
  items.push(box({
    name: `${prefix}_st_time`, x: 24, y: 12, w: 56, h: 20,
    text: '9:41', fontSize: 15, fontWeight: 700, color: isLight ? '#FFFFFF' : '#111827', hAlign: 0, vAlign: 1,
  }));
  items.push(img({
    name: `${prefix}_st_icons`, x: 314, y: 15, w: 68, h: 14, assetsDir,
    asset: isLight ? 'status_icons_light.png' : 'status_icons_dark.png',
  }, imageMap));

  if (title) {
    items.push(box({
      name: `${prefix}_nav_title`, x: 96, y: 44, w: 210, h: 44,
      text: title, fontSize: 17, fontWeight: 700, color: isLight ? '#FFFFFF' : '#111827', hAlign: 1, vAlign: 1,
    }));
  }
  if (hasBack) {
    items.push(img({ name: `${prefix}_back_ic`, x: 14, y: 56, w: 20, h: 20, assetsDir, asset: 'ic_back.png' }, imageMap));
    items.push(box({
      name: `${prefix}_back_txt`, x: 34, y: 50, w: 40, h: 32,
      text: '返回', fontSize: 15, fontWeight: 500, color: '#111827', hAlign: 0, vAlign: 1,
    }));
    items.push(hotspot(`hot_${prefix}_back`, 8, 44, 78, 44));
  }
  if (showCapsule) {
    items.push(box({
      name: `${prefix}_wx_cap_bg`, x: 301, y: 50, w: 87, h: 32, radius: 16,
      fill: isLight ? '#0F172A' : '#FFFFFF', opacity: isLight ? 0.38 : 0.92,
      stroke: isLight ? '#94A3B8' : '#DCE5E1', strokeWidth: 1,
    }));
    items.push(box({
      name: `${prefix}_wx_cap_div`, x: 344, y: 58, w: 1, h: 16,
      fill: isLight ? '#94A3B8' : '#E2E8E5', opacity: isLight ? 0.55 : 1,
    }));
    items.push(img({ name: `${prefix}_wx_cap_more`, x: 313, y: 56, w: 20, h: 20, assetsDir, asset: isLight ? 'wx_more_light.png' : 'wx_more_dark.png' }, imageMap));
    items.push(img({ name: `${prefix}_wx_cap_target`, x: 356, y: 56, w: 20, h: 20, assetsDir, asset: isLight ? 'wx_target_light.png' : 'wx_target_dark.png' }, imageMap));
  }
}

export function emitHomeIndicator(items, prefix) {
  items.push(box({ name: `${prefix}_home_ind`, x: 134, y: 861, w: 134, h: 5, radius: 3, fill: '#111827', opacity: 0.2 }));
}

export function emitTabBar(items, imageMap, prefix, {
  assetsDir, activeKey = 'home', brand = '#20513F', brandSoft = '#E6F2ED',
  tabs = [
    { key: 'home', label: '首页', x: 8, icOff: 'tab_home.png', icOn: 'tab_home_on.png' },
    { key: 'cat', label: '分类', x: 86, icOff: 'tab_cat.png', icOn: 'tab_cat_on.png' },
    { key: 'msg', label: '消息', x: 240, icOff: 'tab_msg.png', icOn: 'tab_msg_on.png', badge: '2' },
    { key: 'mine', label: '我的', x: 318, icOff: 'tab_mine.png', icOn: 'tab_mine_on.png' },
  ],
  centerKey = 'pub',
}) {
  items.push(box({ name: `${prefix}_tb_bg`, x: 0, y: 790, w: 402, h: 84, fill: '#FFFFFF' }));
  items.push(box({ name: `${prefix}_tb_line`, x: 0, y: 790, w: 402, h: 1, fill: '#E5ECE9' }));

  for (const t of tabs) {
    const isAct = activeKey === t.key;
    items.push(img({ name: `${prefix}_tb_ic_${t.key}`, x: t.x + 27, y: 798, w: 22, h: 22, assetsDir, asset: isAct ? t.icOn : t.icOff }, imageMap));
    if (t.badge && !isAct) {
      items.push(box({
        name: `${prefix}_tb_sh15_${t.key}_b`, x: t.x + 43, y: 794, w: 14, h: 14, radius: 7,
        fill: '#EF4444', text: t.badge, fontSize: 9, fontWeight: 700, color: '#FFFFFF', hAlign: 1, vAlign: 1,
      }));
    }
    items.push(box({
      name: `${prefix}_tb_lbl_${t.key}`, x: t.x, y: 822, w: 76, h: 16,
      text: t.label, fontSize: 11, fontWeight: isAct ? 700 : 500, color: isAct ? brand : '#6B7280', hAlign: 1, vAlign: 1,
    }));
    if (!isAct) items.push(hotspot(`hot_${prefix}_tb_${t.key}`, t.x, 790, 76, 56));
  }
  if (centerKey) {
    items.push(box({ name: `${prefix}_tb_pub_sh15_halo`, x: 177, y: 792, w: 48, h: 48, radius: 24, fill: brandSoft }));
    items.push(box({ name: `${prefix}_tb_pub_sh15_bg`, x: 180, y: 795, w: 42, h: 42, radius: 21, fill: brand }));
    items.push(img({ name: `${prefix}_tb_ic_pub`, x: 191, y: 806, w: 20, h: 20, assetsDir, asset: 'tab_plus_white.png' }, imageMap));
    if (activeKey !== centerKey) items.push(hotspot(`hot_${prefix}_tb_${centerKey}`, 164, 790, 74, 58));
  }
  emitHomeIndicator(items, prefix);
}

// ---- 3. Native RP9 Builders (Blank, Inputs, Ellipses, Scrollbars) ----
export function createBlankBuffer() {
  const tmp = mkdtempSync(join(tmpdir(), 'rp9-blank-'));
  const f = join(tmp, 'blank.rp');
  try { createBlankProject(f, { version: 9 }); return readFileSync(f); }
  finally { rmSync(tmp, { recursive: true, force: true }); }
}

export function buildSceneBuffer(items, imageMap) {
  return writeNativeScene(createBlankBuffer(), { imageMap, masters: {}, scene: { items } });
}

export function addNativeInputs(buf, inputs) {
  if (!inputs.length) return buf;
  const rplibPath = join(installRoot(9), 'Libraries', 'Default.rplib');
  if (!existsSync(rplibPath)) throw new Error(`Missing Default.rplib seed at ${rplibPath}. Set AXURE_APP_RP9.`);
  const tmp = mkdtempSync(join(tmpdir(), 'rp9-inp-'));
  try {
    let step = 0;
    for (const inp of inputs) {
      const fIn = join(tmp, `s${step++}.rp`), fOut = join(tmp, `s${step++}.rp`), fTxt = join(tmp, `s${step++}.rp`);
      writeFileSync(fIn, buf);
      cloneLibraryWidget(rplibPath, fIn, fOut, {
        sourcePageName: 'Text Field', targetPageName: 'Page 1', name: inp.name,
        x: inp.x, y: inp.y, width: inp.w, height: inp.h,
        inputStyle: {
          fontSize: inp.fontSize ?? 14, fontWeight: inp.fontWeight ?? 400,
          color: inp.color ?? '#111827', align: inp.align ?? 'left', textPaddingX: inp.paddingX ?? 6,
        },
        placeholder: inp.placeholder ?? '',
      });
      setWidgetText(fOut, fTxt, 'Page 1', inp.name, inp.value ?? '');
      buf = readFileSync(fTxt);
    }
    return buf;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

export function patchEllipses(buf) {
  for (let g = 0; g < 60; g++) {
    const recs = readRecords(buf);
    let changed = false;
    for (const r of recs) {
      if (!['Axure:Page', 'Axure:PanelState'].includes(r.className)) continue;
      const p = parsePayload(r);
      let dirty = false;
      for (const o of p.objects.values()) {
        if (o.className !== 'Axure:DiagramObject:VectorShape') continue;
        const n = field(field(o.body, 'name-block') ?? {}, 'text')?.text ?? '';
        const m = n.match(/_sh(\d+)_/);
        if (m) {
          const s = field(o.body, 'Shape');
          if (s && s.value !== Number(m[1])) { s.value = Number(m[1]); dirty = true; }
        }
      }
      if (dirty) { buf = replaceRecord(buf, r, encodeRecord(r, r.strings, encodePayload(p.roots))); changed = true; break; }
    }
    if (!changed) break;
  }
  return buf;
}

export function setPanelScrollbarsInStage(buf, panelName, scrollbars = 2) {
  const recs = readRecords(buf);
  const pageRec = recs.find(r => r.className === 'Axure:Page');
  const pg = parsePayload(pageRec);
  const panel = [...pg.objects.values()].find(o =>
    o.className === 'Axure:DiagramObject:DynamicPanel' &&
    field(field(o.body, 'name-block') ?? {}, 'text')?.text === panelName
  );
  if (!panel) throw new Error(`DynamicPanel "${panelName}" not found`);
  field(panel.body, 'scrollbars').value = scrollbars;
  return replaceRecord(buf, pageRec, encodeRecord(pageRec, pageRec.strings, encodePayload(pg.roots)));
}

// ---- 4. Lossless GUID-Preserving 1-by-1 Record Splice ----
const guidsOf = g => g?.roots?.find(n => n.tag === 30)?.values ?? [];
const pkgGuidOf = g => guidsOf(g)[(g?.roots?.find(n => n.tag === 18)?.value ?? 2) - 1];

export function inspectTargetGuids(buf, pageName) {
  const recs = readRecords(buf);
  const docRec = recs.find(r => r.className === 'Axure:DesignDocument');
  const doc = parsePayload(docRec);
  const dg = guidsOf(doc);
  const info = [...doc.objects.values()].find(o =>
    o.className === 'Axure:PackageInfo' &&
    field(o.body, 'package-name')?.text === pageName &&
    docRec.strings[field(o.body, 'package-id').values[0] - 1] === 'Axure:Page'
  );
  if (!info) throw new Error(`Page "${pageName}" not found in DesignDocument`);
  const pageGuid = dg[field(info.body, 'package-id').values[1] - 1];
  const panelMap = new Map();
  for (const it of field(info.body, 'root-panel-infos')?.items ?? []) {
    const dpi = doc.objects.get(it.value);
    const pName = field(dpi.body, 'name')?.text;
    const stMap = new Map();
    for (const p of field(dpi.body, 'panel-diagram-infos')?.items ?? []) {
      const pdi = doc.objects.get(p.value);
      stMap.set(field(pdi.body, 'name')?.text, dg[field(pdi.body, 'PackageId').values[1] - 1]);
    }
    panelMap.set(pName, stMap);
  }
  return { pageGuid, panelMap };
}

export function splicePageInPlace(workingBuf, stageBuf, pageName) {
  const { pageGuid: origPageGuid, panelMap } = inspectTargetGuids(workingBuf, pageName);
  const sRecs = readRecords(stageBuf);
  const sPageRec = sRecs.find(r => r.className === 'Axure:Page');
  const sPageGraph = parsePayload(sPageRec);
  const guidRemap = new Map([[pkgGuidOf(sPageGraph), origPageGuid]]);

  const sStateByGuid = new Map();
  for (const r of sRecs) {
    if (r.className !== 'Axure:PanelState') continue;
    const g = parsePayload(r);
    sStateByGuid.set(pkgGuidOf(g), { rec: r, graph: g });
  }
  const sPageGuids = guidsOf(sPageGraph);
  for (const obj of sPageGraph.objects.values()) {
    if (obj.className !== 'Axure:DiagramObject:DynamicPanel') continue;
    const pName = field(field(obj.body, 'name-block') ?? {}, 'text')?.text;
    const origStates = panelMap.get(pName);
    if (!origStates) throw new Error(`Panel "${pName}" is not registered on "${pageName}" in DesignDocument`);
    for (const pair of field(obj.body, 'panel-diagrams')?.items ?? []) {
      const stGuid = sPageGuids[pair.values[1] - 1];
      const stEntry = sStateByGuid.get(stGuid);
      const pd = [...stEntry.graph.objects.values()].find(o => o.className === 'Axure:PanelDiagram');
      const stName = field(pd.body, 'Name')?.text;
      const origStGuid = origStates.get(stName);
      if (!origStGuid) throw new Error(`State "${pName}(${stName})" not registered on "${pageName}"`);
      guidRemap.set(stGuid, origStGuid);
    }
  }
  const applyRemap = graph => {
    const tbl = guidsOf(graph);
    for (let i = 0; i < tbl.length; i++) if (guidRemap.has(tbl[i])) tbl[i] = guidRemap.get(tbl[i]);
  };

  // Replace Page record (re-read fresh offsets)
  applyRemap(sPageGraph);
  {
    const wRecs = readRecords(workingBuf);
    const tRec = wRecs.find(r => r.className === 'Axure:Page' && pkgGuidOf(parsePayload(r)) === origPageGuid);
    workingBuf = replaceRecord(workingBuf, tRec, encodeRecord(sPageRec, sPageRec.strings, encodePayload(sPageGraph.roots)));
  }
  // Replace each PanelState record ONE BY ONE (re-read fresh offsets each time!)
  for (const [stGuid, { rec: sRec, graph: sGraph }] of sStateByGuid.entries()) {
    const origStGuid = guidRemap.get(stGuid);
    applyRemap(sGraph);
    const wRecs = readRecords(workingBuf);
    const tStRec = wRecs.find(r => r.className === 'Axure:PanelState' && pkgGuidOf(parsePayload(r)) === origStGuid);
    workingBuf = replaceRecord(workingBuf, tStRec, encodeRecord(sRec, sRec.strings, encodePayload(sGraph.roots)));
  }
  return workingBuf;
}

// ---- 5. Zero-Orphan Interaction Helpers (replaceEvent: false) ----
export const bindClick = (buf, page, widget, actions) =>
  addInteractions(buf, { page, widget }, [{ event: 'OnClick', cases: [{ description: 'Click', actions }] }], { replaceEvent: false, version: 9 }).file;

export const bindPageLoad = (buf, page, actions) =>
  addInteractions(buf, { page }, [{ event: 'OnLoad', cases: [{ description: 'PageLoad', actions }] }], { replaceEvent: false, version: 9 }).file;
