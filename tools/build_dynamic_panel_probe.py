#!/usr/bin/env python3
"""Generate the generic dynamic-panel probe specs.

Writes two files into the output directory (default: the skill's
``examples/`` directory, resolved as the sibling of this script's
``tools/`` directory):

- ``dynamic-panel-probe.json`` — 4 one-screen probe pages for dynamic
  panels. Pages: p_ban (banner carousel), p_feed (scrollable feed),
  p_login (login tab switching), p_misc (like toggle / toast / filter
  chips). Each effect is isolated so a failure does not block the others.
- ``dynamic-panel-probe-feed-source.json`` — a throwaway spec with ONE
  canvas page holding the tall 4-row feed grid at panel geometry (370
  wide). Its page is cloned into the feed panel's "all" state with the
  toolchain's fill-panel-state step, because the RP/1 audit forbids
  overflowing panel content at compile time. This file is never delivered.

Everything here is generic sample data (neutral brand blue, "Sample Item"
copy) and no photo assets: slides are colour blocks and feed cards use
colour thumb boxes, so the probe compiles anywhere without downloads.
Change the data here and regenerate — never edit the compiled ``.rp``.

Usage:
    python3 build_dynamic_panel_probe.py [--out-dir <dir>]
"""
import argparse
import json
import os

PALETTE = {"brand": "#2563EB", "bg": "#F7F6F2", "ink": "#1B1B18",
           "muted": "#6E6A63", "line": "#E4DED2",
           "gold": "#B98A2F", "brandsoft": "#DBEAFE"}

# --- generic sample data (no real product, no real copy) ------------------
ITEMS = [
    ("#DBEAFE", "Sample headphones", "$99", "Like new", "Seller A · 1h ago"),
    ("#EDE9FE", "Sample textbook", "$15", "Good", "Seller B · 3h ago"),
    ("#D1FAE5", "Sample bicycle", "$480", "Good", "Seller C · 2h ago"),
    ("#FEF3C7", "Sample keyboard", "$199", "Like new", "Seller D · 5h ago"),
    ("#FCE7F3", "Sample algebra book", "$12", "Fair", "Seller E · yesterday"),
    ("#E0E7FF", "Sample earbuds", "$89", "Like new", "Seller F · yesterday"),
    ("#CCFBF1", "Sample keyboard · used", "$159", "Good", "Seller G · 2d ago"),
    ("#FFEDD5", "Sample bike · with lock", "$450", "Good", "Seller H · 2d ago"),
]
ROW_H = 247
GAP = 12


def content_height(n_rows=4):
    return n_rows * ROW_H + (n_rows - 1) * GAP


def label(id_, text, size=14, color="$ink", weight=None, align=None, w="fill"):
    n = {"w": w, "h": "hug", "text": text, "type": "label", "id": id_,
         "fontSize": size, "color": color}
    if weight:
        n["fontWeight"] = weight
    if align:
        n["align"] = align
    return n


def box(id_, w="fill", h="hug", children=None, **kw):
    n = {"w": w, "h": h, "type": "box", "id": id_}
    n.update(kw)
    if children is not None:
        n["children"] = children
    return n


def shell(page_id, title, subtitle, children):
    return {"id": page_id, "name": title, "device": "iphone-17",
            "tabBar": False,
            "root": {"type": "phone-shell", "id": "shell_" + page_id,
                     "title": title, "subtitle": subtitle, "gap": 12,
                     "children": children}}


# ---------------- banner ----------------
SLIDES = [
    ("s1", "#2563EB", "Sample headphones · $99", 0),
    ("s2", "#7C3AED", "Sample bicycle · $480", 1),
    ("s3", "#059669", "Sample keyboard · $199", 2),
]


def banner_state(sid, tint, caption, active, prev_state, next_state):
    dots = []
    for i in range(3):
        on = (i == active)
        dots.append(box(f"ban_{sid}_dot{i+1}", w=16 if on else 8, h=8,
                        radius=999, fill="#FFFFFF" if on else "#C9C2B2",
                        onClick=[{"state": f"ban.s{i+1}"}]))
    # The checker only accepts real state names (no next/previous):
    # each state's arrows target explicit neighbour states.
    arrow_click = lambda st: [{"state": f"ban.{st}"}]
    prev = box(f"ban_{sid}_prev", w=28, h=28, x=8, y=52, radius=999,
               fill="#FFFFFF", layout="column", align="center",
               justify="center", onClick=arrow_click(prev_state),
               children=[label(f"ban_{sid}_prev_t", "‹", size=18,
                               color="$ink", align="center")])
    # label inside arrow box also needs the click (it covers the box)
    prev["children"][0]["onClick"] = arrow_click(prev_state)
    nxt = box(f"ban_{sid}_next", w=28, h=28, x=334, y=52, radius=999,
              fill="#FFFFFF", layout="column", align="center",
              justify="center", onClick=arrow_click(next_state),
              children=[label(f"ban_{sid}_next_t", "›", size=18,
                              color="$ink", align="center")])
    nxt["children"][0]["onClick"] = arrow_click(next_state)
    dots_row = box(f"ban_{sid}_dots", w=44, h=8, x=163, y=114,
                   layout="row", gap=6, children=dots)
    stack = box(f"ban_{sid}_stack", w=370, h=132, layout="stack", children=[
        box(f"ban_{sid}_img", w=370, h=132, fill=tint, radius=20),
        prev, nxt, dots_row])
    root = box(f"ban_{sid}_root", w="fill", h=160, layout="column", gap=6,
               padding=0, children=[stack, label(f"ban_{sid}_cap", caption,
               size=15, weight=600)])
    return {"id": sid, "root": root}


ban_panel = {
    "w": "fill", "h": 160, "type": "dynamic-panel", "id": "ban",
    "states": [banner_state(sid, tint, cap, act, prev, nxt)
               for (sid, tint, cap, act), prev, nxt in
               zip(SLIDES, ["s3", "s1", "s2"], ["s2", "s3", "s1"])],
}
p_ban = shell("p_ban", "Banner probe", "BANNER · arrows + dots (auto-cycle is added after the build)", [
    label("pb_t", "BANNER probe", size=11, color="$brand", weight=600),
    ban_panel,
    label("pb_note", "Tap ‹ › or a dot to switch · auto-cycle is added with add-interaction after the build",
          size=12, color="$muted"),
])

# ---------------- scrollable feed (2-col grid) ----------------
def feed_card(i, tint, t, price, cond, seller, prefix="pf"):
    return box(f"{prefix}_card{i+1}", w="fill", h="hug", layout="column",
               gap=8, padding=0, children=[
        box(f"{prefix}_img{i+1}", w=175, h=160, fill=tint, radius=12),
        label(f"{prefix}_t{i+1}", t, size=15, weight=600),
        box(f"{prefix}_pr{i+1}", w="fill", h="hug", layout="row", gap=8,
            padding=0,
            children=[label(f"{prefix}_p{i+1}", price, size=14,
                            color="$brand", weight=700),
                      label(f"{prefix}_c{i+1}", cond, size=12,
                            color="$muted")]),
        box(f"{prefix}_sl{i+1}", w="fill", h="hug", layout="row", gap=8,
            padding=0,
            children=[label(f"{prefix}_s{i+1}", seller, size=12,
                            color="$muted")])])


def grid_rows(items=None, prefix="pf"):
    items = ITEMS if items is None else items
    rows = []
    for r in range(len(items) // 2):
        a = items[r * 2]
        b = items[r * 2 + 1]
        rows.append(box(f"{prefix}_gridrow{r+1}", w="fill", h="hug",
                        layout="row", gap=12, padding=0, children=[
            box(f"{prefix}_col{r*2+1}", w="fill", h="hug", layout="column",
                gap=0, padding=0,
                children=[feed_card(r * 2, *a, prefix=prefix)]),
            box(f"{prefix}_col{r*2+2}", w="fill", h="hug", layout="column",
                gap=0, padding=0,
                children=[feed_card(r * 2 + 1, *b, prefix=prefix)])]))
    return rows


rows = grid_rows()
feed_panel = {"w": "fill", "h": 300, "type": "dynamic-panel", "id": "feed",
              "states": [
                {"id": "peek", "root": box(
                    "feed_peek", w="fill", h=300, layout="column", gap=12,
                    padding=0, children=[rows[0]])},
                {"id": "all", "root": box(
                    "feed_all", w="fill", h=300, layout="column", gap=12,
                    padding=0, children=[rows[0]])}]}
p_feed = shell("p_feed", "Feed probe", "FEED · long 2-col grid in a scrolling panel", [
    label("pf_t", "FEED scroll probe · 8 items, 4 rows, panel shows about 1 row", size=11,
          color="$brand", weight=600),
    feed_panel,
    box("pf_more", w="fill", h=44, radius=12, fill="$brandsoft",
        layout="row", align="center", justify="center",
        onClick=[{"state": "feed.all"}],
        children=[label("pf_more_t", "View all 8 items", size=14,
                        color="$ink", align="center")]),
    label("pf_note", "Tap the button to switch to the 4-row state; the panel should scroll",
          size=12, color="$muted"),
])

# ---------------- login tabs ----------------
def tab_box(id_, text, active, target_state):
    n = box(id_, w="fill", h=44, radius=12,
            fill="$brand" if active else "$surface",
            layout="row", align="center", justify="center",
            children=[label(id_ + "_t", text, size=16,
                            weight=700 if active else 400,
                            color="#FFFFFF" if active else "$ink",
                            align="center")])
    if target_state:
        n["onClick"] = [{"state": f"ltabs.{target_state}"}]
        n["children"][0]["onClick"] = [{"state": f"ltabs.{target_state}"}]
    return n


def login_input(id_, ph):
    return {"w": "fill", "h": 52, "type": "input", "id": id_, "value": "",
            "placeholder": ph, "radius": 0, "fill": "$bg", "fontSize": 16,
            "textPaddingX": 0}


def login_btn(id_, status_text):
    return box(id_, w="fill", h=52, radius=12, fill="$ink", layout="row",
               gap=8, padding=0, align="center", justify="center",
               onClick=[{"type": "set-text", "target": {"ref": "login_status"},
                         "text": status_text}],
               children=[label(id_ + "_t", "Sign in", size=16, weight=600,
                               color="#FFFFFF", align="center")])


pwd_root = box("lt_pwd", w="fill", h=300, layout="column", gap=12, padding=0,
               children=[
    box("lt_tabs_pwd", w="fill", h="hug", layout="row", gap=8, padding=0,
        children=[tab_box("lt_tab_pwd_a", "Password sign-in", True, None),
                  tab_box("lt_tab_code_a", "Code sign-in", False, "code")]),
    label("lt_acc_l", "Student ID", size=12, color="$muted"),
    login_input("lt_inp_acc", "Enter student ID"),
    label("lt_pw_l", "Password", size=12, color="$muted"),
    login_input("lt_inp_pw", "Enter password"),
    login_btn("lt_btn_pwd", "Sign-in tapped (password)")])
code_root = box("lt_code", w="fill", h=300, layout="column", gap=12, padding=0,
                children=[
    box("lt_tabs_code", w="fill", h="hug", layout="row", gap=8, padding=0,
        children=[tab_box("lt_tab_pwd_b", "Password sign-in", False, "pwd"),
                  tab_box("lt_tab_code_b", "Code sign-in", True, None)]),
    label("lt_ph_l", "Phone number", size=12, color="$muted"),
    login_input("lt_inp_ph", "Enter phone number"),
    label("lt_cd_l", "Verification code", size=12, color="$muted"),
    box("lt_code_row", w="fill", h="hug", layout="row", gap=8, padding=0,
        children=[login_input("lt_inp_cd", "Enter code"),
                  box("lt_send", w=120, h=52, radius=12, fill="$brand",
                      layout="row", align="center", justify="center",
                      onClick=[{"type": "set-text",
                                "target": {"ref": "login_status"},
                                "text": "Code sent"}],
                      children=[label("lt_send_t", "Send code", size=14,
                                      color="#FFFFFF", align="center")])]),
    login_btn("lt_btn_code", "Sign-in tapped (code)")])
ltabs = {"w": "fill", "h": 300, "type": "dynamic-panel", "id": "ltabs",
         "states": [{"id": "pwd", "root": pwd_root},
                    {"id": "code", "root": code_root}]}
p_login = shell("p_login", "Login probe", "LOGIN TAB · set-selected + show matching form", [
    label("pl_t", "LOGIN TAB probe (tab selected look + matching form per state)", size=11,
          color="$brand", weight=600),
    ltabs,
    label("login_status", "No action yet", size=12, color="$muted"),
])

# ---------------- misc: like toggle / toast / filter chips ----------------
like_row = box("lk_row", w="fill", h="hug", layout="row", gap=8, padding=0,
               align="center",
               onClick=[{"type": "toggle", "target": {"ref": "lk_on"}},
                        {"type": "toggle", "target": {"ref": "lk_off"}}],
               children=[
    box("lk_off", w=20, h=20, radius=4, stroke="$ink"),
    box("lk_on", w=20, h=20, radius=4, fill="$brand", visible=False,
        layout="column", align="center", justify="center",
        children=[{"w": 14, "h": 14, "type": "icon", "id": "lk_check",
                   "icon": "check", "color": "#FFFFFF"}]),
    label("lk_t", "Save", size=14, color="$ink")])
toast = box("toast", w="fill", h="hug", radius=12, fill="$ink", padding=12,
            visible=False, layout="row", align="center", justify="center",
            children=[label("toast_t", "Saved to your collection", size=14,
                            color="#FFFFFF", align="center")])
toast_btn = box("toast_btn", w="fill", h=44, radius=12, fill="$brandsoft",
                layout="row", align="center", justify="center",
                onClick=[{"type": "show", "target": {"ref": "toast"}},
                         {"type": "wait", "ms": 1500},
                         {"type": "hide", "target": {"ref": "toast"}}],
                children=[label("toast_btn_t", "Show message for 1.5 seconds",
                                size=14, color="$ink", align="center")])
chips = box("chips", w="fill", h="hug", layout="row", gap=8, padding=0,
            children=[
    box(f"chip_{k}", w="fill", h=32, radius=999, fill="$brandsoft",
        layout="row", align="center", justify="center",
        onClick=[{"type": "set-text", "target": {"ref": "chip_status"},
                  "text": f"Current filter: {v}"}],
        children=[label(f"chip_{k}_t", v, size=14, color="$ink",
                        align="center")])
    for k, v in [("all", "All"), ("tb", "Textbooks"), ("tech", "Tech")]])
p_misc = shell("p_misc", "Misc probe", "LIKE / TOAST / filters", [
    label("pm_t", "Misc probe", size=11, color="$brand", weight=600),
    like_row,
    label("pm_like_n", "Tap the row to switch the saved state (empty box ↔ filled box ✓)",
          size=12, color="$muted"),
    toast_btn,
    toast,
    chips,
    label("chip_status", "Current filter: All", size=12, color="$muted"),
])

spec = {"language": "rp/1", "target": 9, "name": "Dynamic-panel probe (generic)",
        "domain": "mobile", "theme": "mobile-hifi", "palette": PALETTE,
        "pages": [p_ban, p_feed, p_login, p_misc]}

H = content_height(4)
feed_source = {
    "language": "rp/1", "target": 9, "name": "Feed fill source (not delivered)",
    "domain": "mobile", "theme": "mobile-hifi", "palette": PALETTE,
    "pages": [{
        "id": "feed_all_src", "name": "feed_all_src", "canvas": [370, H],
        "tabBar": False,
        "root": box("feed_src_root", w=370, h=H, layout="column", gap=12,
                    padding=0, children=grid_rows()),
    }],
}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-dir", default=None,
                    help="Output directory (default: skill examples/)")
    args = ap.parse_args()
    if args.out_dir:
        out = args.out_dir
    else:
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        out = os.path.join(root, "examples")
    os.makedirs(out, exist_ok=True)
    probe_path = os.path.join(out, "dynamic-panel-probe.json")
    src_path = os.path.join(out, "dynamic-panel-probe-feed-source.json")
    with open(probe_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, ensure_ascii=False, indent=1)
    with open(src_path, "w", encoding="utf-8") as f:
        json.dump(feed_source, f, ensure_ascii=False, indent=1)
    print(f"wrote {probe_path}, pages: {len(spec['pages'])}")
    print(f"wrote {src_path}, grid height: {H}")


if __name__ == "__main__":
    main()
