const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
// 1) ii1 vs ALL strings in zj-john.json
{
  const raw=fs.readFileSync(SRC+'/nh/zj-john.json','utf8');
  const S=norm(strip(raw)); // includes keys but keys are ascii words; spans of greek/english body will match body words
  const set=' '+S.join(' ')+' ';
  const t=fs.readFileSync(SITE+'/nag-hammadi/texts/ii1.html','utf8');
  const P=norm(strip(t));
  let ok=0;const N=P.length;
  for(const i of [Math.floor(N*0.2),Math.floor(N*0.5),Math.floor(N*0.8)]){
    const sp=P.slice(i,i+10).join(' ');
    if(set.includes(' '+sp+' '))ok++;else console.log('ii1 MISS @'+i+': "'+sp+'"');
  }
  console.log('ii1 vs zj-john: 3 spans ok =',ok);
}
// 2) greek pages vs DCLP xml lemma-only
function lemWords(f){
  let s=fs.readFileSync(SRC+'/greek/'+f,'utf8');
  s=s.replace(/<rdg[\s\S]*?<\/rdg>/g,' ').replace(/<note[\s\S]*?<\/note>/g,' ')
     .replace(/<app[\s\S]*?<\/app>/g,m=>m.replace(/^<app[^>]*>/,'').replace(/<\/app>/,'').replace(/<\/?lem[^>]*>/g,' ').replace(/<sigla[^>]*>[\s\S]*?<\/sigla>/g,' '))
     .replace(/<head[\s\S]*?<\/head>/g,' ');
  return norm(strip(s));
}
for(const pg of ['naassenes','ophites','valentinus','peratae','peter','logia']){
  const t=fs.readFileSync(`${SITE}/greek/${pg}.html`,'utf8');
  const P=norm(strip(t));
  // find best xml by overlap of 6-gram at 40%,60%
  let best=null,bs=0;
  for(const f of fs.readdirSync(SRC+'/greek').filter(x=>x.endsWith('.xml'))){
    const set=' '+lemWords(f).join(' ')+' ';
    let s=0;for(const fr of [0.4,0.6,0.8]){const i=Math.floor(P.length*fr);if(set.includes(' '+P.slice(i,i+6).join(' ')+' '))s++;}
    if(s>bs){bs=s;best=f;}
  }
  // apparatus-join detector: greek word glued directly after ] or another word (no space) visible in page
  const glued=[...t.matchAll(/[\u0391-\u03FF\u1F00-\u1FFF.]{4,}\]<\/[^\n]{0,40}/g)].slice(0,2);
  const joiners=[...new Set([...strip(t).matchAll(/[\u03AC-\u03FF\u1F00-\u1FFF]{5,}[\u0391-\u03A9][\u03AC-\u03FF]{4,}/g)].map(m=>m[0]))].slice(0,6);
  console.log(`greek/${pg}: best xml=${best} score=${bs}/3 | glued-suspicious=${JSON.stringify(joiners.slice(0,4))}`);
}
// 3) remaining visual pages: heading/img/nav snapshot
for(const pg of ['bible/john/3.html','apocrypha/index.html','nag-hammadi/index.html','nag-hammadi/texts/bg4.html','nag-hammadi/texts/ii2.html','pistis-sophia/index.html','pistis-sophia/ps005.html','greek/index.html','nag-hammadi/texts/v3.html']){
  const t=fs.readFileSync(`${SITE}/${pg}`,'utf8');
  const imgs=[...t.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m=>m[1]);
  const bad=imgs.filter(u=>!fs.existsSync(require('path').resolve(require('path').dirname(`${SITE}/${pg}`),decodeURIComponent(u.split('#')[0]))));
  const heads=[...t.matchAll(/<b>([^<]{1,60})<\/b>/g)].map(m=>m[1]).filter(x=>!/^\d+$/.test(x));
  const dbl=[...t.matchAll(/(?:\.\s*\.\.)|(?:,\s*,)|(?:\?\s*\?)|(?:\.\s*,)|(?:\s\.\s\.\s)/g)].length;
  console.log(`${pg}: imgs=${imgs.length} bad=${bad.length?('BROKEN:'+bad.join(',')):'0'} double-punct~${dbl}`);
}
// 4) v3 CJK source locate
{
  const t=fs.readFileSync(SITE+'/nag-hammadi/texts/v3.html','utf8');
  const i=t.indexOf('\u300C');
  console.log('v3 CJK ctx:',JSON.stringify(t.slice(i-120,i+120)));
  console.log('v3 title:',(t.match(/<title>([^<]*)/)||[])[1]);
}
