// Headless smoke test for the viewer. No dependencies: Node 22+ and Chrome or Edge.
//
//   node tools/check.mjs            test the local docs/ folder (serves it on a free port)
//   node tools/check.mjs --live     test https://gufrondti.github.io/gpx-trail-run-sentul/
//   node tools/check.mjs --shots    also save screenshots of each viewport to tools/.check/
//   node tools/check.mjs --quick    skip the "open every route" loop
//   node tools/check.mjs --eval="<js expression>" [--size=WxH] [--hash=route-id]   run JS in the page and print the result
//   node tools/check.mjs --layout   only the layout scan (7 screen sizes x UI states, about 5 min), aggregated findings
//   node tools/check.mjs --full     everything including the layout scan
//
// Prints one line per suite and only the failures. Exit code 1 if anything failed.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const LIVE = 'https://gufrondti.github.io/gpx-trail-run-sentul/';
const args = new Set(process.argv.slice(2));
const failures = [];
const lines = [];
const fail = (suite, msg) => failures.push(`[${suite}] ${msg}`);

/* ---------- static server for docs/ ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'application/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.gpx': 'application/gpx+xml', '.css': 'text/css' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DOCS, p);
      if (!f.startsWith(DOCS) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end('not found'); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

/* ---------- Chrome over the DevTools protocol ---------- */
function findBrowser() {
  const c = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find(p => fs.existsSync(p));
}
async function launch() {
  const exe = findBrowser();
  if (!exe) throw new Error('Chrome or Edge not found');
  const port = 9300 + Math.floor(Math.random() * 500);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gtrs-check-'));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  for (let i = 0; i < 60 && !ws; i++) {
    await new Promise(r => setTimeout(r, 250));
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); ws = l.find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up yet */ }
  }
  if (!ws) throw new Error('browser did not start');
  const sock = new WebSocket(ws);
  await new Promise((res, rej) => { sock.onopen = res; sock.onerror = rej; });
  let id = 0; const pend = new Map(); const handlers = [];
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } else if (m.method) handlers.forEach(h => h(m)); };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method, params })); });
  const close = () => { try { sock.close(); } catch { /* */ } proc.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* */ } };
  return { send, on: h => handlers.push(h), close };
}

/* ---------- helpers ---------- */
async function main() {
  let base, srv = null;
  if (args.has('--live')) base = LIVE; else ({ srv, url: base } = await serve());
  const cdp = await launch();
  const { send } = cdp;
  const errors = []; let suite = 'load';
  cdp.on(m => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(`${suite}: uncaught ${m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text}`);
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !/cloudflareinsights|favicon\.ico/.test(m.params.response.url)) errors.push(`${suite}: HTTP ${m.params.response.status} ${m.params.response.url.replace(base, '')}`);
    if (m.method === 'Network.loadingFailed' && !m.params.canceled && !/cloudflareinsights/.test(m.params.errorText || '')) errors.push(`${suite}: request failed ${m.params.errorText}`);
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });   /* no animations: layout is final when measured */
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('gtrs-tip','1')}catch(e){}" });

  const ev = async (expr, timeout = 120000) => {
    const r = await Promise.race([send('Runtime.evaluate', { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true }), new Promise((_, rej) => setTimeout(() => rej(new Error('evaluate timeout')), timeout))]);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const viewport = async (w, h, mobile) => {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  };
  const open = async (hash = '') => {
    await send('Page.navigate', { url: base + '?cb=' + Math.random().toString(36).slice(2) + hash });
    for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 150)); if (await ev("return !!document.querySelector('#detail h2')")) break; }
    await ev('await new Promise(r=>setTimeout(r,400));return 1');
  };
  const shot = async name => { if (!args.has('--shots')) return; fs.mkdirSync(path.join(ROOT, 'tools', '.check'), { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(ROOT, 'tools', '.check', name + '.png'), Buffer.from(r.data, 'base64')); };
  const report = (name, t0, extra = '') => lines.push(`${failures.some(f => f.startsWith(`[${name}]`)) ? 'FAIL' : 'ok  '} ${name.padEnd(9)} ${((Date.now() - t0) / 1000).toFixed(1)}s ${extra}`);

  /* ---- debug helper: node tools/check.mjs --eval="document.title" --size=412x915 [--hash=tdt-345927] ---- */
  const evArg = process.argv.find(x => x.startsWith('--eval='));
  if (evArg) {
    const [w, h] = (process.argv.find(x => x.startsWith('--size=')) || '--size=1280x800').slice(7).split('x').map(Number);
    await viewport(w, h, w <= 820);
    await open('#' + ((process.argv.find(x => x.startsWith('--hash=')) || '--hash=abahdonny-paniisan').slice(7)));
    console.log(JSON.stringify(await ev('return (' + evArg.slice(7) + ')'), null, 1));
    if (args.has('--shots')) await shot('eval');
    cdp.close(); srv?.close(); process.exit(0);
  }

  /* ---- data on disk / server: every GPX matches its track ---- */
  let t0 = Date.now(); suite = 'data';
  const tracks = await (await fetch(base + 'tracks.json')).json();
  const ids = new Set(tracks.map(t => t.id));
  if (ids.size !== tracks.length) fail('data', 'duplicate track ids');
  let gpxBad = 0;
  await Promise.all(tracks.map(async t => {
    try {
      const r = await fetch(`${base}gpx/${t.id}.gpx`); const b = await r.text();
      const n = (b.match(/<trkpt /g) || []).length;
      if (!r.ok || n !== t.pts.length || !b.trimEnd().endsWith('</gpx>')) { gpxBad++; fail('data', `gpx ${t.id}: status ${r.status}, ${n}/${t.pts.length} points`); }
      const p = t.pts; for (let i = 1; i < p.length; i++) { if (p[i][3] < p[i - 1][3]) { fail('data', `${t.id}: distance goes backwards`); break; } }
      if (Math.abs(p[p.length - 1][3] - t.dist) > Math.max(60, t.dist * 0.01)) fail('data', `${t.id}: dist ${t.dist} vs last point ${p[p.length - 1][3]}`);
    } catch (e) { gpxBad++; fail('data', `gpx ${t.id}: ${e.message}`); }
  }));
  const bm = await (await fetch(base + 'basemap.json')).json();
  for (const [z, b] of Object.entries(bm)) for (const f of [b.file, b.dark]) { const r = await fetch(base + f, { method: 'HEAD' }); if (!r.ok) fail('data', `basemap ${z}: ${f} ${r.status}`); }
  report('data', t0, `${tracks.length} routes, ${Object.keys(bm).length} map layers`);

  /* ---- desktop ---- */
  await viewport(1280, 800, false);
  t0 = Date.now(); suite = 'desktop'; await open('#abahdonny-paniisan');
  const rows = await ev("return document.querySelectorAll('#list .row, #list button').length");
  if (!rows) fail('desktop', 'route list is empty');
  if (await ev("return document.documentElement.scrollWidth>innerWidth")) fail('desktop', 'horizontal overflow');
  if ((await ev("return document.getElementById('count').textContent")).indexOf(String(tracks.length)) < 0) fail('desktop', 'count text does not show total routes');
  await shot('desktop');
  report('desktop', t0, `${rows} list items`);

  /* ---- every route opens ---- */
  const only = args.has('--layout');
  if (!args.has('--quick') && !only) {
    t0 = Date.now(); suite = 'routes';
    const bad = await ev(`
      const T=await (await fetch('tracks.json')).json(),bad=[],pc=document.getElementById('prof');
      for(const t of T){location.hash=t.id;let nz=0;
        for(let k=0;k<12&&nz<20;k++){await new Promise(r=>setTimeout(r,55));const d=pc.getContext('2d').getImageData(0,0,pc.width,pc.height).data;nz=0;for(let i=3;i<d.length;i+=400)if(d[i])nz++}
        const h=document.querySelector('#detail h2')?.textContent,a=document.getElementById('bGpx');
        if(h!==t.name||!a||a.getAttribute('href')!=='gpx/'+t.id+'.gpx'||nz<20)bad.push(t.id+(h!==t.name?' title':'')+(nz<20?' profile':'')+(!a?' nolink':''))}
      return bad`);
    bad.forEach(b => fail('routes', b));
    report('routes', t0, `${tracks.length} opened`);
  }

  /* ---- search, filters, edge cases ---- */
  if (!only) {
  t0 = Date.now(); suite = 'filters';
  const fr = await ev(`
    const $=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    const cnt=()=>+($('count').textContent.match(/^(\\d+) of/)||[])[1];
    const q=async v=>{$('q').value=v;$('q').dispatchEvent(new Event('input',{bubbles:true}));await sleep(120);return cnt()};
    o.all=await q('');o.zero=await q('zzzzqq');o.sym=await q('(.*[ <img src=x onerror=alert(1)> \\\\ % ');o.multi=await q('ui trail 2025 21k');await q('');
    o.xss=!!$('list').querySelector('img');
    const seg=[...$('distSeg').querySelectorAll('button')];o.dist=[];for(const b of seg){b.click();await sleep(100);o.dist.push(cnt())}seg[0].click();await sleep(80);
    const ss=$('startSel');o.start=[];for(const op of [...ss.options]){ss.value=op.value;ss.dispatchEvent(new Event('change',{bubbles:true}));await sleep(80);o.start.push(cnt())}ss.value=ss.options[0].value;ss.dispatchEvent(new Event('change',{bubbles:true}));await sleep(80);
    for(const h of ['__proto__','constructor','nope','%E0%A4%A','']){location.hash=h;await sleep(150)}
    $('home').click();await sleep(400);o.home=location.hash;o.afterHome=cnt();
    return o`);
  if (fr.zero !== 0) fail('filters', `nonsense search matched ${fr.zero} routes`);
  if (fr.sym !== 0) fail('filters', 'symbol search should match nothing');
  if (fr.multi < 1) fail('filters', 'multi-word search "ui trail 2025 21k" found nothing');
  if (fr.xss) fail('filters', 'html from the search box was rendered');
  if (fr.all !== tracks.length) fail('filters', `unfiltered count ${fr.all} != ${tracks.length}`);
  if (fr.dist[0] !== tracks.length || fr.dist.slice(1).some(n => n > tracks.length)) fail('filters', `distance counts look wrong ${fr.dist}`);
  if (fr.home !== '#abahdonny-paniisan' || fr.afterHome !== tracks.length) fail('filters', `title click did not reset (hash ${fr.home}, count ${fr.afterHome})`);
  report('filters', t0, `multi-word ${fr.multi}, bands ${fr.dist.join('/')}`);
  }

  /* ---- speed ---- */
  if (!only) {
  t0 = Date.now(); suite = 'speed'; await open('#tdt-345927');
  const sp = await ev(`
    const raf=()=>new Promise(r=>requestAnimationFrame(r)),cv=document.getElementById('map');cv.setPointerCapture=()=>{};const R=cv.getBoundingClientRect();
    const fps=ts=>{const a=ts.slice(4);return Math.round(1000/(a.reduce((p,c)=>p+c,0)/a.length))};
    const mk=(t,x,y)=>new PointerEvent(t,{pointerId:7,pointerType:'mouse',clientX:R.left+x,clientY:R.top+y,bubbles:true,buttons:1,isPrimary:true});
    const run=async(n,step)=>{const ts=[];let l=performance.now();for(let i=0;i<n;i++){step(i);await raf();cv.getContext('2d').getImageData(0,0,1,1);ts.push(performance.now()-l);l=performance.now()}return fps(ts)};
    cv.dispatchEvent(mk('pointerdown',400,250));await raf();const pan=await run(40,i=>cv.dispatchEvent(mk('pointermove',400-(i+1)*5,250-(i+1)*2)));cv.dispatchEvent(mk('pointerup',200,170));
    const wheel=await run(40,i=>cv.dispatchEvent(new WheelEvent('wheel',{clientX:R.left+400,clientY:R.top+250,deltaY:i<20?-60:60,bubbles:true,cancelable:true})));
    const pc=document.getElementById('prof'),b=pc.getBoundingClientRect();
    const scrub=await run(40,i=>pc.dispatchEvent(new PointerEvent('pointermove',{pointerId:3,pointerType:'mouse',clientX:b.left+30+i*8,clientY:b.top+40,bubbles:true})));
    return {pan,wheel,scrub}`);
  for (const [k, v] of Object.entries(sp)) if (v < 30) fail('speed', `${k} only ${v} fps`);
  report('speed', t0, `pan ${sp.pan} / wheel ${sp.wheel} / scrub ${sp.scrub} fps (headless, software drawing)`);

  }
  /* ---- phone ---- */
  if (!only) for (const [w, h] of [[412, 915], [320, 640]]) {
    const name = `phone${w}`; t0 = Date.now(); suite = name;
    await viewport(w, h, true); await open('#tdt-345927');
    const ph = await ev(`
      const $=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms)),o={},sec=$('profsec');
      o.pill=!!$('openList')&&getComputedStyle($('openList')).display!=='none';
      o.states=[];for(let i=0;i<3;i++){$('grab').click();await sleep(250);const r=sec.getBoundingClientRect();o.states.push(sec.className.replace('prof ','')+':'+Math.round(r.height))}
      while(!sec.classList.contains('half')){$('grab').click();await sleep(200)}
      o.overflowX=document.documentElement.scrollWidth>innerWidth;
      o.clipped=[...sec.querySelectorAll('.stats div,.acts .btn')].filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1).length;
      o.small=[...document.querySelectorAll('button,a.btn,select,input')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&e.offsetParent!==null&&!e.closest('#side:not(.open)')&&e.id!=='attrB'&&e.id!=='grab'&&(r.height<40||r.width<40)}).map(e=>(e.id||e.className)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
      $('layersBtn').click();await sleep(150);o.layers=$('lyr').classList.contains('open');$('layersBtn').click();
      $('openList').click();await sleep(500);o.drawer=$('side').classList.contains('open');$('closeList').click();await sleep(300);
      const tip=$('tip1');localStorage.removeItem('gtrs-tip');
      return o`);
    if (!ph.pill) fail(name, 'search pill missing');
    if (ph.states.length !== 3 || !/peek|half|full/.test(ph.states.join())) fail(name, `sheet states odd: ${ph.states}`);
    if (ph.overflowX) fail(name, 'horizontal overflow');
    if (ph.clipped) fail(name, `${ph.clipped} sheet buttons/stats are cut off`);
    if (ph.small.length) fail(name, `small touch targets: ${ph.small.join(', ')}`);
    if (!ph.layers) fail(name, 'layers popover did not open');
    if (!ph.drawer) fail(name, 'route drawer did not open');
    await ev("const sec=document.getElementById('profsec');while(!sec.classList.contains('half')){document.getElementById('grab').click();await new Promise(r=>setTimeout(r,200))}return 1");
    await shot(name);
    report(name, t0, `sheet ${ph.states.join(' > ')}`);
  }
  await viewport(1280, 800, false);


  /* ---- layout scan: clipped text, things outside the screen, overlapping controls, across sizes and states ---- */
  const SCAN = `
    const out=[],$=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));
    for(let i=0;i<8;i++){await new Promise(r=>requestAnimationFrame(r));await sleep(40)}   /* headless draws frames only on request: let transitions finish */
    const vw=innerWidth,vh=innerHeight,mob=matchMedia('(max-width:820px)').matches;
    const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&cs.opacity!=='0'};
    const scroller=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p);if(/(auto|scroll)/.test(o.overflowX)||/(auto|scroll)/.test(o.overflowY))return p}return null};
    const name=e=>(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'')||e.tagName.toLowerCase();
    const sideClosed=mob&&!$('side').classList.contains('open');
    const els=[...document.body.querySelectorAll('*')].filter(e=>vis(e)&&!(sideClosed&&e.closest('#side'))&&!e.closest('canvas')&&!e.closest('svg')&&!e.closest('[hidden]')&&!e.closest('.tip1')&&!e.closest('.sr')&&!(e.closest('details:not([open])')&&!(e.tagName==='SUMMARY'&&e.parentElement.tagName==='DETAILS')&&e.closest('details:not([open])')!==e));
    for(const e of els){
      const r=e.getBoundingClientRect(),cs=getComputedStyle(e),sc=scroller(e);
      const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
      if(hasText&&/(hidden|clip)/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+1&&cs.textOverflow!=='ellipsis')out.push('text cut off: '+name(e)+' "'+e.textContent.trim().slice(0,30)+'"');
      if(hasText&&cs.whiteSpace==='nowrap'&&!sc&&e.scrollWidth>e.clientWidth+1&&!/(auto|scroll)/.test(cs.overflowX))out.push('nowrap text overflows its box: '+name(e));
      if(!sc&&(r.right>vw+1||r.left<-1)&&!e.closest('#side'))out.push('outside the screen: '+name(e)+' ('+Math.round(r.left)+'..'+Math.round(r.right)+' of '+vw+')');
      if(!sc&&r.bottom>vh+1&&!e.closest('#side')&&!e.closest('.prof')&&!e.closest('.main')&&!e.closest('#detail'))out.push('below the screen: '+name(e));
    }
    const ctl=els.filter(e=>/^(BUTTON|A|SELECT|INPUT|SUMMARY)$/.test(e.tagName)&&e.id!=='attrB'&&!e.closest('.tw'));
    for(let i=0;i<ctl.length;i++)for(let j=i+1;j<ctl.length;j++){
      const a=ctl[i],b=ctl[j];if(a.contains(b)||b.contains(a))continue;
      if(mob&&!!a.closest('#side')!==!!b.closest('#side'))continue;   /* the open drawer covers the map by design */
      if(scroller(a)!==scroller(b)&&(scroller(a)||scroller(b)))continue;
      const A=a.getBoundingClientRect(),B=b.getBoundingClientRect();
      const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);
      if(w>4&&h>4){const top=document.elementFromPoint(Math.max(Math.min(A.right,B.right)-w/2,0),Math.max(Math.min(A.bottom,B.bottom)-h/2,0));if(!top||(!a.contains(top)&&!b.contains(top)))continue}
      if(w>4&&h>4)out.push('controls overlap: '+name(a)+' x '+name(b)+' ('+Math.round(w)+'x'+Math.round(h)+')');
    }
    return [...new Set(out)].slice(0,12)`;
  const STATES = [
    ['default', ''],
    ['legend open', "document.getElementById('legend').open=true;"],
    ['about open', "const s=document.getElementById('side');if(matchMedia('(max-width:820px)').matches)s.classList.add('open');document.getElementById('about').open=true;"],
    ['filters open', "const s=document.getElementById('side');if(matchMedia('(max-width:820px)').matches)s.classList.add('open');document.getElementById('fdet').open=true;"],
    ['help open', "const d=document.getElementById('dlhelp');if(d)d.open=true;"],
    ['splits open', "const sp=document.getElementById('splits');if(sp)sp.open=true;"],
  ];
  const LONG = tracks.slice().sort((a, b) => b.name.length - a.name.length).slice(0, 3).map(t => t.id);
  const VIEWS = [[1280, 800, false], [1024, 768, false], [768, 1024, true], [412, 915, true], [360, 740, true], [320, 640, true], [812, 375, true]];
  t0 = Date.now(); suite = 'layout'; let scans = 0; const layoutAgg = new Map();
  if (only || args.has('--full')) for (const [w, h, m] of VIEWS) {
    await viewport(w, h, m);
    for (const id of ['abahdonny-paniisan', ...LONG]) {
      await open('#' + id);
      for (const sheet of (w <= 820 ? ['peek', 'half', 'full'] : [''])) {
        if (sheet) await ev(`const sec=document.getElementById('profsec');for(let i=0;i<4&&!sec.classList.contains('${sheet}');i++){document.getElementById('grab').click();await new Promise(r=>setTimeout(r,220))}return 1`);
        for (const [sname, prep] of STATES) {
          if (prep) await ev(`${prep}await new Promise(r=>setTimeout(r,250));return 1`);
          const issues = await ev(SCAN); scans++;
          issues.forEach(i => { const k = i.replace(/\(-?\d+\.\.-?\d+ of \d+\)|\(\d+x\d+\)/g, '').trim(); const a = (layoutAgg.get(k) || { n: 0, first: `${w}x${h} ${id} ${sheet ? sheet + ' ' : ''}${sname}` }); a.n++; layoutAgg.set(k, a); });
          if (prep) { await ev("document.getElementById('legend').open=false;document.getElementById('about').open=false;document.getElementById('side').classList.remove('open');const d=document.getElementById('dlhelp');if(d)d.open=false;const sp=document.getElementById('splits');if(sp)sp.open=false;return 1"); }
        }
      }
    }
  }
  for (const [k, a] of layoutAgg) fail('layout', `${k}  [${a.n}x, first at ${a.first}]`);
  await viewport(1280, 800, false);
  report('layout', t0, `${scans} scans, ${VIEWS.length} screen sizes`);


  /* ---- profile labels: every landmark gets a label, nothing is clipped (uses the ?debug hook of the page) ---- */
  if (!only) {
    t0 = Date.now(); suite = 'labels'; let seen = 0;
    for (const [w, h, m] of [[1280, 800, false], [412, 915, true], [320, 640, true]]) {
      await viewport(w, h, m);
      await send('Page.navigate', { url: base + '?debug&cb=' + Math.random().toString(36).slice(2) });
      for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 150)); if (await ev("return !!document.querySelector('#detail h2')")) break; }
      const res = await ev(`
        const T=await (await fetch('tracks.json')).json(),bad=[];let n=0;
        for(const t of T){window.__dbg.prof.length=0;window.__dbg.clip.length=0;location.hash=t.id;await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>setTimeout(r,45));
          for(let k=0;k<6&&!window.__dbg.prof.some(p=>p.id===t.id)&&k<6;k++)await new Promise(r=>setTimeout(r,40));
          n+=window.__dbg.prof.length;
          window.__dbg.prof.filter(p=>!p.ok).forEach(p=>bad.push(t.id+': no room for label "'+p.name+'"'));
          [...new Set(window.__dbg.clip)].forEach(c=>bad.push(t.id+': axis label cut off ('+c+')'));}
        return {bad,n}`);
      seen += res.n; res.bad.slice(0, 12).forEach(b => fail('labels', `${w}px ${b}`));
    }
    await viewport(1280, 800, false);
    report('labels', t0, `${seen} landmark labels checked`);
  }

  /* ---- first-run tip closes by itself (needs a fresh storage) ---- */
  if (!only) {
  t0 = Date.now(); suite = 'tip';
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.removeItem('gtrs-tip')}catch(e){}" });
  await send('Page.navigate', { url: base + '?tip=' + Math.random().toString(36).slice(2) });
  await new Promise(r => setTimeout(r, 2500));
  const tipOn = await ev("return getComputedStyle(document.getElementById('tip1')).display!=='none'");
  await new Promise(r => setTimeout(r, 6000));
  const tipOff = await ev("return getComputedStyle(document.getElementById('tip1')).display==='none'");
  if (!tipOn) fail('tip', 'tip not shown on first visit');
  if (!tipOff) fail('tip', 'tip did not close after 6 s');
  report('tip', t0, 'shown, then closed by itself');
  }

  /* ---- uncaught errors and failed requests from the whole run ---- */
  const uniq = [...new Set(errors)];
  uniq.forEach(e => fail('errors', e));
  lines.push(`${uniq.length ? 'FAIL' : 'ok  '} errors    ${uniq.length} page errors / failed requests`);

  cdp.close(); srv?.close();
}

const T0 = Date.now();
try { await main(); } catch (e) { failures.push(`[run] ${e.message}`); }
console.log(lines.join('\n'));
if (failures.length) { console.log(`\nFAIL ${failures.length}:\n` + failures.slice(0, args.has('--layout') ? 400 : 25).map(f => ' - ' + f).join('\n') + (failures.length > 25 ? `\n ... and ${failures.length - 25} more` : '')); }
else console.log(`\nPASS (${((Date.now() - T0) / 1000).toFixed(0)}s)${args.has('--live') ? ' on the live site' : ''}`);
process.exit(failures.length ? 1 : 0);
