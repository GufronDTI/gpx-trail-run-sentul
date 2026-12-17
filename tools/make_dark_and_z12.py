"""Builds docs/base12.webp (low-res first layer) and the pre-darkened base*-dark.webp images.
Run after make_basemap_tiles.py. Needs Pillow and numpy.
The dark images reproduce the CSS filter invert(1) hue-rotate(180deg) saturate(.6) brightness(.72) contrast(.95),
so the browser no longer needs a filtered copy of each image in memory."""
import json, math, os
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(__file__), '..', 'docs') + os.sep
bm = json.load(open(D + 'basemap.json'))
bm = {k: v for k, v in bm.items() if k != '12'}
im13 = Image.open(D + bm['13']['file']).convert('RGB')
im12 = im13.resize((im13.width // 2, im13.height // 2), Image.LANCZOS)
im12.save(D + 'base12.webp', 'WEBP', quality=62, method=6)
b13 = bm['13']
bm['12'] = dict(file='base12.webp', w=im12.width, h=im12.height, lon0=b13['lon0'], lon1=b13['lon1'], lat0=b13['lat0'], lat1=b13['lat1'])

def hue(deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array([[.213+c*.787-s*.213, .715-c*.715-s*.715, .072-c*.072+s*.928],
                     [.213-c*.213+s*.143, .715+c*.285+s*.140, .072-c*.072-s*.283],
                     [.213-c*.213-s*.787, .715-c*.715+s*.715, .072+c*.928+s*.072]], np.float32)
def sat(v):
    return np.array([[.213+.787*v, .715-.715*v, .072-.072*v], [.213-.213*v, .715+.285*v, .072-.072*v], [.213-.213*v, .715-.715*v, .072+.928*v]], np.float32)
H, Sm = hue(180), sat(.6)
def dark(img):
    a = np.asarray(img, dtype=np.float32) / 255.0
    out = np.empty_like(a)
    for r0 in range(0, a.shape[0], 256):
        v = 1 - a[r0:r0+256]
        v = np.clip(v @ H.T, 0, 1); v = np.clip(v @ Sm.T, 0, 1)
        v = np.clip(v * .72, 0, 1); v = np.clip((v - .5) * .95 + .5, 0, 1)
        out[r0:r0+256] = v
    return Image.fromarray((out * 255 + .5).astype(np.uint8))
for z, b in bm.items():
    fn = f'base{z}-dark.webp'
    dark(Image.open(D + b['file']).convert('RGB')).save(D + fn, 'WEBP', quality={'10': 55, '11': 58, '12': 60, '13': 68, '14': 70, '15': 72, '16': 72}[z], method=6)
    b['dark'] = fn
json.dump(bm, open(D + 'basemap.json', 'w'))
print('done')
