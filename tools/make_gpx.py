"""Write one GPX file per track into docs/gpx/ from docs/tracks.json.
Run from the repository root:  python tools/make_gpx.py
The text must stay in sync with gpxOf() in docs/index.html (used for "Copy GPX text")."""
import json,os,re
from xml.sax.saxutils import escape
T=json.load(open('docs/tracks.json',encoding='utf8'))
os.makedirs('docs/gpx',exist_ok=True)
for f in os.listdir('docs/gpx'):
    if f.endswith('.gpx'):os.remove('docs/gpx/'+f)
tot=0
for t in T:
    x=lambda v:escape(str(v),{'"':'&quot;'})
    desc=f"Source: {t['by']} ({t['src']}). Track simplified (4 to 8 m tolerance) by GPX Trail Run Sentul. Distance {round(t['dist'])} m, climb {t['gain']} m. Trail conditions change, check them before you run."
    pts='\n      '.join(f'<trkpt lat="{p[0]:.5f}" lon="{p[1]:.5f}"><ele>{p[2]}</ele></trkpt>' for p in t['pts'])
    out=f'''<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GPX Trail Run Sentul" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>{x(t['name'])}</name><desc>{x(desc)}</desc><link href="{x(t['src'])}"><text>{x(t['by'])}</text></link></metadata>
  <trk>
    <name>{x(t['name'])}</name>
    <desc>{x(desc)}</desc>
    <trkseg>
      {pts}
    </trkseg>
  </trk>
</gpx>
'''
    open(f"docs/gpx/{t['id']}.gpx",'w',encoding='utf8',newline='\n').write(out);tot+=len(out)
print(len(T),'files',tot//1024,'KB')
