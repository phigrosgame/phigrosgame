"""Render one PNG per model with headless Chromium (software WebGL is fine).

It drives preview.html in "shot" mode: the page loads every requested GLB,
renders it to a PNG data URL and parks the results in window.__thumbs.

    python3 tools/thumbs.py                       # all models -> ../thumbs, 400 px
    python3 tools/thumbs.py URL OUTDIR 400 a,b,c  # a few models only

Needs:  pip install playwright  (and a Chromium; set CHROME=/path/to/chrome)
Serve the folder first:  python3 -m http.server 8765   (from site/)
"""
import asyncio
import base64
import json
import os
import sys
import time

from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/kyoto-detail-v2/models/preview.html"
OUTDIR = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "thumbs")
SIZE = sys.argv[3] if len(sys.argv) > 3 else "400"
if len(sys.argv) > 4:
    SLUGS = sys.argv[4].split(",")
else:
    SLUGS = [m["slug"] for m in json.load(open(os.path.join(ROOT, "manifest.json"), encoding="utf-8"))]

os.makedirs(OUTDIR, exist_ok=True)
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist", "--enable-webgl", "--no-sandbox", "--disable-dev-shm-usage"]


async def main():
    shot = f"{URL}?shot={','.join(SLUGS)}&size={SIZE}"
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or None
        browser = await p.chromium.launch(executable_path=exe, headless=True, args=ARGS)
        ctx = await browser.new_context(viewport={"width": int(SIZE), "height": int(SIZE)}, device_scale_factor=1)
        page = await ctx.new_page()
        logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text[:300]}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {str(e)[:300]}"))
        t0 = time.time()
        await page.goto(shot, wait_until="domcontentloaded", timeout=60000)
        while time.time() - t0 < 1800:
            try:
                st = await page.evaluate("() => [window.__thumbs ? Object.keys(window.__thumbs).length : 0, !!window.__thumbsDone]")
            except Exception as e:  # page still navigating
                st = ["ERR", str(e)[:60]]
            print(round(time.time() - t0, 1), st, flush=True)
            if st[1]:
                break
            await asyncio.sleep(3)
        thumbs = await page.evaluate("() => window.__thumbs || {}")
        for slug, data in thumbs.items():
            if "," in data:
                open(os.path.join(OUTDIR, slug + ".png"), "wb").write(base64.b64decode(data.split(",", 1)[1]))
        print("saved", len(thumbs), "thumbs to", OUTDIR)
        for line in logs[-15:]:
            print(line)
        await browser.close()


asyncio.run(main())
