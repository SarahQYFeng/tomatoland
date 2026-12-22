#!/usr/bin/env python3
"""Compare generated work pages against the frozen mixed-content inventories."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_inventories import WORKS, parse_page  # noqa: E402

BASE = ROOT / "migration-baseline" / "inventories"
DIST = ROOT / "dist"


def signature(item: dict) -> tuple:
    kind = item["type"]
    if kind in {"link-open", "link-close"}:
        return (kind, item.get("href", ""))
    if kind == "text":
        return (kind, item.get("text", ""), item.get("class", ""), item.get("style", ""), item.get("link", ""))
    if kind in {"image", "video", "iframe"}:
        return (
            kind,
            item.get("src", ""),
            item.get("alt", "") or item.get("title", ""),
            item.get("class", ""),
            item.get("style", ""),
            item.get("link", ""),
        )
    if kind == "break":
        return (kind,)
    return (kind, json.dumps(item, ensure_ascii=False, sort_keys=True))


def comparable(items: list[dict]) -> list[dict]:
    # Ignore shared chrome already covered by header/home button checks.
    skip_groups = {"header", "top-button"}
    out = []
    for item in items:
        if item.get("group") in skip_groups:
            continue
        if item["type"] == "text" and item.get("text") == "TOMATOLAND":
            continue
        if item["type"] == "text" and item.get("text") == "Your browser does not support the video tag.":
            continue
        out.append(item)
    return out


def main() -> None:
    report = []
    failed = False
    for work in WORKS:
        baseline = json.loads((BASE / f"{work}.json").read_text(encoding="utf-8"))
        generated_path = DIST / "works" / work / "index.html"
        generated = parse_page(generated_path)
        left = comparable(baseline["items"])
        right = comparable(generated["items"])
        first = None
        for i, (a, b) in enumerate(zip(left, right), 1):
            if signature(a) != signature(b):
                first = {
                    "index": i,
                    "baseline": a,
                    "generated": b,
                }
                break
        if first is None and len(left) != len(right):
            first = {
                "index": min(len(left), len(right)) + 1,
                "baseline": left[len(right)] if len(left) > len(right) else None,
                "generated": right[len(left)] if len(right) > len(left) else None,
            }
        status = "match" if first is None else "diff"
        if status != "match":
            failed = True
        report.append(
            {
                "page": work,
                "baseline_count": len(left),
                "generated_count": len(right),
                "status": status,
                "first_diff": first,
            }
        )
        print(f"{work}: {status} baseline={len(left)} generated={len(right)}")
        if first:
            print("  first diff:", json.dumps(first, ensure_ascii=False)[:500])
    out = ROOT / "migration-baseline" / "inventories" / "compare-after-migration.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
