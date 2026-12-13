const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
// A) logia letter-stream containment
{
  const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
  const gk=(t.match(/[\u0370-\u03FF\u1F00-\u1FFF]+/g)||[]).join('');
  let all='';
  for(const f of ['62838.xml','62839.xml','62840.xml']){
    let s=fs.readFileSync(SRC+'/greek/'+f,'utf8').replace(/<rdg[\s\S]*?<\/rdg>/g,' ').replace(/<note[\s\S]*?<\/note>/g,' ');
    all+=' '+s;
  }
  const letters=all.replace(/<[^>]+>/g,'').replace(/[^\u0370-\u03FF\u1F00-\u1FFF]/g,'').toLowerCase();
  const P=gk.toLowerCase();
  // sliding: how many 40-char page windows are absent from lemma stream?
  let miss=0,tot=0;
  for(let i=0;i+40<=P.length;i+=20){tot++;if(!letters.includes(P.slice(i,i+40)))miss++;}
  console.log(`logia letter-stream: page greek letters=${P.length} windows=${tot} absent=${miss}`);
  if(miss){for(let i=0,n=0;i+40<=P.length&&n<4;i+=20){if(!letters.includes(P.slice(i,i+40))){console.log('  absent window:',P.slice(i,i+40));n++;}}}
}
// B) ps060 full-raw containment
{
  const raw=fs.readFileSync(SRC+'/ps/ps060.htm','utf8');
  const S=strip(raw).toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/);
  const set=' '+S.join(' ')+' ';
  const P=strip(fs.readFileSync(SITE+'/pistis-sophia/ps060.html','utf8')).toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/);
  let ok=0,f=[];
  for(const fr of [0.2,0.5,0.8]){const i=Math.floor(P.length*fr);const sp=P.slice(i,i+8).join(' ');if(set.includes(' '+sp+' '))ok++;else f.push('"'+sp+'"');}
  console.log('ps060 vs FULL raw htm:',ok+'/3',f.join(' ; '));
  console.log('ps060 raw htm title:',(raw.match(/<TITLE>([^<]*)/i)||[])[1]);
}
// C) egerton/soter completeness: word counts page vs source
for(const [pg,src] of [['egerton','egerton-mattison.md'],['soter','oxy5575-mattison.md'],['peter','peter-mattison.md']]){
  const S=strip(fs.readFileSync(SRC+'/greek/'+src,'utf8')).toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/);
  const P=strip(fs.readFileSync(SITE+'/greek/'+pg+'.html','utf8')).toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/);
  const set=new Set(S);let inSrc=0;for(const w of P)if(set.has(w))inSrc++;
  // count source body words present in page (last-40% body focus)
  console.log(`${pg}: page=${P.length}w src=${S.length}w`);
}
// D) site-wide counts: mismatched <p><font></p> artifacts + literal asterisk pages
let bad=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+e.name;
  if(e.isDirectory())w(p);else if(e.name.endsWith('.html')){const t=fs.readFileSync(p,'utf8');
  const c=(t.match(/<p><font[^>]*><\/p>/g)||[]).length+(t.match(/<p><\/font><\/p>/g)||[]).length;if(c)bad.push(p.replace(SITE+'/','')+':'+c);}}})(SITE);
console.log('mismatched-paragraph files:',bad.length?bad:'none');
