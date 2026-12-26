"""kit/parts.py - composite pieces shared by many models.

kawara tile roofs, ridge caps, timber lattices, noren curtains, inuyarai,
foliage cards, rough stones.  All coordinates are metres; "front" is -Z.
"""
import math

import numpy as np
import trimesh
from trimesh.transformations import rotation_matrix

from .core import Builder, R, arc, catmull, sag

TAU = 2 * math.pi


def yaw_m(deg):
    return rotation_matrix(math.radians(deg), (0, 1, 0))


def tp(yaw_deg, at, local):
    """Local point -> world point for a piece rotated by yaw_deg about Y."""
    return tuple(np.asarray(at, float) + yaw_m(yaw_deg)[:3, :3] @ np.asarray(local, float))


# ---------------------------------------------------------------- kawara roof
def _tile_profile(width, pitch=0.26, rw=0.052, dip=0.020):
    """Sample the corrugated kawara cross-section: round cover tiles (marugawara)
    alternating with concave pan tiles (hiragawara).  Returns xs, ys."""
    xs, ys = [], []
    n = max(2, int(round(width / pitch)))
    pitch = width / n
    rw = min(rw, pitch * 0.26)
    pan = pitch - 2 * rw
    for i in range(n):
        xc = -width / 2 + i * pitch + rw
        for dx in np.linspace(-rw, rw, 5):
            xs.append(xc + dx); ys.append(math.sqrt(max(0.0, rw * rw - dx * dx)))
        for t in (0.33, 0.66):
            xs.append(xc + rw + pan * t); ys.append(-dip * math.sin(math.pi * t))
    xc = -width / 2 + n * pitch - rw
    for dx in np.linspace(-rw, rw, 5):
        xs.append(xc + dx); ys.append(math.sqrt(max(0.0, rw * rw - dx * dx)))
    return np.array(xs), np.array(ys), pitch, rw


def kawara_roof(b, w, run, rise, at=(0, 0, 0), yaw=0.0, mat="tile", pitch=0.26,
                camber=0.03, board="wood_dark", board_th=0.05, end_tiles=True,
                gutter=None, nz=5, rw=0.052):
    """Sloped tiled roof panel.  Ridge line at local z=0 (y=0), eave at z=run (y=-rise).

    camber > 0 gives the gentle upward bow (mukuri) of a Kyoto roof.
    """
    xs, ys, pitch, rw = _tile_profile(w, pitch, rw)
    nx = len(xs)
    zs = np.linspace(0, run, nz)
    verts = []
    for z in zs:
        t = z / run
        base = -rise * t + camber * math.sin(math.pi * t)
        for x, dy in zip(xs, ys):
            verts.append([x, base + dy, z])
    faces = []
    for iz in range(nz - 1):
        for ix in range(nx - 1):
            a = iz * nx + ix
            faces += [[a, a + nx + 1, a + 1], [a, a + nx, a + nx + 1]]
    m = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
    yaw_r = yaw_m(yaw)
    m.apply_transform(yaw_r)
    m.apply_translation(at)
    b.add(m, mat)

    # wooden soffit board under the tiles
    ang = math.degrees(math.atan2(rise, run))
    rot = yaw_r @ R((1, 0, 0), ang)
    b.box(w - 0.02, board_th, run, tp(yaw, at, (0, -rise / 2 - board_th * 0.6, run / 2)), board, rot=rot)

    if end_tiles:
        y_eave = -rise
        for i in range(int(round(w / pitch)) + 1):
            x = -w / 2 + i * pitch + rw
            if abs(x) > w / 2 - rw * 0.5:
                continue
            b.cyl(rw * 1.12, 0.07, tp(yaw, at, (x, y_eave + rw * 0.35, run + 0.02)), mat,
                  sections=10, axis="z", rot=yaw_r)
        # flat eave course (nokihiragawara)
        b.box(w, 0.055, 0.06, tp(yaw, at, (0, y_eave - 0.02, run + 0.015)), mat, rot=yaw_r)
    if gutter is not None:
        b.cyl(0.055, w, tp(yaw, at, (0, -rise - 0.12, run + 0.09)), gutter, sections=10, axis="x", rot=yaw_r)
    return m


def ridge_cap(b, w, at=(0, 0, 0), yaw=0.0, mat="tile_dark", oni=True, big=False):
    """Stacked ridge tiles with optional onigawara end ornaments."""
    yaw_r = yaw_m(yaw)
    h = 1.35 if big else 1.0
    b.box(w + 0.06, 0.07 * h, 0.20, tp(yaw, at, (0, 0.035 * h, 0)), mat, rot=yaw_r)
    b.cyl(0.085 * h, w + 0.06, tp(yaw, at, (0, 0.075 * h, 0)), mat, sections=10, axis="x", rot=yaw_r)
    b.box(w + 0.02, 0.05 * h, 0.26, tp(yaw, at, (0, 0.14 * h, 0)), mat, rot=yaw_r)
    b.cyl(0.075 * h, w + 0.02, tp(yaw, at, (0, 0.19 * h, 0)), mat, sections=10, axis="x", rot=yaw_r)
    if oni:
        for sx in (-1, 1):
            x = sx * (w / 2 + 0.03)
            b.box(0.055, 0.30 * h, 0.24, tp(yaw, at, (x, 0.16 * h, 0)), mat, rot=yaw_r @ R((0, 0, 1), -sx * 8))
            b.cyl(0.085 * h, 0.06, tp(yaw, at, (x + sx * 0.01, 0.26 * h, 0)), mat, sections=12,
                  axis="x", rot=yaw_r)
            b.cone(0.05, 0.09, tp(yaw, at, (x + sx * 0.01, 0.33 * h, 0)), mat, sections=8, rot=yaw_r)


# ---------------------------------------------------------------- lattices
def lattice(b, w, h, at=(0, 0, 0), yaw=0.0, pitch=0.058, bar=0.022, depth=0.055,
            mat="wood_dark", back="paper_lit", rails=3, frame=True, vertical=True):
    """Timber lattice screen in the XY plane, front facing -Z, centred at `at`."""
    yaw_r = yaw_m(yaw)
    if back:
        b.box(w, h, 0.012, tp(yaw, at, (0, 0, 0.02)), back, rot=yaw_r)
    n = max(2, int(round(w / pitch)))
    if vertical:
        for i in range(n + 1):
            x = -w / 2 + i * (w / n)
            b.box(bar, h, depth, tp(yaw, at, (x, 0, 0)), mat, rot=yaw_r)
    else:
        n = max(2, int(round(h / pitch)))
        for i in range(n + 1):
            y = -h / 2 + i * (h / n)
            b.box(w, bar, depth, tp(yaw, at, (0, y, 0)), mat, rot=yaw_r)
    for j in range(rails):
        y = -h / 2 + (j / max(1, rails - 1)) * h if rails > 1 else 0
        b.box(w, bar * 1.3, depth * 1.05, tp(yaw, at, (0, y, -0.004)), mat, rot=yaw_r)
    if frame:
        for sx in (-1, 1):
            b.box(bar * 2.4, h + bar * 2.4, depth * 1.5, tp(yaw, at, (sx * (w / 2 + bar * 1.2), 0, 0)), mat, rot=yaw_r)
        for sy in (-1, 1):
            b.box(w + bar * 5, bar * 2.4, depth * 1.5, tp(yaw, at, (0, sy * (h / 2 + bar * 1.2), 0)), mat, rot=yaw_r)


# ---------------------------------------------------------------- noren
def noren(b, w, h, at=(0, 0, 0), yaw=0.0, mat="red_cloth", panels=3, rod=True,
          emblem=False, wave=0.035, rod_mat="bamboo"):
    """Split cloth curtain hanging from `at` (top edge centre)."""
    yaw_r = yaw_m(yaw)
    gap = 0.035
    pw = (w - gap * (panels - 1)) / panels
    nx, ny = 5, 4
    for p in range(panels):
        x0 = -w / 2 + p * (pw + gap)
        verts, faces = [], []
        for iy in range(ny + 1):
            t = iy / ny
            for ix in range(nx + 1):
                u = ix / nx
                z = wave * math.sin(u * math.pi * 1.4 + p * 1.1) * t
                verts.append([x0 + u * pw, -t * h, z])
        for iy in range(ny):
            for ix in range(nx):
                a = iy * (nx + 1) + ix
                faces += [[a, a + 1, a + nx + 2], [a, a + nx + 2, a + nx + 1]]
        m = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
        m.apply_transform(yaw_r)
        m.apply_translation(at)
        b.add(m, mat)
        if emblem and p == panels // 2:
            b.cyl(pw * 0.22, 0.008, tp(yaw, at, (x0 + pw / 2, -h * 0.42, 0.035)), "white",
                  sections=16, axis="z", rot=yaw_r)
            b.cyl(pw * 0.10, 0.010, tp(yaw, at, (x0 + pw / 2, -h * 0.42, 0.036)), mat,
                  sections=12, axis="z", rot=yaw_r)
    if rod:
        b.cyl(0.022, w + 0.16, tp(yaw, at, (0, 0.03, 0)), rod_mat, sections=8, axis="x", rot=yaw_r)
        for sx in (-1, 1):
            b.cyl(0.03, 0.09, tp(yaw, at, (sx * (w / 2 + 0.06), 0.03, 0)), rod_mat, sections=8,
                  axis="x", rot=yaw_r)


# ---------------------------------------------------------------- inuyarai
def inuyarai(b, w, at=(0, 0, 0), yaw=0.0, mat="bamboo", height=0.78, out=0.62, ribs=None, rails=3):
    """Curved bamboo dog-barrier: bowed vertical ribs from ground up to the wall."""
    yaw_r = yaw_m(yaw)
    ribs = ribs or max(4, int(w / 0.055))
    # quarter-ellipse profile in the (z, y) plane: from (out, 0) up to (0.02, height)
    th = np.linspace(0, math.pi / 2, 8)
    prof = np.stack([0.02 + (out - 0.02) * np.cos(th), height * np.sin(th)], 1)
    for i in range(ribs + 1):
        x = -w / 2 + i * (w / ribs)
        local = np.stack([np.full(len(prof), x), prof[:, 1], prof[:, 0]], 1)
        pts = np.array([tp(yaw, at, p) for p in local])
        b.tube(pts, 0.016, mat, sides=6)
    for j in range(rails):
        k = int(round((j + 0.5) / rails * (len(prof) - 1)))
        z, y = prof[k]
        b.cyl(0.017, w, tp(yaw, at, (0, y, z)), mat, sections=6, axis="x", rot=yaw_r)
        b.cyl(0.012, w, tp(yaw, at, (0, y + 0.012, z + 0.004)), "rope", sections=6, axis="x", rot=yaw_r)


# ---------------------------------------------------------------- foliage
def leaf_cluster(b, at, r, n, mat="pine", seed=0, card=0.34, flat=0.75, squash=(1, 1, 1)):
    """n randomly oriented alpha cards inside an ellipsoid of radius r."""
    rng = np.random.default_rng(seed)
    verts, faces = [], []
    for i in range(n):
        d = rng.normal(size=3); d[1] *= flat
        d = d / (np.linalg.norm(d) + 1e-9) * r * rng.uniform(0.25, 1.0) ** 0.6
        c = np.array([d[0] * squash[0], d[1] * squash[1], d[2] * squash[2]])
        s = card * rng.uniform(0.7, 1.25)
        a = rng.uniform(0, TAU); tilt = rng.uniform(-0.7, 0.7)
        u = np.array([math.cos(a), math.sin(a) * 0.25 + tilt * 0.2, math.sin(a)])
        u = u / (np.linalg.norm(u) + 1e-9)
        v = np.array([0.0, 1.0, 0.0]) + rng.normal(size=3) * 0.45
        v = v - u * np.dot(u, v); v = v / (np.linalg.norm(v) + 1e-9)
        k = len(verts)
        for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            verts.append(c + u * su * s / 2 + v * sv * s / 2)
        faces += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
    m = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
    m.apply_translation(at)
    return b.add(m, mat)


# ---------------------------------------------------------------- rough stone
def rough_box(b, sx, sy, sz, at=(0, 0, 0), mat="stone", seed=0, jitter=0.012, bevel=0.0, rot=None):
    """A box whose 8 corners are nudged, so stones do not look machined."""
    m = trimesh.creation.box(extents=(sx, sy, sz))
    rng = np.random.default_rng(seed)
    v = m.vertices + rng.normal(scale=jitter, size=(8, 3))
    m.vertices = v
    if bevel > 0:
        # cheap chamfer: shrink slightly and let the UV/normal shading soften it
        m.apply_scale((1 - bevel, 1 - bevel, 1 - bevel))
    if rot is not None:
        m.apply_transform(rot)
    m.apply_translation(at)
    return b.add(m, mat)


def rock(b, r, at=(0, 0, 0), mat="stone", seed=0, squash=(1.0, 0.7, 1.0), subdiv=2, noise=0.22):
    """Blobby boulder: icosphere displaced by smooth noise."""
    m = trimesh.creation.icosphere(subdivisions=subdiv, radius=r)
    rng = np.random.default_rng(seed)
    v = m.vertices
    n = v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-9)
    disp = 1 + noise * (np.sin(n[:, 0] * 3.1 + seed) * np.cos(n[:, 2] * 2.7 + seed * 0.7)
                        + 0.5 * np.sin(n[:, 1] * 4.3 + seed * 1.3)) * 0.5 + rng.normal(scale=noise * 0.25, size=len(v))
    m.vertices = v * disp[:, None] * np.array(squash)
    m.apply_translation(at)
    return b.add(m, mat)
