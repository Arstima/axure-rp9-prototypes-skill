#!/usr/bin/env python3
"""Check a supplied ``.rplib`` file before trusting it as a clone source.

Reads the first bytes (magic) and, for ZIP libraries, the first entry
name (which carries the Axure version). See
``references/supplied-materials.md`` for what the verdicts mean.

- ``ac ef`` — RP9-era bare-stream container. The toolchain's reader
  accepts this format; the library *may* be clonable.
- ``50 4b`` (``PK``) — ZIP container. The toolchain's reader rejects it
  ("Not an Axure.rp container: magic 50 4b != ac ef"). An entry name like
  ``8.0.0.3303.version`` means Axure 8: **not clonable by this toolchain**.

Usage:
    python3 check_rplib.py <file.rplib> [<file.rplib> ...] [--json]

Exits 0 when every file was checked (the verdict is in the output, not
the exit code); exits 2 when a file cannot be read at all.
"""
import argparse
import json
import struct
import sys
import zipfile
from pathlib import Path


def check(path):
    result = {"file": str(path)}
    try:
        data = Path(path).read_bytes()
    except OSError as exc:
        result["error"] = str(exc)
        return result, False
    result["size_bytes"] = len(data)
    magic = data[:2]
    result["magic_hex"] = magic.hex()
    if magic == b"\xac\xef":
        result["format"] = "bare-stream (RP9-era container)"
        result["verdict"] = "MAY_BE_CLONABLE"
        result["note"] = (
            "Magic matches what the toolchain reader accepts. "
            "Cloning still needs a real widget of the wanted type inside."
        )
    elif magic == b"PK":
        result["format"] = "ZIP container"
        version = None
        try:
            with zipfile.ZipFile(path) as zf:
                names = zf.namelist()
                result["zip_entries"] = len(names)
                result["first_entries"] = names[:5]
                for name in names:
                    if name.endswith(".version"):
                        version = name
                        break
        except zipfile.BadZipFile:
            result["zip_error"] = "not a readable ZIP despite PK magic"
        result["version_entry"] = version
        result["verdict"] = "NOT_CLONABLE_ZIP"
        result["note"] = (
            "ZIP-format library (Axure 8 or later format). The toolchain "
            "cannot clone components from it; rebuild what you need with "
            "RP/1 plus the genuine RP9 seeds."
        )
    else:
        result["format"] = "unknown"
        result["verdict"] = "UNKNOWN"
        result["note"] = "Unrecognised magic; do not trust it as a clone source."
    return result, True


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("files", nargs="+", help=".rplib files to check")
    ap.add_argument("--json", action="store_true", help="Print JSON only")
    args = ap.parse_args()

    results = []
    ok = True
    for f in args.files:
        result, readable = check(f)
        if not readable:
            ok = False
        results.append(result)

    if args.json:
        print(json.dumps(results, indent=2, ensure_ascii=False))
    else:
        for r in results:
            print(f"== {r['file']} ({r.get('size_bytes', '?')} bytes)")
            print(f"   magic: {r.get('magic_hex')}  format: {r.get('format')}")
            if r.get("version_entry"):
                print(f"   version entry: {r['version_entry']}")
            if r.get("first_entries"):
                print(f"   first zip entries: {r['first_entries']}")
            print(f"   verdict: {r.get('verdict')}")
            print(f"   {r.get('note', r.get('error', ''))}")
    return 0 if ok else 2


if __name__ == "__main__":
    sys.exit(main())
