#!/usr/bin/env python3
"""Pre-delivery check for a generated Axure RP9 file.

Runs the toolchain's ``rp-read`` on a ``.rp`` file, parses the ``## stats``
line, and checks the structural gates from the skill's validation
checklist:

- ``problems`` is 0 and ``danglingRefs`` is 0;
- no MouseDown / MouseUp / swipe events in the ``rp-read`` output;
- with ``--spec``, the same forbidden-interaction scan over the source
  spec (JSON or RP/1 text), plus a dynamic-panel count.

This is a STRUCTURAL check only. It never proves the file works when
opened in real Axure RP9; say so in the delivery message.

Usage:
    python3 check_rp.py --rp <file.rp> [--spec <spec.json|spec.rp1>]
                        [--zee-rp <zee-rp-dir>] [--rp-read <axure.mjs>]

The toolchain is resolved in this order: ``--rp-read``, then
the bundled ``toolchain/bin/axure.mjs`` in this package, then ``axure.mjs`` on PATH.
Exits 0 when every gate passes, 1 otherwise. Prints a JSON report.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

FORBIDDEN = re.compile(
    r"MouseDown|MouseUp|SwipeLeft|SwipeRight|SwipeUp|SwipeDown|"
    r"OnSwipe|\"swipe\"|'swipe'",
    re.IGNORECASE,
)
STATS = re.compile(
    r"packages=(?P<packages>\d+)\s+pages=(?P<pages>\d+)\s+masters=(?P<masters>\d+)"
    r"\s+widgets=(?P<widgets>\d+)\s+dynamicPanels=(?P<dynamicPanels>\d+)"
    r"\s+panelStates=(?P<panelStates>\d+)\s+interactions=(?P<interactions>\d+)"
    r"\s+actions=(?P<actions>\d+)\s+globalVariables=(?P<globalVariables>\d+)"
    r"\s+danglingRefs=(?P<danglingRefs>\d+).*?problems=(?P<problems>\d+)"
)


def resolve_rp_read(args):
    if args.rp_read:
        return args.rp_read
    zee = args.zee_rp
    if not zee:
        import os
        zee = os.environ.get("ZEE_RP_DIR")
    if zee:
        cand = Path(zee) / "bin" / "axure.mjs"
        if cand.exists():
            return str(cand)
    # Fall back to the toolchain bundled in this package (tools/../toolchain).
    bundled = Path(__file__).resolve().parent.parent / "toolchain" / "bin" / "axure.mjs"
    if bundled.exists():
        return str(bundled)
    return "axure.mjs"


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--rp", required=True, help="Generated .rp file to check")
    ap.add_argument("--spec", help="Source spec (.json or .rp1) to scan")
    ap.add_argument("--zee-rp", help="Toolchain dir override (default: the bundled toolchain)")
    ap.add_argument("--rp-read", help="Explicit path to axure.mjs")
    args = ap.parse_args()

    rp = Path(args.rp)
    report = {"file": str(rp), "ok": False, "gates": {}}
    if not rp.exists():
        report["error"] = f"file not found: {rp}"
        print(json.dumps(report, indent=2))
        return 1

    rp_read = resolve_rp_read(args)
    try:
        proc = subprocess.run(
            ["node", rp_read, "rp-read", str(rp)],
            capture_output=True, text=True, timeout=300,
        )
    except FileNotFoundError:
        report["error"] = (
            f"could not run node {rp_read}; pass --rp-read"
        )
        print(json.dumps(report, indent=2))
        return 1
    output = proc.stdout + proc.stderr

    m = STATS.search(output)
    if not m:
        report["error"] = "could not parse rp-read stats line"
        report["rp_read_tail"] = output[-500:]
        print(json.dumps(report, indent=2))
        return 1
    stats = {k: int(v) for k, v in m.groupdict().items()}
    report["stats"] = stats

    gates = {}
    gates["problems_zero"] = stats["problems"] == 0
    gates["dangling_refs_zero"] = stats["danglingRefs"] == 0
    rp_forbidden = sorted(set(FORBIDDEN.findall(output)))
    gates["rp_no_forbidden_interactions"] = not rp_forbidden
    report["rp_forbidden_matches"] = rp_forbidden

    if args.spec:
        spec = Path(args.spec)
        if not spec.exists():
            report["error"] = f"spec not found: {spec}"
            print(json.dumps(report, indent=2))
            return 1
        text = spec.read_text(encoding="utf-8", errors="replace")
        spec_forbidden = sorted(set(FORBIDDEN.findall(text)))
        gates["spec_no_forbidden_interactions"] = not spec_forbidden
        report["spec_forbidden_matches"] = spec_forbidden
        try:
            data = json.loads(text)
            panels = []

            def walk(node):
                if isinstance(node, dict):
                    if node.get("type") == "dynamic-panel":
                        panels.append(node.get("id"))
                    for v in node.values():
                        walk(v)
                elif isinstance(node, list):
                    for v in node:
                        walk(v)

            walk(data)
            report["spec_dynamic_panels"] = panels
        except json.JSONDecodeError:
            report["spec_note"] = "spec is not JSON (RP/1 text); skipped panel count"

    report["gates"] = gates
    report["ok"] = all(gates.values())
    report["verdict"] = (
        "STRUCTURAL PASS — still needs the live open-in-Axure check by the user"
        if report["ok"]
        else "STRUCTURAL FAIL — fix the failing gates before delivery"
    )
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
