# Build checklist — run after every build, before delivery

Copy this list into your working notes and tick every item. A build is not
done until every box is checked. `rp-read` passing is **necessary, not
sufficient** — it is structural validation only. The final open-in-Axure
check stays with the user when this machine has no Axure installed.

## 0. Environment (once per machine)

- [ ] Node.js ≥ 18 (`node --version`) and Python 3 with Pillow
  (`python3 -c "import PIL"`). Without Pillow the compile fails.
- [ ] `AXURE_BLANK_TEMPLATE_RP9` points at a real RP9 blank file
  (bundled: `toolchain/template/blank-rp9.rp`). The file is a template —
  **never overwrite it**; builds write to a different path.
- [ ] If the spec uses `input` or `dynamic-panel` nodes: `AXURE_APP_RP9`
  points at a fake install root holding the seeds
  (`tools/get-rp9-seeds.sh` installs them; verify md5s — see
  `references/native-seeds.md`). Without seeds those nodes fail or fall
  back to lookalikes — **never ship a fallback while claiming a native
  control**.

## 1. Compile

- [ ] Target `.rp` deleted before compiling (the tools refuse to
  overwrite: `E_OUTPUT_EXISTS` / `E_NATIVE_DRIFT_PROTECTED`).
- [ ] Compile command used the right entry point:
  - RP/1 spec (`.rp1`): `node toolchain/scripts/proto.mjs generate
    --out-dir <dir> --out-rp <file.rp> --spec <file.rp1> --theme mobile-hifi`
  - JSON spec: pipe
    `{"type":"generate-prototype","inputHashes":{},"arguments":{"source":"<spec.json>","output":"<file.rp>","template":"<template.rp>"}}`
    into `node toolchain/scripts/prototype-worker.mjs`
    (omitting `"inputHashes":{}` throws).
- [ ] Compile exit code 0. If it fails on the one-screen gate, the
  phone-shell page is too tall — split the content across pages, do not
  shrink the font to fit.

## 2. Post-processing (only the steps your build needs)

- [ ] Flowchart pages: `node tools/set_shape2.mjs <in.rp> <out.rp>` and
  the printed `name=>Shape` mapping matches the design (15 = ellipse,
  11/13 = diamond halves, 0 = rectangle). Re-run after every rebuild —
  the compiler resets shapes to 0.
- [ ] Repeater pages: `node tools/flip_layout.mjs <in.rp> <out.rp>
  <items-per-row> <column-gap>` (1201=false horizontal, 1200=items/row,
  1202=column gap, 1203=row gap). Verify with
  `node tools/diff_repeater_props.mjs` if you have a probe file.
- [ ] Dynamic-panel content: `fill-panel-state` from a feed-source file,
  then `set_panel_scrollbars` if the panel must scroll. Panel names must
  be the full compiled name (`panel-<id>-<hash>`), not the short id.
- [ ] Animations (if any): `add-interaction.mjs --replace-event`, fresh
  output path per call. `--replace-event` leaves orphaned old action
  objects — harmless, `rp-read` problems stay 0.

## 3. `rp-read` validation

Run `node toolchain/bin/axure.mjs rp-read <file.rp>` and check:

- [ ] `problems=0` and `danglingRefs=0` (any non-zero value blocks delivery).
- [ ] Page count matches the spec (and the page order matches the
  spec's directory).
- [ ] Widget / interaction / action counts are in the expected range —
  a sudden drop usually means a page failed to build or a panel was not
  filled.
- [ ] `dynamicPanels` / `panelStates` match the spec's `dynamic-panel`
  nodes; `globalVariables` matches the spec's variables (if any).
- [ ] `rp-read` lists TextBox widgets where the spec had `input` nodes
  (proves the seeds were actually used).
- [ ] No cluster of elements at the origin (0,0) — that is a coordinate
  fault, not a layout choice.
- [ ] Flowchart connectors: every sloped connector is one diagonal line
  with one triangle arrowhead at its true end; count sloped connectors
  separately and check each against the source direction.
- [ ] All docks at y=814 (bottom 870, 12px above the home indicator)
  after the dock-pinning pass.

## 4. Content checks

- [ ] No occurrence of a forbidden product name (for variants: zero
  occurrences of the user's own product name — grep the spec).
- [ ] No placeholder / tofu text; Chinese renders (the toolchain's own
  preview PNGs render Chinese as tofu — never deliver them; render
  previews yourself and label them as renders, not Axure screenshots).
- [ ] No half-built file reused from another session unless the user
  asked for it.

## 5. Real-Axure check (user's machine — say plainly if not done)

- [ ] The file opens in real Axure RP9 (not just `rp-read`).
- [ ] Every goto lands on the right page; every button that should do
  something does it.
- [ ] Inputs accept typing; dynamic panels switch states; the banner
  advances on its own if it is supposed to; the feed scrolls.
- [ ] Flowchart shapes are ellipses / diamonds / cylinders in the
  player (the compile preview draws them as boxes — that is expected).
- [ ] Repeater hover shows the ring/shadow and never moves the card;
  clicking a card opens the right detail.
- [ ] Anything that failed here goes back to §1 as a bug — record-level
  audits do not catch modal, mask, or press bugs. Never claim "works"
  before this check.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `E_OUTPUT_EXISTS` / `E_NATIVE_DRIFT_PROTECTED` | Target file already exists | Delete the target `.rp` first, then rebuild |
| `缺少 … 的空白工程模板` | `AXURE_BLANK_TEMPLATE_RP9` not set or points at a non-RP9 file | Export it to `toolchain/template/blank-rp9.rp` (or your own RP9 blank) |
| `no_container_overflow` gate failure | Phone-shell page taller than one screen (~664px body) | Split the content across pages |
| `E_PROPERTY` on a node | Attribute not valid for that node (e.g. `strokeWidth` on `list-item`, `textPaddingX`) | Remove the attribute; see `references/rp1-dsl.md` |
| `E_TYPE` on a box | `fill: null` in JSON | Omit the `fill` key entirely for a transparent fill |
| `Expected one manifest reference, found 0` after a second `replaceRecord` | Offsets shift after each replacement (LZ4 manifest `dataStart` changes) | Replace one page at a time and re-read the file after each replace — never batch replacements in reverse-offset order |
| Button / list-item / tab-bar shows no icon | `icon=` is silently dropped by the renderer | Compose the icon button (box + standalone `icon` node + label) |
| Pressed button shows feedback but does not navigate | MouseDown/Up **move** actions swallow the click in real RP9 | Remove all press-move actions; use MouseDown style only, no move |
| Hover makes cards climb and stick | Move on MouseOver/MouseOut re-triggers | Hover = show/hide only, never move |
| Repeater items far too wide | Template root stretched to repeater width | Make the template root a `stack` so children keep their own width |
| `input` / `dynamic-panel` builds a lookalike or fails | No seeds (`AXURE_APP_RP9` unset or wrong) | Run `tools/get-rp9-seeds.sh`, set the variable, rebuild |
| `ModuleNotFoundError: PIL` / `No module named PIL` | Pillow missing | `pip install Pillow` (also `numpy`, `scipy` only if you use the trace feature) |
| `E_SOURCE_IO … assets/mobile-primitives/manifest.json` | Toolchain copied without its `assets/` | Copy the whole `toolchain/` directory, including `assets/` |
| Chinese shows as tofu in a preview PNG | Toolchain preview font has no CJK | Render previews yourself with a CJK font; never deliver toolchain previews |
