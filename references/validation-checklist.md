# Pre-delivery validation checklist

Run `rp-read` (or your toolchain's equivalent) on every file before delivery and record the counts in the delivery message.

## Counts

- [ ] Page count matches the agreed order (including any inserted flowchart / auth pages).
- [ ] Widget count recorded.
- [ ] Interaction count recorded (gotos, toggles, show/hide).
- [ ] `problems` is 0.
- [ ] `danglingRefs` is 0.

## Geometry

- [ ] Every dock is at the pinned y (target y=814, bottom 870) — see `dock-and-glass.md`.
- [ ] No page overflows its canvas; canvas height grew where padded cards or taller content needed it. Revalidate after any styling pass.
- [ ] No cluster of elements at the origin (0,0) — a cluster there is a coordinate fault, not a layout choice.
- [ ] Every connector arrow carries its own coordinates.

## Flowcharts

- [ ] Sloped connectors counted separately and each checked against the source direction and its true endpoint.
- [ ] Terminators are true ellipses (Shape 15), not rounded rectangles.
- [ ] Diamonds, cylinders, and double-sided rectangles are borderless compositions (see `shape-enum.md`).
- [ ] Parallelogram nodes use the shared outline image + native text; no invented shape value.
- [ ] Dashed external-system lines are solid gray, disclosed as such.

## Names and variants

- [ ] A renamed variant contains **zero occurrences** of the prior product name (search the spec and the `.rp` records).
- [ ] The variant differs from the user's own product in name, colour, page count, and voice.
- [ ] The previous file's md5 is unchanged (the old file was never overwritten).

## Honesty

- [ ] Drawn lines disclosed as drawn lines, not native connectors.
- [ ] Composed shapes disclosed as multi-widget groups, not single Flow shapes.
- [ ] Static input / panel / progress-bar lookalikes disclosed, with the missing library files named (`Default.rplib`, Training/RP9 Tour.rp).
- [ ] Baked effects (gradient, shadow, blur) disclosed as images, not editable properties.
- [ ] The final open-in-Axure check is stated to be the user's; no Axure opening check is claimed unless it was actually performed.
- [ ] Any preview image is labelled as a render from page data, not an Axure screenshot.
