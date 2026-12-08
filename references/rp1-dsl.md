# RP/1 DSL essentials (verified in real RP9)

The RP/1 text DSL compiles to a native RP9 file. This sheet lists what was verified to work; the toolchain's own docs overclaim in the places marked **docs are wrong**.

## Header and tokens

```text
rp/1 target=9 name="App name" domain=mobile theme=mobile-hifi
palette:
  $brand = "#F97316"
```

Built-in palette tokens: `$bg $surface $surface-2 $border $text $muted $brand $brand-soft $success $warning $error`.

## Pages and phone shell

```text
page #home name="Home" device=iphone-17
  phone-shell #shell title="Title" subtitle="Subtitle" gap=12
```

`device=iphone-17` gives a 402×874 screen and a 442×914 shell. Back navigation: `phone-shell` accepts `backPage="target-page"` and `backText="‹ 返回"` and renders a ghost button "‹ 返回" with a goto. The ‹ glyph (U+2039) renders fine.

## Sizes and styling

- Sizes: `[fillxhug]` (fill width, auto height), `[fillx44]`, `[WxH]`.
- Radius: `0/4/8/12/16/24/999`.
- Button `variant`: `primary/brand`, `secondary`, `outline`, `ghost`, `soft`, `danger/error`, `success`, `warning`.
- Tag tones: `brand | success | warning | error | neutral`.
- `gradient="135deg,#A,#B"` compiles (bakes to an image in the `.rp`).
- `opacity` and `strokeWidth` render natively.
- `shadow=true` shows **no visible shadow** in RP9.
- `innerGlow="#FFFFFF"` on a gradient hero renders a real bright rim; use it.
- `aurora` renders washed-out gray — do not use. Button `variant="glass"` renders dark gray — do not use.

## Nodes

`label`, `paragraph`, `button`, `box`, `card`, `list-item`, `stat-row`, `icon`, `divider`. Numeric `w=260` works on boxes (for example chat bubbles). A row with a spacer label `[fillxhug] ""` plus a fixed-width box right-aligns the box.

## Interactions

Indented `+onClick [{…}]` under a node. Action types: `goto`, `set-text`, `show`, `hide`, `toggle`, `set-variable`, `set-panel-state`. Examples:

```text
+onClick [{"type":"goto","target":"detail"}]
+onClick [{"type":"set-text","target":"lbl","value":"Done"}]
```

**Set-text values must NOT be wrapped in single quotes.** A quoted value ships with literal quotes in the text (a bug that reached a delivered probe before it was caught).

## One-screen rule

A phone-shell page must fit **one screen** (body ~664px). Content taller than the body fails the `no_container_overflow` gate and aborts the whole compile. Split long content across pages.

## Icons — 42 valid names

```
activity, add, ai, alert, arrow-left, arrow-up-right, back, bell, bolt,
book, chart, check, chip, clock, cpu, done, external, filter, find,
flash, guard, heart, home, layers, lightning, magic, model, ok, plus,
pulse, search, security, settings, shield, sliders, sparkles, stack,
star, trend, tune, wand, zap
```

Icons render as line-style vector images.

**`button` and `list-item` silently drop `icon=`** (the renderer only draws text), and the built-in tab-bar macro drops icons the same way. **Docs are wrong** to imply otherwise.

### Composed icon button (the only working route)

Row box (fill + radius) + standalone `icon` node + label, with the click action on the box:

```text
box #want_btn [fillx44] layout=row gap=8 padding=12 radius=12 fill=$brand
  icon #want_ic [24x24] name="heart"
  label #want_lbl [fillxhug] "I want it" color="#FFFFFF"
  +onClick [{"type":"goto","target":"detail"}]
```

Verified in the generated `.rp` records: a real `OnClick` lands on the box background.

### Custom tab bar (hand-built)

One column box per tab: 22px icon on top, 11px label below. Active tab uses `$brand` for icon and label; inactive tabs use `$muted`. Each tab box carries its own goto. `tabBar: false` on a page opts it out of top-level tab-bar injection; when splicing into a full spec, also delete the top-level `tabBar` key.

### Remember-password toggle

One row with two 24×24 boxes (unchecked empty box + checked `$brand` box with a white check icon, initially `visible=false`) and one `+onClick` with two `toggle` actions. Verified: one tap switches the visible box.

## Known compile errors

- `list-item` does **not** accept `strokeWidth` (`E_PROPERTY`); use `stroke="$border"` only.
- Unknown properties, unknown macro slot names, and a `progress-bar` declaring both `percent` and `value` return `E_PROPERTY` errors.
- `proto.mjs` `dsl-to-json` and `generate` refuse to overwrite existing outputs (`E_OUTPUT_EXISTS`) — delete the target first.

## Hard limits (verified by failed builds)

| Wanted | Verdict | Why | Working substitute |
|---|---|---|---|
| Native input field | Cannot be built on this machine | Needs `Default.rplib` from an Axure install; no `.rp` on disk contains a native Text Field to clone from | Static lookalike: pill box + muted label |
| Real dynamic panel | Cannot be built here | Needs the Training/RP9 Tour file's "Discount Panel" | Show/hide simulation: two buttons + two boxes, one initially `visible=false` |
| Progress bar | Unusable | Expands to an 11-state dynamic panel | Static bar: track box + fill box |

Never present the substitutes as native inputs or panels. **Docs are wrong** to list `input` and `progress-bar` as working natives.
