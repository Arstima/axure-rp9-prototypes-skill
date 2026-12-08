# Genuine RP9 seeds for native TextBox and DynamicPanel

## The problem the seeds solve

The generation toolchain builds native widgets by **cloning** them from a
seed: it needs one genuine example of the widget type to copy. A native
TextBox is cloned from Axure's `Default.rplib`; a native DynamicPanel is
cloned from the "Discount Panel" in Axure's Training/RP9 Tour file. With
no seed on disk, the toolchain cannot emit those types at all — which is
why an earlier version of this skill said they could not be built.

## Where genuine seeds come from

Genuine RP9 seeds come from **Axure's own RP9 installer** (build 3754).
The installer is a WiX Burn bundle: carve the cabinet, unpack the MSI,
and extract the library and training files. Do not take seeds from a
random download: GitHub libraries are almost all RP10/11 ZIP format
(`PK` magic) and the toolchain's reader rejects them regardless of star
count — see `references/supplied-materials.md` for the check.

The two files that matter:

| Seed file | Supplies | Used for |
|---|---|---|
| `Default.rplib` (from the installer's `DefaultSettings/Libraries/`) | Native TextBox (and the rest of the default widget library) | Every `input` node in a spec |
| `Training/RP9 Tour.rp` (from the installer's `DefaultSettings/Training/`) | Native DynamicPanel ("Discount Panel", 1 state, works as the clone template) | Every `dynamic-panel` node in a spec |

Also useful from the same installer: the Flow and Icons libraries, for
reference only — flowchart shapes are still built by composition (see
`references/shape-enum.md`), because the toolchain's shape route does not
clone library shapes.

## Setup

Install the seeds with the bundled script (it downloads the official RP9
installer, extracts the two files, and verifies them by md5):

```sh
bash tools/get-rp9-seeds.sh
export AXURE_APP_RP9="$PWD/seeds/Axure RP 9.app"
```

Keep a **fake install root** — a directory shaped like an Axure install,
holding the two seed files at the paths the toolchain expects:

```
<axure-app-root>/
  Contents/Resources/DefaultSettings/
    Libraries/Default.rplib
    Training/RP9 Tour.rp
```

Point the toolchain at it with the environment variable:

```sh
AXURE_APP_RP9=<axure-app-root>
```

Build with that variable set. With it, an `input` node in RP/1 becomes a
native TextBox (plus its background rect, no wrapper needed) and a
`dynamic-panel` node with `:state` children becomes a real multi-state
panel. Without it, the build either fails on those nodes or falls back to
lookalikes — check the build log, and never ship a fallback while
claiming a native control.

## Verifying the seeds

- `Default.rplib` must start with the bare-stream magic `ac ef`, not
  `PK`. Check with `tools/check_rplib.py`.
- `RP9 Tour.rp` must open in `rp-read` and contain a DynamicPanel.
- After a build, confirm the native types in the output: `rp-read` lists
  TextBox widgets where the spec had `input` nodes, and panel/state counts
  match the spec's `dynamic-panel` nodes. `tools/check_textbox.mjs`-style
  record checks (TextBox class present, panel present) are the structural
  proof; live typing in RP9 is the user's check.

## What the seeds do not fix

- **Progress bars** are still unusable: a progress bar expands to an
  11-state dynamic panel. Use a static track + fill bar.
- **Liquid glass** is still impossible in static RP9 (see
  `references/dock-and-glass.md`).
- **Animations** are not part of the RP/1 DSL. Add them after the build
  with `add-interaction.mjs` (`--replace-event`, fresh output path per
  call): `set-panel-state` keys `enterAnimation` / `exitAnimation`
  (slideLeft 3 / slideRight 2 / fade 1) + `enterDuration` /
  `exitDuration`; show/hide defaults to a 250ms fade, set-panel-state
  defaults to no animation. Note: `--replace-event` leaves orphaned old
  `SetPanelStateInfo` / action objects in the record (harmless,
  `rp-read` problems stay 0) — counts in `rp-read` stay unchanged because
  it counts referenced interactions only.
