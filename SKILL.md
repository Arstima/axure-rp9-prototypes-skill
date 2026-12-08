---
name: axure-rp9-prototypes
description: Build and polish native Axure RP9 (.rp) prototypes with authentic WeChat Mini Program / iOS app visual fidelity, lossless page splicing, native TextBox/DynamicPanel seeds, and automated crash-safety + visual verification. Use when creating or refining Axure RP9 mobile UI prototypes, PRD pages, flowcharts, or repeaters.
---

# Axure RP9 Prototypes — Skill v5 (Mini-Program Hi-Fi + Lossless Splice)

> **What changed in v5 (why weaker/faster models can now hit shipped-app quality):**
> v4 relied on the RP/1 `phone-shell` auto-layout macro, which produced crude double-headers, muddy default themes, misaligned icons, top-aligned text (`vAlign=0`), and broken gaps.
> **v5 introduces a direct pixel-exact Native Scene Component Kit (`scripts/mp_kit.mjs` + `scripts/mp_assets.py`) + Lossless GUID-Preserving Splice + Visual CJK Renderer (`scripts/inspect_pages.mjs` + `scripts/render_rp_pages.py`) + Deep RP9 Crash Verifier (`scripts/verify_rp9_deep.mjs`).**
> Do **NOT** invent raw `.rp` structures or hand-calculate every chrome widget from scratch — import `scripts/mp_kit.mjs` and follow the 5-step closed loop below.

---

## 0. Hard Rules (Never Violate)

1. **Never overwrite user deliverables.** Always copy the input `.rp` to a backup first and write every build to a fresh filename (`*-v2.rp`).
2. **Stay in RP9 (`ac ef 09 00`).** Never deliver RP11 files to an RP9 user.
3. **Never ship lookalike inputs/panels when native seeds are available.** Seeds are bundled at `<pkg>/seeds/Axure RP 9.app/Contents/Resources/DefaultSettings/` (`Libraries/Default.rplib` + `Training/RP9 Tour.rp`). Set `AXURE_APP_RP9` to `<pkg>/seeds/Axure RP 9.app` and `AXURE_BLANK_TEMPLATE_RP9` before importing toolchain scripts. Refresh seeds with `bash tools/get-rp9-seeds.sh` if needed.
4. **Never claim "works in Axure" without real RP9 opening.** State clearly what passed record-level verification (`verify_rp9_deep.mjs`) and what awaits the user's real-Axure `F5` check. Label all rendered PNG previews explicitly as **data renders from `.rp` records, not Axure screenshots**.
5. **Visual inspection is mandatory.** Before delivering ANY mobile UI `.rp`, render the built pages with `inspect_pages.mjs` + `render_rp_pages.py` and visually inspect EVERY page for text clipping, opacity dimming, tofu glyphs (`▯`), or overlaps.

---

## 1. Choose the Right Build Route

| Task | Route to Use |
|---|---|
| **Mobile App / WeChat Mini Program UI (High-Fidelity)** | **v5 Native Scene Kit** (`scripts/mp_kit.mjs` + `scripts/mp_assets.py`) → direct `writeNativeScene` + `createPanel` + `fillPanelState` + `cloneLibraryWidget` + `addInteractions`. **Do NOT use RP/1 `phone-shell` for hi-fi mobile UI.** |
| **Refining specific pages inside an existing multi-page `.rp`** | Build each target page as a clean stage buffer, then splice **one record at a time** via `splicePageInPlace()` (preserves all Page/PanelState GUIDs, Panel Registry, GlobalVariables, and untouched pages). See `references/lossless-splice-protocol.md`. |
| **Wide PRD pages / Flowcharts / Repeaters** | Use v4 RP/1 DSL (`toolchain/scripts/proto.mjs`) + post-processors (`tools/set_shape2.mjs` for flowchart shapes `0/11/13/15`, `tools/flip_layout.mjs` for horizontal repeaters). See `references/rp1-dsl.md` & `references/shape-enum.md`. |

---

## 2. The 5-Step Mini-Program Hi-Fi Workflow (For Any Model)

Follow these 5 steps in order — do not skip step 4 or 5:

### Step 1 — Audit Existing Target File (When Refining)
If refining an existing `.rp`, inspect target pages first (page GUIDs, `DynamicPanel` names + state names + state GUIDs in `DesignDocument`, and existing `TextBox` names):
```sh
node toolchain/bin/axure.mjs rp-read <input.rp>
node scripts/inspect_pages.mjs <input.rp> <out_before_dir> "PageA,PageB"
python scripts/render_rp_pages.py <out_before_dir>
```
Read the rendered PNGs to diagnose exact visual flaws before touching code.

### Step 2 — Generate 2x Retina Assets (`scripts/mp_assets.py`)
Run the bundled asset generator (customizable with `--brand "#20513F"`) to produce 4x-supersampled anti-aliased icons (iOS status bar icons, WeChat capsule `••• | ◎` glyphs, back chevron, search icon, tab bar active/inactive icons, brand squircle logo, and rounded-top product photos):
```sh
python scripts/mp_assets.py --out <assets_dir> --brand "#20513F" --photos <raw_photos_dir>
```
**Pillow Pitfall:** Never draw translucent highlights directly onto an `RGBA` gradient with `ImageDraw.Draw(grad).ellipse(..., fill=(255,255,255,22))` — Pillow replaces alpha instead of blending! Always draw onto a transparent overlay and call `grad.alpha_composite(overlay)`.

### Step 3 — Assemble Pages Using `scripts/mp_kit.mjs`
Read `references/miniprogram-ui-system.md` for the exact `402×874` grid and design tokens, then compose each page with `mp_kit.mjs` helpers:
- `emitStatusAndNav(items, imageMap, prefix, { mode, title, hasBack, showCapsule })`
- `emitTabBar(items, imageMap, prefix, activeTab)` (full-width `402×84` docked at `y=790..874` + Home Indicator)
- `emitProductCard(...)`, `emitSegmentedControl(...)`, `emitFormField(...)`, `hotspot(...)`
- `addNativeInputs(buf, [...])` (clones genuine `TextBox` with `PlaceholderText`)
- `createPanel` + `fillPanelState` + `setPanelScrollbars(buf, panelName, 2)` (for vertical scrollable feeds)
- `patchEllipses(buf)` (patches `Shape=15` for any widget matching `_sh15_` across **both** `Axure:Page` and `Axure:PanelState`!)

### Step 4 — Splice & Bind Interactions (Zero-Orphan Safe)
- Splice pages into a fresh copy of the base `.rp` using `splicePageInPlace(workingBuf, stageBuf, pageName)` (re-reads `workingBuf` before every single `replaceRecord`!).
- Bind all interactions directly on the spliced `workingBuf` using `bindClick` / `bindPageLoad` with **`replaceEvent: false`** (avoids the `add-interaction.mjs --replace-event` orphan `Axure:Node` crash bug!).
- Always put interactive `OnClick` on a **top-most transparent `hotspot`** covering the whole button/card/row so child labels/icons never swallow clicks.

### Step 5 — Mandatory Deep Verification & Visual Inspection
Run BOTH structural and visual verification before delivering:
```sh
node scripts/verify_rp9_deep.mjs <output.rp>
node tools/dump_panel_state_info.mjs <output.rp>
node scripts/inspect_pages.mjs <output.rp> <out_after_dir> "PageA,PageB,..."
python scripts/render_rp_pages.py <out_after_dir>
```
**Gate to pass before delivery:**
- `problems=0`, `danglingRefs=0`, `sentinelSlotsNonZero=0`
- `DesignDocument` `DynamicPanelInfo` registry 100% matches real page panels & state GUIDs (blocks RP9 `kFkg.kFka` crash)
- Zero orphan `Axure:Node` objects across all records
- Scrollable feed panels have `scrollbars=2` and content height strictly > panel height
- Visual inspection of rendered PNGs confirms zero tofu (`▯`), zero dimmed text on translucent pills, zero overlaps, and crisp alignment.

---

## 3. Critical RP9 Visual & Technical Gotchas (Verified)

1. **`opacity` dims text too!** Never put `opacity < 1` on a `VectorShape` that also holds text (e.g., translucent badge on a banner/photo). Always emit **two separate widgets**: a translucent background `box` (`opacity: 0.25`, no text) + a fully opaque text `box` (`opacity: 1`, `fill: null`) on top!
2. **Vertical centering (`textAlignment: 1`)**: `DOA 10 = 1` is vertical center; `0` is top-aligned. `mp_kit.mjs` defaults `vAlign = 1` on every widget so buttons/pills never hug the top edge.
3. **Avoid missing Windows CJK glyphs**: Never use `▾` (`U+25BE`) or color emojis in native RP9 text — they render as `▯` tofu boxes or shift baselines on Windows. Use `›` (`U+203A`), `‹` (`U+2039`), `·` (`U+00B7`), or 2x PNG vector icons.
4. **Stacked toggles at identical `(x,y)`**: For checkboxes (`记住密码`) or fav buttons (`收藏 / 已收藏`), place the unchecked and checked widgets at the **exact same `(x, y)`** (`visible: true` vs `visible: false`) and use plain `toggle` actions (`duration: 0, animation: 'none'`). Never place them side-by-side in flow layout.
5. **Never edit page folders directly in sitemap records**, never use `move` on hover/press (swallows click / climbs), and never batch `replaceRecord` without re-reading the buffer.

---

## 4. Package Contents

| Path | Purpose |
|---|---|
| `SKILL.md` | This master workflow & ruleset (v5) |
| `CHECKLIST.md` | Pre-delivery structural & real-Axure checklist |
| `references/miniprogram-ui-system.md` | Exact `402×874` WeChat Mini Program layout grid, palette system & anti-slop rules |
| `references/lossless-splice-protocol.md` | GUID-preserving 1-by-1 record splicing & crash-prevention protocol |
| `references/rp1-dsl.md`, `shape-enum.md`, `native-seeds.md`, `dynamic-panels.md`, `honesty-rules.md` | v4 RP/1 DSL, flowchart shapes, seeds, dynamic panels & honesty disclosure references |
| `scripts/mp_kit.mjs` | Zero-hardcoding reusable Mini-Program component & splice library |
| `scripts/mp_assets.py` | 4x-supersampled Retina PNG icon, capsule, banner & rounded-photo generator |
| `scripts/verify_rp9_deep.mjs` | Deep RP9 crash-safety verifier (3-zeros + Panel Registry + Orphan Nodes + Links + Scrollbars) |
| `scripts/inspect_pages.mjs` + `scripts/render_rp_pages.py` | Binary `.rp` → CJK PNG visual verifier (multi-run rich text, strikethrough, `PlaceholderText`, ellipses) |
| `toolchain/` + `tools/` | Bundled zee-rp v0.2.1 compiler, record API, blank RP9 template, and patch tools |
