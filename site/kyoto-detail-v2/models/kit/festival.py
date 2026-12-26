"""kit/festival.py - festival pieces: yatai stall cart and mikoshi portable shrine."""
import math

import numpy as np
import trimesh

from .core import Builder, R, arc, catmull
from .parts import kawara_roof, ridge_cap, lattice, noren, tp, yaw_m


# ---------------------------------------------------------------- yatai (fixed)
def m_yatai():
    b = Builder("yatai")
    # cart body: bed, skirt boards, shafts, two big wheels on one axle
    b.box(2.10, 0.10, 1.10, (0, 0.86, 0), "wood_mid")
    b.box(2.06, 0.06, 1.06, (0, 0.94, 0), "wood_light")
    for sz in (-0.55, 0.55):
        b.box(2.00, 0.34, 0.04, (0, 0.66, sz), "wood_dark")
    for sx in (-1.02, 1.02):
        b.box(0.04, 0.34, 1.06, (sx, 0.66, 0), "wood_dark")
    b.cyl(0.05, 1.34, (0, 0.44, 0), "iron", 10, axis="z")                            # axle
    for sz in (-0.64, 0.64):
        b.cyl(0.44, 0.08, (0, 0.44, sz), "wood_mid", 26, axis="z")
        b.torus(0.44, 0.04, (0, 0.44, sz), "iron", rot=R((1, 0, 0), 90), major=28, minor=6)
        b.cyl(0.10, 0.14, (0, 0.44, sz), "wood_dark", 12, axis="z")
        for k in range(8):                                                           # spokes
            a = k * math.pi / 4
            b.box(0.04, 0.36, 0.045, (0.19 * math.sin(a), 0.44 + 0.19 * math.cos(a), sz), "wood_mid",
                  rot=R((0, 0, 1), -math.degrees(a)))
    for sz in (-0.38, 0.38):                                                         # shafts + cross handle
        b.box(1.05, 0.075, 0.075, (-1.55, 0.90, sz), "wood_mid", rot=R((0, 0, 1), -8))
        b.box(0.10, 0.36, 0.10, (-2.04, 0.80, sz), "wood_dark")
    b.box(0.07, 0.07, 0.86, (-1.94, 1.04, 0), "wood_dark")
    # four posts + frame
    for sx in (-1.0, 1.0):
        for sz in (-0.50, 0.50):
            b.box(0.07, 1.90, 0.07, (sx, 1.89, sz), "wood_dark")
    for sz in (-0.50, 0.50):
        b.box(2.14, 0.07, 0.07, (0, 2.82, sz), "wood_dark")
    for sx in (-1.0, 1.0):
        b.box(0.07, 0.07, 1.07, (sx, 2.82, 0), "wood_dark")
    # striped canopy: seven cloth strips arched front to back
    cols = ("red_cloth", "white")
    n = 7
    for i in range(n):
        x = -0.99 + (i + 0.5) * (1.98 / n)
        w = 1.98 / n + 0.012
        m = cols[i % 2]
        b.box(w, 0.03, 0.62, (x, 2.99, -0.30), m, rot=R((1, 0, 0), 16))
        b.box(w, 0.03, 0.62, (x, 2.99, 0.30), m, rot=R((1, 0, 0), -16))
    b.cyl(0.045, 2.12, (0, 3.10, 0), "wood_dark", 8, axis="x")                       # ridge pole
    # front curtain (noren) and valance
    noren(b, 1.90, 0.46, at=(0, 2.74, -0.535), panels=5, mat="red_cloth", emblem=False)
    b.box(2.10, 0.10, 0.03, (0, 2.76, -0.55), "red_cloth")
    # counter with goods: trays, bottles, steamers, candy
    b.box(1.90, 0.05, 0.50, (0, 1.00, -0.20), "wood_light")
    for i in range(5):
        x = -0.74 + i * 0.37
        b.cyl(0.085, 0.16, (x, 1.10, -0.22), "white" if i % 2 else "copper", 12)    # cups / jars
        b.sphere(0.07, (x + 0.13, 1.08, -0.05), "gold" if i % 2 else "vermilion", 1)
    b.box(0.46, 0.20, 0.34, (-0.55, 1.12, 0.14), "wood_mid")                         # steamer stack
    b.box(0.46, 0.04, 0.34, (-0.55, 1.24, 0.14), "wood_light")
    b.cyl(0.18, 0.05, (0.45, 1.04, 0.16), "iron", 14)                                # griddle
    b.cyl(0.035, 0.28, (-1.00, 1.42, 0.0), "wood_dark", 8)                           # hanging pole for lanterns
    b.box(0.06, 0.06, 1.04, (-1.00, 2.20, 0.0), "wood_dark")
    # three paper lanterns under the front eave
    for i, x in enumerate((-0.68, 0.0, 0.68)):
        b.cyl(0.008, 0.16, (x, 2.66, -0.56), "iron", 5)
        prof = [(0.05, 0.0), (0.115, 0.04), (0.14, 0.14), (0.14, 0.26), (0.115, 0.36), (0.05, 0.40)]
        b.lathe(prof, (x, 2.10, -0.56), "paper_lit", 16)
        b.cyl(0.075, 0.035, (x, 2.50, -0.56), "wood_dark", 12)
        b.cyl(0.075, 0.035, (x, 2.10, -0.56), "wood_dark", 12)
    # back sign board
    b.box(1.60, 0.34, 0.04, (0, 2.50, 0.55), "wood_dark")
    b.box(1.44, 0.20, 0.02, (0, 2.50, 0.575), "paper")
    return b.finish("yatai festival stall cart with striped canopy, goods and lanterns")


# ---------------------------------------------------------------- mikoshi (fixed)
def m_mikoshi():
    b = Builder("mikoshi")
    PY = 1.06                                                                       # pole height
    # carrying poles (two long, two short cross beams) with end caps
    for sz in (-0.34, 0.34):
        b.box(3.10, 0.10, 0.10, (0, PY, sz), "wood_dark")
        for sx in (-1.56, 1.56):
            b.box(0.06, 0.12, 0.12, (sx, PY, sz), "gold")
    for sx in (-0.70, 0.70):
        b.box(0.09, 0.08, 1.10, (sx, PY + 0.09, 0), "wood_mid")
    # base platform with a vermilion railing
    b.box(1.16, 0.12, 0.96, (0, PY + 0.15, 0), "vermilion")
    b.box(1.20, 0.05, 1.00, (0, PY + 0.235, 0), "gold")
    for sx in (-0.56, -0.19, 0.19, 0.56):
        for sz in (-0.44, 0.44):
            b.box(0.045, 0.26, 0.045, (sx, PY + 0.38, sz), "vermilion")
    for sz in (-0.44, 0.44):
        b.box(1.18, 0.045, 0.05, (0, PY + 0.50, sz), "vermilion")
    for sx in (-0.56, 0.56):
        b.box(0.05, 0.045, 0.92, (sx, PY + 0.50, 0), "vermilion")
    # shrine body: four lattice walls with a warm paper back and gold posts
    BY0, BY1 = PY + 0.28, PY + 0.95
    b.box(0.84, BY1 - BY0, 0.66, (0, (BY0 + BY1) / 2, 0), "wood_dark")
    for sx in (-0.45, 0.45):
        for sz in (-0.36, 0.36):
            b.box(0.065, BY1 - BY0 + 0.04, 0.065, (sx, (BY0 + BY1) / 2, sz), "gold")
    lattice(b, 0.74, BY1 - BY0 - 0.06, (0, (BY0 + BY1) / 2, -0.355), 0.0, pitch=0.062, bar=0.022, depth=0.035,
            back="paper_lit", rails=2)
    lattice(b, 0.74, BY1 - BY0 - 0.06, (0, (BY0 + BY1) / 2, 0.355), 180.0, pitch=0.062, bar=0.022, depth=0.035,
            back="paper_lit", rails=2)
    lattice(b, 0.62, BY1 - BY0 - 0.06, (0.455, (BY0 + BY1) / 2, 0), 90.0, pitch=0.062, bar=0.022, depth=0.035,
            back="paper_lit", rails=2)
    lattice(b, 0.62, BY1 - BY0 - 0.06, (-0.455, (BY0 + BY1) / 2, 0), -90.0, pitch=0.062, bar=0.022, depth=0.035,
            back="paper_lit", rails=2)
    # eave beam + gold brackets
    b.box(1.14, 0.09, 0.96, (0, BY1 + 0.04, 0), "vermilion")
    for sx in (-0.50, 0.50):
        for sz in (-0.40, 0.40):
            b.box(0.10, 0.07, 0.10, (sx, BY1 + 0.11, sz), "gold")
    # hip roof: two tiled slopes front/back with camber, vermilion gables, gold ridges
    RY = BY1 + 0.14
    kawara_roof(b, 1.36, 0.66, 0.34, at=(0, RY + 0.20, 0), yaw=180, mat="tile_dark", camber=0.03, pitch=0.18,
                rw=0.045, end_tiles=True, board="vermilion", board_th=0.05)
    kawara_roof(b, 1.36, 0.66, 0.34, at=(0, RY + 0.20, 0), yaw=0, mat="tile_dark", camber=0.03, pitch=0.18,
                rw=0.045, end_tiles=True, board="vermilion", board_th=0.05)
    for sx in (-1, 1):                                                               # gable triangles
        b.prism([(-0.66, 0), (0.66, 0), (0, 0.34)], 0.05, (sx * 0.69, RY - 0.04, 0), "vermilion", rot=R((0, 1, 0), 90))
        b.box(0.07, 0.10, 0.86, (sx * 0.66, RY - 0.02, 0), "gold")
    b.box(1.44, 0.09, 0.16, (0, RY + 0.23, 0), "gold")                               # ridge
    b.cyl(0.07, 1.44, (0, RY + 0.30, 0), "gold", 10, axis="x")
    for sx in (-1, 1):                                                               # ridge-end ornaments + phoenix
        x = sx * 0.74
        b.box(0.08, 0.26, 0.22, (x, RY + 0.34, 0), "gold", rot=R((0, 0, 1), -sx * 12))
        b.tube(catmull([(x, RY + 0.44, 0), (x + sx * 0.05, RY + 0.58, 0.02), (x + sx * 0.16, RY + 0.64, 0),
                        (x + sx * 0.20, RY + 0.56, -0.02)], 5), 0.028, "gold", sides=6)
        for sz in (-0.22, 0.22):                                                     # descending corner ridges
            b.tube([(sx * 0.68, RY + 0.20, sz * 1.0), (sx * 0.68, RY - 0.10, sz * 1.25)], 0.035, "gold", sides=6)
    # hanging bells and shide under the eave corners
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cyl(0.006, 0.14, (sx * 0.52, BY1 - 0.02, sz * 0.44), "gold", 5)
            b.sphere(0.035, (sx * 0.52, BY1 - 0.12, sz * 0.44), "gold", 1)
    return b.finish("mikoshi portable shrine: poles, railing, lattice body, gold-ridged roof")


MODELS = [
    ("yatai", m_yatai, "祭", "屋台"),
    ("mikoshi", m_mikoshi, "祭", "神輿"),
]
