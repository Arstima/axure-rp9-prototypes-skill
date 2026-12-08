# VectorShape.Shape values, verified in real Axure RP9

Tested by building probe files with one widget per value and opening them in real Axure RP9. The enum is Axure's **basic-shape set (0–33)** — it is **not** the Flow library. Values past the defined set fall back to a rectangle.

## The table (0–50)

| Value | Renders as |
|---|---|
| 0–5, 19 | Rectangle |
| 6–9 | Trapezoid-like: only one side slanted, some with a rounded corner. **Not** standard parallelograms |
| 10 | Rectangle with X diagonals |
| 11 | Triangle, pointing up |
| 12 | Triangle, pointing right |
| 13 | Triangle, pointing down |
| 14 | Triangle, pointing left |
| 15 | **Ellipse** (terminator, confirmed) |
| 16 | Right-pointing pentagon |
| 17 | Hexagon |
| 18 | Lens (pointed ends, curved sides) |
| 20 | Right edge wavy, pinched to a point |
| 21 | Leaf / teardrop |
| 22 | 4-point star |
| 23 | Heart |
| 24 | Plus |
| 25 | Right block arrow |
| 26 | Left block arrow |
| 27 | Speech-bubble callout (one orientation) |
| 28 | Speech-bubble callout (other orientation) |
| 29 | Horizontal line |
| 30 | Vertical line |
| 31 | Double-headed arrow |
| 32 | Notched ellipse (pie-like) |
| 33 | Rectangle with diagonal |
| 34–50 | Plain rectangles (fallback) |

## What does not exist in 0–50

**No diamond. No true parallelogram. No cylinder.** Do not guess a value for them, and do not claim the enum covers them.

## Composition recipes (all verified in real RP9)

All composed shapes are **multiple native widgets, not single Flow shapes**. They must be borderless so seams stay invisible.

- **Diamond** = up-triangle (11) + down-triangle (13) stacked base-to-base, same fill, no border.
- **Cylinder** = rectangle (0) + top ellipse (15) + bottom ellipse (15), same fill, no border.
- **Double-sided rectangle** = rectangle (0) + two thin vertical divider lines.
- **Oval / terminator** = ellipse (15) directly, single widget.
- **Parallelogram** = one shared parallelogram-outline image + a native editable text label on top. There is no native route: the style system has no shear transform.

## Connectors and lines

- Connectors are **drawn lines + triangle arrowheads**, not native connectors. They will not follow a moved node.
- Each sloped connector is **one diagonal line with one triangle arrowhead at its true end**. Never an elbow or polyline: a bend changes the direction and the arrow can point the wrong way.
- A former **dashed** external-system line becomes a **solid gray** line (the generation route has no dash style). Disclose it.
- Terminators are true ellipses (15). A rounded rectangle can render as a plain rectangle in Axure and then reads as a process box, not a terminator.

## How the values were probed

Build a probe file with one widget per candidate value, name each widget so the value is recoverable (for example a widget-name suffix `_sh<value>`), open it in real RP9, and record what each value renders as. Do not trust a parser's reading of the file: a file that parses can still render differently in Axure.
