"""kit/street.py - street furniture and small props."""
import math

import numpy as np
import trimesh

from .core import Builder, R, arc, catmull, sag
from .parts import kawara_roof, ridge_cap, lattice, leaf_cluster, rock, tp


# ---------------------------------------------------------------- lanterns
def m_chochin_stand():
    b = Builder("chochin_stand")
    b.cyl(0.24, 0.09, (0, 0.045, 0), "stone_dark", 16)
    b.cyl(0.05, 2.05, (0, 1.02, 0), "wood_dark", 12)
    b.box(0.74, 0.07, 0.07, (0.33, 2.02, 0), "wood_dark")
    b.box(0.05, 0.30, 0.05, (0.66, 1.88, 0), "wood_dark", rot=R((0, 0, 1), 45))
    b.cyl(0.008, 0.26, (0.66, 1.76, 0), "iron", 6)
    # barrel lantern: ribbed paper body, black caps, hoops
    prof = [(0.055, 0.0), (0.14, 0.04), (0.19, 0.14), (0.20, 0.27), (0.19, 0.40), (0.14, 0.50), (0.055, 0.54)]
    b.lathe(prof, (0.66, 1.14, 0), "paper_lit", 20)
    for y, r in ((0.02, 0.10), (0.12, 0.185), (0.27, 0.203), (0.42, 0.185), (0.52, 0.10)):
        b.cyl(r + 0.004, 0.012, (0.66, 1.14 + y, 0), "wood_dark", 20)
    b.cyl(0.085, 0.05, (0.66, 1.69, 0), "wood_dark", 16)
    b.cyl(0.085, 0.05, (0.66, 1.13, 0), "wood_dark", 16)
    b.cyl(0.012, 0.12, (0.66, 1.74, 0), "iron", 6)
    return b.finish("chochin paper lantern on a bracket pole")


def m_andon():
    b = Builder("andon")
    b.box(0.44, 0.06, 0.44, (0, 0.03, 0), "wood_dark")
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(0.045, 0.98, 0.045, (sx * 0.175, 0.52, sz * 0.175), "wood_dark")
    b.box(0.32, 0.52, 0.32, (0, 0.74, 0), "paper_lit")
    for k in range(4):
        yaw = k * 90
        lattice(b, 0.34, 0.54, tp(yaw, (0, 0.74, 0), (0, 0, 0.166)), yaw, pitch=0.085, bar=0.016, depth=0.02,
                back=None, rails=2, frame=False)
    b.box(0.46, 0.05, 0.46, (0, 1.03, 0), "wood_dark")
    b.box(0.30, 0.03, 0.30, (0, 1.07, 0), "wood_dark")
    b.cyl(0.05, 0.05, (0, 1.10, 0), "wood_dark", 12)
    b.cyl(0.012, 0.20, (0, 1.22, 0), "iron", 6)
    return b.finish("andon floor lamp with lattice sides")


def m_furin():
    b = Builder("furin")
    # a timber post with an eave arm projecting forward; the bell hangs from its tip
    b.box(0.09, 1.70, 0.09, (0, 0.85, 0.06), "wood_dark")
    b.box(0.24, 0.06, 0.24, (0, 0.03, 0.06), "stone_dark")
    b.box(0.09, 0.07, 0.52, (0, 1.66, -0.18), "wood_dark")                           # arm
    b.box(0.06, 0.06, 0.32, (0, 1.52, -0.10), "wood_dark", rot=R((1, 0, 0), 42))     # brace
    b.cyl(0.006, 0.10, (0, 1.58, -0.40), "iron", 6)                                  # hook
    b.torus(0.018, 0.004, (0, 1.52, -0.40), "iron", rot=R((1, 0, 0), 90), major=10, minor=5)
    # glass bell (upright lathe), rim flare
    prof = [(0.012, 0.0), (0.05, 0.012), (0.075, 0.05), (0.082, 0.095), (0.09, 0.125), (0.088, 0.13)]
    b.lathe(prof, (0, 1.40, -0.40), "glass", 18)
    b.cyl(0.012, 0.03, (0, 1.52, -0.40), "glass", 8)
    # clapper + paper strip (tanzaku)
    b.cyl(0.004, 0.16, (0, 1.38, -0.40), "iron", 5)
    b.sphere(0.018, (0, 1.305, -0.40), "iron", 1)
    strip = trimesh.Trimesh(
        vertices=np.array([[-0.035, 0, 0], [0.035, 0, 0], [0.04, -0.30, 0.02], [-0.03, -0.30, -0.02]]),
        faces=np.array([[0, 1, 2], [0, 2, 3]]), process=False)
    strip.apply_translation((0, 1.29, -0.40))
    b.add(strip, "paper")
    return b.finish("glass furin wind chime hanging from a timber post")


# ---------------------------------------------------------------- boxes, posts
def m_round_post():
    b = Builder("maru_post")
    b.cyl(0.27, 0.10, (0, 0.05, 0), "stone_dark", 20)
    b.cyl(0.205, 1.22, (0, 0.71, 0), "vermilion", 22)
    b.cyl(0.225, 0.05, (0, 0.30, 0), "vermilion", 22)
    b.cyl(0.225, 0.05, (0, 1.14, 0), "vermilion", 22)
    b.sphere(0.205, (0, 1.33, 0), "vermilion", 3, (1, 0.72, 1))
    b.cyl(0.075, 0.04, (0, 1.46, 0), "vermilion", 14)
    b.box(0.26, 0.03, 0.04, (0, 0.95, -0.20), "iron")                                # letter slot
    b.box(0.20, 0.13, 0.02, (0, 0.70, -0.205), "white")                              # collection plate
    b.box(0.15, 0.02, 0.03, (0, 0.86, -0.205), "iron")
    return b.finish("round Japanese post box")


def m_phone_booth():
    b = Builder("phone_booth")
    b.box(1.0, 0.12, 1.0, (0, 0.06, 0), "stone_dark")
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(0.07, 2.16, 0.07, (sx * 0.44, 1.14, sz * 0.44), "steel")
    for sz in (-1, 1):
        b.box(0.90, 1.46, 0.02, (0, 1.36, sz * 0.46), "glass")
    for sx in (-1, 1):
        b.box(0.02, 1.46, 0.90, (sx * 0.46, 1.36, 0), "glass")
    b.box(0.90, 0.34, 0.90, (0, 2.20, 0), "steel")                                   # fascia
    b.box(0.96, 0.06, 0.96, (0, 2.40, 0), "steel")
    b.box(0.70, 0.10, 0.70, (0, 2.48, 0), "vermilion")
    b.box(0.34, 0.60, 0.14, (0, 1.42, -0.36), "steel")                               # phone unit
    b.box(0.11, 0.28, 0.07, (0.14, 1.44, -0.30), "iron")                             # handset
    b.box(0.20, 0.10, 0.02, (0, 1.24, -0.44), "iron")                                # coin slot panel
    b.box(0.62, 0.03, 0.30, (0, 0.16, 0.0), "wood_mid")                              # floor board
    return b.finish("phone booth with glass walls and a red roof cap")


def m_fire_hydrant():
    b = Builder("fire_hydrant")
    b.cyl(0.18, 0.06, (0, 0.03, 0), "stone_dark", 14)
    b.cyl(0.105, 0.80, (0, 0.46, 0), "vermilion", 16)
    b.cyl(0.13, 0.09, (0, 0.88, 0), "vermilion", 16)
    b.sphere(0.10, (0, 0.95, 0), "vermilion", 2, (1, 0.65, 1))
    b.cyl(0.045, 0.05, (0, 1.03, 0), "iron", 10)
    for sx in (-1, 1):
        b.cyl(0.05, 0.15, (sx * 0.13, 0.72, 0), "vermilion", 10, axis="x")
        b.cyl(0.06, 0.03, (sx * 0.21, 0.72, 0), "iron", 10, axis="x")
    b.box(0.24, 0.15, 0.02, (0, 0.56, -0.10), "white")
    b.box(0.16, 0.03, 0.03, (0, 0.56, -0.11), "vermilion")
    return b.finish("fire hydrant")


def m_bicycle_rack():
    b = Builder("bicycle_rack")
    b.box(1.9, 0.06, 0.36, (0, 0.03, 0), "stone_dark")
    for i in range(3):
        x = -0.62 + i * 0.62
        b.tube(catmull([(x, 0.05, -0.16), (x, 0.72, -0.16), (x, 0.78, -0.08), (x, 0.78, 0.08),
                        (x, 0.72, 0.16), (x, 0.05, 0.16)], 5), 0.026, "steel", sides=8)
    b.box(1.86, 0.03, 0.03, (0, 0.80, -0.16), "steel")
    return b.finish("three-bay steel bicycle rack")


def m_planter_row():
    b = Builder("planter_row")
    for i in range(3):
        x = -0.72 + i * 0.72
        b.lathe([(0.16, 0.0), (0.20, 0.06), (0.21, 0.30), (0.22, 0.34)], (x, 0, 0), "stone_light", 14)
        b.cyl(0.20, 0.04, (x, 0.34, 0), "stone_dark", 14)
        b.cyl(0.19, 0.03, (x, 0.36, 0), "moss", 14)
        leaf_cluster(b, (x, 0.56, 0), 0.24, 26, "shrub", seed=11 + i, card=0.22)
        leaf_cluster(b, (x, 0.50, 0), 0.17, 14, "pine", seed=31 + i, card=0.20, flat=0.5)
    return b.finish("row of three potted plants with leaf cards")


# ---------------------------------------------------------------- well, tower, cart
def m_well():
    b = Builder("well")
    # stone curb ring
    b.lathe([(0.62, 0.0), (0.60, 0.66), (0.52, 0.70), (0.42, 0.70), (0.42, 0.62), (0.44, 0.0)], (0, 0, 0), "stone", 20)
    b.cyl(0.42, 0.04, (0, 0.50, 0), "water", 20)
    for a in range(8):                                                               # curb joints
        ang = a * math.pi / 4
        b.box(0.02, 0.62, 0.03, (0.61 * math.cos(ang), 0.31, 0.61 * math.sin(ang)), "stone_dark",
              rot=R((0, 1, 0), math.degrees(ang)))
    for sx in (-1, 1):                                                               # posts + beam + windlass
        b.box(0.13, 1.95, 0.13, (sx * 0.74, 0.975, 0), "wood_mid")
        b.box(0.22, 0.10, 0.30, (sx * 0.74, 0.05, 0), "stone_dark")
    b.box(1.75, 0.13, 0.14, (0, 1.90, 0), "wood_dark")
    b.cyl(0.10, 1.42, (0, 1.60, 0), "wood_light", 12, axis="x")                      # axle
    b.cyl(0.15, 0.55, (0, 1.60, 0), "wood_mid", 12, axis="x")                        # rope drum
    b.cyl(0.19, 0.05, (0.76, 1.60, 0), "iron", 12, axis="x")                         # crank
    b.cyl(0.025, 0.30, (0.76, 1.47, -0.12), "iron", 8)                               # crank handle
    b.cyl(0.014, 0.86, (0, 1.60, 0), "rope", 6)                                      # rope down to bucket
    b.lathe([(0.13, 0.0), (0.155, 0.04), (0.16, 0.26), (0.13, 0.28)], (0, 0.62, 0), "wood_mid", 14)
    for y in (0.66, 0.84):
        b.cyl(0.166, 0.025, (0, y, 0), "iron", 14)
    b.torus(0.10, 0.012, (0, 0.98, 0), "iron", rot=R((1, 0, 0), 90), major=12, minor=5)
    # little tiled roof
    for yaw in (0, 180):
        kawara_roof(b, 1.95, 0.85, 0.34, at=(0, 2.42, 0), yaw=yaw, mat="tile")
    ridge_cap(b, 1.95, at=(0, 2.42, 0), mat="tile_dark", oni=True)
    for sx in (-1, 1):
        b.prism([(-0.85, 0), (0.85, 0), (0, 0.34)], 0.04, (sx * 0.94, 2.08, 0), "wood_dark", rot=R((0, 1, 0), 90))
        b.box(0.10, 0.55, 0.10, (sx * 0.74, 2.20, 0), "wood_mid")
    return b.finish("roofed well with windlass, rope and bucket")


def m_hinomi():
    b = Builder("hinomi_yagura")
    H = 5.4
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.cyl(0.085, H, (sx * 0.60, H / 2, sz * 0.60), "wood_dark", 10)
            b.box(0.30, 0.10, 0.30, (sx * 0.60, 0.05, sz * 0.60), "stone_dark")
    for lvl in range(4):                                                             # ring beams + X braces
        y = 0.8 + lvl * 1.12
        for s in (-1, 1):
            b.box(1.26, 0.07, 0.07, (0, y, s * 0.60), "wood_mid")
            b.box(0.07, 0.07, 1.26, (s * 0.60, y, 0), "wood_mid")
        for s in (-1, 1):                                                            # diagonal braces
            b.box(1.30, 0.05, 0.05, (0, y + 0.56, s * 0.60), "wood_mid", rot=R((0, 0, 1), s * 52))
            b.box(0.05, 0.05, 1.30, (s * 0.60, y + 0.56, 0), "wood_mid", rot=R((1, 0, 0), -s * 52))
    b.box(1.62, 0.10, 1.62, (0, H, 0), "wood_mid")                                   # platform
    b.box(1.40, 0.06, 1.40, (0, H + 0.10, 0), "wood_dark")
    for sx in (-1, 1):                                                               # railing
        b.box(1.44, 0.05, 0.05, (0, H + 0.60, sx * 0.70), "wood_mid")
        b.box(0.05, 0.05, 1.44, (sx * 0.70, H + 0.60, 0), "wood_mid")
        for sz in (-1, 1):
            b.box(0.05, 0.60, 0.05, (sx * 0.70, H + 0.30, sz * 0.70), "wood_mid")
    b.cyl(0.30, 0.36, (0, H + 0.32, 0), "copper", 16)                                # bronze bell
    b.cyl(0.34, 0.04, (0, H + 0.51, 0), "copper", 16)
    b.cyl(0.05, 0.16, (0, H + 0.58, 0), "iron", 8)
    b.cyl(0.03, 1.0, (0.80, H + 0.30, 0.0), "iron", 8, rot=R((0, 0, 1), 20))         # bell rope
    for yaw in (0, 180):
        kawara_roof(b, 2.15, 0.95, 0.42, at=(0, H + 1.30, 0), yaw=yaw, mat="tile")
    ridge_cap(b, 2.15, at=(0, H + 1.30, 0), mat="tile_dark", oni=True)
    for sx in (-1, 1):
        b.prism([(-0.95, 0), (0.95, 0), (0, 0.42)], 0.05, (sx * 1.04, H + 0.88, 0), "wood_dark", rot=R((0, 1, 0), 90))
        for sz in (-1, 1):
            b.box(0.08, 0.45, 0.08, (sx * 0.55, H + 1.08, sz * 0.55), "wood_mid")
    return b.finish("fire lookout tower (hinomi-yagura) with bell and tiled roof")


def m_hand_cart():
    b = Builder("hand_cart")
    # bed: planks over two long beams
    for sz in (-0.36, 0.36):
        b.box(1.70, 0.09, 0.09, (0, 0.62, sz), "wood_dark")
    for i in range(6):
        b.box(1.62, 0.035, 0.125, (0, 0.675, -0.44 + i * 0.176), "wood_light")
    for sx in (-1, 1):                                                               # low side rails
        for sz in (-0.46, 0.46):
            b.box(0.06, 0.26, 0.06, (sx * 0.78, 0.80, sz), "wood_dark")
        b.box(0.05, 0.05, 0.98, (sx * 0.78, 0.91, 0), "wood_mid")
    # axle through both wheels, hub + iron tyre
    b.cyl(0.045, 1.22, (0, 0.42, 0), "iron", 10, axis="z")
    for sz in (-0.58, 0.58):
        b.cyl(0.40, 0.075, (0, 0.42, sz), "wood_mid", 22, axis="z")
        b.torus(0.40, 0.035, (0, 0.42, sz), "iron", rot=R((1, 0, 0), 90), major=24, minor=6)
        b.cyl(0.09, 0.13, (0, 0.42, sz), "wood_dark", 12, axis="z")
        for k in range(6):                                                           # spokes
            a = k * math.pi / 3
            b.box(0.035, 0.34, 0.04, (0.18 * math.sin(a), 0.42 + 0.18 * math.cos(a), sz), "wood_mid",
                  rot=R((0, 0, 1), -math.degrees(a)))
    for sz in (-0.36, 0.36):                                                         # shafts (handles)
        b.box(1.30, 0.07, 0.07, (1.28, 0.66, sz), "wood_mid", rot=R((0, 0, 1), 9))
        b.box(0.22, 0.05, 0.07, (1.86, 0.76, sz), "wood_dark")
    b.box(0.10, 0.30, 0.10, (-0.70, 0.80, 0), "wood_dark")                           # prop leg
    b.box(1.10, 0.42, 0.62, (0.05, 0.91, 0), "wood_mid")                             # load: wooden crate
    b.box(1.14, 0.04, 0.66, (0.05, 1.13, 0), "wood_light")
    b.sphere(0.22, (-0.42, 1.02, 0.05), "rope", 2, (1, 0.8, 1))                      # rice bale
    return b.finish("two-wheeled hand cart (daihachiguruma) with a crate load")


def m_sugidama_barrel():
    b = Builder("sugidama")
    b.lathe([(0.30, 0.0), (0.345, 0.10), (0.36, 0.43), (0.345, 0.76), (0.30, 0.86)], (0, 0, 0), "wood_mid", 24)
    for y, r in ((0.14, 0.345), (0.43, 0.36), (0.72, 0.345)):
        b.cyl(r + 0.006, 0.055, (0, y, 0), "rope", 24)
    b.cyl(0.295, 0.03, (0, 0.87, 0), "wood_dark", 24)
    b.box(0.42, 0.30, 0.02, (0, 0.50, -0.362), "paper")                              # label
    b.box(0.30, 0.03, 0.03, (0, 0.58, -0.375), "iron")
    # cedar ball (sugidama) on a rope from a bracket
    b.cyl(0.02, 1.05, (0, 1.35, 0), "rope", 6)
    leaf_cluster(b, (0, 1.98, 0), 0.36, 150, "pine", seed=77, card=0.26, flat=1.0)
    b.box(0.09, 0.07, 0.55, (0, 2.46, 0.16), "wood_dark")
    b.cyl(0.02, 0.10, (0, 2.42, -0.06), "rope", 6)
    return b.finish("sake barrel and cedar ball (sugidama)")


# ---------------------------------------------------------------- new street props
def m_bicycle():
    b = Builder("bicycle")
    Rw = 0.335
    for wx in (-0.52, 0.54):                                                         # wheels
        b.torus(Rw, 0.024, (wx, Rw, 0), "iron", rot=R((1, 0, 0), 90), major=24, minor=6)
        b.torus(Rw - 0.035, 0.012, (wx, Rw, 0), "steel", rot=R((1, 0, 0), 90), major=24, minor=5)
        b.cyl(0.03, 0.10, (wx, Rw, 0), "steel", 10, axis="z")
        for k in range(12):
            a = k * math.pi / 6
            b.cyl(0.004, Rw - 0.03, (wx + 0.5 * (Rw - 0.03) * math.cos(a), Rw + 0.5 * (Rw - 0.03) * math.sin(a), 0),
                  "steel", 4, rot=R((0, 0, 1), math.degrees(a) + 90))
        # mudguard arc
        b.tube(arc((wx, Rw, 0), Rw + 0.04, math.radians(20), math.radians(160), 9, "xy"), 0.018, "steel", sides=5)
    bb = (0.02, 0.30, 0); seat = (-0.14, 0.86, 0); head = (0.40, 0.88, 0)
    for a, c, r in (((-0.52, Rw, 0), bb, 0.016), (bb, seat, 0.018), (seat, head, 0.018), (head, bb, 0.018),
                    (bb, (-0.52, Rw, 0), 0.014), (seat, (-0.52, Rw, 0), 0.012),
                    (head, (0.54, Rw, 0), 0.016), ((0.40, 0.98, 0), head, 0.018)):
        b.tube([a, c], r, "vermilion" if a == bb else "steel", sides=8)
    b.tube([(0.40, 0.98, 0), (0.38, 1.06, 0.0), (0.34, 1.08, 0.0)], 0.016, "steel", sides=8)
    b.cyl(0.013, 0.52, (0.34, 1.08, 0), "steel", 8, axis="z")                        # handlebar
    for sz in (-0.24, 0.24):
        b.cyl(0.019, 0.11, (0.34, 1.08, sz), "iron", 8, axis="z")
    b.box(0.24, 0.05, 0.13, (-0.16, 0.90, 0), "iron")                                # saddle
    b.cyl(0.02, 0.16, (-0.15, 0.80, 0), "steel", 8)
    # front basket (wire box) and rear rack
    for y in (0.78, 0.98):
        b.box(0.28, 0.014, 0.34, (0.60, y, 0), "steel")
    for sx in (-0.14, 0.14):
        b.box(0.012, 0.20, 0.34, (0.60 + sx, 0.88, 0), "steel")
    for sz in (-0.17, 0.17):
        b.box(0.28, 0.20, 0.012, (0.60, 0.88, sz), "steel")
    b.box(0.34, 0.02, 0.14, (-0.50, 0.72, 0), "steel")                               # rack
    b.tube([(-0.36, 0.72, 0.06), (-0.20, 0.36, 0.07)], 0.010, "steel", sides=5)      # kickstand
    b.box(0.10, 0.03, 0.03, (-0.18, 0.33, 0.07), "steel")
    return b.finish("city bicycle (mamachari) with basket and kickstand")


def m_vending_machine():
    b = Builder("vending_machine")
    b.box(1.04, 0.08, 0.76, (0, 0.04, 0), "stone_dark")
    b.box(1.00, 1.86, 0.72, (0, 1.01, 0), "white")                                   # cabinet
    b.box(0.94, 0.74, 0.04, (0, 1.40, -0.365), "paper_lit")                          # lit display window
    for row in range(3):                                                             # product rows
        y = 1.14 + row * 0.24
        b.box(0.94, 0.025, 0.07, (0, y - 0.05, -0.385), "steel")
        for i in range(7):
            x = -0.39 + i * 0.13
            col = ("vermilion", "copper", "gold", "white", "steel")[(i + row) % 5]
            b.cyl(0.036, 0.15, (x, y + 0.05, -0.395), col, 10)
    b.box(0.94, 0.30, 0.05, (0, 0.86, -0.36), "vermilion")                           # lower fascia
    b.box(0.70, 0.10, 0.02, (0, 0.88, -0.39), "white")
    b.box(0.24, 0.34, 0.03, (0.30, 0.52, -0.365), "iron")                            # coin panel
    b.box(0.12, 0.02, 0.03, (0.30, 0.64, -0.385), "steel")
    b.box(0.66, 0.22, 0.04, (-0.06, 0.34, -0.365), "iron")                           # take-out slot
    b.box(1.00, 0.22, 0.74, (0, 2.02, 0), "vermilion")                               # header sign
    b.box(0.86, 0.12, 0.02, (0, 2.02, -0.375), "white")
    for sz in (-0.30, 0.30):                                                         # feet
        b.box(0.10, 0.06, 0.10, (0, 0.10, sz), "iron")
    return b.finish("vending machine with a lit product window")


def m_ac_unit():
    b = Builder("ac_unit")
    for sz in (-0.24, 0.24):
        b.box(0.84, 0.05, 0.08, (0, 0.03, sz), "iron")
        b.box(0.06, 0.12, 0.08, (-0.36, 0.10, sz), "iron")
        b.box(0.06, 0.12, 0.08, (0.36, 0.10, sz), "iron")
    b.box(0.82, 0.56, 0.30, (0, 0.44, 0), "white")
    b.cyl(0.215, 0.03, (-0.12, 0.44, -0.155), "iron", 20, axis="z")                  # fan opening
    for r in (0.06, 0.11, 0.16, 0.205):                                              # grille rings
        b.torus(r, 0.008, (-0.12, 0.44, -0.172), "steel", rot=R((1, 0, 0), 90), major=20, minor=5)
    for k in range(4):
        a = k * math.pi / 4
        b.box(0.012, 0.40, 0.012, (-0.12, 0.44, -0.172), "steel", rot=R((0, 0, 1), math.degrees(a)))
    for k in range(5):                                                               # side louvres
        b.box(0.22, 0.018, 0.02, (0.27, 0.30 + k * 0.07, -0.155), "steel")
    b.tube(catmull([(0.42, 0.36, 0.10), (0.52, 0.36, 0.12), (0.54, 0.70, 0.12), (0.54, 1.10, 0.10)], 6),
           0.026, "steel", sides=8)
    b.box(0.16, 0.12, 0.16, (0.44, 0.44, 0.08), "steel")
    return b.finish("outdoor AC compressor unit with fan grille and pipes")


def m_gas_meter():
    b = Builder("gas_meter")
    b.cyl(0.07, 0.06, (0, 0.03, 0), "stone_dark", 12)
    b.box(0.08, 1.30, 0.08, (0, 0.65, 0.02), "steel")                                # riser
    b.box(0.30, 0.34, 0.20, (0, 1.28, -0.06), "steel")                               # meter body
    b.cyl(0.11, 0.02, (0, 1.34, -0.165), "white", 18, axis="z")                      # dial
    b.cyl(0.085, 0.012, (0, 1.34, -0.18), "glass", 18, axis="z")
    b.box(0.02, 0.08, 0.012, (0.03, 1.38, -0.186), "iron", rot=R((0, 0, 1), -30))    # needle
    b.tube(catmull([(0, 1.45, -0.06), (0, 1.58, -0.06), (0, 1.66, 0.0), (0, 1.72, 0.04)], 6),
           0.024, "copper", sides=8)
    b.tube(catmull([(-0.10, 1.11, -0.06), (-0.10, 1.02, -0.06), (-0.14, 0.96, 0.0), (-0.16, 0.90, 0.04)], 6),
           0.022, "steel", sides=8)
    b.box(0.26, 0.18, 0.02, (0, 0.90, -0.06), "white")
    return b.finish("wall gas meter with riser pipes and dial")


def m_street_lamp():
    b = Builder("street_lamp")
    b.box(0.42, 0.16, 0.42, (0, 0.08, 0), "stone_dark")
    b.cyl(0.20, 0.10, (0, 0.21, 0), "stone", 10)
    b.taper(0.10, 0.075, 2.30, (0, 0.26, 0), "wood_dark", 12)
    b.cyl(0.085, 0.06, (0, 1.60, 0), "wood_dark", 12)
    # andon-style box lantern on top
    y0 = 2.56
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(0.04, 0.42, 0.04, (sx * 0.155, y0 + 0.21, sz * 0.155), "wood_dark")
    b.box(0.30, 0.34, 0.30, (0, y0 + 0.21, 0), "paper_lit")
    b.box(0.40, 0.05, 0.40, (0, y0 + 0.44, 0), "wood_dark")
    b.cyl(0.36, 0.16, (0, y0 + 0.54, 0), "tile_dark", 4, rot=R((0, 1, 0), 45))
    b.sphere(0.045, (0, y0 + 0.66, 0), "tile_dark", 2)
    return b.finish("andon-style street lamp on a timber post")


def m_kanban():
    b = Builder("kanban")
    for sx in (-0.30, 0.30):
        b.box(0.07, 2.10, 0.07, (sx, 1.05, 0.06), "wood_dark")
        b.box(0.20, 0.07, 0.20, (sx, 0.035, 0.06), "stone_dark")
    b.box(0.78, 0.08, 0.09, (0, 1.95, 0.06), "wood_dark")
    b.box(0.60, 0.60, 0.05, (0, 1.46, 0.04), "wood_dark")                            # board
    b.quad(0.54, 0.54, (0, 1.46, 0.008), "sign")                                     # front face
    b.quad(0.54, 0.54, (0, 1.46, 0.072), "sign", yaw=math.pi)                        # back face
    for sx in (-1, 1):                                                               # side frame
        b.box(0.05, 0.68, 0.06, (sx * 0.325, 1.46, 0.04), "wood_mid")
    b.box(0.70, 0.05, 0.06, (0, 1.78, 0.04), "wood_mid")
    b.box(0.70, 0.05, 0.06, (0, 1.14, 0.04), "wood_mid")
    b.cyl(0.035, 0.34, (0, 2.10, 0.06), "tile_dark", 4, rot=R((0, 1, 0), 45))         # tiny roof
    return b.finish("standing wooden kanban sign with a painted character")


def m_stone_bollard():
    b = Builder("stone_bollard")
    b.box(0.40, 0.10, 0.40, (0, 0.05, 0), "stone_dark")
    b.taper(0.135, 0.115, 0.66, (0, 0.10, 0), "stone", 8, rot=R((0, 1, 0), 22.5))
    b.sphere(0.115, (0, 0.76, 0), "stone", 2, (1, 0.55, 1))
    b.cyl(0.137, 0.08, (0, 0.64, 0), "white", 8, rot=R((0, 1, 0), 22.5))
    return b.finish("stone bollard with a reflective band")


def m_chochin_string():
    b = Builder("chochin_string")
    for sx in (-1, 1):
        b.cyl(0.06, 2.75, (sx * 1.85, 1.375, 0), "wood_dark", 10)
        b.cyl(0.20, 0.10, (sx * 1.85, 0.05, 0), "stone_dark", 12)
    rope = sag((-1.85, 2.68, 0), (1.85, 2.68, 0), 0.36, 17)
    b.tube(rope, 0.012, "rope", sides=5)
    for i in range(5):
        t = (i + 0.5) / 5
        x = -1.85 + 3.7 * t
        y = 2.68 - 0.36 * 4 * t * (1 - t)
        b.cyl(0.008, 0.10, (x, y - 0.05, 0), "iron", 5)
        prof = [(0.05, 0.0), (0.115, 0.04), (0.14, 0.14), (0.14, 0.26), (0.115, 0.36), (0.05, 0.40)]
        b.lathe(prof, (x, y - 0.52, 0), "paper_lit", 16)
        b.cyl(0.075, 0.035, (x, y - 0.12, 0), "wood_dark", 12)
        b.cyl(0.075, 0.035, (x, y - 0.52, 0), "wood_dark", 12)
    return b.finish("string of five paper lanterns between two poles")


def m_nobori():
    b = Builder("nobori")
    b.box(0.34, 0.10, 0.34, (0, 0.05, 0), "stone_dark")
    b.cyl(0.045, 3.3, (0, 1.75, 0), "bamboo", 10)
    b.cyl(0.022, 0.74, (0.37, 3.32, 0), "bamboo", 8, axis="x")
    b.cyl(0.022, 0.74, (0.37, 2.22, 0), "bamboo", 8, axis="x")
    # cloth banner with two white bands
    b.box(0.66, 1.06, 0.012, (0.38, 2.77, 0), "red_cloth")
    b.box(0.66, 0.10, 0.014, (0.38, 3.12, 0), "white")
    b.box(0.66, 0.05, 0.014, (0.38, 2.44, 0), "white")
    b.cyl(0.012, 0.10, (0.06, 2.77, 0), "rope", 5, axis="x")
    b.cyl(0.012, 0.10, (0.06, 3.20, 0), "rope", 5, axis="x")
    return b.finish("nobori festival banner on a bamboo pole")


def m_kusari_doi():
    """Copper rain chain (kusari-doi) hanging from an eave gutter into a stone basin."""
    b = Builder("kusari_doi")
    b.box(0.90, 0.11, 0.16, (0, 2.40, 0), "copper")
    b.box(0.10, 0.16, 0.12, (0.0, 2.28, 0), "copper")
    for i in range(11):
        y = 2.22 - i * 0.175
        prof = [(0.030, 0.0), (0.055, 0.02), (0.072, 0.08), (0.070, 0.105)]
        b.lathe(prof, (0, y - 0.105, 0), "copper", 12)
        b.cyl(0.010, 0.09, (0, y + 0.005, 0), "copper", 6)
    basin = [(0.20, 0.0), (0.34, 0.02), (0.36, 0.10), (0.33, 0.26), (0.30, 0.30), (0.24, 0.30), (0.23, 0.20)]
    b.lathe(basin, (0, 0.0, 0), "stone", 20)
    b.cyl(0.235, 0.02, (0, 0.22, 0), "water", 18)
    return b.finish("copper rain chain from an eave gutter into a stone basin")


def m_curb_drain():
    """Stone curb, gutter channel and iron grate running along the street edge."""
    b = Builder("curb_drain")
    b.box(0.16, 0.15, 2.4, (0.27, 0.075, 0), "stone")
    for i in (-1, 1):
        b.box(0.165, 0.152, 0.02, (0.27, 0.075, i * 0.6), "stone_dark")
    b.box(0.36, 0.04, 2.4, (0.0, 0.02, 0), "stone_dark")
    b.box(0.30, 0.03, 2.38, (0.0, 0.045, 0), "iron")
    for i in range(13):
        z = -1.08 + i * 0.18
        b.box(0.24, 0.04, 0.055, (0.0, 0.07, z), "iron")
    for sx in (-0.14, 0.14):
        b.box(0.03, 0.05, 2.38, (sx, 0.07, 0), "iron")
    return b.finish("curb stone and grated gutter channel")


def m_manhole():
    """Cast-iron manhole cover: outer ring, inner disc, radial bars, centre boss."""
    b = Builder("manhole")
    b.cyl(0.40, 0.03, (0, 0.015, 0), "stone_dark", 28)
    b.cyl(0.355, 0.035, (0, 0.03, 0), "iron", 28)
    for r in (0.31, 0.20, 0.09):
        b.torus(r, 0.014, (0, 0.052, 0), "iron", rot=R((1, 0, 0), 90), major=28, minor=6)
    for k in range(8):
        a = k * 45
        b.box(0.24, 0.018, 0.03, (0.20 * __import__("math").cos(__import__("math").radians(a)),
                                   0.052, 0.20 * __import__("math").sin(__import__("math").radians(a))), "iron",
              rot=R((0, 1, 0), -a))
    b.cyl(0.055, 0.03, (0, 0.06, 0), "iron", 14)
    return b.finish("cast-iron manhole cover with concentric rings and radial bars")


MODELS = [
    ("chochin_stand", m_chochin_stand, "街", "提灯"),
    ("andon", m_andon, "街", "行灯"),
    ("furin", m_furin, "街", "風鈴"),
    ("maru_post", m_round_post, "街", "丸ポスト"),
    ("phone_booth", m_phone_booth, "街", "電話亭"),
    ("fire_hydrant", m_fire_hydrant, "街", "消火栓"),
    ("bicycle_rack", m_bicycle_rack, "街", "駐輪場"),
    ("planter_row", m_planter_row, "街", "植木鉢"),
    ("well", m_well, "街", "井戶"),
    ("hinomi_yagura", m_hinomi, "街", "火の見櫓"),
    ("hand_cart", m_hand_cart, "街", "大八車"),
    ("sugidama", m_sugidama_barrel, "街", "杉玉與酒樽"),
    ("bicycle", m_bicycle, "街", "自行車"),
    ("vending_machine", m_vending_machine, "街", "自動販賣機"),
    ("ac_unit", m_ac_unit, "街", "冷氣室外機"),
    ("gas_meter", m_gas_meter, "街", "瓦斯表"),
    ("street_lamp", m_street_lamp, "街", "行燈路燈"),
    ("kanban", m_kanban, "街", "木招牌"),
    ("stone_bollard", m_stone_bollard, "街", "車止石柱"),
    ("chochin_string", m_chochin_string, "祭", "提灯串"),
    ("nobori", m_nobori, "祭", "幟旗"),
    ("kusari_doi", m_kusari_doi, "街", "鎖樋"),
    ("curb_drain", m_curb_drain, "街", "路緣石與側溝"),
    ("manhole", m_manhole, "街", "井蓋"),
]
