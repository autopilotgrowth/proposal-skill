#!/usr/bin/env python3
"""Standalone quality & consistency checker for v3 proposal data/model.json files.

Usage:
  python3 scripts/check_proposal.py examples/northstar-ops
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB_DIR = ROOT / "app/library"

BANNED_PATTERNS = [
    (r"[—–]", "Em or en dash found (use commas, periods, or parentheses instead)"),
    (r"\bzero\s+[a-z]+", "Avoid 'zero + [noun]' marketing clichés (use 'no' or state the outcome)"),
    (r"\b(crisp|flagship|cockpit|north star|high-conviction|laser-focused|pre-screened)\b", "Avoid ops-bro buzzwords"),
    (r"\b(not just|it'?s not about)\b", "Avoid 'not X, but Y' contrast templates"),
    (r"\b(prepared for|confidential|draft only)\b", "Avoid boilerplate cover badges"),
]


def walk_strings(node: object, path: str = ""):
    if isinstance(node, dict):
        for k, v in node.items():
            yield from walk_strings(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_strings(v, f"{path}[{i}]")
    elif isinstance(node, str):
        yield path, node


def load_lib(name: str) -> dict:
    p = LIB_DIR / f"{name}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.is_file() else {}


def check(prop_dir: Path) -> int:
    model_path = prop_dir / "data/model.json"
    if not model_path.is_file():
        print(f"FAIL: missing {model_path}")
        return 1
    model = json.loads(model_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Required top-level keys & TODO blanks
    for req in ("client", "hero", "offer", "close"):
        if not model.get(req):
            errors.append(f"Missing required top-level key: {req}")
    for path, val in walk_strings(model):
        if "TODO:" in val:
            errors.append(f"Unfilled TODO at {path}")

    # 2. Library ID integrity
    libs = {n: load_lib(n) for n in ("proof", "people", "faq", "costs", "work")}
    proof = model.get("proof") or {}
    for pid in [proof.get("lead"), *(proof.get("others") or [])]:
        if isinstance(pid, str) and pid not in libs["proof"]:
            errors.append(f"Unknown proof id '{pid}' (not in app/library/proof.json)")
    for pid in [*(model.get("voices") or {}).get("people", []), *(model.get("team") or {}).get("references", [])]:
        if isinstance(pid, str) and pid not in libs["people"]:
            errors.append(f"Unknown person id '{pid}' (not in app/library/people.json)")
    for fid in [*(model.get("faq") or []), *(model.get("questions") or [])]:
        if isinstance(fid, str) and fid not in libs["faq"]:
            errors.append(f"Unknown faq id '{fid}' (not in app/library/faq.json)")
    for cid in (model.get("stack") or {}).get("hires", []):
        if isinstance(cid, str) and cid not in libs["costs"]:
            errors.append(f"Unknown hire cost id '{cid}' (not in app/library/costs.json)")

    # 3. Hero headline & lede budget
    hero = model.get("hero") or {}
    h1_words = len(f"{hero.get('h1Highlight', '')} {hero.get('h1Outcome', '')}".split())
    if h1_words > 14:
        warnings.append(f"Cover headline is {h1_words} words (target <= 14)")
    lede_words = len(f"{hero.get('lede', '')} {hero.get('founderFitLine', '')}".split())
    if lede_words > 45:
        warnings.append(f"Cover lede + fit line is {lede_words} words (target <= 45)")

    # 4. Main body word count (excluding appendix/appendices)
    body_words = sum(
        len(val.split())
        for path, val in walk_strings(model)
        if not path.startswith(("appendix", "appendices", "slug", "design", "title"))
    )
    if body_words > 1950:
        errors.append(f"Main body copy is {body_words} words (hard cap <= 1,950; target 1,000-1,400)")
    elif body_words > 1500:
        warnings.append(f"Main body copy is {body_words} words (target 1,000-1,400)")

    # 5. Pricing & call count consistency
    paths = (model.get("offer") or {}).get("paths") or []
    for p in paths:
        if not p.get("price"):
            errors.append(f"Option '{p.get('name')}' is missing a concrete price")
        if p.get("calls") and str(p["calls"]) not in str(p.get("outcome", "")):
            warnings.append(f"Option '{p.get('name')}' calls ({p['calls']}) not echoed in outcome line")

    # 6. House copy hygiene bans
    for path, val in walk_strings(model):
        if path in ("title", "slug", "design") or val.startswith("http"):
            continue
        for pat, msg in BANNED_PATTERNS:
            if re.search(pat, val, re.I):
                warnings.append(f"{path}: {msg} -> {val[:70]!r}")

    # 7. Sample cold email checks
    email = (model.get("journey") or {}).get("email") or {}
    if email:
        ebody = " ".join(email.get("body") or [])
        ewords = len(ebody.split())
        if ewords > 90:
            warnings.append(f"journey.email body is {ewords} words (keep cold sample <= 90 words)")
        if "!" in ebody:
            warnings.append("journey.email contains an exclamation point (keep cold copy calm)")

    label = model_path.relative_to(ROOT) if model_path.is_relative_to(ROOT) else model_path
    print(f"Checked {label} ({body_words} main words)")
    for w in warnings:
        print(f"  WARN: {w}")
    for e in errors:
        print(f"  FAIL: {e}")
    if errors:
        print("Result: FAIL")
        return 1
    print("Result: PASS")
    return 0


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "examples/northstar-ops"
    if not target.is_absolute():
        target = (Path.cwd() / target).resolve()
    sys.exit(check(target))
