"""kit/garden.py - garden and river pieces: water features, stones, trees."""
import math

import numpy as np
import trimesh

from .core import Builder, R, arc, catmull
from .parts import kawara_roof, ridge_cap, lattice, leaf_cluster, rough_box, rock, tp


# ---------------------------------------------------------------- water features
def m_shishi_odoshi():
    b = Builder("shishi_odoshi")
    b.box(1.9, 0.10, 0.9, (0, 0.05, 0), "stone_dark")                                # ground slab
    b.box(1.6, 0.03, 0.6, (0, 0.115, 0), "moss")
    for sx in (-1, 1):                                                               # two bamboo uprights
        b.cyl(0.055, 0.82, (sx * 0.62, 0.51, 0.10), "bamboo", 12)
        b.box(0.20, 0.08, 0.20, (sx * 0.62, 0.04, 0.10), "stone_dark")
    b.cyl(0.035, 1.50, (0, 0.56, 0.10), "bamboo", 10, axis="x")                      # pivot bar
    # tipping tube, tilted 9 degrees, resting on the stone at the low end
    tilt = R((0, 0, 1), -9)
    b.cyl(0.085, 1.70, (0.02, 0.68, -0.02), "bamboo", 16, axis="x", rot=tilt)
    b.cyl(0.092, 0.05, (-0.80, 0.79, -0.02), "bamboo", 16, axis="x", rot=tilt)       # end rings
    b.cyl(0.092, 0.05, (0.84, 0.53, -0.02), "bamboo", 16, axis="x", rot=tilt)
    b.cyl(0.060, 0.62, (0.10, 0.715, -0.02), "water", 14, axis="x", rot=tilt)        # water inside
    rock(b, 0.24, (0.80, 0.20, -0.02), "stone", seed=4, squash=(1.0, 0.75, 0.95))
    b.sphere(0.16, (0.62, 0.42, -0.02), "moss", 1, (1.1, 0.28, 1.0))
    b.cyl(0.012, 0.9, (-0.70, 0.20, -0.30), "bamboo", 6, axis="x", rot=R((0, 1, 0), 30))   # water feed pipe
    return b.finish("shishi-odoshi bamboo water rocker on a pivot")


def m_tobi_ishi():
    b = Builder("tobi_ishi")
    rng = np.random.default_rng(12)
    # stepping stones set straight into mossy ground (no raised gravel slab: on grass it read like a pallet)
    n = 7
    for i in range(n):
        t = i / (n - 1)
        x = 0.34 * math.sin(t * math.pi * 1.15) + rng.uniform(-0.06, 0.06)
        z = -1.20 + t * 2.40
        r = rng.uniform(0.20, 0.30)
        k = int(rng.integers(6, 9))
        ang = np.sort(rng.uniform(0, 2 * math.pi, k))
        rad = r * rng.uniform(0.78, 1.15, k)
        pts = [(float(rr * math.cos(a)) * 1.15, float(rr * math.sin(a)) * 0.85) for a, rr in zip(ang, rad)]
        b.prism([(px * 1.55, pz * 1.6) for px, pz in pts], 0.035, (x, 0.0, z), "moss",
                rot=R((1, 0, 0), -90))                                               # moss / gravel patch the stone sits in
        h = rng.uniform(0.07, 0.11)
        b.prism(pts, h, (x, 0.03, z), "stone" if i % 3 else "stone_light", rot=R((1, 0, 0), -90))
        b.prism([(px * 1.06, pz * 1.06) for px, pz in pts], 0.02, (x, 0.03 + h - 0.01, z), "moss",
                rot=R((1, 0, 0), -90))
        if i % 2 == 0:
            b.sphere(0.07, (x + r * 0.6, 0.08, z + 0.05), "moss", 1, (1.2, 0.5, 1.0))
    return b.finish("irregular stepping stones (tobi-ishi) set in moss")


# ---------------------------------------------------------------- kawadoko (fixed)
def m_kawadoko():
    b = Builder("kawadoko")
    # river bed + water + bank
    b.box(4.0, 0.08, 3.4, (0, 0.04, 0), "stone_dark")
    for i in range(9):
        rock(b, 0.14 + 0.03 * (i % 3), (-1.8 + i * 0.45, 0.12, -1.4 + 0.25 * (i % 4)), "stone", seed=20 + i,
             squash=(1.2, 0.6, 1.0), subdiv=1)
    b.box(4.0, 0.03, 3.4, (0, 0.30, 0), "water")
    b.box(4.0, 0.95, 0.50, (0, 0.475, 1.62), "stone_dark")                           # embankment wall
    b.box(4.0, 0.10, 0.56, (0, 0.98, 1.62), "stone")                                 # coping stones
    # deck: planks on six stilts standing in the river bed
    DW, DD, DY = 3.0, 1.9, 0.74
    for i in range(9):
        b.box(DW, 0.045, DD / 9 - 0.01, (0, DY, 1.20 - DD + (i + 0.5) * DD / 9), "wood_light")
    for sx in (-1.35, -0.45, 0.45, 1.35):
        for z in (0.30, 1.25):
            b.box(0.11, DY - 0.04, 0.11, (sx, (DY - 0.04) / 2, z), "wood_dark")
    b.box(DW, 0.10, 0.09, (0, DY - 0.07, 0.28), "wood_dark")
    b.box(DW, 0.10, 0.09, (0, DY - 0.07, 1.26), "wood_dark")
    # railing on the water side and both ends
    RY = DY + 0.86
    posts = [(-1.44, 0.32), (-0.72, 0.32), (0.0, 0.32), (0.72, 0.32), (1.44, 0.32),
             (-1.44, 1.30), (1.44, 1.30)]
    for x, z in posts:
        b.box(0.075, 0.92, 0.075, (x, DY + 0.46, z), "wood_dark")
        b.sphere(0.055, (x, DY + 0.96, z), "copper", 1, (1, 0.8, 1))
    for y in (RY, RY - 0.38, DY + 0.12):
        b.box(3.0, 0.06, 0.06, (0, y, 0.32), "wood_mid")
        b.box(0.06, 0.06, 0.98, (-1.44, y, 0.81), "wood_mid")
        b.box(0.06, 0.06, 0.98, (1.44, y, 0.81), "wood_mid")
    # tatami mats, low tables, cushions
    for x in (-0.72, 0.72):
        b.box(1.38, 0.05, 1.60, (x, DY + 0.05, 0.80), "bamboo")
        b.box(1.40, 0.02, 0.05, (x, DY + 0.075, 0.02), "wood_dark")
    for x in (-0.72, 0.72):
        b.box(0.74, 0.045, 0.46, (x, DY + 0.36, 0.80), "wood_dark")                  # table top
        for sx in (-0.30, 0.30):
            for sz in (-0.16, 0.16):
                b.box(0.055, 0.30, 0.055, (x + sx, DY + 0.20, 0.80 + sz), "wood_dark")
        b.box(0.72, 0.02, 0.44, (x, DY + 0.39, 0.80), "wood_mid")
    for x, z in ((-1.05, 0.45), (-0.40, 0.45), (1.05, 0.45), (0.40, 0.45), (-1.05, 1.15), (1.05, 1.15)):
        b.box(0.46, 0.075, 0.46, (x, DY + 0.115, z), "red_cloth")
    for x in (-0.90, 0.90):                                                          # small dishes / cups
        b.cyl(0.05, 0.07, (x, DY + 0.42, 0.75), "white", 10)
        b.cyl(0.035, 0.055, (x + 0.18, DY + 0.41, 0.88), "white", 10)
    # standing lanterns at the two front corners
    for sx in (-1, 1):
        x = sx * 1.44
        b.box(0.10, 1.42, 0.10, (x, DY + 0.71, 0.26), "wood_dark")
        b.box(0.24, 0.28, 0.24, (x, DY + 1.50, 0.26), "paper_lit")
        b.box(0.30, 0.04, 0.30, (x, DY + 1.66, 0.26), "wood_dark")
        b.cyl(0.26, 0.10, (x, DY + 1.73, 0.26), "tile_dark", 4, rot=R((0, 1, 0), 45))
    # short stair from the bank
    for k in range(2):
        b.box(1.10, 0.07, 0.30, (0.0, 0.92 - k * 0.24, 1.50 + k * 0.22), "wood_mid")
    b.cyl(0.02, 1.9, (-1.42, DY + 0.95, 0.75), "rope", 6, axis="z")                  # rope handrail
    return b.finish("kawadoko riverside dining deck on stilts with tatami, tables and lanterns")


# ---------------------------------------------------------------- trees and shrubs
def _trunk(b, pts, radii, mat="wood_dark", sides=9):
    b.tube(catmull(pts, 5), 0.1, mat, sides=sides, radii=None) if False else None
    p = catmull(pts, 6)
    t = np.linspace(0, 1, len(p))
    rr = np.interp(t, np.linspace(0, 1, len(radii)), radii)
    b.tube(p, 0.1, mat, sides=sides, radii=list(rr))


def m_pine_tree():
    b = Builder("pine_tree")
    _trunk(b, [(0, 0, 0), (0.10, 0.9, 0.05), (0.38, 1.75, 0.08), (0.30, 2.55, 0.0), (0.05, 3.15, -0.06)],
           [0.20, 0.145, 0.11, 0.085, 0.05], "wood_dark", 10)
    b.lathe([(0.24, 0.0), (0.19, 0.16), (0.15, 0.34)], (0, 0, 0), "wood_dark", 10)   # root flare
    pads = [((0.75, 2.25, 0.15), 0.62, 70), ((-0.62, 2.05, -0.10), 0.55, 60), ((0.20, 3.25, 0.05), 0.60, 70),
            ((-0.15, 2.72, 0.55), 0.50, 55), ((0.55, 2.95, -0.45), 0.48, 55), ((0.0, 1.75, 0.30), 0.42, 40)]
    for i, (at, r, n) in enumerate(pads):
        sx = -1 if at[0] < 0 else 1
        b.tube(catmull([(0.15 * sx, at[1] - 0.55, 0.0), (at[0] * 0.55, at[1] - 0.28, at[2] * 0.5),
                        (at[0] * 0.92, at[1] - 0.10, at[2] * 0.92)], 4), 0.05, "wood_dark", sides=7)
        leaf_cluster(b, at, r, n, "pine", seed=100 + i * 7, card=0.30, flat=0.38)
        b.sphere(r * 0.55, (at[0], at[1] - 0.05, at[2]), "pine", 1, (1.2, 0.35, 1.1))
    return b.finish("japanese black pine with layered foliage pads")


def m_maple_tree():
    b = Builder("maple_tree")
    _trunk(b, [(0, 0, 0), (-0.06, 0.8, 0.04), (0.12, 1.55, -0.05), (0.05, 2.15, 0.0)], [0.16, 0.115, 0.085, 0.05],
           "wood_dark", 10)
    b.lathe([(0.20, 0.0), (0.16, 0.14), (0.13, 0.30)], (0, 0, 0), "wood_dark", 10)
    pads = [((0.65, 2.35, 0.15), 0.60, 85), ((-0.58, 2.25, -0.12), 0.58, 80), ((0.05, 2.85, 0.0), 0.62, 90),
            ((0.30, 2.10, -0.55), 0.48, 65), ((-0.25, 2.55, 0.55), 0.50, 65)]
    for i, (at, r, n) in enumerate(pads):
        sx = -1 if at[0] < 0 else 1
        b.tube(catmull([(0.05 * sx, at[1] - 0.65, 0.0), (at[0] * 0.5, at[1] - 0.35, at[2] * 0.5),
                        (at[0] * 0.85, at[1] - 0.12, at[2] * 0.85)], 4), 0.04, "wood_dark", sides=7)
        leaf_cluster(b, at, r, n, "maple", seed=200 + i * 5, card=0.28, flat=0.55)
    return b.finish("japanese maple with red-orange leaf cards")


def m_moss_rock():
    b = Builder("moss_rock")
    b.lathe([(0.95, 0.0), (0.90, 0.06), (0.70, 0.09)], (0, 0, 0), "stone_dark", 14)
    rock(b, 0.62, (0.0, 0.42, 0.0), "stone", seed=3, squash=(1.15, 0.82, 0.95), subdiv=2, noise=0.20)
    rock(b, 0.30, (0.62, 0.20, 0.28), "stone", seed=8, squash=(1.0, 0.7, 0.9), subdiv=1)
    rock(b, 0.22, (-0.55, 0.15, -0.35), "stone", seed=11, squash=(1.1, 0.65, 1.0), subdiv=1)
    for at, r, sc in (((0.0, 0.70, 0.0), 0.58, (1.05, 0.22, 0.92)), ((0.28, 0.50, 0.22), 0.38, (1.0, 0.24, 0.9)),
                      ((-0.30, 0.42, -0.18), 0.34, (1.0, 0.24, 0.9)), ((0.62, 0.26, 0.28), 0.22, (1.0, 0.3, 1.0)),
                      ((0.05, 0.92, 0.05), 0.30, (1.1, 0.30, 0.9))):
        b.sphere(r, at, "moss", 1, sc)
    leaf_cluster(b, (-0.15, 0.80, 0.10), 0.22, 18, "shrub", seed=5, card=0.22)
    leaf_cluster(b, (0.45, 0.30, -0.20), 0.20, 14, "shrub", seed=9, card=0.20)
    return b.finish("moss-covered garden boulder group")


def m_shrub():
    b = Builder("shrub")
    b.lathe([(0.50, 0.0), (0.46, 0.05), (0.30, 0.09)], (0, 0, 0), "moss", 12)
    leaf_cluster(b, (0, 0.46, 0), 0.44, 110, "shrub", seed=41, card=0.24, flat=0.9)
    leaf_cluster(b, (0.22, 0.40, 0.12), 0.26, 50, "shrub", seed=42, card=0.22, flat=0.9)
    leaf_cluster(b, (-0.24, 0.36, -0.10), 0.24, 45, "shrub", seed=43, card=0.22, flat=0.9)
    for i in range(6):
        a = i * math.pi / 3
        b.tube([(0, 0.08, 0), (0.22 * math.cos(a), 0.34, 0.22 * math.sin(a))], 0.018, "wood_dark", sides=5)
    return b.finish("rounded garden shrub with leaf cards")


def m_bamboo_cluster():
    b = Builder("bamboo_cluster")
    rng = np.random.default_rng(21)
    b.lathe([(0.72, 0.0), (0.66, 0.07), (0.40, 0.12)], (0, 0, 0), "moss", 14)
    n = 9
    for i in range(n):
        a = i * 2.399
        rad = 0.12 + 0.42 * math.sqrt((i + 0.5) / n)
        x0, z0 = rad * math.cos(a), rad * math.sin(a)
        h = rng.uniform(3.6, 5.2)
        lean = (x0 * 0.10, rng.uniform(-0.05, 0.05), z0 * 0.10)
        pts = [(x0, 0, z0), (x0 + lean[0] * 0.5, h * 0.5, z0 + lean[2] * 0.5), (x0 + lean[0], h, z0 + lean[2])]
        b.tube(pts, 0.045, "bamboo", sides=8, radii=[0.055, 0.045, 0.03])
        for k in range(1, int(h / 0.42)):                                            # culm nodes
            y = k * 0.42
            f = y / h
            b.cyl(0.052 - 0.02 * f, 0.02, (x0 + lean[0] * f, y, z0 + lean[2] * f), "wood_dark", 8)
        for k in range(3):                                                           # leaf clumps near the top
            f = 0.72 + k * 0.12
            at = (x0 + lean[0] * f + rng.uniform(-0.35, 0.35), h * f, z0 + lean[2] * f + rng.uniform(-0.35, 0.35))
            leaf_cluster(b, at, 0.42, 34, "pine", seed=300 + i * 5 + k, card=0.30, flat=0.45)
    return b.finish("bamboo grove clump with nodes and leaf cards")


MODELS = [
    ("shishi_odoshi", m_shishi_odoshi, "庭", "鹿威し"),
    ("tobi_ishi", m_tobi_ishi, "庭", "飛石"),
    ("kawadoko", m_kawadoko, "川", "川床"),
    ("pine_tree", m_pine_tree, "庭", "松樹"),
    ("maple_tree", m_maple_tree, "庭", "楓樹"),
    ("moss_rock", m_moss_rock, "庭", "苔石"),
    ("shrub", m_shrub, "庭", "灌木"),
    ("bamboo_cluster", m_bamboo_cluster, "庭", "竹叢"),
]
