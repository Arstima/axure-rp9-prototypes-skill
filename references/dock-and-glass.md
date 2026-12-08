# Dock pinning and glass effects (verified in real RP9)

## Why the dock "moves"

The dock is a flow child, so its y follows each page's content height. On a short page it sits high; on a tall page it sits low. Pinning means making its y independent of content height.

## The fixed-spacer method (use this)

1. Build once with **no spacer** and read each page's tab-bar y from `rp-read`.
2. Target: tab-bar top **y=814**, bottom 870, 12px above the home indicator.
3. Spacer height per page: `S = 814 − old_tabbar_y − gap`, with gap 12 (8 on pages that needed a trim first to fit).
4. Insert a fixed-height spacer box of height `S` above the tab bar.
5. Rebuild and verify **all docks at y=814** via `rp-read`.

Trim a page first if its content is too tall to leave room for the spacer (for example reduce the shell gap 12→8 and card padding 16→12).

## Never use flexible spacers

**Never use `flex=1` spacers for dock pinning.** On a tall page the spacer collapses to h=0 and the build audit crashes drawing a 0-height rect (`ValueError: y1 must be greater than or equal to y0`); the spacer also carries a default `#FFFFFF00` fill that the audit's skip-list does not recognise. The whole compile dies. This was diagnosed from a real failed build, not guessed.

## Injector ordering bug

When generating the tab bar, emit the bottom-spacer line **after** the tab-item blocks. If it comes first, the indented tab items nest under the 12px bottom spacer instead of the tab bar and the build fails the overflow gate.

## Glass dock

Tab-bar container: `fill="#FFFFFF" opacity=0.75 backdropBlur=20 radius=999 stroke="#FFFFFF"`, with a fixed spacer above and a 12px empty box below — a floating frosted pill.

What it really is: in the `.rp` the blur becomes a **baked static image** (the tool itself warns `backdrop_blur_static`). It is not live blur; it will not follow content underneath. Icons and labels stay native. Disclose this at delivery.

True iOS liquid glass — live blur, refraction, dynamic specular highlights — **cannot** be done in a static RP9 prototype. The delivered approximation is a translucent pill + static blur sample + floating margins + inner-glow rim. Say so plainly before the user tests it.

## Effects that work and effects that do not

| Effect | Verdict in real RP9 |
|---|---|
| `backdropBlur` + semi-transparent fill | Compiles; bakes to a static image, never live blur |
| `innerGlow="#FFFFFF"` on gradient heroes | Real bright rim; use it |
| `gradient="135deg,#A,#B"` | Compiles; bakes to an image |
| `opacity`, `strokeWidth` | Native; work |
| `shadow=true` | No visible shadow |
| `aurora` | Washed-out gray; do not use |
| Button `variant="glass"` | Renders dark gray; do not use |
