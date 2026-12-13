const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
function pageBody(f){
  let t=fs.readFileSync(f,'utf8');
  t=t.replace(/<hr noshade size="1">\s*<p><font size="2" face="Times New Roman">King James[\s\S]*$/,''); // footer
  t=t.replace(/<p><font size="2" face="Times New Roman">\[<a[^<]*?(?:&lt;&lt;|&gt;&gt;)[\s\S]*?<\/p>/g,' '); // nav lines
  t=t.replace(/<font size="1" color="#(800000|006600)">\[\s*p\.\s*\d+\s*\]<\/font>/g,' ');                   // page markers
  t=t.replace(/<table[\s\S]*?<\/table>/g,' ');
  return norm(strip(t));
}
function report(label,P,S){
  const sc=new Map(); for(const w of S) sc.set(w,(sc.get(w)||0)+1);
  let miss=0; const mw=[];
  for(const w of P){ if((sc.get(w)||0)>0) sc.set(w,sc.get(w)-1); else {miss++; if(mw.length<25)mw.push(w);} }
  const pc=new Map(); for(const w of P) pc.set(w,(pc.get(w)||0)+1);
  let extra=0; const ew=[];
  for(const w of S){ if((pc.get(w)||0)>0) pc.set(w,pc.get(w)-1); else {extra++; if(ew.length<25)ew.push(w);} }
  const a=P.slice(0,7000), b=S.slice(0,9000); const m=a.length,n=b.length;
  const dp=new Uint32Array((m+1)*(n+1));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)
    dp[i*(n+1)+j]= a[i-1]===b[j-1]? dp[(i-1)*(n+1)+j-1]+1 : Math.max(dp[(i-1)*(n+1)+j],dp[i*(n+1)+j-1]);
  console.log(`${label}\n  page=${m} src=${n} page-only=${miss} src-only=${extra} order-match=${(dp[m*(n+1)+n]/Math.max(1,Math.min(m,n))*100).toFixed(1)}%`);
  if(mw.length)console.log('  page-only:',mw.join(' '));
  if(ew.length)console.log('  src-only :',ew.join(' '));
}
// --- nhlk EN blocks
function enWords(pre){const f=fs.readdirSync(SRC+'/nhlk').find(x=>x.startsWith(pre));if(!f)return null;
  const raw=fs.readFileSync(SRC+'/nhlk/'+f,'utf8');
  const blocks=[...raw.matchAll(/<!-- EN\n([\s\S]*?)-->/g)].map(x=>x[1]).join(' ');
  return [f,norm(blocks)];}
for(const [tf,pre] of [['v2','NHC_V_2'],['vi2','NHC_VI_2'],['vii5','NHC_VII_5'],['ii2','NHC_II_2'],['iii5','NHC_III_5']]){
  const e=enWords(pre); if(!e){console.log(pre,'missing');continue;}
  report(`texts/${tf}.html vs nhlk EN ${e[0]}`,pageBody(`${SITE}/nag-hammadi/texts/${tf}.html`),e[1]);
}
// --- zinner json
function zjWords(file){const j=JSON.parse(fs.readFileSync(SRC+'/nh/'+file,'utf8'));
  return norm((j.chapters||[]).map(c=>(c.title||'')+' '+strip(String(c.body||''))).join(' '));}
for(const [tf,file] of [['ii1','zj-john.json'],['i3','zj-truth.json'],['bg1','zj-mary.json'],['ii3','zj-philip.json']]){
  if(!fs.existsSync(SRC+'/nh/'+file)){console.log(file,'missing');continue;}
  report(`texts/${tf}.html vs ${file}`,pageBody(`${SITE}/nag-hammadi/texts/${tf}.html`),zjWords(file));
}
// --- PS keep margnotes this time
for(const n of ['ps042','ps124']){
  let raw=fs.readFileSync(`${SRC}/ps/${n}.htm`,'utf8');
  raw=raw.replace(/^[\s\S]*?<hr>/,'').replace(/<HR>[\s\S]*$/,'')
         .replace(/<p><A NAME="page_\d+">[\s\S]*?<\/A><\/p>/gi,' ');
  report(`pistis-sophia/${n}.html vs ${n}.htm`,pageBody(`${SITE}/pistis-sophia/${n}.html`),norm(strip(raw)));
}
