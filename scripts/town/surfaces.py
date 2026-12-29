"""The detailed surfaces for computers. Run: python surfaces.py <folder with 2k jpgs from Poly Haven> <light set, public/town/t> <out>
Keeps the overall colour of the light set, so both look the same."""
import sys, os
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
SRC, OLD, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
M = dict(oldbrick="castle_brick_02_red", brick="large_red_bricks", tile="clay_roof_tiles_03", planks="weathered_brown_planks", wood="fine_grained_wood", stone="large_sandstone_blocks", rock="rock_pitted_mossy", grass="leafy_grass", hill="aerial_grass_rock", plaster="clay_plaster")
def one(a):
    name, src = a; big = 2048 if name not in ("grass", "hill", "rock") else 1024
    for f, s in (("Diffuse", "d"), ("nor_gl", "n"), ("Rough", "r")):
        im = Image.open(f"{SRC}/{src}_{f}.jpg").convert("RGB"); z = big if s != "r" else big // 2; im = im.resize((z, z), Image.LANCZOS)
        old = np.asarray(Image.open(f"{OLD}/{name}_{s}.webp").convert("RGB"), float); new = np.asarray(im, float); d = np.abs(old.mean((0, 1)) - new.mean((0, 1))).max()
        same = np.corrcoef(np.asarray(im.resize((64, 64), Image.BOX), float).ravel(), np.asarray(Image.open(f"{OLD}/{name}_{s}.webp").convert("RGB").resize((64, 64), Image.BOX), float).ravel())[0, 1]
        print(name, s, z, "colour differs by %.1f" % d, "same picture %.3f" % same); im.save(f"{OUT}/{name}_{s}.webp", quality=88 if s == "n" else 84, method=4)
with ThreadPoolExecutor(4) as p: list(p.map(one, M.items()))
