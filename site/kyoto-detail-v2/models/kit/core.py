"""kit/core.py - materials, the Builder, and the low-level mesh helpers.

Every model is authored in metres, Y up, origin on the ground at the centre of
its footprint.  The Builder collects meshes per material name; finish() merges
them into one node per material, box-projects UVs onto the textured ones and
attaches a PBR material (base colour + normal map + tint) so the exported GLB
is self-contained.
"""
import json
import math
import os

import numpy as np
import trimesh
from PIL import Image
from shapely.geometry import Polygon
from trimesh.creation import box as tbox, cone as tcone, cylinder as tcyl, icosphere
from trimesh.transformations import rotation_matrix

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEX_DIR = os.path.join(ROOT, "tex")

# ---------------------------------------------------------------- materials
# name: (hex, roughness, metallic, alpha, texture file or None, metres per repeat, tint, emissive)
MATS = {
    "wood_dark":    ("#4a3527", 0.82, 0.00, 1.0, "wood_dark_diff.jpg",   1.6, (1.00, 1.00, 1.00), None),
    "wood_mid":     ("#6b4f36", 0.80, 0.00, 1.0, "wood_mid_diff.jpg",    1.6, (1.00, 1.00, 1.00), None),
    "wood_light":   ("#a9855c", 0.76, 0.00, 1.0, "wood_light_diff.jpg",  1.1, (1.00, 1.00, 1.00), None),
    "plaster":      ("#e8e2d4", 0.92, 0.00, 1.0, "plaster_diff.jpg",     2.0, (1.00, 1.00, 1.00), None),
    "plaster_warm": ("#d8cdb6", 0.92, 0.00, 1.0, "plaster_warm_diff.jpg", 2.0, (1.00, 1.00, 1.00), None),
    "tile":         ("#4a4f55", 0.60, 0.00, 1.0, "tile_diff.jpg",        1.6, (1.00, 1.00, 1.00), None),
    "tile_dark":    ("#33373c", 0.58, 0.00, 1.0, "tile_dark_diff.jpg",   1.6, (1.00, 1.00, 1.00), None),
    "stone":        ("#9a9689", 0.90, 0.00, 1.0, "granite_diff.jpg",     1.1, (0.98, 0.98, 0.97), None),
    "stone_dark":   ("#6f6c62", 0.92, 0.00, 1.0, "granite_diff.jpg",     0.9, (0.60, 0.60, 0.60), None),
    "stone_light":  ("#b9b4a5", 0.88, 0.00, 1.0, "granite_diff.jpg",     1.3, (1.22, 1.21, 1.17), None),
    "paving":       ("#8f8d86", 0.88, 0.00, 1.0, "paving_diff.jpg",      1.8, (1.00, 1.00, 1.00), None),
    "copper":       ("#6f8f7a", 0.55, 0.30, 1.0, "copper_diff.jpg",      1.0, (1.00, 1.00, 1.00), None),
    "gold":         ("#c9a227", 0.32, 0.85, 1.0, None,                    1.0, (1.00, 1.00, 1.00), None),
    "paper":        ("#f4ecd9", 0.95, 0.00, 1.0, "washi_diff.jpg",       0.50, (1.00, 1.00, 1.00), None),
    "paper_lit":    ("#ffe9b8", 0.90, 0.00, 1.0, "washi_diff.jpg",       0.50, (1.00, 0.96, 0.86), "#ffb45a"),
    "vermilion":    ("#b5342a", 0.48, 0.00, 1.0, "vermilion_diff.jpg",   0.9, (1.00, 1.00, 1.00), None),
    "iron":         ("#2b2b2e", 0.50, 0.70, 1.0, "iron_diff.jpg",        0.8, (1.00, 1.00, 1.00), None),
    "steel":        ("#8d9095", 0.42, 0.80, 1.0, "steel_diff.jpg",       0.8, (1.00, 1.00, 1.00), None),
    "bamboo":       ("#b6a86a", 0.72, 0.00, 1.0, "bamboo_diff.jpg",      0.55, (1.00, 1.00, 1.00), None),
    "rope":         ("#c9b27a", 0.90, 0.00, 1.0, "rope_diff.jpg",        0.22, (1.00, 1.00, 1.00), None),
    "red_cloth":    ("#b3261e", 0.88, 0.00, 1.0, "red_cloth_diff.jpg",   0.60, (1.00, 1.00, 1.00), None),
    "pine":         ("#3f5d3a", 0.86, 0.00, 1.0, "leaf_pine.png",        0.90, (1.00, 1.00, 1.00), None),
    "maple":        ("#b4432a", 0.86, 0.00, 1.0, "leaf_maple.png",       0.90, (1.00, 1.00, 1.00), None),
    "shrub":        ("#4d6b3c", 0.86, 0.00, 1.0, "leaf_shrub.png",       0.70, (1.00, 1.00, 1.00), None),
    "moss":         ("#6d7a4a", 0.95, 0.00, 1.0, "moss_diff.jpg",        0.80, (1.00, 1.00, 1.00), None),
    "water":        ("#3f5f70", 0.08, 0.00, 0.88, "water_diff.jpg",      1.20, (1.00, 1.00, 1.00), None),
    "white":        ("#f2f2ee", 0.80, 0.00, 1.0, "white_diff.jpg",       0.90, (1.00, 1.00, 1.00), None),
    "glass":        ("#cfd8da", 0.08, 0.00, 0.32, None,                   1.0, (1.00, 1.00, 1.00), None),
    "sign":         ("#d9c7a0", 0.70, 0.00, 1.0, "sign_kanban.png",      1.0, (1.00, 1.00, 1.00), None),
}

# Poly Haven tile sizes and tints live in tex_manifest.json (written by tools/fetch_textures.py)
def _apply_manifest():
    p = os.path.join(TEX_DIR, "tex_manifest.json")
    if not os.path.exists(p):
        return
    meta = json.load(open(p))
    for k, v in list(MATS.items()):
        e = meta.get(k)
        if e and v[4] and e.get("diff") == v[4]:
            MATS[k] = (v[0], v[1], v[2], v[3], v[4], e.get("tile", v[5]), tuple(e.get("tint", v[6])), v[7])


_apply_manifest()


# normal maps that exist next to the diffuse maps (same material name)
def _normal_for(tex):
    if not tex:
        return None
    n = tex.replace("_diff.jpg", "_nor.jpg")
    return n if os.path.exists(os.path.join(TEX_DIR, n)) else None


def rgb(hexstr):
    """sRGB hex -> linear rgb (glTF baseColorFactor / emissiveFactor)."""
    h = hexstr.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(round(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4, 4))
    return out


# ---------------------------------------------------------------- UV helpers
def uv_unwrap_box(mesh, tile, offset=(0.0, 0.0)):
    """Box-project a mesh in its own (already world) space.

    Each face is projected along its dominant normal axis onto the plane of the
    other two axes, then vertices are split only along UV seams so flat faces
    keep sharing their corners.  Returns (mesh, uv) with uv in texture repeats.
    """
    v = np.asarray(mesh.vertices, dtype=np.float64)
    f = np.asarray(mesh.faces, dtype=np.int64)
    if len(f) == 0:
        return mesh, np.zeros((len(v), 2))
    fn = np.asarray(mesh.face_normals, dtype=np.float64)
    ax = np.abs(fn).argmax(axis=1)
    # per-corner uv from the face's projection plane
    cax = np.repeat(ax, 3)
    vf = v[f.reshape(-1)]                                  # (F*3, 3)
    u = np.empty(len(vf)); w = np.empty(len(vf))
    m0 = cax == 0; m1 = cax == 1; m2 = cax == 2
    u[m0], w[m0] = vf[m0, 2], vf[m0, 1]
    u[m1], w[m1] = vf[m1, 0], vf[m1, 2]
    u[m2], w[m2] = vf[m2, 0], vf[m2, 1]
    u = u / tile + offset[0]; w = w / tile + offset[1]
    # split vertices on UV seams: key = (vertex index, quantised uv)
    key = np.stack([f.reshape(-1), np.round(u * 2000), np.round(w * 2000)], axis=1)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    new_v = np.zeros((inv.max() + 1, 3)); new_uv = np.zeros((inv.max() + 1, 2))
    new_v[inv] = vf; new_uv[inv, 0] = u; new_uv[inv, 1] = w
    new_f = inv.reshape(-1, 3)
    out = trimesh.Trimesh(vertices=new_v, faces=new_f, process=False)
    return out, new_uv


# ---------------------------------------------------------------- Builder
class Builder:
    def __init__(self, name):
        self.name = name
        self.parts = {}   # material -> [mesh]

    # -- primitives -------------------------------------------------------
    def add(self, mesh, mat):
        if mesh is None:
            return mesh
        if mat not in MATS:
            raise KeyError(f"{self.name}: unknown material {mat}")
        self.parts.setdefault(mat, []).append(mesh)
        return mesh

    def box(self, sx, sy, sz, at=(0, 0, 0), mat="wood_mid", rot=None):
        m = tbox(extents=(sx, sy, sz))
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def cyl(self, r, h, at=(0, 0, 0), mat="wood_mid", sections=16, axis="y", r2=None, rot=None):
        m = tcone(radius=r, height=h, sections=sections) if r2 == 0 else tcyl(radius=r, height=h, sections=sections)
        if axis == "x":
            m.apply_transform(rotation_matrix(math.pi / 2, (0, 1, 0)))
        elif axis == "y":
            m.apply_transform(rotation_matrix(-math.pi / 2, (1, 0, 0)))
        elif axis == "z":
            pass
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def cone(self, r, h, at=(0, 0, 0), mat="stone", sections=16, rot=None):
        m = tcone(radius=r, height=h, sections=sections)
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def sphere(self, r, at=(0, 0, 0), mat="stone", subdiv=2, scale=(1, 1, 1)):
        m = icosphere(subdivisions=subdiv, radius=r)
        m.apply_scale(scale)
        m.apply_translation(at)
        return self.add(m, mat)

    def torus(self, R, r, at=(0, 0, 0), mat="iron", rot=None, major=20, minor=8):
        m = trimesh.creation.torus(major_radius=R, minor_radius=r, major_sections=major, minor_sections=minor)
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def prism(self, pts, h, at=(0, 0, 0), mat="wood_mid", rot=None):
        """Extrude a 2D polygon (x, y) along +z by h."""
        poly = Polygon(pts)
        if not poly.is_valid:
            poly = poly.buffer(0)
        m = trimesh.creation.extrude_polygon(poly, h)
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def lathe(self, profile, at=(0, 0, 0), mat="stone", sections=20):
        """profile: [(radius, y), ...] revolved about Y."""
        lines = np.array([[max(r, 1e-4), y] for r, y in profile], dtype=float)
        m = trimesh.creation.revolve(lines, sections=sections)
        # trimesh revolves around +Z; turn the result upright so the profile's y is height
        m.apply_transform(rotation_matrix(-math.pi / 2, (1, 0, 0)))
        m.apply_translation(at)
        return self.add(m, mat)

    def taper(self, r1, r2, h, at=(0, 0, 0), mat="wood_mid", sections=14, rot=None):
        """Tapered post along +Y from radius r1 at the base to r2 at the top."""
        m = trimesh.creation.revolve(np.array([[max(r1, 1e-4), 0.0], [max(r2, 1e-4), h]]), sections)
        m.apply_transform(rotation_matrix(-math.pi / 2, (1, 0, 0)))
        if rot is not None:
            m.apply_transform(rot)
        m.apply_translation(at)
        return self.add(m, mat)

    def tube(self, points, r, mat="wood_mid", sides=8, caps=True, radii=None):
        """Sweep a round section along a 3D polyline (parallel-transport frames)."""
        pts = np.asarray(points, dtype=float)
        n = len(pts)
        tang = np.zeros_like(pts)
        tang[1:-1] = pts[2:] - pts[:-2]
        tang[0] = pts[1] - pts[0]; tang[-1] = pts[-1] - pts[-2]
        tang /= np.linalg.norm(tang, axis=1, keepdims=True) + 1e-12
        # initial normal
        ref = np.array([0.0, 1.0, 0.0]) if abs(tang[0][1]) < 0.9 else np.array([1.0, 0.0, 0.0])
        nrm = np.cross(tang[0], ref); nrm /= np.linalg.norm(nrm)
        rings = []
        for i in range(n):
            if i > 0:
                nrm = nrm - tang[i] * np.dot(nrm, tang[i])
                ln = np.linalg.norm(nrm)
                nrm = nrm / ln if ln > 1e-9 else np.cross(tang[i], ref)
            bn = np.cross(tang[i], nrm)
            rr = radii[i] if radii is not None else r
            a = np.linspace(0, 2 * math.pi, sides, endpoint=False)
            rings.append(pts[i] + rr * (np.cos(a)[:, None] * nrm + np.sin(a)[:, None] * bn))
        verts = np.vstack(rings)
        faces = []
        for i in range(n - 1):
            for k in range(sides):
                a = i * sides + k; b = i * sides + (k + 1) % sides
                faces += [[a, b, b + sides], [a, b + sides, a + sides]]
        if caps:
            c0 = len(verts); c1 = c0 + 1
            verts = np.vstack([verts, pts[0], pts[-1]])
            for k in range(sides):
                faces.append([c0, (k + 1) % sides, k])
                faces.append([c1, (n - 1) * sides + k, (n - 1) * sides + (k + 1) % sides])
        m = trimesh.Trimesh(vertices=verts, faces=np.array(faces), process=False)
        m.fix_normals()
        return self.add(m, mat)

    def slab(self, w, d, y0, y1, curve=0.0, taper=1.0, mat="tile", nx=6, nz=6, at=(0, 0, 0)):
        """A thin roof-like board: w across, d along, optional sag in the middle."""
        xs = np.linspace(-w / 2, w / 2, nx)
        zs = np.linspace(-d / 2, d / 2, nz)
        verts, faces = [], []
        for iz, z in enumerate(zs):
            t = iz / (nz - 1)
            wid = w * (1 - (1 - taper) * t)
            lift = curve * math.sin(math.pi * t)
            for x in xs:
                verts.append([x * wid / w, y1 + lift, z])
        for iz in range(nz - 1):
            for ix in range(nx - 1):
                a = iz * nx + ix
                faces += [[a, a + 1, a + nx + 1], [a, a + nx + 1, a + nx]]
        top = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
        thick = max(0.02, y1 - y0)
        low = top.copy()
        low.vertices[:, 1] -= thick
        low.invert()
        m = trimesh.util.concatenate([top, low])
        m.apply_translation(at)
        return self.add(m, mat)

    def quad(self, w, h, at=(0, 0, 0), mat="sign", yaw=0.0, tilt=0.0):
        """Textured quad centred at `at`, facing -Z by default, uv 0..1 across it."""
        v = np.array([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], dtype=float)
        m = trimesh.Trimesh(vertices=v, faces=np.array([[0, 1, 2], [0, 2, 3]]), process=False)
        # image v runs downwards: bottom-left (0,1) ... top-left (0,0)
        m.visual = trimesh.visual.TextureVisuals(uv=np.array([[0, 1], [1, 1], [1, 0], [0, 0]], dtype=float))
        m.metadata["keep_uv"] = True
        if tilt:
            m.apply_transform(rotation_matrix(tilt, (1, 0, 0)))
        if yaw:
            m.apply_transform(rotation_matrix(yaw, (0, 1, 0)))
        m.apply_translation(at)
        return self.add(m, mat)

    # -- output -----------------------------------------------------------
    def finish(self, note=""):
        scene = trimesh.Scene()
        tris = 0
        mats_used = []
        for mat, meshes in self.parts.items():
            col, rough, metal, alpha, tex, tile, tint, emis = MATS[mat]
            if tex and os.path.exists(os.path.join(TEX_DIR, tex)):
                img = Image.open(os.path.join(TEX_DIR, tex))
                if img.mode not in ("RGB", "RGBA"):
                    img = img.convert("RGB")
                unwrapped, uvs = [], []
                for m in meshes:
                    if m.metadata.get("keep_uv") and getattr(m.visual, "uv", None) is not None:
                        # explicit 0..1 UVs (signs): keep them, drop the visual so concatenate stays plain
                        um = trimesh.Trimesh(vertices=m.vertices, faces=m.faces, process=False)
                        uv = np.asarray(m.visual.uv, dtype=float)
                    else:
                        um, uv = uv_unwrap_box(m, tile)
                    unwrapped.append(um); uvs.append(uv)
                merged = trimesh.util.concatenate(unwrapped) if len(unwrapped) > 1 else unwrapped[0]
                uv = np.vstack(uvs)
                nor = _normal_for(tex)
                if nor and mat in ("tile", "tile_dark"):
                    # normal maps are the same for the reused roof-tile file
                    pass
                material = trimesh.visual.material.PBRMaterial(
                    name=mat, baseColorFactor=[tint[0], tint[1], tint[2], 1.0],
                    roughnessFactor=rough, metallicFactor=metal,
                    alphaMode="MASK" if alpha < 1 and tex.endswith(".png") else ("BLEND" if alpha < 1 else "OPAQUE"),
                    alphaCutoff=0.45 if tex.endswith(".png") else None,
                    doubleSided=bool(tex.endswith(".png")),
                    baseColorTexture=img,
                    normalTexture=Image.open(os.path.join(TEX_DIR, nor)).convert("RGB") if nor else None,
                    emissiveFactor=rgb(emis) if emis else None,
                )
                merged.visual = trimesh.visual.TextureVisuals(uv=uv, material=material)
            else:
                merged = trimesh.util.concatenate(meshes) if len(meshes) > 1 else meshes[0].copy()
                merged.merge_vertices()
                material = trimesh.visual.material.PBRMaterial(
                    name=mat, baseColorFactor=rgb(col) + [alpha], roughnessFactor=rough,
                    metallicFactor=metal, alphaMode="BLEND" if alpha < 1 else "OPAQUE",
                    emissiveFactor=rgb(emis) if emis else None, doubleSided=alpha < 1)
                merged.visual = trimesh.visual.TextureVisuals(material=material)
            scene.add_geometry(merged, node_name=mat, geom_name=mat)
            mats_used.append(mat)
            tris += len(merged.faces)
        scene.metadata["note"] = note
        scene.metadata["mats"] = ",".join(mats_used)
        return scene, tris


# ---------------------------------------------------------------- math helpers
def catmull(points, n=12):
    """Catmull-Rom resample of a 2D/3D polyline through its control points."""
    P = np.asarray(points, dtype=float)
    if len(P) < 3:
        return P
    Q = np.vstack([P[0], P, P[-1]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    out.append(P[-1])
    return np.array(out)


def sag(a, b, drop, n=14):
    """Points of a rope/cable from a to b sagging by `drop` metres in the middle."""
    a = np.asarray(a, dtype=float); b = np.asarray(b, dtype=float)
    ts = np.linspace(0, 1, n)[:, None]
    pts = a + (b - a) * ts
    pts[:, 1] -= drop * 4 * ts[:, 0] * (1 - ts[:, 0])
    return pts


def arc(center, r, a0, a1, n=10, plane="xy"):
    """Points on a circular arc."""
    ang = np.linspace(a0, a1, n)
    x = np.cos(ang) * r; y = np.sin(ang) * r
    if plane == "xy":
        p = np.stack([x, y, np.zeros(n)], 1)
    elif plane == "yz":
        p = np.stack([np.zeros(n), y, x], 1)
    else:
        p = np.stack([x, np.zeros(n), y], 1)
    return p + np.asarray(center, dtype=float)


def R(axis, deg):
    """Rotation matrix about a unit axis, in degrees (shorthand for rotations)."""
    return rotation_matrix(math.radians(deg), axis)
