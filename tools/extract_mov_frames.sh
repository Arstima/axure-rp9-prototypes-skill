#!/usr/bin/env bash
# Extract frames from a supplied demo video (.mov) so the interaction it
# shows can be studied frame by frame and rebuilt natively.
#
# Usage: extract_mov_frames.sh <video.mov> <outdir> [interval_seconds]
# Default interval is 30s — enough frames to read every screen state.
# Requires ffmpeg/ffprobe. If ImageMagick's `montage`
# is present, a contact sheet is built as well; otherwise the frames are
# listed for manual viewing.
#
# The video is a mechanism spec, not a file to embed: read the tab labels,
# active-tab styling, form fields, and callout notes off the frames, then
# rebuild that mechanism as a dynamic panel (see references/
# supplied-materials.md). Do not ship the video inside the .rp.
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <video.mov> <outdir> [interval_seconds=30]" >&2
  exit 1
fi
VIDEO="$1"
OUTDIR="$2"
INTERVAL="${3:-30}"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found" >&2; exit 1; }
command -v ffprobe >/dev/null || { echo "ffprobe not found" >&2; exit 1; }
[ -f "$VIDEO" ] || { echo "video not found: $VIDEO" >&2; exit 1; }
mkdir -p "$OUTDIR"

DUR="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO")"
echo "duration: ${DUR}s  interval: ${INTERVAL}s  outdir: $OUTDIR"
ffmpeg -v error -y -i "$VIDEO" -vf "fps=1/${INTERVAL}" "$OUTDIR/frame_%03d.jpg"
echo "frames:"
ls -1 "$OUTDIR"/frame_*.jpg
if command -v montage >/dev/null; then
  montage "$OUTDIR"/frame_*.jpg -tile 4x -geometry 320x+4+4 "$OUTDIR/contact-sheet.jpg"
  echo "contact sheet: $OUTDIR/contact-sheet.jpg"
else
  echo "(montage not found; view the frames directly)"
fi
