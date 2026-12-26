"""Generate the procedural textures that Poly Haven does not cover.

washi paper, twisted rope, pine / maple / shrub foliage cards (alpha), water
ripples and the painted kanban sign.  Everything is drawn with PIL + numpy at
256 px so the files stay tiny.

    python3 tools/make_proc_textures.py
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(os.path.dirname(HERE), "tex")
S = 256
rng = np.random.default_rng(20261226)


def save(arr_or_img, name, **kw):
    p = os.path.join(TEX, name)
    (arr_or_img if isinstance(arr_or_img, Image.Image) else Image.fromarray(arr_or_img)).save(p, **kw)
    print(f"{name:20s} {os.path.getsize(p)/1024:5.1f} kB")


def noise(scale, seed):
    r = np.random.default_rng(seed).normal(size=(S // scale + 1, S // scale + 1))
    r = np.kron(r, np.ones((scale, scale)))
    r = gaussian_filter(r, scale * 0.5)
    r = (r - r.min()) / (r.max() - r.min() + 1e-9)
    return r[:S, :S]


# ---------------------------------------------------------------- washi paper
def washi():
    base = np.array([244, 236, 217], float)
    img = Image.new("RGB", (S, S), tuple(base.astype(int)))
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(420):                       # long kozo fibres
        x, y = rng.uniform(0, S, 2)
        a = rng.uniform(0, math.pi); L = rng.uniform(12, 70)
        col = (255, 252, 240, int(rng.uniform(25, 70))) if rng.random() < 0.7 else (196, 178, 146, 40)
        d.line([x, y, x + math.cos(a) * L, y + math.sin(a) * L], fill=col, width=1)
    arr = np.asarray(img, float) + (noise(32, 7) - 0.5)[..., None] * 14
    save(np.clip(arr, 0, 255).astype("uint8"), "washi_diff.jpg", quality=88)


# ---------------------------------------------------------------- twisted rope
def rope():
    y, x = np.mgrid[0:S, 0:S] / S
    tw = np.sin((x * 6 + y * 2) * 2 * math.pi) * 0.5 + 0.5      # 6 strands across
    strand = np.clip(tw, 0, 1) ** 0.6
    fibre = gaussian_filter(rng.normal(size=(S, S)), 1.2)
    fibre = (fibre - fibre.min()) / (fibre.max() - fibre.min())
    lum = 0.55 + 0.38 * strand + 0.12 * (fibre - 0.5)
    col = np.stack([lum * 208, lum * 178, lum * 116], -1)
    save(np.clip(col, 0, 255).astype("uint8"), "rope_diff.jpg", quality=88)


# ---------------------------------------------------------------- foliage cards
def foliage(kind):
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    if kind == "pine":
        centers = [(S * 0.5 + rng.uniform(-70, 70), S * 0.5 + rng.uniform(-70, 70)) for _ in range(7)]
        for cx, cy in centers:
            for _ in range(70):
                a = rng.uniform(0, 2 * math.pi); L = rng.uniform(18, 46)
                g = int(rng.uniform(96, 158)); r_ = int(g * 0.74); b = int(g * 0.52)
                d.line([cx, cy, cx + math.cos(a) * L, cy + math.sin(a) * L],
                       fill=(r_, g, b, 255), width=int(rng.choice([2, 2, 3])))
            d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(74, 56, 38, 255))
    elif kind == "maple":
        for _ in range(26):
            cx, cy = rng.uniform(40, S - 40, 2); rr = rng.uniform(14, 26); rot = rng.uniform(0, 2 * math.pi)
            pts = []
            for k in range(10):                      # 5-lobed star
                ang = rot + k * math.pi / 5
                rad = rr * (1.0 if k % 2 == 0 else 0.42)
                pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
            hue = rng.random()
            col = (int(214 + 40 * hue), int(104 + 90 * hue), int(44 + 34 * hue), 255)
            d.polygon(pts, fill=col)
    else:                                            # shrub / azalea
        for _ in range(120):
            cx, cy = rng.uniform(20, S - 20, 2); rr = rng.uniform(8, 18); rot = rng.uniform(0, math.pi)
            g = int(rng.uniform(104, 168))
            col = (int(g * 0.60), g, int(g * 0.44), 255)
            pts = []
            for k in range(12):
                ang = rot + k * math.pi / 6
                pts.append((cx + math.cos(ang) * rr * (1 if k % 2 else 0.6),
                            cy + math.sin(ang) * rr * 0.55 * (1 if k % 2 else 0.6)))
            d.polygon(pts, fill=col)
    img = img.filter(ImageFilter.SMOOTH)
    save(img, f"leaf_{kind}.png", optimize=True)


# ---------------------------------------------------------------- water
def water():
    n1 = noise(16, 3); n2 = noise(6, 11)
    rip = np.sin((n1 * 3 + n2) * 6.28) * 0.5 + 0.5
    base = np.array([52, 82, 98], float)
    arr = base[None, None, :] + (rip[..., None] - 0.5) * np.array([26, 34, 38]) + (n2[..., None] - 0.5) * 18
    save(np.clip(arr, 0, 255).astype("uint8"), "water_diff.jpg", quality=88)


# ---------------------------------------------------------------- kanban sign
def kanban():
    wood = np.array([96, 70, 46], float)
    arr = wood[None, None, :] + (noise(48, 21)[..., None] - 0.5) * 40
    arr += (np.sin(np.mgrid[0:S, 0:S][0] / 9.0)[..., None]) * 6
    img = Image.fromarray(np.clip(arr, 0, 255).astype("uint8")).convert("RGB")
    d = ImageDraw.Draw(img)
    d.rectangle([6, 6, S - 7, S - 7], outline=(58, 40, 24), width=6)
    font = None
    for p in ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
              "/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf"):
        if os.path.exists(p):
            font = ImageFont.truetype(p, 150); break
    if font:
        d.text((S / 2, S / 2 - 4), "茶", font=font, fill=(238, 224, 190), anchor="mm",
               stroke_width=3, stroke_fill=(30, 20, 12))
    save(img, "sign_kanban.png", optimize=True)


# ---------------------------------------------------------------- granite
def granite():
    base = np.array([154, 150, 137], float)
    fine = rng.normal(size=(S, S))
    speck = (fine > 1.6) * 34 - (fine < -1.6) * 30                     # light / dark crystals
    blotch = (noise(48, 31) - 0.5) * 26 + (noise(12, 33) - 0.5) * 18
    streak = (noise(64, 37) - 0.5)[:, :1] * np.linspace(-1, 1, S)[None, :] * 8
    lum = 1.0 + (speck + blotch + streak) / 255.0
    arr = base[None, None, :] * lum[..., None] + (noise(4, 41)[..., None] - 0.5) * 16
    save(np.clip(arr, 0, 255).astype("uint8"), "granite_diff.jpg", quality=86)


if __name__ == "__main__":
    washi(); rope(); foliage("pine"); foliage("maple"); foliage("shrub"); water(); kanban(); granite()
