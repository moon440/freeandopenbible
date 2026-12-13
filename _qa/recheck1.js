const fs=require('fs'),path=require('path');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
console.log('== item1 logia ==');
{
  const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
  const runs=(t.match(/[\u0370-\u03FF\u1F00-\u1FFF]{3,}\][\u0370-\u03FF\u1F00-\u1FFF]{3,}/g)||[]);
  const glued=(t.match(/[\u03C1\u03C9\u03CE\u03BF\u03C5\u03BD]\s*\n?\s*[\u0391-\u03A9\u1F08][\u03B1-\u03C9]{4,}\1{0}/g)||[]); // crude
  const joiners=[...new Set(strip(t).match(/[α-ωΑ-Ω]{4,}(?:οὐ|καὶ|τὸν|toi)/g)||[])];
  const latin=[...new Set((strip(t).match(/[\u0370-\u03FF][a-zA-Z][\u0370-\u03FF]|[\u0370-\u03FF]{2}[a-zA-Z][\u0370-\u03FF]{2}/g)||[]).filter(x=>/[oxaqivXO]/.test(x)))];
  const q=(strip(t).match(/[ᾰ-῿]\?/g)||[]).length;
  const greekRuns=(t.match(/[\u0370-\u03FF\u1F00-\u1FFF]{2,}/g)||[]).length;
  console.log('bracket-glued:',runs.slice(0,5),'| greekRuns:',greekRuns,'| latin-inside-greek:',latin.slice(0,6),'| qmark-in-greek:',q);
}
console.log('== item2/3/4/5 greek pages ==');
for(const pg of ['egerton','soter','peter']){
  const t=fs.readFileSync(SITE+'/greek/'+pg+'.html','utf8');
  const v=strip(t);
  console.log(pg,'len',v.length,'| NoFreeEnglish:',/No free English version/.test(t),'| TimesSupple:',/Times Supple/.test(t),'| bibdump:',/P\.Lond\. Christ\. 1|ed\. princ\./.test(t),'| greekChars:',(v.match(/[\u0370-\u03FF\u1F00-\u1FFF]/g)||[]).length);
}
const eg=fs.readFileSync(SITE+'/greek/egerton.html','utf8');
for(const f of ['1 verso','verso','recto','Fragment']){ const c=(eg.toLowerCase().match(new RegExp(f.toLowerCase(),'g'))||[]).length; if(f!=='verso'&&f!=='recto')console.log('egerton mentions "'+f+'":',c); }
console.log('egerton headings:',[...eg.matchAll(/<b>([^<]{5,80})<\/b>/g)].map(m=>m[1]).slice(0,12));
const so=fs.readFileSync(SITE+'/greek/soter.html','utf8');
console.log('soter headings:',[...so.matchAll(/<b>([^<]{5,80})<\/b>/g)].map(m=>m[1]).slice(0,12));
const pe=fs.readFileSync(SITE+'/greek/peter.html','utf8');
console.log('peter has Mattison? /Mattison/i:',/Mattison/i.test(pe),'| fragment headings:',[...pe.matchAll(/<b>([^<]*(?:Fragment|Achmim|Mattison)[^<]*)<\/b>/gi)].map(m=>m[1]).slice(0,8));
const gi=fs.readFileSync(SITE+'/greek/index.html','utf8');
console.log('greek index text:',strip(gi).replace(/\s+/g,' ').slice(400,900));
console.log('== item6 coptic thomas FFFD ==');
const th=fs.readFileSync(SITE+'/nag-hammadi/coptic/gospel-of-thomas.html','utf8');
console.log('U+FFFD:',(th.match(/\uFFFD/g)||[]).length,'| "[.]" count:',(th.match(/\[\.\]/g)||[]).length);
console.log('== item7 evidence ==');
const ev=fs.readFileSync(SITE+'/nag-hammadi/evidence.html','utf8');
console.log('ftn leak:',/\]\(#_ftnref/.test(ev),'| ".... cit":',ev.includes('.... cit'),'| op.cit:',/op\. cit/.test(ev));
const evv=strip(ev);
const items=[...evv.matchAll(/\b([1-5])\. The /g)].map(m=>m[1]);
console.log('item order:',items.join(','));
const repIdx=evv.search(/reputation|testimony/i); const item5Idx=evv.indexOf('5. Torn');
console.log('reputation para after item5?',repIdx>item5Idx&&item5Idx>0,'| quotes sample:',JSON.stringify((evv.match(/ends:[^“]*“[^”]{0,80}/)||[])[0]||''));
console.log('== item8 md leaks ==');
for(const tf of ['vi2','vii5','ix3','vii4']){
  const t=fs.readFileSync(SITE+`/nag-hammadi/texts/${tf}.html`,'utf8');
  console.log(tf,'](',/\]\(https/.test(t),'[[',t.includes('[['),'| _ftn',/_ftn/.test(t));
}
console.log('== item9 bg1 ==');
const bg1=fs.readFileSync(SITE+'/nag-hammadi/texts/bg1.html','utf8');
for(const im of ['41553153.jpg','41553147.jpg']) console.log(im,'exists:',fs.existsSync(SITE+'/nag-hammadi/coptic/images/'+im));
const tail=bg1.slice(-1400);
console.log('tail nav titles present:',/The Gospel<\/b>|Mary and Jesus<\/b>|Overcoming the Powers<\/b>|The Conflict<\/b>/.test(tail));
console.log('== item10 i3/ii2 ==');
for(const tf of ['i3','ii2']){const t=fs.readFileSync(SITE+`/nag-hammadi/texts/${tf}.html`,'utf8');
  console.log(tf,'op.cit:',/op\. cit/.test(t),'| single-asterisk words:',(strip(t).match(/\*[A-Za-zⲀ-⳿][^*<]{1,20}\*/g)||[]).slice(0,4));}
console.log('== item11 v3 ==');
{const t=fs.readFileSync(SITE+'/nag-hammadi/texts/v3.html','utf8');console.log('CJK:',/[\u300C\u300D]/.test(t));}
console.log('== item12 count ==');
const dl=fs.readFileSync(SITE+'/download.html','utf8');
console.log('claims:',(dl.match(/all [\d,]+ pages/)||[])[0],'| actual html:',(function w(d){let n=0;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())n+=w(p);else if(e.name.endsWith('.html'))n++;}return n;})(SITE));
console.log('== item13 <b><b> ==');
let dbl=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else if(e.name.endsWith('.html')&&fs.readFileSync(p,'utf8').includes('<b><b>'))dbl.push(p);}})(SITE);
console.log('files with <b><b>:',dbl.length,dbl.slice(0,5));
console.log('== item13 images dir ==');
console.log('coptic images count:',fs.readdirSync(SITE+'/nag-hammadi/coptic/images').length);
