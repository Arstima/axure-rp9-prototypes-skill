# Worked examples

## Start here: minimal example (`minimal/`)

`minimal/example.json` — a 3-page spec (cover + phone page + flowchart),
neutral content, no seeds needed. Run the smoke test first:

```sh
bash examples/minimal/compile.sh
# expect: 3 pages, problems 0, danglingRefs 0, SMOKE TEST OK
```

See `minimal/README.md` for what it tests. If this fails, fix your
environment (see `CHECKLIST.md`) before building anything real.

## UI probe (`ui-probe.rp1` / `ui-probe.rp`)

A compilable example of the probe that produced most of the conclusions in
`SKILL.md` §2. It is **genericized**: the original probe was built for one
campus marketplace product, so its product name, brand orange and product
copy (bikes, textbooks, "new-student zone") were replaced
with neutral placeholders — generic brand blue `#2563EB`, "示例商品 A/B/C"
(sample products), "示例横幅" (sample banner). Nothing else changed: same
8 pages, same widget ids, same interactions, same one-screen layout.

## What it probes (8 pages)

1. **圆角探针** — radius 0 / 4 / 8 / 12 / 16 / 24 / 999 on identical cards.
2. **按钮探针** — the eight button variants (primary / secondary / outline /
   ghost / soft / danger / success / warning).
3. **标签探针** — the five tag tones (brand / success / warning / error /
   neutral).
4. **光效探针** — gradient banner, `shadow=true` card, `opacity=0.5` box,
   `strokeWidth=2` box. (Gradient and shadow are baked images in the `.rp`,
   not live fills — see `SKILL.md` §2.)
5. **文字探针** — font sizes 12–24, weight 700, brand / muted colours.
6. **组件探针** — search pill, gradient banner, stat row, tappable list
   items that `goto` the detail page, static progress bar (track + fill box).
7. **交互探针** — show/hide tab simulation (two buttons, two boxes, one
   initially `visible=false`), `set-text` on click (value **not** wrapped in
   single quotes), show-a-tip on click, static input lookalike.
8. **商品详情** — detail page reached by `goto`, with a "我想要" button that
   sets feedback text and a ghost back button.

## Files

- `ui-probe.rp1` — the RP/1 source (124 lines). Edit this, then recompile.
- `ui-probe.rp` — compiled native RP9 file, generated from this exact
  `.rp1` with the `proto.mjs generate` command in `SKILL.md` §1.
  Verified with `rp-read`: `problems=0`, `danglingRefs=0`. Open it in
  real Axure RP9 to see the probe; the final open-in-Axure check stays
  with the user (this machine has no Axure).

## Compile it yourself

The toolchain is bundled in this package — no separate checkout needed:

```sh
export AXURE_BLANK_TEMPLATE_RP9="$PWD/toolchain/template/blank-rp9.rp"
node toolchain/scripts/proto.mjs generate \
  --out-dir <dir> --out-rp ui-probe.rp --spec examples/ui-probe.rp1 --theme mobile-hifi
```

The bundled template is used by default in the command above; you can also
point the variable at your own blank single-page file saved in Axure RP9.
`generate` refuses to overwrite an existing output — delete the old
`ui-probe.rp` first (reusing the same filename is fine; it is superseded).

## Notes

- The compiled `.rp` is a **reference output**, not the source of truth.
  Change the `.rp1` and recompile; do not edit the `.rp` by hand.
- The build-preview PNGs the toolchain emits render Chinese as tofu boxes;
  do not deliver them as previews (see `SKILL.md` §1).
