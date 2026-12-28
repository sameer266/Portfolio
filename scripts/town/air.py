"""Clouds cut out of a photographed sunset. python air.py <pure sky, tonemapped.jpg> <out folder>
sky: kloppenheim_06_puresky, Poly Haven, CC0."""
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS = None; K, OUT = sys.argv[1:3]; sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
# The clear sky behind the clouds is a smooth thing, so it is fitted with a few smooth shapes, throwing out whatever does not
# belong to it; what is left over is cloud. red = darker or brighter than that sky (.5 = the same), green = how solid, blue = green, softened
W, H = 4096, 1024; k = np.asarray(Image.open(K).convert('RGB').crop((0, 0, 8192, 2048)).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255; k = np.log(np.maximum(k, .01) ** 2.2)
el = 90 * (1 - (np.arange(H) + .5) / H)[:, None] * np.ones((1, W)); az = ((np.arange(W) + .5) / W - .611)[None] * 360 * np.ones((H, 1)); az = (az + 180) % 360 - 180
def shapes(e, a):
    d = np.degrees(np.arccos(np.clip(np.sin(np.radians(e)) * np.sin(np.radians(4.9)) + np.cos(np.radians(e)) * np.cos(np.radians(4.9)) * np.cos(np.radians(a)), -1, 1)))
    return np.stack([np.ones_like(e), e / 90, (e / 90) ** 2, (e / 90) ** 3, np.exp(-e / 5), np.exp(-e / 14), np.cos(np.radians(a)), np.cos(np.radians(a)) * e / 90, *[np.exp(-(d / s) ** 2) for s in (7, 15, 30, 60)], np.exp(-e / 9) * np.cos(np.radians(a))], -1)
q = (slice(4, 1000, 6), slice(3, None, 8)); X = shapes(el[q], az[q]).reshape(-1, 13); Y = k[q].reshape(-1, 3); w = np.ones(len(X))
for n in range(30):
    c = np.linalg.solve((X * w[:, None]).T @ X + np.eye(13) * .05, (X * w[:, None]).T @ Y); e = np.abs(Y - X @ c).max(1); s = max(.07, .35 * .85 ** n); w = np.clip(1 - (e / s) ** 2, 0, 1) ** 2
dev = k - (shapes(el, az) @ c).astype(np.float32); light = dev @ np.array([.4, .45, .15]); hue = dev[..., 0] - dev[..., 2]; a = np.maximum(sm(.08, .62, np.maximum(light * 1.1, hue * .8)), sm(.24, .62, -light)); a = gaussian_filter(a, .6) * sm(.5, 3, el)
br = np.clip(.5 + light / 2.4, 0, 1)
Image.fromarray((np.dstack([br, a, gaussian_filter(a, 14, mode='wrap')]) * 255).astype(np.uint8)).save(f'{OUT}/clouds.webp', quality=88, method=6); print('clouds', os.path.getsize(f'{OUT}/clouds.webp') // 1024, 'KB', 'clear sky share', round(float((a < .1).mean()), 2))
