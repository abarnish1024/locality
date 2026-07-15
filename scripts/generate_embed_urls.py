#!/usr/bin/env python3
"""Generate signed Locality Omni embed URLs (requires OMNI_EMBED_SECRET)."""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENV = ROOT / ".env"
LOCAL = Path(__file__).resolve().parents[1] / ".env.local"

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))

# Reuse givecampus signer if present, else local copy
try:
    from omni_embed_sign import sign_embed_login_url  # type: ignore
except ImportError:
    print("Copy lib/omni_embed_sign.py or run from givecampus-embed-shell scripts.", file=sys.stderr)
    sys.exit(1)


def load_env() -> None:
    for path in (LOCAL, ENV):
        if not path.exists():
            continue
        for line in path.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def main() -> None:
    load_env()
    secret = os.environ.get("OMNI_EMBED_SECRET")
    if not secret:
        print("Set OMNI_EMBED_SECRET", file=sys.stderr)
        sys.exit(1)
    host = os.environ.get("OMNI_HOST", "locality.embed-omniapp.co")
    dashboards = {
        "reports": "ed6a1361",
        "channel": "a51aba2d",
    }
    for view, content_id in dashboards.items():
        url = sign_embed_login_url(
            secret=secret,
            host=host,
            content_path=f"/embed/dashboards/{content_id}",
            external_id=os.environ.get("OMNI_EXTERNAL_ID", "holly.schomann@locality.com"),
            name=os.environ.get("OMNI_NAME", "Holly Schomann"),
            access_boost=True,
            prefers_dark="false",
        )
        print(f"## {view} ({content_id})")
        print(url)
        print()


if __name__ == "__main__":
    main()
