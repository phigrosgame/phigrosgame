"""kit/shrine.py - shrine grounds: torii, guardians, stone monuments, water."""
import math

import numpy as np
from trimesh.transformations import rotation_matrix

from .core import Builder, R, arc, catmull, sag
from .parts import (kawara_roof, ridge_cap, lattice, noren, leaf_cluster, rough_box, rock, tp, yaw_m)


def m_torii():
    b = Builder("torii")
    H, W = 3.6, 3.4
    for sx in (-1, 1):
        b.taper(0.155, 0.125, H - 0.25, (sx * W / 2, 0.18, 0), "vermilion", 18)      # hashira
        b.cyl(0.20, 0.20, (sx * W / 2, 0.10, 0), "stone_dark", 18)                  # nemaki
        b.cyl(0.17, 0.07, (sx * W / 2, 0.235, 0), "stone_dark", 18)
    b.box(W + 0.95, 0.19, 0.24, (0, H - 0.62, 0), "vermilion")                      # nuki
    for sx in (-1, 1):                                                              # kusabi wedges
        b.box(0.10, 0.26, 0.30, (sx * (W / 2 + 0.40), H - 0.62, 0), "wood_dark")
    b.box(0.24, 0.62, 0.24, (0, H - 0.28, 0), "vermilion")                          # gakuzuka
    b.box(W + 1.25, 0.20, 0.40, (0, H - 0.02, 0), "vermilion")                      # shimaki
    # kasagi: black top beam with upswept ends
    pts = []
    for i in range(19):
        t = i / 18
        x = -(W + 1.9) / 2 + (W + 1.9) * t
        pts.append((x, 0.05 + 0.34 * (abs(2 * t - 1) ** 2.4)))                       # ends rise
    pts += [((W + 1.9) / 2, 0.0), (-(W + 1.9) / 2, 0.0)]
    b.prism(pts, 0.46, (0, H + 0.06, -0.23), "tile_dark")                            # depth centred on z
    b.box(W + 1.45, 0.06, 0.48, (0, H + 0.09, 0), "tile_dark")
    return b.finish("myojin torii, 3.6 m, black kasagi")


def m_komainu():
    b = Builder("komainu")
    b.box(0.92, 0.30, 0.74, (0, 0.15, 0), "stone_dark")                             # plinth
    b.box(0.80, 0.10, 0.62, (0, 0.35, 0), "stone_light")
    b.box(0.72, 0.06, 0.56, (0, 0.43, 0), "stone")
    # seated body: chest up, haunches down
    b.sphere(0.27, (0, 0.80, 0.06), "stone", 2, (1.0, 0.92, 1.55))                  # torso
    b.sphere(0.24, (0, 0.72, -0.16), "stone", 2, (1.0, 1.05, 0.95))                 # chest
    for sx in (-1, 1):
        b.sphere(0.17, (sx * 0.20, 0.66, 0.30), "stone", 2, (0.9, 1.0, 1.05))       # haunch
        b.cyl(0.06, 0.34, (sx * 0.15, 0.60, -0.30), "stone", 10)                    # foreleg
        b.box(0.15, 0.09, 0.22, (sx * 0.15, 0.46, -0.36), "stone")                  # paw
        b.cyl(0.065, 0.22, (sx * 0.24, 0.54, 0.34), "stone", 10)                    # hind paw
        b.sphere(0.075, (sx * 0.15, 1.30, -0.28), "stone", 1, (0.7, 1.0, 0.9))     # ear
        b.sphere(0.034, (sx * 0.10, 1.22, -0.49), "stone_dark", 1)                  # eye
    b.sphere(0.215, (0, 1.16, -0.30), "stone", 2, (1.0, 0.95, 1.0))                # head
    b.sphere(0.125, (0, 1.09, -0.47), "stone", 2, (1.15, 0.8, 0.95))                # muzzle
    b.sphere(0.05, (0, 1.115, -0.585), "stone_dark", 1, (1.2, 0.8, 0.8))            # nose
    b.box(0.15, 0.05, 0.06, (0, 1.025, -0.50), "stone_dark")                        # mouth
    # curled mane: ring of small tufts around the neck
    for i in range(9):
        a = -0.4 + i * (math.pi + 0.8) / 8
        b.sphere(0.085, (0.235 * math.cos(a), 1.00 + 0.14 * math.sin(a), -0.12 + 0.16 * math.sin(a)),
                 "stone", 1, (1, 1, 0.8))
    # tail curling up over the back, kept outside the torso
    tail = catmull([(0, 1.02, 0.44), (0.02, 1.24, 0.52), (0.0, 1.42, 0.42), (0, 1.40, 0.26)], 6)
    b.tube(tail, 0.062, "stone", sides=8, radii=np.linspace(0.065, 0.035, len(tail)))
    return b.finish("komainu guardian on a plinth (tail curled clear of the back)")


def m_jizo():
    b = Builder("jizo")
    b.box(0.52, 0.16, 0.44, (0, 0.08, 0), "stone_dark")
    b.cyl(0.24, 0.10, (0, 0.21, 0), "stone", 16)                                    # lotus base
    b.cyl(0.175, 0.32, (0, 0.42, 0), "stone", 16)                                   # robe
    b.cone(0.20, 0.16, (0, 0.64, 0), "stone", 16)                                   # shoulders
    b.sphere(0.125, (0, 0.74, 0), "stone", 2, (1, 1.15, 1))                         # head
    b.sphere(0.15, (0, 0.61, -0.01), "red_cloth", 2, (1, 0.5, 1))                   # red bib
    b.box(0.11, 0.07, 0.06, (0, 0.58, -0.12), "red_cloth")                          # bib knot
    for sx in (-1, 1):
        b.cyl(0.05, 0.17, (sx * 0.115, 0.55, -0.06), "stone", 10, rot=R((0, 0, 1), sx * 34))
        b.sphere(0.028, (sx * 0.045, 0.765, -0.115), "stone_dark", 1)               # eyes
    b.sphere(0.05, (0, 0.86, 0), "stone", 1)                                        # usnisa
    b.box(0.10, 0.025, 0.03, (0, 0.70, -0.12), "stone_dark")                        # mouth line
    return b.finish("jizo with a red bib")


def m_gorinto():
    b = Builder("gorinto")
    y = 0.0
    b.box(0.76, 0.16, 0.76, (0, 0.08, 0), "stone_dark")
    y = 0.16
    b.box(0.60, 0.40, 0.60, (0, y + 0.20, 0), "stone")                              # chi (earth) square
    y += 0.40
    b.sphere(0.255, (0, y + 0.19, 0), "stone", 2, (1, 0.78, 1))                     # sui (water) sphere
    y += 0.36
    b.cone(0.24, 0.30, (0, y + 0.15, 0), "stone", 4, rot=R((0, 1, 0), 45))          # ka (fire) tetrahedron
    y += 0.29
    b.cone(0.225, 0.24, (0, y + 0.12, 0), "stone", 16)                              # fu (wind) crescent-ish
    b.cyl(0.14, 0.10, (0, y + 0.07, 0), "stone", 16)
    y += 0.24
    b.sphere(0.095, (0, y + 0.10, 0), "stone", 2, (1, 1.35, 1))                     # ku (void)
    b.sphere(0.035, (0, y + 0.23, 0), "gold", 1)
    return b.finish("five-ring stupa, 1.5 m")


def m_sotoba():
    b = Builder("sotoba")
    b.box(0.86, 0.20, 0.86, (0, 0.10, 0), "stone_dark")
    y = 0.20
    for i, w in enumerate((0.62, 0.54, 0.46, 0.38, 0.30)):
        b.box(w, 0.19, w, (0, y + 0.095, 0), "stone" if i % 2 else "stone_light")
        y += 0.19
    for i in range(4):                                                              # roof corners
        a = math.pi / 4 + i * math.pi / 2
        b.cyl(0.042, 0.22, (0.22 * math.cos(a), y + 0.02, 0.22 * math.sin(a)), "stone", 8)
        b.cyl(0.042, 0.22, (0.10 * math.cos(a), y + 0.14, 0.10 * math.sin(a)), "stone", 8)
    b.cone(0.14, 0.30, (0, y + 0.26, 0), "stone", 16)
    b.sphere(0.065, (0, y + 0.47, 0), "gold", 2)
    return b.finish("five-tier stone pagoda (sotoba)")


def m_ema_rack():
    b = Builder("ema_rack")
    for sx in (-1, 1):
        b.box(0.13, 1.86, 0.13, (sx * 0.96, 0.93, 0), "wood_dark")
        b.box(0.36, 0.10, 0.36, (sx * 0.96, 0.05, 0), "stone_dark")
    b.box(2.06, 0.10, 0.10, (0, 1.72, 0), "wood_dark")
    b.box(2.06, 0.08, 0.08, (0, 1.40, 0), "wood_dark")
    kawara_roof(b, 2.32, 0.55, 0.26, at=(0, 1.99, 0.0), mat="tile")
    ridge_cap(b, 2.32, at=(0, 1.99, 0.0), mat="tile_dark", oni=True)
    # gable boards
    for sx in (-1, 1):
        b.prism([(-0.55, 0), (0.55, 0), (0, 0.26)], 0.04, (sx * 1.15, 1.73, 0.02), "wood_dark",
                rot=R((0, 1, 0), 90))
    for row, y in ((0, 1.62), (1, 1.30)):
        for i in range(8):
            x = -0.82 + i * 0.235
            b.box(0.19, 0.14, 0.014, (x, y, 0.055), "wood_light", rot=R((1, 0, 0), 8))
            b.cyl(0.004, 0.10, (x, y + 0.115, 0.06), "rope", 4)
    return b.finish("ema rack with votive plaques and a tiled roof")


def m_temizuya():
    b = Builder("temizuya")
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(0.15, 2.15, 0.15, (sx * 0.88, 1.075, sz * 0.56), "wood_mid")
            b.box(0.26, 0.08, 0.26, (sx * 0.88, 0.04, sz * 0.56), "stone_dark")
    for sz in (-1, 1):
        b.box(2.05, 0.14, 0.14, (0, 2.18, sz * 0.56), "wood_dark")
    for sx in (-1, 1):
        b.box(0.14, 0.14, 1.30, (sx * 0.88, 2.18, 0), "wood_dark")
    # gable roof: two kawara panels meeting at the ridge (z=0)
    for yaw in (0, 180):
        kawara_roof(b, 2.45, 1.15, 0.52, at=(0, 2.72, 0), yaw=yaw, mat="tile")
    ridge_cap(b, 2.45, at=(0, 2.72, 0), mat="tile_dark", oni=True)
    for sx in (-1, 1):
        b.prism([(-1.15, 0), (1.15, 0), (0, 0.52)], 0.05, (sx * 1.16, 2.20, 0), "wood_dark",
                rot=R((0, 1, 0), 90))
    # stone basin with water and bamboo spout
    b.box(1.50, 0.52, 0.86, (0, 0.26, 0), "stone")
    b.box(1.30, 0.07, 0.66, (0, 0.555, 0), "stone_dark")
    b.box(1.18, 0.03, 0.54, (0, 0.565, 0), "water")
    b.box(0.12, 0.10, 0.12, (0.66, 0.57, -0.30), "bamboo")
    b.cyl(0.028, 0.55, (0.52, 0.80, -0.30), "bamboo", 8, axis="x")
    b.cyl(0.028, 0.30, (0.26, 0.74, -0.30), "bamboo", 8, rot=R((0, 0, 1), 35))
    b.cyl(0.012, 0.16, (0.16, 0.70, -0.30), "water", 6)
    for i in range(3):                                                              # ladles
        x = -0.42 + i * 0.30
        b.cyl(0.013, 0.46, (x, 0.74, 0.16), "bamboo", 8, axis="x")
        b.cyl(0.05, 0.07, (x + 0.21, 0.74, 0.16), "bamboo", 10, axis="y")
    return b.finish("temizuya with a stone basin and gabled tile roof")


def m_shimenawa():
    b = Builder("shimenawa")
    for sx in (-1, 1):                                                              # posts
        b.box(0.13, 2.30, 0.13, (sx * 0.98, 1.15, 0), "wood_mid")
        b.box(0.24, 0.10, 0.24, (sx * 0.98, 0.05, 0), "stone_dark")
        b.box(0.16, 0.05, 0.16, (sx * 0.98, 2.33, 0), "wood_dark")
    # twisted rope sagging between the posts, thick in the middle
    rope = sag((-0.92, 2.02, 0), (0.92, 2.02, 0), 0.30, 17)
    radii = 0.045 + 0.045 * np.sin(np.linspace(0, math.pi, len(rope)))
    b.tube(rope, 0.06, "rope", sides=10, radii=radii)
    # shide: folded zig-zag paper strips hanging from the rope
    for i, x in enumerate((-0.66, -0.30, 0.06, 0.42, 0.74)):
        t = (x + 0.92) / 1.84
        y0 = 2.02 - 0.30 * 4 * t * (1 - t) - 0.05
        for k in range(4):
            b.box(0.095, 0.115, 0.005, (x + (0.026 if k % 2 else -0.014), y0 - 0.05 - k * 0.105,
                                        0.01 + (0.016 if k % 2 else -0.016)), "white",
                  rot=R((0, 1, 0), 10 if k % 2 else -10))
    # straw tassels (nuki-dama)
    for x in (-0.44, -0.08, 0.28):
        t = (x + 0.92) / 1.84
        y0 = 2.02 - 0.30 * 4 * t * (1 - t) - 0.06
        b.cyl(0.028, 0.30, (x, y0 - 0.15, 0), "rope", 8, r2=0)
        b.sphere(0.045, (x, y0 - 0.02, 0), "rope", 1)
    return b.finish("shimenawa: sagging rope, shide papers, straw tassels")


def m_stone_lantern():
    b = Builder("toro")
    # base
    b.box(0.62, 0.14, 0.62, (0, 0.07, 0), "stone_dark")
    b.cyl(0.24, 0.10, (0, 0.19, 0), "stone", 8, rot=R((0, 1, 0), 22.5))
    b.taper(0.135, 0.115, 0.86, (0, 0.24, 0), "stone", 14)                           # shaft
    b.cyl(0.17, 0.05, (0, 0.60, 0), "stone", 14)                                    # ring
    # platform (chudai)
    b.cyl(0.34, 0.10, (0, 1.13, 0), "stone", 6)
    b.cyl(0.30, 0.05, (0, 1.20, 0), "stone", 6)
    # fire box: 4 corner posts, glowing paper inside, dark top/bottom
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.box(0.075, 0.40, 0.075, (sx * 0.175, 1.42, sz * 0.175), "stone")
    b.box(0.40, 0.34, 0.40, (0, 1.42, 0), "paper_lit")
    for sx in (-1, 1):
        b.box(0.03, 0.36, 0.05, (sx * 0.20, 1.42, 0), "stone")
        b.box(0.05, 0.36, 0.03, (0, 1.42, sx * 0.20), "stone")
    b.box(0.50, 0.06, 0.50, (0, 1.66, 0), "stone_dark")
    # roof: four-sided pyramid with flared eaves + finial
    b.cyl(0.62, 0.16, (0, 1.75, 0), "stone", 4, rot=R((0, 1, 0), 45))
    b.cyl(0.42, 0.24, (0, 1.92, 0), "stone", 4, rot=R((0, 1, 0), 45))
    b.cyl(0.22, 0.14, (0, 2.10, 0), "stone", 4, rot=R((0, 1, 0), 45))
    b.sphere(0.075, (0, 2.21, 0), "stone", 2, (1, 1.15, 1))
    b.cone(0.05, 0.11, (0, 2.31, 0), "stone", 10)
    return b.finish("stone toro lantern with a lit fire box, 2.3 m")


def m_tsukubai():
    b = Builder("tsukubai")
    b.cyl(0.72, 0.07, (0, 0.035, 0), "stone_light", 18)                             # gravel pad
    for i in range(10):                                                             # raked ring
        a = i * 0.63
        b.cyl(0.022, 0.10, (0.55 * math.cos(a), 0.05, 0.55 * math.sin(a)), "stone", 6)
    rock(b, 0.44, (0, 0.30, 0), "stone", seed=4, squash=(1.0, 0.62, 0.92), noise=0.14)
    b.lathe([(0.27, 0.0), (0.27, 0.18), (0.22, 0.20)], (0, 0.40, 0), "stone_dark", 18)  # basin lip
    b.cyl(0.215, 0.02, (0, 0.545, 0), "water", 18)
    # bamboo spout (kakei) on a small post, plus a ladle resting across the rim
    b.cyl(0.035, 0.52, (-0.62, 0.26, 0.10), "bamboo", 10)
    b.tube(catmull([(-0.62, 0.56, 0.10), (-0.55, 0.66, 0.08), (-0.36, 0.62, 0.04), (-0.24, 0.58, 0.02)], 6),
           0.028, "bamboo", sides=8)
    b.cyl(0.014, 0.22, (-0.20, 0.535, 0.0), "water", 6)
    b.cyl(0.014, 0.52, (0.06, 0.60, -0.20), "bamboo", 8, axis="x")
    b.cyl(0.055, 0.08, (0.30, 0.60, -0.20), "bamboo", 10)
    b.cyl(0.05, 0.07, (-0.19, 0.60, -0.20), "bamboo", 10)
    for a in (0.6, 2.2, 3.9, 5.3):                                                  # garden stones
        rock(b, 0.13, (0.62 * math.cos(a), 0.08, 0.62 * math.sin(a)), "stone_dark", seed=int(a * 10),
             squash=(1, 0.5, 1), noise=0.2)
    return b.finish("tsukubai stone basin with bamboo spout and ladle")


MODELS = [
    ("torii", m_torii, "神社", "明神鳥居"),
    ("komainu", m_komainu, "神社", "狛犬"),
    ("jizo", m_jizo, "神社", "地蔵"),
    ("gorinto", m_gorinto, "神社", "五輪塔"),
    ("sotoba", m_sotoba, "神社", "層塔"),
    ("ema_rack", m_ema_rack, "神社", "繪馬掛"),
    ("temizuya", m_temizuya, "神社", "手水舎"),
    ("shimenawa", m_shimenawa, "神社", "注連縄"),
    ("stone_lantern", m_stone_lantern, "神社", "石燈籠"),
    ("tsukubai", m_tsukubai, "庭", "蹲踞"),
]
