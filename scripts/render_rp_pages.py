#!/usr/bin/env python3
"""
scripts/render_rp_pages.py — Render binary .rp page dumps (from inspect_pages.mjs) to CJK PNG previews.
Always label outputs as data renders from .rp records, NOT real Axure screenshots.

Usage: python scripts/render_rp_pages.py <dump_dir> [--width 402] [--height 874]
"""
import argparse
import json
import os
from PIL import Image, ImageDraw, ImageFont

REG_FONTS = [
    r"C:\Windows\Fonts\msyh.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
]
BOLD_FONTS = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc",
]

FONT_REG = next((p for p in REG_FONTS if os.path.exists(p)), None)
FONT_BOLD = next((p for p in BOLD_FONTS if os.path.exists(p)), FONT_REG)

def get_font(px, weight=400):
    path = FONT_BOLD if weight >= 600 else FONT_REG
    try:
        return ImageFont.truetype(path, max(8, int(px))) if path else ImageFont.load_default()
    except Exception:
        return ImageFont.load_default()

def argb_to_rgba(argb, opacity=1.0):
    if argb is None:
        return None
    return ((argb >> 16) & 255, (argb >> 8) & 255, argb & 255, int(round(((argb >> 24) & 255) * opacity)))

def draw_widgets(canvas, widgets, img_dir):
    for w in widgets:
        if not w.get("visible", True):
            continue
        loc, sz = w.get("loc") or {"x": 0, "y": 0}, w.get("size") or {"w": 0, "h": 0}
        x, y, width, height = int(round(loc["x"])), int(round(loc["y"])), int(round(sz["w"])), int(round(sz["h"]))
        if width <= 0 or height <= 0:
            continue
        opacity = float(w.get("opacity", 1.0))
        radius = int(round(w.get("radius", 0)))
        cls = w.get("cls")

        if cls == "DynamicPanel":
            states = w.get("states") or []
            if states:
                p_img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
                draw_widgets(p_img, states[0]["widgets"], img_dir)
                canvas.alpha_composite(p_img, (x, y))
            continue

        layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(layer)
        fill_rgba = argb_to_rgba(w.get("fill"), opacity)
        stroke_w = int(round(w.get("strokeWidth", 0)))
        stroke_rgba = argb_to_rgba(w.get("stroke"), opacity) if (stroke_w > 0 and w.get("borderSides", 15) != 0) else None

        if cls == "ImageBox" and w.get("imageFile"):
            p = os.path.join(img_dir, w["imageFile"])
            if os.path.exists(p):
                im = Image.open(p).convert("RGBA").resize((width, height), Image.Resampling.LANCZOS)
                layer.alpha_composite(im, (x, y))
        elif cls == "TextBox":
            if fill_rgba and fill_rgba[3] > 0:
                draw.rounded_rectangle([x, y, x + width - 1, y + height - 1], radius=min(radius, height // 2), fill=fill_rgba)
            hint = w.get("hintText") or ""
            if hint:
                draw.text((x + 10, y + (height - 16) // 2), hint, font=get_font(13, 400), fill=(156, 163, 175, 255))
        else:
            r_clamped = min(radius, width // 2, height // 2) if radius > 0 else 0
            if w.get("shape", 0) == 15:
                if fill_rgba and fill_rgba[3] > 0:
                    draw.ellipse([x, y, x + width - 1, y + height - 1], fill=fill_rgba)
                if stroke_rgba and stroke_rgba[3] > 0:
                    draw.ellipse([x, y, x + width - 1, y + height - 1], outline=stroke_rgba, width=stroke_w)
            else:
                if fill_rgba and fill_rgba[3] > 0:
                    draw.rounded_rectangle([x, y, x + width - 1, y + height - 1], radius=r_clamped, fill=fill_rgba)
                if stroke_rgba and stroke_rgba[3] > 0:
                    draw.rounded_rectangle([x, y, x + width - 1, y + height - 1], radius=r_clamped, outline=stroke_rgba, width=stroke_w)

        rt = w.get("richText")
        if rt:
            v_align = w.get("vAlign", 0)
            para_hs = [int(max((r["sizePx"] for r in p["runs"]), default=14) * 1.25) for p in rt]
            total_h = sum(para_hs)
            cur_y = y + (height - total_h) // 2 if v_align == 1 else (y + height - total_h if v_align == 2 else y)
            for p, line_h in zip(rt, para_hs):
                runs = p.get("runs") or []
                if not any(r["text"].strip() for r in runs):
                    cur_y += line_h
                    continue
                segs, total_w = [], 0
                for r in runs:
                    fnt = get_font(r["sizePx"], r["weight"])
                    bb = draw.textbbox((0, 0), r["text"], font=fnt)
                    segs.append((r, fnt, bb, bb[2] - bb[0], bb[3] - bb[1]))
                    total_w += bb[2] - bb[0]
                ha = p.get("hAlign", 0)
                cur_x = x + (width - total_w) // 2 if ha == 1 else (x + width - total_w if ha == 2 else x)
                for r, fnt, bb, rw, rh in segs:
                    tc = argb_to_rgba(r["color"], opacity)
                    draw.text((cur_x, cur_y - bb[1] + max(0, (line_h - rh) // 2)), r["text"], font=fnt, fill=tc)
                    if r.get("strikethrough") and rw > 2:
                        sy = cur_y + line_h // 2 + 1
                        draw.line([(cur_x + 2, sy), (cur_x + rw, sy)], fill=tc, width=1)
                    cur_x += rw
                cur_y += line_h
        canvas.alpha_composite(layer)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("dump_dir")
    ap.add_argument("--width", type=int, default=402)
    ap.add_argument("--height", type=int, default=874)
    args = ap.parse_args()
    data = json.load(open(os.path.join(args.dump_dir, "dump.json"), encoding="utf-8"))
    img_dir = os.path.join(args.dump_dir, "images")
    for p in data["dumped"]:
        cv = Image.new("RGBA", (args.width, args.height), (244, 246, 245, 255))
        draw_widgets(cv, p["widgets"], img_dir)
        out = os.path.join(args.dump_dir, f"render_{p['name']}.png")
        cv.convert("RGB").save(out)
        print("Rendered:", out)
