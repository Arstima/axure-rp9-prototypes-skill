# WeChat Mini Program UI Design System for Axure RP9 (`402 × 874`)

Use this specification whenever building or polishing mobile app / WeChat Mini Program pages in Axure RP9. Following these exact coordinates and rules eliminates the "rough generated prototype" look even on smaller models.

---

## 1. Screen Skeleton (`402 × 874`, 4px / 8px Grid)

| Zone | Y Range | Height | Key Elements |
|---|---|---|---|
| **iOS Status Bar** | `0..44` | `44px` | `9:41` (`15px` Bold at `x=24, y=12`) + 2x vector cellular/Wi-Fi/battery PNG (`68×14` at `x=314, y=15`) |
| **Mini-Program Nav Bar** | `44..88` | `44px` | Left: back chevron + `"返回"` (secondary pages) or brand mark + campus/city pill (Home). Center: `17px` Bold title. Right: **WeChat Capsule `87×32` at `x=301, y=50`, `radius=16`** (`•••` \| `◎`). |
| **Scroll / Main Body** | `88..790` | `702px` | `16px` horizontal screen margins (`x=16, w=370`), `10px`–`12px` vertical card spacing. |
| **Full-Width Bottom Bar** | `790..874` | `84px` | Full-width `#FFFFFF` (`x=0, w=402`) with `1px` top hairline (`#E5ECE9`), `50px` active TabBar / Action Bar (`y=790..840`) + `34px` iOS safe area with Home Indicator (`134×5`, `r=3`, `x=134, y=861`, `#111827` opacity `0.2`). |

---

## 2. Color Token System (Brand-Driven, High-Contrast Surface Hierarchy)

Never use muddy beige backgrounds (`#F4F2EC`) or heavy pitch-black brick buttons (`#1A1A18`). Derive all tokens cleanly from one brand primary color `$brand` (e.g. Forest Green `#20513F`, Cobalt Blue `#1D4ED8`, or Indigo `#4338CA`):

| Role | Token | Example (Forest Green) | Usage |
|---|---|---|---|
| **Page Canvas** | `$canvas` | `#F4F6F5` | Main page background so white cards pop cleanly |
| **Elevated Card** | `$surface` | `#FFFFFF` | Cards, forms, nav bar, tab bar (`stroke: #E6ECE9`, `1px`) |
| **Input / Subtle Fill** | `$surface2` | `#F3F6F5` / `#F6F9F8` | Search pills, input fields (`stroke: #DCE6E1`, `1px`) |
| **Brand Primary** | `$brand` | `#20513F` | Primary capsule CTAs (`r=h/2`), active tabs, prices, accent icons |
| **Brand Soft Tint** | `$brandSoft` | `#E6F2ED` | Active tags, verified badges, soft pills, halo rings |
| **Text Primary** | `$ink` | `#111827` | Headings, card titles, active nav title |
| **Text Secondary** | `$muted` | `#6B7280` | Descriptions, metadata, inactive tabs |
| **Text Tertiary** | `$subtle` | `#9CA3AF` | Timestamps, original strikethrough prices, placeholders |
| **Semantic Info / Alert** | `$info` / `$danger` | `#1D4ED8` / `#EF4444` | Unread red badges (`14×14` `_sh15_`), pending payment tags |

---

## 3. Anti-Slop Checklist (Most Common Weak-Model Mistakes)

1. **No Duplicate Headers**: Never put a page title in the Nav Bar AND repeat the exact same giant title 20px below it. On Home, put the brand logo + title + location pill directly in the Nav Bar (`y=44..88`) and start the Search Pill immediately at `y=90`.
2. **Never Leave Product Cards Naked**: Every grid/waterfall card MUST have a `#FFFFFF` rounded container (`radius=12`, `stroke=#E6ECE9`), top-rounded photo (`180×138`), `10px` internal horizontal padding, condition/feature pills, multi-run price (`¥` 12px + `99` 17px Bold + strikethrough `¥189` 11px), and a circular seller avatar (`16×16` `_sh15_`) + timestamp footer.
3. **Never Jam Icons Against Button Edges**: For icon+text buttons (e.g., `微信一键快捷登录`), calculate the combined pair width (`iconW + 8 + textW`) and center the pair horizontally inside the capsule button.
4. **Always Separate Translucent Fill & Text**: Because Axure `opacity` dims both background and text, any translucent pill over a photo/banner MUST be 2 layers: background box (`opacity: 0.2..0.58`) + transparent text box (`opacity: 1.0`).
5. **Segmented Controls Over Giant Pill Pairs**: For 2-mode form switchers (e.g., Password / SMS Code), use an outer track (`#F1F5F3`, `r=10`, `h=40`) with an inset `#FFFFFF` active card (`r=8`, `h=32`, `4px` padding) rather than two disconnected tall buttons.
6. **Capsule Primary CTAs**: Use full pill radius (`radius = height / 2`, e.g. `h=48, r=24` or `h=50, r=25`) in `$brand` with `15px–16px` Bold `#FFFFFF` centered (`hAlign=1, vAlign=1`).
7. **Always Use Top-Most Hotspots**: Place a transparent `hotspot` over every clickable card, tab, chip, and button, and bind `OnClick` to that hotspot so nested icons/labels never block clicks.
