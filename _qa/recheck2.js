const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
function ctx(f,needle,rad=140){const t=fs.readFileSync(f,'utf8');const i=typeof needle==='string'?t.indexOf(needle):t.search(needle);if(i<0)return 'NOT FOUND';return JSON.stringify(t.slice(Math.max(0,i-rad),i+rad));}
// A) logia bracket-glued contexts
const lg=SITE+'/greek/logia.html';
console.log('logia ctx1:',ctx(lg,'ευξόμ]εθα'));
console.log('logia ctx2:',ctx(lg,'μισ]εῖτε'));
// check opening brackets exist nearby (legit papyrological in-word restoration has [ ] pairs)
const lgt=fs.readFileSync(lg,'utf8');
console.log('open/close bracket balance:',(lgt.match(/\[/g)||[]).length,(lgt.match(/\]/g)||[]).length);
// B) bg1 tail context
console.log('bg1 tail:',JSON.stringify(fs.readFileSync(SITE+'/nag-hammadi/texts/bg1.html','utf8').slice(-950)));
// C) ii2 asterisk context
console.log('ii2 aster ctx:',ctx(SITE+'/nag-hammadi/texts/ii2.html','*Three things*'));
// source check: does nhlk EN have *Three things*?
const th=fs.readFileSync(SRC+'/nhlk/NHC_II_2_GOSPEL_OF_THOMAS_FR_LK.md','utf8');
console.log('source has *Three things*:',th.includes('*Three things*'),'| *Manly*:',th.includes('*Manly*'));
// D) egerton/soter disclosure of language
console.log('egerton head:',ctx(SITE+'/greek/egerton.html','Mattison',260));
console.log('soter head:',ctx(SITE+'/greek/soter.html','Mattison',260));
// E) evidence item order exact
const ev=strip(fs.readFileSync(SITE+'/nag-hammadi/evidence.html','utf8'));
console.log('evidence items:',[...ev.matchAll(/\b([1-5])\.\s+[A-Z][a-z]+/g)].map(m=>m[0]).slice(0,6));
