const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
function pageWords(f){ // content between heading hr and footer
  const t=fs.readFileSync(f,'utf8');
  const parts=t.split(/<hr[^>]*>/);
  // heuristic: take all parts, drop first two (nav+title) and last (footer)
  return norm(parts.slice(2,-1).filter(p=>!/<font size="2" face="Times New Roman">\[/.test(p) && !/Previous/.test(p.split('<')[0]).test?false:true).join(' '));
}
function report(label,P,S){
  const sc=new Map(); for(const w of S) sc.set(w,(sc.get(w)||0)+1);
  let miss=0; const missW=[];
  for(const w of P){ if((sc.get(w)||0)>0) sc.set(w,sc.get(w)-1); else {miss++; if(missW.length<15)missW.push(w);} }
  const pc=new Map(); for(const w of P) pc.set(w,(pc.get(w)||0)+1);
  let extra=0; const exW=[];
  for(const w of S){ if((pc.get(w)||0)>0) pc.set(w,pc.get(w)-1); else {extra++; if(exW.length<15)exW.push(w);} }
  // LCS ratio (order check) on capped length
  const a=P.slice(0,6000), b=S.slice(0,8000);
  let m=a.length,n=b.length; const dp=new Uint32Array((m+1)*(n+1));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)
    dp[i*(n+1)+j]= a[i-1]===b[j-1]? dp[(i-1)*(n+1)+j-1]+1 : Math.max(dp[(i-1)*(n+1)+j],dp[i*(n+1)+j-1]);
  const lcs=dp[m*(n+1)+n];
  console.log(`${label}\n  pageWords=${P.length} srcWords=${S.length} page-only=${miss} src-only=${extra} LCS=${lcs} (order-preserving match ${(lcs/Math.min(m,n)*100).toFixed(1)}%)`);
  if(miss)console.log('  page-only sample:',missW.join(' '));
  if(extra)console.log('  src-only sample:',exW.join(' '));
}
// NH texts vs nhlk EN
const nhlk=fs.readdirSync(SRC+'/nhlk');
function enWords(prefix){
  const f=nhlk.find(x=>x.startsWith(prefix)); if(!f){console.log('no nhlk file '+prefix);return null;}
  const raw=fs.readFileSync(SRC+'/nhlk/'+f,'utf8');
  const blocks=[...raw.matchAll(/<!-- EN\n([\s\S]*?)-->/g)].map(x=>x[1]).join(' ');
  return [f,norm(blocks)];
}
for(const [tf,pre] of [['ii1','NHC_II_1'],['v2','NHC_V_2'],['i3','NHC_I_3'],['vi2','NHC_VI_2'],['vii5','NHC_VII_5']]){
  const e=enWords(pre); if(!e) continue;
  const t=fs.readFileSync(`${SITE}/nag-hammadi/texts/${tf}.html`,'utf8');
  const parts=t.split(/<hr[^>]*>/);
  const P=norm(parts.slice(3).join(' ').replace(/<font size="2"[\s\S]*$/,''));
  report(`texts/${tf}.html vs ${e[0]}`,P,e[1]);
}
// PS pages full compare
for(const n of ['ps042','ps124']){
  let raw=fs.readFileSync(`${SRC}/ps/${n}.htm`,'utf8')
    .replace(/<span class="rmargnote">[\s\S]*?<\/span>/gi,' ')
    .replace(/<span class="margnote">[\s\S]*?<\/span>/gi,' ');
  const S=norm(strip(raw));
  const t=fs.readFileSync(`${SITE}/pistis-sophia/${n}.html`,'utf8');
  const body=t.replace(/^[\s\S]*?<hr noshade size="1">/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'')
    .replace(/<p><font size="2" face="Times New Roman">\[[\s\S]*?<\/font><\/p>/g,' ') // chapter nav lines
    .replace(/<font size="1" color="#006600">\[p\.\s*\d+\]<\/font>/g,' ');            // page markers
  report(`pistis-sophia/${n}.html vs ps.htm (margnotes removed from source)`,norm(strip(body)),S);
}
