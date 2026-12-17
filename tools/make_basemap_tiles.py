import math,time,json,urllib.request,io
from PIL import Image
UA="gpx-trail-viewer/1.0 (personal hobby map)"
def n2lon(x,z):return x/2**z*360-180
def n2lat(y,z):return math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**z))))
def tx(lon,z):return int((lon+180)/360*2**z)
def ty(lat,z):return int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
bm=json.load(open('viewer/basemap.json'))
for z,(lo0,lo1,la0,la1) in {13:(106.83,107.03,-6.82,-6.53),14:(106.845,107.01,-6.67,-6.545)}.items():
    x0,x1=tx(lo0,z),tx(lo1,z);y0,y1=ty(la1,z),ty(la0,z)
    W=(x1-x0+1)*256;H=(y1-y0+1)*256;im=Image.new('RGB',(W,H),(238,241,236));n=0
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            req=urllib.request.Request(f'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',headers={'User-Agent':UA,'Referer':'https://opentopomap.org/'})
            t=None
            for k in range(3):
                try:t=Image.open(io.BytesIO(urllib.request.urlopen(req,timeout=30).read())).convert('RGB');break
                except Exception as e:print('retry',z,x,y,e);time.sleep(2)
            if t:im.paste(t,((x-x0)*256,(y-y0)*256));n+=1
            time.sleep(0.35)
    fn=f'viewer/base{z}.jpg';im.save(fn,quality=80,optimize=True)
    bm[str(z)]=dict(file=f'base{z}.jpg',w=W,h=H,lon0=n2lon(x0,z),lon1=n2lon(x1+1,z),lat1=n2lat(y0,z),lat0=n2lat(y1+1,z))
    print(z,fn,W,H,n,'tiles',flush=True)
json.dump(bm,open('viewer/basemap.json','w'))
print('done')
