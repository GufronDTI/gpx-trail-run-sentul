import json,math
R=6371000.0
def hav(a,b):
    la1,la2=math.radians(a[0]),math.radians(b[0]);dl=math.radians(b[1]-a[1]);dp=la2-la1
    h=math.sin(dp/2)**2+math.cos(la1)*math.cos(la2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(h))
def smooth(v,w):
    n=len(v);out=[];s=0
    pre=[0]
    for x in v:pre.append(pre[-1]+x)
    for i in range(n):
        a=max(0,i-w);b=min(n,i+w+1);out.append((pre[b]-pre[a])/(b-a))
    return out
def gl(e,thr=3.0):
    g=l=0;ref=e[0]
    for x in e[1:]:
        if x-ref>=thr:g+=x-ref;ref=x
        elif ref-x>=thr:l+=ref-x;ref=x
    return g,l
def dp(pts,tol):
    lat0=pts[0][0];k=math.cos(math.radians(lat0))*R*math.pi/180;kk=R*math.pi/180
    P=[(p[1]*k,p[0]*kk) for p in pts]
    keep=[False]*len(pts);keep[0]=keep[-1]=True;st=[(0,len(pts)-1)]
    while st:
        a,b=st.pop()
        if b<=a+1:continue
        ax,ay=P[a];bx,by=P[b];dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy);md=-1;mi=-1
        for i in range(a+1,b):
            d=abs((P[i][0]-ax)*dy-(P[i][1]-ay)*dx)/L if L else math.hypot(P[i][0]-ax,P[i][1]-ay)
            if d>md:md,mi=d,i
        if md>tol:keep[mi]=True;st+=[(a,mi),(mi,b)]
    return [pts[i] for i in range(len(pts)) if keep[i]]
def mk(raw,tid,name,group,series,by,src,tol=4.0,off=None):
    raw=[tuple(p) for p in raw]
    # drop consecutive duplicates
    cl=[raw[0]]
    for p in raw[1:]:
        if abs(p[0]-cl[-1][0])>1e-7 or abs(p[1]-cl[-1][1])>1e-7:cl.append(p)
    raw=cl
    e=smooth([p[2] for p in raw],4);cum=[0.0]
    for i in range(1,len(raw)):cum.append(cum[-1]+hav(raw[i-1],raw[i]))
    P=[[p[0],p[1],ee,c] for p,ee,c in zip(raw,e,cum)]
    g,l=gl(e);s=dp(P,tol)
    t=dict(id=tid,name=name,group=group,series=series,dist=round(cum[-1]),gain=round(g),loss=round(l),min=round(min(e)),max=round(max(e)),n=len(raw),
        pts=[[round(p[0],5),round(p[1],5),round(p[2]),round(p[3])] for p in s],src=src,by=by)
    if off:
        d,gn,ls=off;f=d/t['dist']
        for p in t['pts']:p[3]=round(p[3]*f)
        t['dist']=round(d);t['gain']=round(gn);t['loss']=round(ls);t['official']=True
    la=[p[0] for p in t['pts']]
    if min(la)<-6.70:t['far']=True
    return t
J=lambda f:json.load(open(f))
tdm=J('raw/tdt_meta.json')
def itra(tid,name,group,series,tol=5.0):
    m=tdm[str(tid)]
    return mk(J(f'raw/tdt{tid}.json'),f'tdt-{tid}',name,group,series,'TraceDeTrail (ITRA)',f'https://tracedetrail.fr/en/trace/{tid}',tol,(float(m['dist'])*1000,float(m['dp']),float(m['dn'])))
T=json.load(open('C:/Users/Bvarta-Tech/Peta-GPX-Abah-Donny/docs/tracks.json',encoding='utf8'))
# retrofit series on existing
for t in T:
    i=t['id']
    t['series']={'abah':'Abah Donny (Sentul Ultra)','sentul':'Segmen jalur Sentul Ultra'}.get(t['group'])
    if i.startswith('ui'):t['series']='UI Trail Race 2025'
    elif i=='digitrail-14k':t['series']='DigiTrail Camp 2026'
    elif t['group']=='komunitas':t['series']=t['by']
    t.pop('far',None)
N=[]
SU='https://www.sentulultratrailrunningacademy.com/'
for key,nm in [('su_10k','Latihan 10K (+1.100 m)'),('su_15k-1600','Latihan 15K (+1.600 m)'),('su_20k-2000','Latihan 20K (+2.000 m)'),('su_25k-2600','Latihan 25K (+2.600 m)'),('su_30k-3000','Latihan 30K (+3.000 m)'),('su_35k-3500','Latihan 35K (+3.500 m)')]:
    N.append(mk(J(f'raw/{key}.json'),key.replace('_','-'),nm,'sentul','Rute latihan Sentul Ultra','Sentul Ultra',SU+'gpxtraining.php'))
N.append(mk(J('raw/su_SPU100_SN.json'),'spu100','SPU100 (course lengkap)','event','Sentul Pandemic Ultra (SPU)','Sentul Ultra',SU+'mapspu.php'))
N.append(mk(J('raw/su_SPU70_SN.json'),'spu70','SPU70 (course lengkap)','event','Sentul Pandemic Ultra (SPU)','Sentul Ultra',SU+'mapspu.php'))
SEG={1:'Paniisan, Cisadon, Rawa Gede (CP1)',2:'Cisadon, Paseban (CP2)',3:'Curug Kencana, Cisadon (CP3-4)',4:'Curug Kencana, Pasir Limo, Paniisan (CP5)',5:'Pancar, Paniisan (CP6)',6:'Pondok Pemburu, Hamerang, Paniisan (CP7)',7:'Curug Cibingbin, Paniisan (CP8)'}
for k in range(1,8):
    N.append(mk(J(f'raw/su_spu_segment{k}.json'),f'spu-seg{k}',f'SPU segmen {k}: {SEG[k]}','event','Sentul Pandemic Ultra (SPU)','Sentul Ultra',SU+'mapspu.php'))
for tid,nm,ser in [(321422,'SGP100 2025 · 30K','SGP100 2025'),(321421,'SGP100 2025 · 50K','SGP100 2025'),(321420,'SGP100 2025 · 120K','SGP100 2025'),(345929,'SGP100 2026 · 30K','SGP100 2026'),(345928,'SGP100 2026 · 50K','SGP100 2026'),(345927,'SGP100 2026 · 100K','SGP100 2026'),
    (265160,'UI Trail Race 2024 · 5K','UI Trail Race 2024'),(265161,'UI Trail Race 2024 · 10K','UI Trail Race 2024'),(265163,'UI Trail Race 2024 · 20K','UI Trail Race 2024'),(265164,'UI Trail Race 2024 · 40K','UI Trail Race 2024'),(265166,'UI Trail Race 2024 · 80K','UI Trail Race 2024'),
    (314324,'Lintas Sentul 2026 · 10K (Satya)','Lintas Sentul 2026'),(314325,'Lintas Sentul 2026 · 21K (Adhi)','Lintas Sentul 2026'),(314326,'Lintas Sentul 2026 · 36K (Wicaksana)','Lintas Sentul 2026'),
    (283798,'Midnite Trail Run 2025 · MTR15','Midnite Trail Run 2025'),(283797,'Midnite Trail Run 2025 · MTR25','Midnite Trail Run 2025')]:
    N.append(itra(tid,nm,'event',ser))
N.append(mk(J('raw/gp25.json'),'gp100-25k','GP100 2025 · 25K (Gede Pangrango, di luar Sentul)','event','GP100 2025 (Gede Pangrango)','F-One Sport','https://fonesport.id/GP100-2025/course-map',tol=5.0))
gm=J('raw/gaia_meta.json')
for k,nm in [('25f16d9d','Rawa Gede: Garuda Farm – Cisadon – Situ Rawa Gede (PP)'),('6468fb41','Garuda Farm – Cisadon – Rawdee'),('71ab0eea','Cisadon – Rawa Gede'),('7ebff708','Bogor Trail Run 41K (Cisadon – Rawa Gede)')]:
    m=gm[k];N.append(mk(J(f'raw/gaia_{k}.json'),f'gaia-{k}',nm,'komunitas','Gaia GPS','Gaia GPS',f"https://www.gaiagps.com/datasummary/track/{m['id']}/",tol=6.0,off=None))
    # official distance from Gaia property
    N[-1]['_gd']=m['dist']
for t in N:
    if '_gd' in t:
        d=t.pop('_gd');f=d/t['dist']
        for p in t['pts']:p[3]=round(p[3]*f)
        t['dist']=round(d);t['official']=True
N.append(mk(J('raw/agus_5of7.json'),'threads-5of7-summits','5 of 7 Summits Sentul 28K (Garuda Farm)','komunitas','Threads @agus_tom','Threads @agus_tom (Google Drive)','https://drive.google.com/drive/folders/1JKINYxr-ILMPVaOsTDb9qNr7piZPy_BS',tol=5.0))
N.append(mk(J('raw/agus_kencana.json'),'threads-gn-kencana','Gn. Kencana via Kandang Sapi Prabowo','komunitas','Threads @agus_tom','Threads @agus_tom (Google Drive)','https://drive.google.com/drive/folders/1NMm93fKBST8xtEA1gqD2FvEAFAj7JQBh',tol=5.0))
ids=set()
for t in T+N:
    assert t['id'] not in ids,t['id'];ids.add(t['id'])
ALL=T+N
for t in N:print(t['id'].ljust(22),t['group'].ljust9 if False else t['group'].ljust(9),str(t['dist']).rjust(7),'+',t['gain'],'min',t['min'],'max',t['max'],'pts',len(t['pts']),'far' if t.get('far') else '')
json.dump(ALL,open('tracks_all.json','w',encoding='utf8'),separators=(',',':'),ensure_ascii=False)
import os;print(len(ALL),'tracks',os.path.getsize('tracks_all.json'))
