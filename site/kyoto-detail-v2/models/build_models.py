"""Kyoto street-kit generator (v2).

Every model is built from primitives in metres, Y up, origin on the ground at
the centre of its footprint, and exported as a GLB with one node per material
so three.js can share materials across a whole street.  Textured materials get
box-projected UVs, a base-colour map, a tint and (where useful) a normal map,
all embedded in the GLB.

    python3 build_models.py                  # build every model -> glb/*.glb + manifest.json
    python3 build_models.py torii hisashi    # rebuild only these slugs
    python3 build_models.py --list
"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from kit import architecture, festival, garden, shrine, street  # noqa: E402

OUT = os.path.join(HERE, "glb")
MANIFEST = os.path.join(HERE, "manifest.json")

MODULES = (shrine, street, architecture, garden, festival)
MODELS = [m for mod in MODULES for m in mod.MODELS]
SLUGS = {m[0] for m in MODELS}


def build(selected=None):
    os.makedirs(OUT, exist_ok=True)
    manifest = []
    if os.path.exists(MANIFEST):
        manifest = json.load(open(MANIFEST, encoding="utf-8"))
    by_slug = {m["slug"]: m for m in manifest}
    t0 = time.time()
    for slug, fn, cat, label in MODELS:
        if selected and slug not in selected:
            continue
        scene, tris = fn()
        path = os.path.join(OUT, slug + ".glb")
        scene.export(path)
        size = os.path.getsize(path)
        ext = scene.bounds[1] - scene.bounds[0]
        entry = {
            "slug": slug, "label": label, "category": cat,
            "file": "glb/" + slug + ".glb", "tris": int(tris), "bytes": int(size),
            "size": [round(float(v), 3) for v in ext],
            "nodes": [k for k in scene.geometry.keys()],
            "mats": sorted(k.split("_")[0] if False else k for k in scene.geometry.keys()),
            "note": scene.metadata.get("note", ""),
        }
        by_slug[slug] = entry
        print(f"{slug:18s} {label:12s} tris={tris:6d}  {size/1024:6.1f} kB  "
              f"{ext[0]:.2f}x{ext[1]:.2f}x{ext[2]:.2f} m")
    # keep manifest in MODELS order, drop models that no longer exist
    manifest = [by_slug[m[0]] for m in MODELS if m[0] in by_slug]
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f"\n{len(manifest)} models in manifest, {time.time()-t0:.1f}s")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if "--list" in sys.argv:
        for slug, fn, cat, label in MODELS:
            print(f"{slug:18s} {cat}  {label}")
    else:
        build(set(args) if args else None)
