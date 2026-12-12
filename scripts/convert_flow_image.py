#!/usr/bin/env python3
"""Convert and center-crop a Flow product photo to 800x600 WebP."""

import argparse
from pathlib import Path
from PIL import Image, ImageOps


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--dest", required=True)
    ap.add_argument("--width", type=int, default=800)
    ap.add_argument("--height", type=int, default=600)
    args = ap.parse_args()

    dest_path = Path(args.dest)
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(args.src).convert("RGB")
    ImageOps.fit(im, (args.width, args.height), method=Image.Resampling.LANCZOS).save(
        dest_path, "WEBP", quality=82, method=6
    )
    print(f"Saved {dest_path}: {dest_path.stat().st_size} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
