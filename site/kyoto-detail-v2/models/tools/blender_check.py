"""Blender 4.2 headless check: import every GLB and report what Blender sees.

Usage:
    blender -b --python tools/blender_check.py -- <glb_dir> [out.json]

For each file it prints  slug  objects  materials  tris  size(x,y,z)  status
and writes a JSON list when out.json is given.  Exit code is non-zero when a
file fails to import or comes in empty, so it can gate a release.
"""
import json
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
glb_dir = argv[0] if argv else os.path.join(os.path.dirname(__file__), "..", "glb")
out_path = argv[1] if len(argv) > 1 else None


def wipe():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def check(path):
    wipe()
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    mats = {m.name for o in meshes for m in o.data.materials if m}
    tris = 0
    lo = [1e9] * 3
    hi = [-1e9] * 3
    for o in meshes:
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
        for corner in o.bound_box:
            w = o.matrix_world @ __import__("mathutils").Vector(corner)
            for i in range(3):
                lo[i] = min(lo[i], w[i])
                hi[i] = max(hi[i], w[i])
    size = [round(hi[i] - lo[i], 2) for i in range(3)]
    ok = bool(meshes) and tris > 0
    return {"objects": len(meshes), "materials": len(mats), "tris": tris, "size": size, "ok": ok}


def main():
    files = sorted(f for f in os.listdir(glb_dir) if f.endswith(".glb"))
    rows, bad = [], 0
    for f in files:
        try:
            r = check(os.path.join(glb_dir, f))
        except Exception as e:  # noqa: BLE001 - report, keep going
            r = {"ok": False, "error": str(e)}
        r["slug"] = f[:-4]
        rows.append(r)
        bad += 0 if r.get("ok") else 1
        print(f"BLCHK {r['slug']:<18} obj={r.get('objects','-'):>3} mat={r.get('materials','-'):>2} "
              f"tris={r.get('tris','-'):>6} size={r.get('size','-')} {'OK' if r.get('ok') else 'FAIL ' + r.get('error','')}")
    print(f"BLCHK total={len(rows)} fail={bad}")
    if out_path:
        with open(out_path, "w", encoding="utf-8") as fh:
            json.dump(rows, fh, ensure_ascii=False, indent=1)
    if bad:
        sys.exit(1)


main()
