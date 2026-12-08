# Supplied materials: libraries, demo videos, draft files

Supplied materials come in three forms: component libraries (`.rplib`),
demo videos (`.mov`), and draft files (`.rp`). Each form has a different
correct treatment. The ground truth in this file comes from a set of
supplied materials: component libraries, a login-switching demo video,
and a single-page draft file.

## Supplied `.rplib` files: check before trusting

Never assume a supplied library can be cloned from. Check it first with
`tools/check_rplib.py` (or by hand):

1. **Read the first bytes.**
   - `ac ef` — an RP9-era bare-stream container. The toolchain's reader
     accepts this format; the library **may** be clonable.
   - `50 4b` (`PK`) — a ZIP container. The toolchain's reader rejects it
     ("Not an Axure.rp container: magic 50 4b != ac ef"). It is **not**
     clonable by this toolchain, whatever its name says.
2. **Read the version string.** Inside a ZIP library the first entry name
   carries it, for example `8.0.0.3303.version`. That is an **Axure 8**
   library (versions seen: 8.0.0.3303, 8.0.0.3321, 8.0.0.3366). Axure 8
   libraries are ZIP format; the RP9 toolchain cannot read them.
3. **Do not keep retrying a rejected library.** Unzip it and inspect the
   contents if you want to know what is inside (component names, images),
   but no component can be cloned from it. Most libraries found in the
   wild — including high-star public collections — are the same ZIP
   format and are unreadable for the same reason.

**What happened with the real set:** three supplied libraries (a mobile
component library, a web component library, an icon library) were all
PK-ZIP, Axure 8 format. They were unzipped and inspected, but no component
was cloned from any of them. Everything they contained was recreated with
RP/1 plus the genuine RP9 seeds (`references/native-seeds.md`).

**Fallback when a library is unreadable:**

- Rebuild the needed components as native RP/1 widgets (boxes, labels,
  icons, native inputs, dynamic panels). A hand-built component the
  toolchain can emit beats a library component it cannot read.
- Use a ready icon library baked to images where the spec's own icons are
  insufficient (for example a 24×24 stroke icon set rendered to PNG and
  embedded as image nodes). Record the icon set's license.
- Say plainly in the delivery note that the supplied library could not be
  used and why (magic bytes + version), so the user does not assume its
  components are inside the file.

## A demo video (`.mov`): a mechanism spec, not a file to embed

A supplied screen-recording demo is studied for **mechanism and content**,
then rebuilt natively. Never ship the video inside the `.rp`.

1. **Get the duration and extract frames.**
   `tools/extract_mov_frames.sh video.mov outdir` writes one frame every
   30 seconds plus a contact sheet — enough frames to read every screen state.
2. **Read off, frame by frame:**
   - the tab labels (for example "Password sign-in" / "Code sign-in");
   - which tab looks active in each state (background, text weight,
     text colour);
   - the form fields in each state (identifier + password; phone + code);
   - the action controls (login button, send-code button);
   - any callout note (for example an orange first-sign-in note and its
     exact wording and placement).
3. **Rebuild the mechanism as a dynamic panel** — one state per tab, each
   state repeating the tab row with its own active styling and holding
   that state's own form (see `references/dynamic-panels.md`). The note
   goes outside the panel, shared by both states.
4. **Do not copy the video's pixels.** Rebuild the screens from native
   widgets in the project's own palette. The video tells you what the
   interaction is; the project tells you what it looks like.

## A supplied draft `.rp`: loose structure only

A draft file from supplied materials is a starting skeleton, not a
source of truth.

1. **Read it first:** `rp-read` gives the page count, widget count, and
   page names. A typical example: a single page with a static banner
   placeholder, identical placeholder cards, and dead bottom-nav jumps.
2. **Take only the layout skeleton** — for example banner on top, filter
   chips, two-column grid, bottom tab bar. Note what is placeholder (banner
   image, cards) and what is dead (jumps that go nowhere).
3. **Redesign the look**, especially when the user gives free rein over
   the appearance. Do not copy placeholder copy, placeholder images, or
   dead interactions into the new file.
4. **Record what was used and what was not** in the delivery note ("used
   only as loose homepage structure; look redesigned"), so the user can
   tell the draft's influence apart from the new work.
