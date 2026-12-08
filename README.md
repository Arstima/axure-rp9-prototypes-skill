# axure-rp9-prototypes-skill

**全 agent 通用，在 Linux 环境无需安装 Axure 本体即可运行。仅适配 Axure RP 9，面向相关课程作业场景；种子文件已随包提供。更全的工具链（如 return_rp）面向新版本，本 skill 只专注 RP9。**

Build and polish **native Axure RP9 (`.rp`) prototypes** with authentic WeChat Mini Program / iOS app visual fidelity, lossless page splicing, native TextBox / DynamicPanel seeds, and automated crash-safety + visual verification.

> **中文简介**：这是一套让 AI 直接生成原生 Axure RP9 原型文件的技能包。输出的是真正的 `.rp` 文件——在 Axure RP 9 里能打开、元件能选中、文字能改、交互能点，不是 HTML 截图也不是内联框架。做法是把 `.rp` 二进制格式逆向出来，再围绕它建生成与校验工具链。

## What it does

- **Mobile / mini-program hi-fi UI** — pixel-exact native scene components (status bar, nav bar, tab bar, product cards, segmented controls, forms) via `scripts/mp_kit.mjs`.
- **PRD pages, flowcharts, repeaters** — wide pages, native flowchart shapes, and real repeaters (horizontal wrap, datasets) via the RP/1 DSL + post-processors.
- **Native inputs & dynamic panels** — genuine `TextBox` and multi-state `DynamicPanel` cloned from Axure RP 9's own library files (seeds), not lookalike boxes.
- **Lossless splice** — refine one page inside a large multi-page `.rp` without breaking the rest: page/panel GUIDs, panel registry and global variables are preserved.
- **Deep verification** — catches the crashes that Axure's own `problems=0` misses: panel-registry drift, orphan nodes, wrong scrollbars — plus a visual renderer that turns `.rp` records into PNGs for inspection before delivery.

## Prerequisites

| Requirement | Notes |
|---|---|
| Node.js ≥ 18 | Runs the compiler and verification scripts |
| Python 3 + Pillow | Asset generation (`mp_assets.py`) and rendering (`render_rp_pages.py`) |
| Blank RP9 template | **Bundled** at `toolchain/template/blank-rp9.rp` — never overwrite it |
| Axure RP 9 seeds | **Bundled** at `seeds/Axure RP 9.app/Contents/Resources/DefaultSettings/` (`Libraries/Default.rplib` + `Training/RP9 Tour.rp`). Set `AXURE_APP_RP9` to `seeds/Axure RP 9.app`. Only needed for native input / dynamic-panel nodes; without seeds, input/panel nodes fall back to static lookalikes. Refresh with `bash tools/get-rp9-seeds.sh` if needed. |

No Axure installation is required to *generate* files. A real Axure RP 9 is still needed for the final open-and-click acceptance check.

## Quickstart

```sh
git clone https://github.com/Arstima/axure-rp9-prototypes-skill.git
cd axure-rp9-prototypes-skill

# Point the tools at the bundled template (all three vars are optional;
# defaults resolve to the package root). See config.env.example.
cp config.env.example config.env
source config.env

# Build the minimal example end to end
bash examples/minimal/compile.sh

# Verify what you built
node scripts/verify_rp9_deep.mjs <output.rp>
node scripts/inspect_pages.mjs <output.rp> <out_dir> "PageA,PageB"
python scripts/render_rp_pages.py <out_dir>
```

Read `SKILL.md` for the full 5-step workflow and `CHECKLIST.md` before delivering anything.

## Repository layout

| Path | Purpose |
|---|---|
| `SKILL.md` | Master workflow & ruleset (v5) |
| `CHECKLIST.md` | Pre-delivery structural & real-Axure checklist |
| `references/` | Design system, splice protocol, DSL, shape enum, seeds, honesty rules |
| `scripts/` | `mp_kit.mjs` (scene kit), `mp_assets.py` (retina assets), `verify_rp9_deep.mjs` (crash verifier), `inspect_pages.mjs` + `render_rp_pages.py` (visual verifier) |
| `toolchain/` | Bundled zee-rp v0.2.1 compiler, record API, blank RP9 template, patch tools |
| `tools/` | Repeater layout flip, shape patching, scrollbar fixes, registry fixes, seed fetcher |
| `examples/` | Minimal example, UI probe, dynamic-panel probe |

## Verified results

Sample projects built with this skill (verified in real Axure RP 9 unless noted):

| Deliverable | Scale | Check |
|---|---|---|
| Mini-program 3-page demo | 3 pages, multi-state panels | problems 0, registry 100%, deep verify ok |
| Merged multi-section file | 40+ pages | problems 0 |
| Marketplace rebuild from supplied materials | 20 pages | problems 0, dangling refs 0 |
| Repeater grid demo | 2 pages, real repeater with dataset | problems 0 |

## Honesty notes

- Record-level verification (`problems=0`) is **not** proof a file opens in Axure. Always do a real RP9 open-and-click check before calling a file done.
- Rendered PNG previews are **data renders from `.rp` records, not Axure screenshots** — label them as such.
- RP9 native `TextBox` has no password masking; liquid-glass blur is baked into images, not live.
- The `.rp` format work here is independent reverse engineering. This project is **not affiliated with Axure** or endorsed by it.

## Credits & references

- [zee-rp](https://github.com/LilZeeCN/zee-rp) (MIT, © LilZeeCN) — the bundled compiler under `toolchain/` (v0.2.1). The skill builds on it with a native scene-component kit, lossless splicing and deep verification.
- [Axure RP 9](https://www.axure.com) (Axure Software Solutions) — the `.rp` format and the native `TextBox` / `DynamicPanel` seed files come from Axure's official RP 9 installer (build 3754). This project is independent reverse engineering and is **not affiliated with Axure** or endorsed by it.
- The v5 skill package was developed with **Gemini (Carbon)** and supplied by the author for this repository.
- Related work (not bundled, listed for comparison): [AxureRP-return-rp](https://github.com/karlmoriaty/AxureRP-return-rp) (MIT) — AI canvas compiling to native `.rp`; [axure-mcp](https://github.com/NaIWaniubi/axure-mcp) — drives a real licensed Axure RP 9 through a C# bridge.

## License

MIT — see [LICENSE](LICENSE). The bundled compiler under `toolchain/` is [zee-rp](https://github.com/LilZeeCN/zee-rp) (MIT, © LilZeeCN), included with attribution.
