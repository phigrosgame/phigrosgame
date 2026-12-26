"""kit/architecture.py - machiya parts: walls, fences, roofs, windows, doors."""
import math

import numpy as np
import trimesh

from .core import Builder, R, arc, catmull
from .parts import (kawara_roof, ridge_cap, lattice, noren, inuyarai, rough_box, tp, yaw_m)


# ---------------------------------------------------------------- small walls
def m_kenrinji_fence():
    b = Builder("kenrinji_fence")
    W, H = 2.4, 1.55
    for sx in (-1, 1):                                                               # posts
        b.box(0.11, H + 0.15, 0.11, (sx * (W / 2 - 0.055), (H + 0.15) / 2, 0), "wood_dark")
        b.box(0.20, 0.08, 0.20, (sx * (W / 2 - 0.055), 0.04, 0), "stone_dark")
    n = 30                                                                           # vertical bamboo slats
    for i in range(n):
        x = -W / 2 + 0.12 + i * ((W - 0.24) / (n - 1))
        b.box(0.042, H - 0.10, 0.022, (x, 0.08 + (H - 0.10) / 2, -0.02), "bamboo", rot=R((0, 1, 0), 90))
        b.box(0.010, H - 0.10, 0.024, (x + 0.021, 0.08 + (H - 0.10) / 2, -0.02), "wood_dark")
    for j in range(5):                                                               # horizontal bamboo rails
        y = 0.22 + j * 0.29
        b.cyl(0.026, W - 0.22, (0, y, 0.035), "bamboo", 10, axis="x")
        b.cyl(0.022, W - 0.22, (0, y + 0.045, 0.032), "bamboo", 10, axis="x")
    for k in (-0.9, -0.3, 0.3, 0.9):                                                 # binding twine
        b.box(0.014, H - 0.12, 0.07, (k, 0.08 + (H - 0.10) / 2, 0.01), "rope")
    # top: double bamboo cap
    b.cyl(0.04, W, (0, H + 0.02, 0.0), "bamboo", 12, axis="x")
    b.cyl(0.034, W, (0, H + 0.09, 0.0), "bamboo", 12, axis="x")
    for x in np.linspace(-W / 2 + 0.2, W / 2 - 0.2, 5):
        b.box(0.02, 0.16, 0.09, (x, H + 0.06, 0), "rope")
    return b.finish("kenrinji bamboo fence with bamboo rails and cap")


def m_namako_wall():
    b = Builder("namako_wall")
    W, H = 2.4, 1.9
    b.box(W, 0.28, 0.26, (0, 0.14, 0), "stone_dark")                                 # plinth
    b.box(W, H, 0.20, (0, 0.28 + H / 2, 0), "plaster")                               # plaster body
    # diagonal namako tiles: raised squares rotated 45 deg on a staggered grid
    d = 0.30
    rows = int((H - 0.12) / (d * 0.72))
    for r in range(rows):
        y = 0.40 + r * d * 0.72
        off = (d / 2) if r % 2 else 0.0
        for c in range(int(W / d) + 2):
            x = -W / 2 + 0.08 + c * d + off - d / 2
            if x < -W / 2 + 0.10 or x > W / 2 - 0.10:
                continue
            b.box(d * 0.66, d * 0.66, 0.05, (x, y, -0.105), "tile_dark", rot=R((0, 0, 1), 45))
    # tile coping
    b.box(W + 0.12, 0.08, 0.30, (0, 0.28 + H + 0.03, 0), "tile_dark")
    b.cyl(0.075, W + 0.12, (0, 0.28 + H + 0.11, 0), "tile_dark", 10, axis="x")
    return b.finish("namako-kabe wall with raised diagonal tiles and tile coping")


def m_dobei():
    b = Builder("dobei")
    W, H = 2.6, 1.75
    b.box(W, 0.34, 0.30, (0, 0.17, 0), "stone_dark")
    b.box(W, H, 0.22, (0, 0.34 + H / 2, 0), "plaster_warm")
    for j in range(5):                                                               # suji line joints
        b.box(W + 0.01, 0.022, 0.235, (0, 0.62 + j * 0.30, 0), "plaster")
    top = 0.34 + H
    for yaw in (0, 180):
        kawara_roof(b, W + 0.16, 0.26, 0.13, at=(0, top + 0.15, 0), yaw=yaw, mat="tile", camber=0.0,
                    end_tiles=False, board_th=0.04, nz=2, pitch=0.30)
    b.box(W + 0.18, 0.09, 0.16, (0, top + 0.17, 0), "tile_dark")
    b.cyl(0.06, W + 0.18, (0, top + 0.24, 0), "tile_dark", 8, axis="x")
    return b.finish("earthen plaster wall (dobei) with tiled coping")


# ---------------------------------------------------------------- karahafu
def _kara_curve(x, half, h):
    """Undulating karahafu gable curve: cusp at the ends, round crown in the middle."""
    t = abs(x) / half
    return h * max(0.0, math.cos(t * math.pi / 2)) ** 0.72


def m_karahafu():
    b = Builder("karahafu")
    half, h = 1.05, 0.40
    xs = np.linspace(-half, half, 25)
    ys = np.array([_kara_curve(x, half, h) for x in xs])
    base = 2.05
    # barge board: curved band extruded 0.09 deep, front and back
    outer = [(x, base + y) for x, y in zip(xs, ys)]
    inner = [(x, base + y - 0.24) for x, y in zip(xs[::-1], ys[::-1])]
    for z in (-0.80, 0.50):
        b.prism(outer + inner, 0.12, (0, 0, z), "wood_dark")
    inner2 = [(x, base + y - 0.12) for x, y in zip(xs[::-1], ys[::-1])]
    b.prism(outer + inner2, 0.03, (0, 0, -0.83), "wood_mid")
    # curved copper roof: grid following the curve, shallow pitch front/back
    nz = 7
    zs = np.linspace(-0.62, 0.62, nz)
    verts, faces = [], []
    for iz, z in enumerate(zs):
        dz = abs(z) / 0.62
        for x, y in zip(xs, ys):
            verts.append([x * (1 - 0.07 * dz), base + y + 0.05 - 0.34 * dz * dz, z])
    nx = len(xs)
    for iz in range(nz - 1):
        for ix in range(nx - 1):
            a = iz * nx + ix
            faces += [[a, a + nx + 1, a + 1], [a, a + nx, a + nx + 1]]
    m = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
    b.add(m, "copper")
    # ridge along the crown
    b.tube([(0, base + h + 0.06, z) for z in np.linspace(-0.62, 0.62, 2)], 0.055, "tile_dark", sides=8)
    # pendant ornament (utsubo) under the crown
    b.prism([(-0.09, base + h - 0.16), (0.09, base + h - 0.16), (0.05, base + h - 0.42), (-0.05, base + h - 0.42)],
            0.03, (0, 0, -0.86), "gold")
    b.cyl(0.06, 0.03, (0, base + h - 0.48, -0.85), "gold", 12, axis="z")
    # posts, lintel, wall
    for sx in (-1, 1):
        b.box(0.14, base, 0.14, (sx * 0.92, base / 2, -0.50), "wood_mid")
        b.box(0.22, 0.10, 0.22, (sx * 0.92, 0.05, -0.50), "stone_dark")
        b.box(0.09, 0.09, 0.62, (sx * 0.92, base - 0.12, -0.22), "wood_mid")
    b.box(2.06, 0.16, 0.16, (0, base - 0.06, -0.50), "wood_dark")
    b.box(1.74, base - 0.16, 0.10, (0, (base - 0.16) / 2, 0.30), "plaster")
    for sx in (-1, 1):                                                               # bracket blocks
        b.box(0.14, 0.12, 0.70, (sx * 0.62, base - 0.20, -0.14), "wood_dark")
    return b.finish("karahafu curved gable entrance with copper roof")


# ---------------------------------------------------------------- hisashi (fixed)
def m_hisashi():
    b = Builder("hisashi")
    W = 2.4
    # wall panel the roof is attached to (plaster above, timber below)
    b.box(W, 2.9, 0.14, (0, 1.45, 0.07), "plaster")
    b.box(W + 0.02, 0.10, 0.18, (0, 1.36, 0.07), "wood_dark")                        # horizontal rail
    b.box(W + 0.02, 0.16, 0.20, (0, 0.08, 0.07), "stone_dark")                       # base
    lattice(b, 1.1, 1.05, (-0.55, 0.78, 0.005), 0.0, pitch=0.075, bar=0.028, depth=0.05)
    b.box(1.15, 1.15, 0.06, (0.50, 0.78, 0.03), "wood_mid")                          # wooden door panel
    for k in range(4):
        b.box(0.03, 1.12, 0.02, (0.05 + k * 0.30, 0.78, -0.005), "wood_dark")
    # hisashi: single-pitch tiled roof, ridge against the wall at y=2.16
    run, rise = 0.86, 0.30
    kawara_roof(b, W + 0.12, run, rise, at=(0, 2.16, 0.0), yaw=180, mat="tile", camber=0.025, gutter="copper")
    # flashing against the wall + rafters + brackets
    b.box(W + 0.14, 0.10, 0.07, (0, 2.17, -0.03), "tile_dark")
    ang = math.degrees(math.atan2(rise, run))
    for i in range(9):
        x = -W / 2 + 0.10 + i * ((W - 0.20) / 8)
        b.box(0.06, 0.07, run - 0.08, (x, 2.16 - rise / 2 - 0.075, -run / 2), "wood_dark", rot=R((1, 0, 0), ang))
    for sx in (-1, 1):                                                               # brackets from the wall
        b.box(0.08, 0.09, 0.70, (sx * 0.95, 1.90, -0.35), "wood_dark")
        b.box(0.07, 0.07, 0.62, (sx * 0.95, 1.74, -0.22), "wood_dark", rot=R((1, 0, 0), 38))
    b.cyl(0.022, 0.90, (0.60, 1.83, -0.86), "copper", 8)                             # downpipe
    return b.finish("hisashi pent roof attached to a plaster wall with rafters and gutter")


# ---------------------------------------------------------------- windows, doors, curtains
def m_koushi_mado():
    b = Builder("koushi_mado")
    W, H = 1.30, 1.45
    b.box(W + 0.30, H + 0.30, 0.12, (0, H / 2 + 0.15, 0.10), "plaster_warm")         # wall patch
    b.box(W + 0.12, 0.09, 0.16, (0, 0.10, 0.0), "wood_dark")                         # sill
    b.box(W + 0.12, 0.09, 0.16, (0, H + 0.20, 0.0), "wood_dark")                     # head
    for sx in (-1, 1):
        b.box(0.09, H + 0.02, 0.14, (sx * (W / 2 + 0.02), H / 2 + 0.15, 0.0), "wood_dark")
    lattice(b, W - 0.06, H - 0.08, (0, H / 2 + 0.15, 0.045), 0.0, pitch=0.068, bar=0.028, depth=0.055, back="paper_lit")
    # upper transom lattice (ranma)
    lattice(b, W - 0.10, 0.20, (0, H + 0.42, 0.04), 0.0, pitch=0.09, bar=0.022, depth=0.045, back=None, rails=1, frame=False)
    b.box(W + 0.16, 0.07, 0.22, (0, H + 0.56, 0.02), "wood_dark")
    return b.finish("koushi lattice window with paper back and transom")


def _mushiko(b, x, y, z, W=1.0):
    """Mushiko-mado centred at (x, y) on a facade at depth z."""
    b.box(W + 0.26, 0.86, 0.18, (x, y, z + 0.07), "plaster_warm")                    # thick plaster surround
    b.box(W, 0.28, 0.06, (x, y + 0.03, z - 0.012), "iron")                           # dark recess
    n = max(4, int(W / 0.14) + 1)
    for i in range(n):
        sx = -W / 2 + 0.07 + i * ((W - 0.14) / (n - 1))
        b.box(0.055, 0.32, 0.10, (x + sx, y + 0.03, z - 0.03), "plaster_warm")
    b.box(W + 0.30, 0.09, 0.24, (x, y - 0.46, z + 0.02), "plaster")                  # projecting sill
    b.box(W + 0.10, 0.045, 0.16, (x, y + 0.46, z + 0.04), "tile_dark")               # little tile hood
    b.box(W + 0.18, 0.06, 0.10, (x, y + 0.51, z + 0.10), "plaster")


def m_mushiko_mado():
    b = Builder("mushiko_mado")
    b.box(1.56, 1.24, 0.14, (0, 0.62, 0.10), "plaster")                              # wall patch
    _mushiko(b, 0, 0.66, 0.02, W=1.05)
    return b.finish("mushiko-mado plaster window with thick frame and slits")


def m_noren():
    b = Builder("noren")
    W = 1.5
    for sx in (-1, 1):
        b.box(0.12, 2.10, 0.12, (sx * (W / 2 + 0.06), 1.05, 0), "wood_dark")
        b.box(0.20, 0.07, 0.20, (sx * (W / 2 + 0.06), 0.035, 0), "stone_dark")
    b.box(W + 0.36, 0.12, 0.14, (0, 2.06, 0), "wood_dark")
    b.box(W + 0.24, 0.08, 0.10, (0, 1.90, 0), "wood_mid")
    noren(b, W, 0.62, at=(0, 1.86, -0.07), panels=3, mat="red_cloth", emblem=True)
    # dark interior behind the curtain
    b.box(W, 1.80, 0.05, (0, 0.94, 0.08), "wood_dark")
    b.box(W - 0.10, 0.04, 0.10, (0, 0.05, -0.02), "stone_dark")
    return b.finish("shop entrance with a split noren curtain")


def m_shoji_door():
    b = Builder("shoji_door")
    W, H = 1.00, 2.00
    for sx in (-1, 1):
        b.box(0.10, H + 0.06, 0.14, (sx * (W / 2 + 0.03), (H + 0.06) / 2, 0), "wood_dark")
    b.box(W + 0.16, 0.12, 0.16, (0, H + 0.04, 0), "wood_dark")
    b.box(W + 0.10, 0.04, 0.14, (0, 0.02, 0), "stone_dark")
    # sliding board door with a lattice hatch (kugurido)
    b.box(W - 0.06, H - 0.06, 0.035, (0, H / 2, 0.02), "wood_mid")
    for k in range(3):
        b.box(W - 0.04, 0.055, 0.05, (0, 0.35 + k * 0.62, 0.0), "wood_dark")
    b.box(W - 0.10, 0.06, 0.05, (0, 1.62, 0.0), "wood_dark")
    lattice(b, 0.56, 0.52, (0, 1.34, -0.005), 0.0, pitch=0.075, bar=0.02, depth=0.04, back="paper_lit", rails=2, frame=True)
    b.torus(0.055, 0.011, (0.32, 1.02, -0.005), "iron", rot=R((1, 0, 0), 90), major=14, minor=5)
    b.cyl(0.03, 0.02, (0.32, 1.07, -0.005), "iron", 10, axis="z")
    b.box(0.05, 0.05, 0.03, (0.32, 1.02, -0.02), "iron")
    return b.finish("sliding timber door with lattice hatch and ring pull")


def m_engawa():
    b = Builder("engawa")
    W, D = 2.6, 0.95
    # deck boards
    for i in range(6):
        b.box(W, 0.035, D / 6 - 0.008, (0, 0.44, -D / 2 + (i + 0.5) * D / 6), "wood_light")
    b.box(W, 0.10, 0.07, (0, 0.39, -D + 0.035), "wood_mid")                          # edge beam
    b.box(W, 0.10, 0.07, (0, 0.39, -0.035), "wood_mid")
    for x in (-1.1, -0.35, 0.35, 1.1):                                               # joists / support posts
        b.box(0.08, 0.10, D, (x, 0.37, -D / 2), "wood_dark")
        b.box(0.09, 0.32, 0.09, (x, 0.16, -D + 0.09), "wood_dark")
        b.box(0.22, 0.06, 0.22, (x, 0.03, -D + 0.09), "stone_dark")
    # corner posts + pent roof
    for sx in (-1, 1):
        b.box(0.10, 2.15, 0.10, (sx * (W / 2 - 0.06), 1.07, -D + 0.08), "wood_dark")
        b.box(0.22, 0.08, 0.22, (sx * (W / 2 - 0.06), 0.04, -D + 0.08), "stone_dark")
    b.box(W, 0.12, 0.12, (0, 2.20, -D + 0.08), "wood_dark")
    kawara_roof(b, W + 0.30, 1.30, 0.34, at=(0, 2.62, 0.0), yaw=180, mat="tile", camber=0.03, gutter="copper")
    for i in range(8):
        x = -W / 2 + 0.14 + i * ((W - 0.28) / 7)
        b.box(0.055, 0.07, 1.22, (x, 2.62 - 0.17 - 0.075, -0.65), "wood_dark", rot=R((1, 0, 0), 15))
    # wall + shoji behind the deck
    b.box(W, 2.62, 0.10, (0, 1.31, 0.05), "plaster")
    for i in range(4):                                                               # shoji panels
        x = -W / 2 + 0.36 + i * 0.62
        b.box(0.60, 1.85, 0.04, (x, 1.02, -0.005), "wood_mid")
        lattice(b, 0.52, 1.72, (x, 1.02, -0.03), 0.0, pitch=0.16, bar=0.018, depth=0.02, back="paper_lit",
                rails=7, frame=False, vertical=True)
    b.box(W, 0.07, 0.10, (0, 0.10, 0.0), "wood_dark")
    # stepping stone (kutsunugi-ishi)
    rough_box(b, 0.72, 0.20, 0.40, (0.0, 0.10, -D - 0.26), "stone", seed=5, jitter=0.018)
    return b.finish("engawa veranda with shoji, pent roof and stepping stone")


# ---------------------------------------------------------------- roofs, fences, paving
def m_kawara_roof():
    b = Builder("kawara_roof")
    W, run, rise = 3.0, 0.92, 0.46
    for yaw in (0, 180):
        kawara_roof(b, W, run, rise, at=(0, 0.95, 0), yaw=yaw, mat="tile", camber=0.045, gutter="copper")
    ridge_cap(b, W, at=(0, 0.95, 0), mat="tile_dark", oni=True)
    for sx in (-1, 1):                                                               # gable boards
        b.prism([(-run, 0), (run, 0), (0, rise)], 0.05, (sx * (W / 2 + 0.03), 0.95 - 0.07, 0), "wood_dark",
                rot=R((0, 1, 0), 90))
    for i in range(7):                                                               # purlin ends showing
        z = -run + 0.10 + i * ((2 * run - 0.20) / 6)
        y = 0.95 - rise * (1 - abs(z) / run) - 0.12
        b.box(W + 0.10, 0.09, 0.09, (0, y, z), "wood_mid")
    return b.finish("kawara roof module: two slopes, ridge cap, onigawara, gable boards")


def m_itabei():
    b = Builder("itabei")
    W, H = 2.4, 1.75
    for sx in (-1, 1):
        b.box(0.12, H + 0.10, 0.12, (sx * (W / 2 - 0.06), (H + 0.10) / 2, 0), "wood_dark")
        b.box(0.22, 0.10, 0.22, (sx * (W / 2 - 0.06), 0.05, 0), "stone_dark")
    for j in range(4):                                                               # horizontal boards
        b.box(W - 0.24, 0.40, 0.03, (0, 0.26 + j * 0.415, 0), "wood_mid")
    for x in np.linspace(-W / 2 + 0.18, W / 2 - 0.18, 5):                            # battens
        b.box(0.07, H - 0.12, 0.045, (x, 0.08 + (H - 0.12) / 2, -0.035), "wood_dark")
    b.box(W - 0.20, 0.07, 0.05, (0, 0.08, -0.03), "wood_dark")
    b.box(W, 0.07, 0.16, (0, H + 0.06, 0), "wood_dark")                              # cap rail
    for yaw in (0, 180):
        kawara_roof(b, W + 0.06, 0.14, 0.06, at=(0, H + 0.14, 0), yaw=yaw, mat="tile_dark", camber=0.0,
                    end_tiles=False, board_th=0.03, nz=2, pitch=0.30)
    return b.finish("board fence (itabei) with battens and tiled cap")


def m_stone_wall():
    b = Builder("stone_wall")
    W, H, D = 2.4, 1.40, 0.55
    rng = np.random.default_rng(7)
    b.box(W, H, D - 0.10, (0, H / 2, 0.03), "stone_dark")                            # dark core
    rows = 5
    for r in range(rows):
        y = 0.14 + r * (H / rows) + 0.02
        x = -W / 2 - 0.1 + (rng.uniform(0, 0.2) if r % 2 else 0)
        while x < W / 2:
            w = rng.uniform(0.28, 0.52)
            if x + w > W / 2 + 0.08:
                w = W / 2 + 0.08 - x
            if w < 0.12:
                break
            h = H / rows - 0.05 + rng.uniform(-0.03, 0.03)
            rough_box(b, w - 0.025, h, D, (x + w / 2, y, rng.uniform(-0.03, 0.0)), "stone", seed=int(rng.integers(1e6)),
                      jitter=0.022, rot=R((1, 0, 0), rng.uniform(-3, 3)))
            x += w
    for i in range(6):                                                               # cap stones
        rough_box(b, W / 6 + 0.02, 0.13, D + 0.08, (-W / 2 + (i + 0.5) * W / 6, H + 0.06, 0), "stone_dark",
                  seed=40 + i, jitter=0.014)
    # moss in a few joints
    for i in range(9):
        x = rng.uniform(-W / 2 + 0.15, W / 2 - 0.15)
        y = rng.uniform(0.15, H - 0.1)
        b.box(rng.uniform(0.10, 0.26), rng.uniform(0.03, 0.07), 0.02, (x, y, -D / 2 - 0.004), "moss")
    return b.finish("rubble stone wall with cap stones and mossy joints")


def m_stone_paving():
    b = Builder("stone_paving")
    W, D = 3.2, 2.4
    b.box(W, 0.06, D, (0, 0.03, 0), "moss")                                          # mossy bed between slabs
    rng = np.random.default_rng(3)
    rows = 5
    for r in range(rows):
        z = -D / 2 + (r + 0.5) * (D / rows)
        x = -W / 2
        while x < W / 2 - 0.05:
            w = rng.uniform(0.42, 0.72)
            if x + w > W / 2:
                w = W / 2 - x
            if w < 0.15:
                break
            rough_box(b, w - 0.035, 0.07, D / rows - 0.035, (x + w / 2, 0.065 + rng.uniform(0, 0.008), z),
                      "stone" if rng.uniform() > 0.3 else "stone_light", seed=int(rng.integers(1e6)), jitter=0.006)
            x += w
    # curb stones on the front edge and a narrow gutter strip
    for i in range(4):
        rough_box(b, W / 4 - 0.02, 0.16, 0.22, (-W / 2 + (i + 0.5) * W / 4, 0.08, -D / 2 - 0.12), "stone_dark",
                  seed=90 + i, jitter=0.01)
    b.box(W, 0.05, 0.16, (0, 0.025, -D / 2 - 0.32), "stone_dark")
    return b.finish("stone paving slab patch with curb stones and mossy joints")


# ---------------------------------------------------------------- the machiya bay
def m_machiya_facade():
    """One 3.6 m machiya bay: degoshi shopfront, inuyarai, noren door, hisashi,
    mushiko-mado second floor and a full kawara roof."""
    b = Builder("machiya_facade")
    W, D = 3.6, 1.8
    b.box(W + 0.04, 0.12, D + 0.04, (0, 0.06, D / 2), "stone_dark")                  # plinth
    b.box(W - 0.04, 4.72, D - 0.06, (0, 0.12 + 4.72 / 2, D / 2), "plaster")          # core mass
    # ---- ground floor front (z = 0)
    for x in (-1.25, 1.25):                                                          # side bays: board base + lattice
        b.box(1.06, 0.54, 0.06, (x, 0.39, -0.02), "wood_dark")
        for k in range(4):
            b.box(1.04, 0.02, 0.065, (x, 0.18 + k * 0.14, -0.02), "wood_mid")
        lattice(b, 1.06, 1.26, (x, 1.29, -0.03), 0.0, pitch=0.072, bar=0.03, depth=0.06, back="paper_lit")
        inuyarai(b, 1.10, at=(x, 0.0, -0.05), yaw=180, height=0.80, out=0.60)
    for x in (-1.80, -0.62, 0.62, 1.80):                                             # facade posts
        b.box(0.13, 2.36, 0.15, (x, 1.30, -0.02), "wood_dark")
    b.box(W + 0.08, 0.15, 0.17, (0, 2.48, -0.02), "wood_dark")                       # head beam
    # entrance: door frame, sliding door with lattice hatch, noren
    for sx in (-1, 1):
        b.box(0.09, 1.98, 0.13, (sx * 0.52, 1.05, 0.0), "wood_dark")
    b.box(1.14, 0.12, 0.13, (0, 2.04, 0.0), "wood_dark")
    b.box(0.94, 1.86, 0.04, (0, 1.06, 0.03), "wood_mid")
    for k in range(3):
        b.box(0.96, 0.055, 0.055, (0, 0.40 + k * 0.58, 0.005), "wood_dark")
    lattice(b, 0.52, 0.48, (0, 1.44, 0.0), 0.0, pitch=0.07, bar=0.02, depth=0.04, back="paper_lit", rails=2, frame=True)
    b.torus(0.05, 0.010, (0.30, 1.08, 0.0), "iron", rot=R((1, 0, 0), 90), major=14, minor=5)
    noren(b, 1.08, 0.56, at=(0, 1.99, -0.11), panels=3, mat="red_cloth", emblem=True)
    # ---- mid eave (hisashi) over the shopfront
    kawara_roof(b, W + 0.30, 0.66, 0.24, at=(0, 2.64, 0.0), yaw=180, mat="tile", camber=0.02, gutter="copper")
    b.box(W + 0.32, 0.09, 0.07, (0, 2.65, -0.02), "tile_dark")
    ang = math.degrees(math.atan2(0.24, 0.66))
    for i in range(11):
        x = -W / 2 + 0.12 + i * ((W - 0.24) / 10)
        b.box(0.055, 0.065, 0.60, (x, 2.64 - 0.12 - 0.07, -0.31), "wood_dark", rot=R((1, 0, 0), ang))
    # ---- second floor front: plaster + two mushiko-mado + timber band
    b.box(W, 2.22, 0.08, (0, 3.72, -0.02), "plaster")
    b.box(W + 0.04, 0.10, 0.14, (0, 2.82, -0.02), "wood_dark")
    b.box(W + 0.04, 0.10, 0.14, (0, 4.60, -0.02), "wood_dark")
    for x in (-0.92, 0.92):
        _mushiko(b, x, 3.72, -0.07, W=1.05)
    for x in (-1.80, 0.0, 1.80):
        b.box(0.10, 2.22, 0.10, (x, 3.72, -0.05), "wood_dark")
    b.box(W, 0.10, 0.10, (0, 4.84, -0.03), "wood_dark")
    # ---- main roof: two slopes, ridge at mid depth
    rz, ry = D / 2, 5.32
    kawara_roof(b, W + 0.44, 1.18, 0.52, at=(0, ry, rz), yaw=180, mat="tile", camber=0.04, gutter="copper")
    kawara_roof(b, W + 0.44, 1.18, 0.52, at=(0, ry, rz), yaw=0, mat="tile", camber=0.04)
    ridge_cap(b, W + 0.48, at=(0, ry, rz), mat="tile_dark", oni=True, big=True)
    for sx in (-1, 1):                                                               # gable triangles
        b.prism([(0.0, 4.80), (D, 4.80), (D / 2, 5.30)], 0.05, (sx * (W / 2 + 0.01) - (0.05 if sx < 0 else 0.0), 0, 0),
                "plaster", rot=R((0, 1, 0), -90))
        b.box(0.07, 0.12, D + 0.04, (sx * (W / 2 + 0.02), 4.82, D / 2), "wood_dark")
    return b.finish("machiya bay: degoshi lattice shopfront, inuyarai, noren door, hisashi, mushiko-mado, kawara roof")


MODELS = [
    ("kenrinji_fence", m_kenrinji_fence, "構法", "建仁寺垣"),
    ("namako_wall", m_namako_wall, "構法", "海鼠壁"),
    ("dobei", m_dobei, "構法", "土塀"),
    ("karahafu", m_karahafu, "構法", "唐破風"),
    ("hisashi", m_hisashi, "構法", "庇"),
    ("machiya_facade", m_machiya_facade, "構法", "町家立面"),
    ("koushi_mado", m_koushi_mado, "構法", "格子窗"),
    ("mushiko_mado", m_mushiko_mado, "構法", "虫籠窓"),
    ("noren", m_noren, "構法", "暖簾"),
    ("shoji_door", m_shoji_door, "構法", "大戶"),
    ("engawa", m_engawa, "構法", "緣側"),
    ("kawara_roof", m_kawara_roof, "構法", "瓦屋頂"),
    ("itabei", m_itabei, "構法", "板塀"),
    ("stone_wall", m_stone_wall, "構法", "石垣"),
    ("stone_paving", m_stone_paving, "街", "石畳"),
]
