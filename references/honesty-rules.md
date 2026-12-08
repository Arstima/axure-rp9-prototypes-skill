# Honesty rules

These rules are not style advice. Breaking one invalidates the delivery.

## Two verification tiers — never mix them

| Tier | What it is | What it proves | What it never proves |
|---|---|---|---|
| **Structural** | The `.rp` parses; `rp-read` reports `problems 0`, `danglingRefs 0`; InteractionMaps, `SetPanelStateInfo` fields, and `scrollbars` values are read back from the records | The file is well-formed and the intended interactions were written into it | That anything works when played in Axure |
| **Live** | The file is opened in real Axure RP9 and each interaction is tapped / played there | That buttons jump, panels switch, scrolling scrolls, and cycles advance | Anything about a different file, version, or machine |

A structural PASS is a structural PASS. Write "structural only" next to
it, every time. A file can pass every structural check and still have dead
buttons in real RP9 — that happened twice on the project this skill comes
from (v2's covered buttons, v4's moving press feedback), and both times
the structural checks were green.

## Never claim an Axure opening check that was not performed

- If this machine has no Axure installed, say so in the delivery message
  and name the live checks the user must do (for a feed page: scrolling
  works, chip taps switch the feed; for a banner: auto-cycle advances;
  for a login panel: both tabs switch).
- A rendered preview image is not an Axure screenshot. Label it as a
  render from page data.
- A toolchain preview that renders Chinese as tofu boxes is a font
  problem in the renderer, not a file defect. Say so; do not "fix" the
  file for it.

## Never invent

- Never invent a shape value, an interaction result, a count, or an Axure
  opening check. A number in a delivery message must be findable in a
  tool output (`rp-read`, a record dump, an md5).
- Never present a previous project's numbers as a new task's results.
  The worked-example numbers in `SKILL.md` §12 belong to that project
  only.
- Never present a static lookalike as a native control, a composed shape
  as a single Flow shape, a drawn line as a native connector, or a baked
  image effect as an editable property.

## Never hide provenance

- If a component, image, or icon came from someone else (a supplied
  library, a photo source, an icon set), write whose it is and what
  license it carries. A supplied library that could not be cloned must be
  reported as not used, with the reason (magic bytes + version) — see
  `references/supplied-materials.md`.
- "AI helped me build it" and "I built it in Axure" are different claims.
  AI-built work should be credited to the AI; it does not license
  claiming hand-built Axure work that was generated.

## Report limits plainly

- State what was not verified (live behaviour of dynamic panels,
  auto-cycle, scrolling, toggle-back with `cases`) and leave it open
  rather than filling it in.
- State known cosmetic limits next to the delivery (small arrow glyphs,
  blank space in a shorter panel state, preview rendering limits).
- A small structural sample carries no live weight: one auto-cycle record
  proves the record was written, not that the banner advances. A
  conclusion about live behaviour must rest on a live test, not on one
  record.
