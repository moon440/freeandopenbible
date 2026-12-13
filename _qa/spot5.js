const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
// 1) ii1 vs zj-john bodies
const jj=JSON.parse(fs.readFileSync(SRC+'/nh/zj-john.json','utf8'));
const sb=[...new Set([...JSON.stringify(jj).matchAll(/"bodies":\s*(\[[^\]]*\]|"[^"]*")/g)].map(m=>m[1]).join(' ').split(/[\[,\]"]/).map(x=>strip(x)))].join(' ');
const zjWords=norm(strip(JSON.stringify(jj.chapters.map(c=>c.bodies).join(' '))));
const t=fs.readFileSync(SITE+'/nag-hammadi/texts/ii1.html','utf8');
const P=norm(strip(t.replace(/^[\s\S]*?<hr noshade size="1">/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'').replace(/<table[\s\S]*?<\/table>/g,' ')));
const sc=new Map();for(const w of zjWords)sc.set(w,(sc.get(w)||0)+1);
let miss=0,mw=[];for(const w of P){if((sc.get(w)||0)>0)sc.set(w,sc.get(w)-1);else{miss++;if(mw.length<20)mw.push(w);}}
console.log(`ii1 vs zj-john: page=${P.length} src=${zjWords.length} page-only=${miss}`, 'sample:',mw.slice(0,12).join(' '));
// 2) naassenes first 15 greek words vs each xml (strip tags fully)
const na=fs.readFileSync(SITE+'/greek/naassenes.html','utf8');
const NP=norm(strip(na.replace(/^[\s\S]*?<hr noshade size="1">/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'')));
console.log('naassenes first 15 words:',NP.slice(30,45).join(' '));
for(const f of fs.readdirSync(SRC+'/greek').filter(x=>x.endsWith('.xml'))){
  const s=fs.readFileSync(SRC+'/greek/'+f,'utf8');
  if(s.indexOf('\u03B7')>=0 && /να| serp|ὄφε|ναασC?|ophit/i.test(s)){
    const N=norm(strip(s));
    const set=' '+N.join(' ')+' ';
    let hits=0;for(let i=30;i<45;i+=4){if(set.includes(' '+NP.slice(i,i+6).join(' ')+' '))hits++;}
    console.log(' ',f,'wordspan hits',hits);
  }
}
// 3) evidence link text dupes
const ev=fs.readFileSync(SITE+'/nag-hammadi/evidence.html','utf8');
for(const m of ev.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g))
  if(m[1]!==m[2]&&m[2].includes(m[1].replace(/^https?:\/\//,'').slice(0,20))) console.log('dupish link:',m[0].slice(0,160));
// 4) v3 CJK bracket: find in which source
for(const d of [SRC+'/nh',SRC+'/nhlk']) for(const f of fs.readdirSync(d)){
  const s=fs.readFileSync(d+'/'+f,'utf8');
  if(/[\u300C\u300D\u00AB\u00BB]/.test(s)) console.log('CJK/guillemot in SOURCE:',f, (s.match(/.{0,40}[\u300C\u00AB].{0,40}/s)||[])[0]);
}
// 5) ps coptic asterisk in source?
let star=0;for(const f of fs.readdirSync(SRC+'/pscopt')){const s=fs.readFileSync(SRC+'/pscopt/'+f,'utf8');const c=(s.match(/\*/g)||[]).length;star+=c;}
console.log('* chars in pscopt xml sources:',star);
// 6) download.html exact page-count claim + full suspect lines
const dl=fs.readFileSync(SITE+'/download.html','utf8');
const nfiles=(function walk(d){let n=0;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+e.name;if(e.isDirectory())n+=walk(p);else if(e.name.endsWith('.html'))n++;}return n;})(SITE);
console.log('download claims:',(dl.match(/all [\d,]+ pages/)||[])[0],'| actual html files:',nfiles);
console.log('line15:',dl.split(/\r?\n/)[14].slice(0,400));
console.log('line18:',dl.split(/\r?\n/)[17].slice(0,500));
