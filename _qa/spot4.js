const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
// 1) zj-john shape
const jj=JSON.parse(fs.readFileSync(SRC+'/nh/zj-john.json','utf8'));
console.log('zj-john chapters:',(jj.chapters||[]).length, 'first keys:', jj.chapters&&Object.keys(jj.chapters[0]), 'body len:', jj.chapters&&String(jj.chapters[0].body).length);
// maybe rich text lives under other keys
console.log('zj-john sample keys sizes:', Object.entries(jj).map(([k,v])=>k+':'+(typeof v==='string'?v.length:Array.isArray(v)?'arr'+v.length:'obj')).join(' '));
// 2) coptic thomas source check for U+FFFD
for(const f of ['probe-thomas-coptic.json']){
  const t=fs.readFileSync(SRC+'/nh/'+f,'utf8');
  console.log(f,'U+FFFD count:',(t.match(/\uFFFD/g)||[]).length);
}
const page=fs.readFileSync(SITE+'/nag-hammadi/coptic/gospel-of-thomas.html','utf8');
console.log('page U+FFFD:',(page.match(/\uFFFD/g)||[]).length);
// context of one FFFD in source vs page
const si=(fs.readFileSync(SRC+'/nh/probe-thomas-coptic.json','utf8')).indexOf('\uFFFD');
if(si>=0)console.log('src ctx:',JSON.stringify(fs.readFileSync(SRC+'/nh/probe-thomas-coptic.json','utf8').slice(si-40,si+40)));
// 3) PS compare redo: take source paragraphs only (<p align=...>)
function psSrc(n){
  let raw=fs.readFileSync(`${SRC}/ps/${n}.htm`,'utf8');
  const ps=[...raw.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>m[1])
    .filter(x=>!/NAME="page_/.test(x)&&!/HREF/.test(x)&&!/CENTER/i.test(x));
  return norm(ps.map(strip).join(' '));
}
function psPage(n){
  let t=fs.readFileSync(`${SITE}/pistis-sophia/${n}.html`,'utf8');
  t=t.replace(/^[\s\S]*?<hr noshade size="1">/,'');
  t=t.replace(/<hr noshade size="1">\s*<p><font size="2"[\s\S]*$/,'');
  return norm(strip(t));
}
for(const n of ['ps042','ps124']){
  const P=psPage(n),S=psSrc(n);
  const sc=new Map();for(const w of S)sc.set(w,(sc.get(w)||0)+1);
  let miss=0,mw=[];for(const w of P){if((sc.get(w)||0)>0)sc.set(w,sc.get(w)-1);else{miss++;if(mw.length<30)mw.push(w);}}
  const pc=new Map();for(const w of P)pc.set(w,(pc.get(w)||0)+1);
  let extra=0,ew=[];for(const w of S){if((pc.get(w)||0)>0)pc.set(w,pc.get(w)-1);else{extra++;if(ew.length<30)ew.push(w);}}
  const a=P.slice(0,7000),b=S.slice(0,7000),m=a.length,nn=b.length;
  const dp=new Uint32Array((m+1)*(nn+1));
  for(let i=1;i<=m;i++)for(let j=1;j<=nn;j++)dp[i*(nn+1)+j]=a[i-1]===b[j-1]?dp[(i-1)*(nn+1)+j-1]+1:Math.max(dp[(i-1)*(nn+1)+j],dp[i*(nn+1)+j-1]);
  console.log(`${n}: page=${m} src=${nn} page-only=${miss} src-only=${extra} order=${(dp[m*(nn+1)+nn]/Math.max(1,Math.min(m,nn))*100).toFixed(1)}%`);
  if(miss)console.log('  page-only:',mw.join(' '));
  if(extra)console.log('  src-only :',ew.join(' '));
}
// 4) naassenes spans
{
  const t=fs.readFileSync(SITE+'/greek/naassenes.html','utf8');
  const P=norm(strip(t.replace(/^[\s\S]*?<hr noshade size="1">/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'')));
  let sw=null;
  for(const f of fs.readdirSync(SRC+'/greek').filter(x=>x.endsWith('.xml'))){
    const s=norm(strip(fs.readFileSync(SRC+'/greek/'+f,'utf8')));
    const set=' '+s.join(' ')+' ';
    let found=0;for(const [i,x] of [[0,P.slice(80,92)],[Math.floor(P.length/2),P.slice(Math.floor(P.length/2),Math.floor(P.length/2)+12)]].map(([i,w])=>[i,w.join(' ')])){ if(set.includes(' '+x+' '))found++; }
    if(found>0)sw=f;
  }
  console.log('naassenes best-matching xml:',sw,'pageWords=',P.length);
}
// 5) double <b><b> and double-punct sweep
let dbl=0,dblFiles=new Set();
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+e.name;
  if(e.isDirectory())walk(p);else if(e.name.endsWith('.html')){const t=fs.readFileSync(p,'utf8');
    if(/<b><b>/.test(t)){dblFiles.add(p.replace(SITE,''));dbl+=(t.match(/<b><b>/g)||[]).length;}}}})(SITE);
console.log('files with <b><b>:',[...dblFiles].slice(0,20).join(', ')||'none');
// 6) stray latin letters inside greek run pages
for(const g of fs.readdirSync(SITE+'/greek')){
  const t=fs.readFileSync(SITE+'/greek/'+g,'utf8');
  const m=t.match(/[\u0370-\u03FF][a-z\u0370-\u03FF]|[a-z][\u0370-\u03FF]{2}/g);
  if(m)console.log('greek/latin mix in',g,':',[...new Set(m)].slice(0,8).join(' | '));
}
