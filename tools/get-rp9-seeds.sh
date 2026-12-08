#!/usr/bin/env bash
# get-rp9-seeds.sh — fetch genuine RP9 seed files for native TextBox / DynamicPanel.
#
# The generation toolchain clones native widgets from seeds: a native TextBox
# is cloned from Axure's Default.rplib, a native DynamicPanel from the
# "Discount Panel" in Axure's Training/RP9 Tour.rp. Without these two files
# the toolchain cannot emit those types at all (see references/native-seeds.md).
#
# The seeds are NOT bundled in this package (they are files from Axure's own
# installer). This script downloads the official RP9 installer (build 3754),
# extracts the two files, verifies them by md5, and lays them out in the fake
# install root the toolchain expects:
#
#   <dest>/Contents/Resources/DefaultSettings/
#     Libraries/Default.rplib
#     Training/RP9 Tour.rp
#
# Usage:
#   bash tools/get-rp9-seeds.sh [dest-dir]
#   # default dest-dir: <package>/seeds/Axure RP 9.app
#   # then: export AXURE_APP_RP9="<dest-dir>"
#
# Requirements: curl, 7z (p7zip-full). If 7z is missing the script tries
# `apt-get install -y p7zip-full` (needs root); if that fails it stops with
# manual instructions instead of guessing.
#
# Fallback (no Linux extraction possible): on a Windows machine with RP9
# installed, copy these two files out of the install directory and place
# them at the same two paths under the fake root:
#   DefaultSettings/Libraries/Default.rplib
#   DefaultSettings/Training/RP9 Tour.rp
# Then set AXURE_APP_RP9 to the fake root. No other file is needed.
set -euo pipefail

INSTALLER_URL="https://axure.cachefly.net/versions/9-0/AxureRP-Setup-3754.exe"
# md5 of the verified seeds (checked against a known-good RP9 install).
MD5_RPLIB="de9198fe8fbb90c97d94f57a796f230c"
MD5_TOUR="0243bdc7f823e51195534b82dedd7738"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$ROOT/seeds/Axure RP 9.app}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

need() { command -v "$1" >/dev/null 2>&1 || { echo "missing required tool: $1" >&2; exit 1; }; }
need curl

if ! command -v 7z >/dev/null 2>&1; then
  echo "7z not found; trying to install p7zip-full (needs root)..."
  if command -v apt-get >/dev/null 2>&1 && apt-get install -y p7zip-full >/dev/null 2>&1; then
    echo "installed p7zip-full"
  else
    echo "ERROR: could not install 7z. Install p7zip-full yourself, then re-run this script." >&2
    echo "Or use the manual fallback: copy Default.rplib and RP9 Tour.rp from a Windows RP9 install (see the header of this script)." >&2
    exit 1
  fi
fi

echo "== downloading RP9 installer (build 3754) =="
curl -fL --progress-bar "$INSTALLER_URL" -o "$WORK/AxureRP-Setup-3754.exe"
echo "== extracting the WiX Burn bundle =="
7z x -y -o"$WORK/burn" "$WORK/AxureRP-Setup-3754.exe" >/dev/null
MSI="$(find "$WORK/burn" -iname '*.msi' | head -n 1)"
if [ -z "$MSI" ]; then
  echo "ERROR: no .msi found inside the installer bundle. Layout may have changed; inspect $WORK/burn manually." >&2
  exit 1
fi
echo "found MSI: $MSI"
echo "== extracting the MSI =="
7z x -y -o"$WORK/msi" "$MSI" >/dev/null

# Identify the two seed files by content, not by name: the MSI stores them
# under short names (e.g. Fdefault.rpl0), which vary. Default.rplib is the
# ~477 KB file starting with the bare-stream magic ac ef; RP9 Tour.rp is the
# ~3.1 MB .rp that contains a DynamicPanel. md5 is the final check.
mkdir -p "$DEST/Contents/Resources/DefaultSettings/Libraries" "$DEST/Contents/Resources/DefaultSettings/Training"
found_rplib=""
found_tour=""
while IFS= read -r -d '' f; do
  sz="$(stat -c%s "$f")"
  magic="$(xxd -p -l 2 "$f" 2>/dev/null || od -An -tx1 -N2 "$f" | tr -d ' \n')"
  if [ "$magic" = "acef" ] && [ "$sz" -gt 400000 ] && [ "$sz" -lt 600000 ]; then found_rplib="$f"; fi
  if [ "$sz" -gt 3000000 ] && [ "$sz" -lt 3300000 ]; then
    if grep -aq "DynamicPanel" "$f" 2>/dev/null; then found_tour="$f"; fi
  fi
done < <(find "$WORK/msi" -type f -print0)

[ -n "$found_rplib" ] || { echo "ERROR: Default.rplib not found in the MSI payload." >&2; exit 1; }
[ -n "$found_tour" ] || { echo "ERROR: RP9 Tour.rp not found in the MSI payload." >&2; exit 1; }
cp "$found_rplib" "$DEST/Contents/Resources/DefaultSettings/Libraries/Default.rplib"
cp "$found_tour" "$DEST/Contents/Resources/DefaultSettings/Training/RP9 Tour.rp"

echo "== verifying (md5) =="
got_rplib="$(md5sum "$DEST/Contents/Resources/DefaultSettings/Libraries/Default.rplib" | cut -d' ' -f1)"
got_tour="$(md5sum "$DEST/Contents/Resources/DefaultSettings/Training/RP9 Tour.rp" | cut -d' ' -f1)"
[ "$got_rplib" = "$MD5_RPLIB" ] || { echo "ERROR: Default.rplib md5 mismatch ($got_rplib != $MD5_RPLIB). Do not use it." >&2; exit 1; }
[ "$got_tour" = "$MD5_TOUR" ] || { echo "ERROR: RP9 Tour.rp md5 mismatch ($got_tour != $MD5_TOUR). Do not use it." >&2; exit 1; }
echo "OK: Default.rplib md5 $got_rplib"
echo "OK: RP9 Tour.rp md5 $got_tour"
echo
echo "Seeds installed at: $DEST"
echo "Use them with: export AXURE_APP_RP9=\"$DEST\""
echo "Then an 'input' node builds a native TextBox and a 'dynamic-panel' node builds a real multi-state panel."
