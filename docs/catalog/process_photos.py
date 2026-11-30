#!/usr/bin/env python3
"""MANJOOR Phase 04 — wholesale catalog photo processing (reproducible).

Reads the owner-numbered review photos, applies the one documented editorial
crop (MJ-CAT-023: remove the incidental person at frame right while keeping
the complete product), resizes to a catalog-friendly maximum dimension, and
writes optimized JPEGs to public/products/.

Usage:  python docs/catalog/process_photos.py
Requires: Pillow. Source originals are never modified.
"""
import csv
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "incoming-products", "review", "photos_numbered")
OUT = os.path.join(ROOT, "public", "products")
INVENTORY = os.path.join(ROOT, "docs", "phase-04", "optimized-image-inventory.csv")

MAX_DIMENSION = 1200
JPEG_QUALITY = 85

# Documented crop: MJ-CAT-023 original 1200x1599 — the seated person and chair
# occupy the right strip (x > ~960). Cropping to x=960 keeps the whole product
# (stem + glass base, x ~430-820) with margin. Owner-approved 2026-11-30.
CROPS = {
    "MJ-CAT-023": (0, 0, 960, 1599),
}


def slug(catalog_id: str) -> str:
    return "mj-cat-" + catalog_id.split("-")[-1]


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for n in range(1, 42):
        catalog_id = f"MJ-CAT-{n:03d}"
        src = os.path.join(SRC, f"{catalog_id}.jpg")
        img = Image.open(src).convert("RGB")
        orig_w, orig_h = img.size
        note = ""
        if catalog_id in CROPS:
            img = img.crop(CROPS[catalog_id])
            note = "cropped person (owner-approved)"
        w, h = img.size
        scale = min(1.0, MAX_DIMENSION / max(w, h))
        if scale < 1.0:
            img = img.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
        out_name = f"{slug(catalog_id)}.jpg"
        out_path = os.path.join(OUT, out_name)
        img.save(out_path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
        rows.append({
            "catalog_id": catalog_id,
            "public_file": f"public/products/{out_name}",
            "source": f"review/photos_numbered/{catalog_id}.jpg",
            "original_px": f"{orig_w}x{orig_h}",
            "final_px": f"{img.size[0]}x{img.size[1]}",
            "bytes": os.path.getsize(out_path),
            "notes": note,
        })
        print(f"{catalog_id} -> {out_name} {img.size[0]}x{img.size[1]} {rows[-1]['bytes']}B {note}")

    with open(INVENTORY, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"\ninventory: {INVENTORY}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
