"""Bump the cache-busting version and keep the route counts in sync.

Usage:  python tools/bump.py [--counts] [--gpx] [--dry]
  (default)  new version in docs/index.html (DATA_V and the two preload links) and docs/sw.js
  --counts   also set the route count in README.md and the meta tags of docs/index.html from docs/tracks.json
  --gpx      also regenerate docs/gpx/*.gpx (runs tools/make_gpx.py)
  --dry      print what would change, write nothing
Prints one line.
"""
import datetime, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = lambda *a: os.path.join(ROOT, *a)
args = set(sys.argv[1:])
dry = '--dry' in args

html = open(P('docs', 'index.html'), encoding='utf8').read()
sw = open(P('docs', 'sw.js'), encoding='utf8').read()
m = re.search(r"DATA_V='(\d{8})([a-z]+)'", html)
if not m:
    sys.exit("bump: DATA_V not found in docs/index.html")
old = m.group(0)[8:-1]
day, suffix = m.group(1), m.group(2)
today = datetime.date.today().strftime('%Y%m%d')
if today > day:
    day, new_suffix = today, 'a'
else:   # same day (or clock behind): next letter, a..z then aa, ab ...
    n = 0
    for ch in suffix:
        n = n * 26 + (ord(ch) - 96)
    n += 1
    new_suffix = ''
    while n:
        n, r = divmod(n - 1, 26)
        new_suffix = chr(97 + r) + new_suffix
new = day + new_suffix

count_changes = []
if html.count(old) < 3 or old not in sw:
    sys.exit(f"bump: expected {old} in index.html (3x) and sw.js, found {html.count(old)}x / {old in sw}")
html = html.replace(old, new)
sw = sw.replace(old, new)

if '--counts' in args:
    n = len(json.load(open(P('docs', 'tracks.json'), encoding='utf8')))
    readme = open(P('README.md'), encoding='utf8').read()
    for pat, rep, name in ((r'\d+ GPX tracks', f'{n} GPX tracks', 'README'),):
        readme, k = re.subn(pat, rep, readme)
        count_changes.append(f'{name}:{k}')
    html, k1 = re.subn(r'map of \d+ GPX', f'map of {n} GPX', html)
    html, k2 = re.subn(r'content="\d+ trail run routes', f'content="{n} trail run routes', html)
    count_changes.append(f'meta:{k1 + k2}')
    if not dry:
        open(P('README.md'), 'w', encoding='utf8').write(readme)

if not dry:
    open(P('docs', 'index.html'), 'w', encoding='utf8').write(html)
    open(P('docs', 'sw.js'), 'w', encoding='utf8').write(sw)

gpx = ''
if '--gpx' in args and not dry:
    out = subprocess.run([sys.executable, '-I', P('tools', 'make_gpx.py')], capture_output=True, text=True)
    gpx = ' | gpx: ' + (out.stdout.strip().splitlines() or ['no output'])[-1]
print(f"{'[dry] ' if dry else ''}version {old} -> {new}" + (f" | counts {', '.join(count_changes)}" if count_changes else '') + gpx)
