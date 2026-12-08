# Dynamic panels (structural only)

All verdicts in this file are **structural only**. They come from
inspecting the generated `.rp` records of a 4-page probe
(`examples/dynamic-panel-probe.rp`: 4 pages, 141 widgets, 3 dynamic panels,
7 panel states, 34 InteractionMaps, `problems=0`, `danglingRefs=0`) and of
a 43-page worked example (6 dynamic panels, 20 panel states, 186
InteractionMaps, `problems=0`, `danglingRefs=0`). No Axure was installed
on the build machine, so **live RP9 behaviour of every pattern below is
unverified**. Record the pattern, record the structural evidence, and ask
the user to check the live behaviour on their own screen.

## Banner carousel

One dynamic panel, one state per slide. Each state is self-contained: it
holds its slide, its own prev/next arrow boxes, and its own dot row.

- **Arrows and dots target explicit neighbour states only.** The checker
  accepts only real state names, not "next"/"previous". With three states
  s1/s2/s3: state s1's prev targets s3 and its next targets s2; s2's prev
  targets s1, next targets s3; s3's prev targets s2, next targets s1.
  In the spec this is written as a state reference, for example
  `{"state": "ban.s2"}` on a click inside the panel (the `ban.` prefix is
  the panel id).
- **Put the click on the arrow box and on the glyph label inside it.**
  The label covers the box; a label without its own click makes the arrow
  dead (same covering rule as §2 of the SKILL).
- **Dots:** one small box per slide per state; the active dot is wider
  (16px vs 8px) and white, inactive dots muted. Each dot carries the same
  explicit-state click as the arrows.
- **Structural evidence (probe):** 21 in-state OnClicks in the PanelState
  records (7 per state: prev box + prev glyph + next box + next glyph + 3
  dots).
- **Known cosmetic limit:** the ‹ › glyphs render small at 20px inside
  28px round buttons.

## Auto-cycle (3 seconds)

Auto-cycle is **not** written in the spec. It is appended after the build
with the toolchain's `add-interaction.mjs`: a page `OnLoad` that sets the
banner panel to its **next** state and repeats.

```sh
node <zee-rp>/scripts/add-interaction.mjs source.rp output.rp <page-name> \
  --page --event OnLoad \
  --action set-panel-state target=<panel-id> state=next \
  repeat=true repeatInterval=3000
```

The materialized record reads:

- `set-state-type=1` (next — `state=next`, not a named state)
- `repeat=true`
- `repeat-interval=3000`
- the remaining `SetPanelStateInfo` fields at their defaults
  (`loop=false`, `repeat-interval` is the only timing field that matters
  here)

Verify it landed with `tools/dump_panel_state_info.mjs`: the file must
contain **exactly one** record with `repeat=true` when auto-cycle is
wanted, and none when it is not. The probe and the 43-page worked example
each contain exactly one such record.

**Whether the cycle actually advances in live RP9 playback is
unverified.** It is one of the two checks to ask the user for (§12 of the
SKILL).

## Scrollable feed

A dynamic panel whose content is taller than the panel viewport, with the
panel's `scrollbars` field set to `2` (vertical). The field values are
0=none, 1=horizontal, 2=vertical, 3=both; the field tag is 5 — the same
value Axure's own RP9 Tour file uses for its scrollable panel.

**The compile-time trap.** The RP/1 audit forbids overflowing panel
content at compile time, so a panel state cannot be written with 4 rows of
content directly. The route is:

1. Write the spec with each feed state holding **one** fitting row (a
   placeholder).
2. Build a separate **feed-source spec**: one canvas page per feed state,
   canvas sized to the full content (for example 370 wide × 1024 tall for
   4 rows), `tabBar: false`, holding the full grid. This file is never
   delivered.
3. Compile the feed-source spec to a throwaway `.rp`.
4. Clone each source page into its panel state with
   `fill-panel-state.mjs` (`--replace`, because the state already holds
   the placeholder row). Use a fresh output path per call.
5. Set the scrollbars with `tools/set_panel_scrollbars.mjs`
   (`{"record": <page record index>, "widgetId": <panel object id>,
   "scrollbars": 2}`).
6. Verify: `tools/list_interactions.mjs` for the in-state clicks,
   a record read for `scrollbars=2`, and `rp-read` for `problems 0`.

**Geometry measured in the probe:** 4 rows at y=0/254/508/762 inside a
panel 300 tall; the "all" state holds 8 text cards in 4 rows after the
fill step. Row pitch and card heights come from the card builder — do not
retype them per project; generate the grid from one builder function used
by both the in-spec placeholder and the feed-source page, so the two can
never drift apart.

**Whether the panel actually scrolls under a finger/mouse in live RP9 is
unverified.** It is the first thing to check on the user's screen.

## Login tab switching

A 2-state dynamic panel; each state repeats the tab row with its own
active tab styled dark and the inactive tab clickable to the other state,
and holds that state's own form.

- Password state: tab row (active "Password sign-in", inactive "Code
  sign-in" → other state) + identifier input + password input.
- Code state: tab row (inactive "Password sign-in" → other state, active
  "Code sign-in") + phone input + code input + send-code button.
- The inputs are **native TextBoxes** inside the states (they need the RP9
  seeds — see `references/native-seeds.md`).
- The send-code button uses `set-text` on a status label (for example
  "Code sent").
- The tab click goes on the tab box **and** on its label, as everywhere
  else.
- A first-sign-in note (an orange line under the login button, taken from
  the supplied demo video — see `references/supplied-materials.md`) lives
  **outside** the panel, shared by both states.

**Structural evidence (probe):** the tab and button OnClicks are present
as InteractionMaps in both PanelState records; the native TextBoxes are
present inside the states. Live tab switching is unverified — ask the user
to tap both tabs.

## Like / collect toggle, toast, filter chips

All three compile to ordinary InteractionMaps in the records.

- **Like toggle (probe pattern, preferred):** a row with an empty box and
  a filled box with a check icon (initially `visible=false`). One OnClick
  with **two `toggle` actions**, one per box. One tap swaps which box is
  visible. This pattern was exercised by the probe.
- **Like toggle (worked-example pattern, caveated):** a `cases` block with
  a widget-text condition — if the label reads "Save", set it to "Saved",
  hide the ink star, show the gold star; else reverse. It compiled and
  materialized, but **the probe did not exercise `cases`**, so live
  toggle-back behaviour is unverified. Prefer the plain two-`toggle`
  pattern when toggle-back must be trusted, and record the caveat whenever
  the `cases` form is shipped.
- **Toast:** a hidden pill (`visible=false`) + a button whose OnClick is
  `show` → `wait 1500ms` → `hide`. Structural only.
- **Filter chips:** each chip is a pill box whose OnClick is `set-text`
  on a status label ("Current filter: …"). In a real page the chip also
  switches panels — see the sync pattern below.

## Chip + feed sync

When one tap must switch two panels at once (for example filter chips and
the feed below them), give the chip's OnClick **two** `set-panel-state`
actions — one per panel, both to the same state name — and put the same
two actions on the chip's label as well. In the spec:

```json
{"type": "set-panel-state", "target": {"ref": "home_chips"}, "state": "buy"}
{"type": "set-panel-state", "target": {"ref": "home_feed"}, "state": "buy"}
```

The worked example uses this for four filter states (all / buy / sell /
swap); each state shows its active chip in the brand colour. Structural
only — chip/feed sync is the second live check to ask the user for.

## Post-process order

Compile → `fill-panel-state` (clone tall content into the state) →
`set_panel_scrollbars` (scrollbars=2) → `add-interaction` (auto-cycle
OnLoad). Use a fresh output path per call; every one of these scripts
refuses to overwrite an existing output. Validate after the last step
(`rp-read`, `list_interactions`, `dump_panel_state_info`), not before.
