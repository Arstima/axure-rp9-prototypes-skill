# Lossless Record-Level Splice Protocol (RP9 Crash-Proof)

When refining selected pages inside an existing multi-page `.rp` file (e.g., polishing 13 mobile pages inside a 46-page PRD + Flowchart + Admin file), **never use `merge-pages.mjs` to rebuild the whole file** — it remaps all GUIDs and breaks cross-page links, global variables, and custom flowchart shapes.

Instead, use the **GUID-Preserving 1-by-1 Record Splice Protocol** implemented in `scripts/mp_kit.mjs`.

---

## Why This Protocol Never Crashes Axure RP9

1. **Zero `DesignDocument` Registry Drift (`kFkg.kFka` Crash Prevention)**
   - In RP9, `DesignDocument` stores `PackageInfo.root-panel-infos -> DynamicPanelInfo -> PanelDiagramInfo`.
   - If a rebuilt page keeps the **exact same `DynamicPanel` widget names** and **exact same state names** as the original page, and remaps its compiled `Page` GUID and `PanelState` GUIDs back to the original GUIDs in `DesignDocument`, then **`DesignDocument` does not need to be modified at all** and manifest parent-child topology remains 100% intact.

2. **One `replaceRecord` at a Time (LZ4 Manifest Offset Safety)**
   - Every `replaceRecord` re-encodes the LZ4-compressed manifest, shifting `dataStart` and all subsequent record offsets.
   - **Rule:** Re-run `readRecords(workingBuf)` immediately before **every single** `replaceRecord` call (both for each `Axure:Page` and for each `Axure:PanelState`).

3. **Bind Interactions Directly on the Spliced File with `replaceEvent: false`**
   - Newly spliced stage pages start with **0 interactions**.
   - Calling `addInteractions(workingBuf, { page, widget }, events, { replaceEvent: false, version: 9 })` directly on `workingBuf`:
     - Automatically resolves every `{ type: 'link', page: 'TargetPage' }` to the target page's **true existing GUID** in `workingBuf`.
     - Never invokes `--replace-event`, completely avoiding the orphan `Axure:Node` bug in `roots`.

4. **Patch Ellipses (`Shape=15`) Across Both `Page` and `PanelState`**
   - `tools/set_shape2.mjs` only scans `Axure:Page` records.
   - `mp_kit.mjs`'s `patchEllipses(buf)` scans **both** `Axure:Page` and `Axure:PanelState` records so circular avatars inside DynamicPanel feeds also receive native `Shape=15`.

5. **Post-Splice Mandatory Verification (`scripts/verify_rp9_deep.mjs`)**
   - Verifies `problems=0`, `danglingRefs=0`, `sentinelSlotsNonZero=0`.
   - Verifies every `DynamicPanelInfo` in `DesignDocument` matches a real `DynamicPanel` widget by exact name, state count, state names, and `PanelState` package GUIDs.
   - Verifies every `Axure:Node` in `roots` of every record is listed in its `parent-node`'s `children` (zero orphans).
   - Verifies scrollable panels have `scrollbars=2`.
