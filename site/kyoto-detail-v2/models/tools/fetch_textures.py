"""Download the CC0 Poly Haven textures used by the kit.

Each material gets a 256 px diffuse (and optionally a normal) map written to
models/tex/<material>_diff.jpg / _nor.jpg, plus an entry in tex/tex_manifest.json
that records the source asset (for credits) and the real-world tile size in
metres (how much surface one repeat should cover).

    python3 tools/fetch_textures.py          # skip files that already exist
    python3 tools/fetch_textures.py --force
"""
import io
import json
import os
import sys
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(os.path.dirname(HERE), "tex")
API = "https://api.polyhaven.com/files/"

# material -> (polyhaven asset id, metres per texture repeat, tint multiplier)
SOURCES = {
    "wood_dark":   ("dark_wooden_planks",   1.60, [1.00, 1.00, 1.00]),
    "wood_mid":    ("weathered_brown_planks", 1.60, [0.96, 0.92, 0.86]),
    "wood_light":  ("hinoki_planks",        1.10, [1.00, 0.98, 0.94]),
    "plaster":     ("painted_plaster_wall", 2.00, [1.00, 1.00, 0.98]),
    "plaster_warm":("white_plaster_rough_01", 2.00, [1.00, 0.91, 0.80]),
    "tile":        ("grey_roof_tiles_02",   1.60, [0.50, 0.54, 0.61]),
    "tile_dark":   ("grey_roof_tiles_02",   1.60, [0.33, 0.35, 0.40]),
    "stone":       ("rock_face",            1.20, [0.96, 0.96, 0.96]),
    "stone_dark":  ("rock_face",            1.00, [0.56, 0.57, 0.60]),
    "paving":      ("granite_tile_04",      1.80, [0.96, 0.96, 0.95]),
    "copper":      ("green_metal_rust",     1.00, [1.00, 1.00, 1.00]),
    "iron":        ("metal_plate_02",       0.80, [0.42, 0.43, 0.46]),
    "steel":       ("metal_plate_02",       0.80, [0.98, 1.00, 1.04]),
    "bamboo":      ("bamboo_veneer",        0.55, [1.00, 0.96, 0.84]),
    "red_cloth":   ("crepe_satin",          0.60, [1.00, 0.24, 0.20]),
    "vermilion":   ("japanese_cedar_planks", 0.90, [1.00, 0.40, 0.32]),
    "white":       ("painted_plaster_wall", 0.90, [1.00, 1.00, 1.00]),
    "moss":        ("mossy_rock",           0.80, [0.92, 1.00, 0.86]),
}

# materials that reuse another material's image file (only tint / tile differ)
REUSE = {}

# materials that also get a 256 px normal map (big flat surfaces where it shows)
NORMAL = {"wood_dark", "wood_mid", "wood_light", "plaster", "plaster_warm",
          "tile", "paving", "bamboo", "copper", "steel", "moss", "vermilion"}

SIZE = 256
UA = {"User-Agent": "kyoto-detail-v2-model-kit/1.0 (texture fetch)"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def pick(files, key):
    """Smallest jpg for the given map key: prefer 1k, else 2k/512."""
    node = files.get(key)
    if not node:
        return None
    for res in ("1k", "2k", "4k", "8k"):
        if res in node and "jpg" in node[res]:
            return node[res]["jpg"]["url"]
    return None


def resize(raw, path, mode):
    im = Image.open(io.BytesIO(raw))
    im = im.convert("RGB" if mode == "RGB" else "L")
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im.save(path, quality=84 if mode == "RGB" else 88, optimize=True)


def main():
    force = "--force" in sys.argv
    os.makedirs(TEX_DIR, exist_ok=True)
    man_path = os.path.join(TEX_DIR, "tex_manifest.json")
    manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
    for mat, (asset, tile, tint) in SOURCES.items():
        if mat in REUSE:
            src = manifest.get(REUSE[mat], {})
            manifest[mat] = dict(src, diff=src.get("diff"), nor=src.get("nor"), tile=tile, tint=tint,
                                 reused_from=REUSE[mat])
            print(f"{mat:13s} = {REUSE[mat]} (tint {tint})")
            continue
        entry = manifest.get(mat, {})
        diff_p = os.path.join(TEX_DIR, mat + "_diff.jpg")
        nor_p = os.path.join(TEX_DIR, mat + "_nor.jpg")
        try:
            if force or not os.path.exists(diff_p):
                files = json.loads(get(API + asset))
                url = pick(files, "Diffuse") or pick(files, "diff")
                if not url:
                    print("  no diffuse for", mat, asset, list(files)[:8])
                    continue
                resize(get(url), diff_p, "RGB")
                entry.update(asset=asset, name=files.get("name", asset),
                             licence="CC0", source="https://polyhaven.com/a/" + asset,
                             diff=mat + "_diff.jpg", tile=tile, tint=tint)
                entry["diff_url"] = url
                print(f"{mat:13s} <- {asset:24s} {os.path.getsize(diff_p)/1024:5.1f} kB")
            if mat in NORMAL and (force or not os.path.exists(nor_p)):
                files = files if "files" in locals() and files else json.loads(get(API + asset))
                nurl = pick(files, "nor_gl")
                if nurl:
                    resize(get(nurl), nor_p, "L")
                    entry["nor"] = mat + "_nor.jpg"
                    entry["nor_url"] = nurl
            manifest[mat] = entry
        except Exception as e:  # keep going, report at the end
            print("  FAILED", mat, asset, e)
    json.dump(manifest, open(man_path, "w"), indent=1, ensure_ascii=False)
    print("textures:", len(manifest), "->", TEX_DIR)


if __name__ == "__main__":
    main()
