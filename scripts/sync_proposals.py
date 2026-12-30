#!/usr/bin/env python3
"""Copy every proposal's data/model.json (from proposals/* and examples/*) into app/content/<slug>/model.json."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "app/content"


def main() -> None:
    CONTENT.mkdir(parents=True, exist_ok=True)
    synced = 0
    for base in (ROOT / "examples", ROOT / "proposals"):
        if not base.is_dir():
            continue
        for model_path in sorted(base.glob("*/data/model.json")):
            data = json.loads(model_path.read_text(encoding="utf-8"))
            slug = str(data.get("slug") or model_path.parents[1].name).strip().lower()
            dst = CONTENT / slug
            dst.mkdir(parents=True, exist_ok=True)
            shutil.copy2(model_path, dst / "model.json")
            assets = model_path.parents[1] / "assets"
            if assets.is_dir():
                pub = ROOT / "app/public/p" / slug
                if pub.exists():
                    shutil.rmtree(pub)
                shutil.copytree(assets, pub)
            print(f"Synced {slug} <- {model_path.relative_to(ROOT)}")
            synced += 1
    print(f"Done ({synced} proposal(s) synced).")


if __name__ == "__main__":
    main()
