"""Builds the wide, low-resolution basemap layers z10 and z11 (docs/base10.webp, docs/base11.webp)
and registers them in docs/basemap.json. Run once, then run make_dark_and_z12.py to add the dark versions.
Fetches about 85 OpenTopoMap tiles with a polite delay (one-off)."""
import math, time, json, urllib.request, io, os
from PIL import Image
UA = "gpx-trail-viewer/1.0 (personal hobby map)"
D = os.path.join(os.path.dirname(__file__), '..', 'docs') + os.sep
def n2lon(x, z): return x / 2**z * 360 - 180
def n2lat(y, z): return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / 2**z))))
def tx(lon, z): return int((lon + 180) / 360 * 2**z)
def ty(lat, z): return int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**z)
bm = json.load(open(D + 'basemap.json'))
AREAS = {11: (106.40, 107.60, -7.10, -6.05), 10: (105.60, 108.40, -7.80, -5.40)}   # lon0, lon1, lat0, lat1
for z, (lo0, lo1, la0, la1) in AREAS.items():
    x0, x1 = tx(lo0, z), tx(lo1, z); y0, y1 = ty(la1, z), ty(la0, z)
    W = (x1 - x0 + 1) * 256; H = (y1 - y0 + 1) * 256
    im = Image.new('RGB', (W, H), (238, 241, 236)); n = 0
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            req = urllib.request.Request(f'https://a.tile.opentopomap.org/{z}/{x}/{y}.png', headers={'User-Agent': UA, 'Referer': 'https://opentopomap.org/'})
            for k in range(3):
                try:
                    im.paste(Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=30).read())).convert('RGB'), ((x - x0) * 256, (y - y0) * 256)); n += 1; break
                except Exception as e:
                    print('retry', z, x, y, e); time.sleep(2)
            time.sleep(0.4)
    fn = f'base{z}.webp'
    im.save(D + fn, 'WEBP', quality=58, method=6)
    bm[str(z)] = dict(file=fn, w=W, h=H, lon0=n2lon(x0, z), lon1=n2lon(x1 + 1, z), lat1=n2lat(y0, z), lat0=n2lat(y1 + 1, z))
    print(z, fn, W, H, n, 'tiles', os.path.getsize(D + fn) // 1024, 'KB', flush=True)
json.dump(bm, open(D + 'basemap.json', 'w'))
