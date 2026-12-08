#!/usr/bin/env python3
"""
scripts/mp_assets.py — Universal 4x-supersampled Retina PNG Asset Generator for Mini-Program RP9 UI.
Generates crisp iOS status bar icons, WeChat capsule icons, nav/tab/action icons, and silky gradients.

Usage:
  python scripts/mp_assets.py --out <assets_dir> [--brand "#20513F"] [--photos <raw_photos_dir>]
"""
import argparse
import math
import os
from PIL import Image, ImageDraw, ImageOps

def hex_to_rgba(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def save_ss(im4x, out_dir, name, target_size):
    im4x.resize(target_size, Image.Resampling.LANCZOS).save(os.path.join(out_dir, name), "PNG")

def generate_chrome_and_icons(out_dir, brand_hex="#20513F"):
    os.makedirs(out_dir, exist_ok=True)
    BRAND = hex_to_rgba(brand_hex)
    MUTED = (107, 114, 128, 255)
    DARK = (17, 24, 39, 255)
    WHITE = (255, 255, 255, 255)

    # 1. iOS Status Bar icons (dark & light) -> 136x28 @ 2x (68x14 widget)
    for suffix, col in [("dark", DARK), ("light", WHITE)]:
        im = Image.new("RGBA", (272, 56), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for i, bh in enumerate([14, 22, 30, 38]):
            bx = 8 + i * 15
            d.rounded_rectangle([bx, 46 - bh, bx + 9, 46], radius=4, fill=col)
        cx, cy = 112, 44
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=col)
        for r in [16, 28]:
            d.arc([cx - r, cy - r, cx + r, cy + r], start=222, end=318, fill=col, width=5)
        d.rounded_rectangle([158, 12, 248, 44], radius=9, outline=col, width=4)
        d.rounded_rectangle([252, 22, 258, 34], radius=3, fill=col)
        d.rounded_rectangle([166, 20, 240, 36], radius=5, fill=col)
        save_ss(im, out_dir, f"status_icons_{suffix}.png", (136, 28))

    # 2. WeChat Mini Program Capsule Icons (more ... & target ◎)
    for suffix, col in [("dark", DARK), ("light", WHITE)]:
        im = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.ellipse([12, 34, 24, 46], fill=col)
        d.ellipse([32, 31, 48, 49], fill=col)
        d.ellipse([56, 34, 68, 46], fill=col)
        save_ss(im, out_dir, f"wx_more_{suffix}.png", (40, 40))

        im2 = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        d2 = ImageDraw.Draw(im2)
        d2.ellipse([14, 14, 66, 66], outline=col, width=6)
        d2.ellipse([31, 31, 49, 49], fill=col)
        save_ss(im2, out_dir, f"wx_target_{suffix}.png", (40, 40))

    # 3. Nav Back Chevron, Search, Check, Shield
    im = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    ImageDraw.Draw(im).line([(50, 16), (26, 40), (50, 64)], fill=DARK, width=7, joint="curve")
    save_ss(im, out_dir, "ic_back.png", (40, 40))

    im = Image.new("RGBA", (72, 72), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 48, 48], outline=(138, 148, 143, 255), width=6)
    d.line([(43, 43), (60, 60)], fill=(138, 148, 143, 255), width=6)
    save_ss(im, out_dir, "ic_search.png", (36, 36))

    im = Image.new("RGBA", (56, 56), (0, 0, 0, 0))
    ImageDraw.Draw(im).line([(12, 29), (24, 41), (45, 16)], fill=WHITE, width=7, joint="curve")
    save_ss(im, out_dir, "ic_check_white.png", (28, 28))

    # 4. TabBar Icons (Active Brand + Inactive Muted)
    # Home
    im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(44, 12), (78, 40), (70, 40), (70, 74), (18, 74), (18, 40), (10, 40)], fill=BRAND)
    d.rounded_rectangle([36, 48, 52, 74], radius=6, fill=WHITE)
    save_ss(im, out_dir, "tab_home_on.png", (44, 44))

    im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
    ImageDraw.Draw(im).polygon([(44, 14), (76, 40), (68, 40), (68, 72), (20, 72), (20, 40), (12, 40)], outline=MUTED, width=6)
    save_ss(im, out_dir, "tab_home.png", (44, 44))

    # Category
    for fname, is_on in [("tab_cat_on.png", True), ("tab_cat.png", False)]:
        im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for rx, ry in [(15, 15), (49, 15), (15, 49), (49, 49)]:
            if is_on:
                d.rounded_rectangle([rx, ry, rx + 24, ry + 24], radius=7, fill=BRAND)
            else:
                d.rounded_rectangle([rx, ry, rx + 24, ry + 24], radius=7, outline=MUTED, width=6)
        save_ss(im, out_dir, fname, (44, 44))

    # Plus
    im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([(44, 20), (44, 68)], fill=WHITE, width=9)
    d.line([(20, 44), (68, 44)], fill=WHITE, width=9)
    save_ss(im, out_dir, "tab_plus_white.png", (44, 44))

    # Messages
    for fname, is_on in [("tab_msg_on.png", True), ("tab_msg.png", False)]:
        im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if is_on:
            d.rounded_rectangle([14, 18, 74, 62], radius=16, fill=BRAND)
            d.polygon([(26, 58), (20, 74), (40, 62)], fill=BRAND)
            dot_c = WHITE
        else:
            d.rounded_rectangle([14, 18, 74, 62], radius=16, outline=MUTED, width=6)
            d.polygon([(26, 60), (22, 74), (40, 62)], fill=MUTED)
            dot_c = MUTED
        for dx in (30, 42, 54):
            d.ellipse([dx, 37, dx + 6, 43], fill=dot_c)
        save_ss(im, out_dir, fname, (44, 44))

    # Mine
    im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([28, 14, 60, 46], fill=BRAND)
    d.chord([16, 48, 72, 92], start=180, end=360, fill=BRAND)
    save_ss(im, out_dir, "tab_mine_on.png", (44, 44))

    im = Image.new("RGBA", (88, 88), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([28, 14, 60, 46], outline=MUTED, width=6)
    d.arc([16, 48, 72, 86], start=188, end=352, fill=MUTED, width=6)
    save_ss(im, out_dir, "tab_mine.png", (44, 44))

    # 5. Silky Brand Profile Header Gradient (using alpha_composite so glow blends cleanly!)
    W, H = 804, 460
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    r1, g1, b1, _ = BRAND
    r2, g2, b2 = min(255, int(r1 * 1.35)), min(255, int(g1 * 1.35)), min(255, int(b1 * 1.35))
    for y in range(H):
        t = y / (H - 1)
        gd.line([(0, y), (W, y)], fill=(int(r1 * (1 - t) + r2 * t), int(g1 * (1 - t) + g2 * t), int(b1 * (1 - t) + b2 * t), 255))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([520, -80, 860, 260], fill=(255, 255, 255, 24))
    grad.alpha_composite(glow)
    grad.save(os.path.join(out_dir, "header_brand_grad.png"), "PNG")

def batch_round_photos(photos_dir, out_dir):
    if not photos_dir or not os.path.isdir(photos_dir):
        return
    for fn in sorted(os.listdir(photos_dir)):
        if not fn.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
            continue
        base = os.path.splitext(fn)[0]
        im = Image.open(os.path.join(photos_dir, fn)).convert("RGBA")
        # Top-rounded card photo 360x276 (180x138 @ 2x)
        fitted = ImageOps.fit(im, (360, 276), method=Image.Resampling.LANCZOS)
        mask = Image.new("L", (360, 276), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, 359, 275], radius=24, fill=255)
        md.rectangle([0, 138, 359, 275], fill=255)
        out = Image.new("RGBA", (360, 276), (0, 0, 0, 0))
        out.paste(fitted, (0, 0), mask)
        out.save(os.path.join(out_dir, f"card_{base}.png"), "PNG")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True, help="Output assets directory")
    ap.add_argument("--brand", default="#20513F", help="Primary brand hex color")
    ap.add_argument("--photos", default=None, help="Optional raw photos dir to generate top-rounded card images")
    args = ap.parse_args()
    generate_chrome_and_icons(args.out, args.brand)
    batch_round_photos(args.photos, args.out)
    print(f"Assets generated in {args.out}")
