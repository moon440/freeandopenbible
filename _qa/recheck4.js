const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
// 1) logia greek-only spans vs lemma
{
  const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
  const words=norm(strip(t));
  const gk=words.filter(w=>/[\u0370-\u03FF\u1F00-\u1FFF]/.test(w));
  let all='';
  for(const f of ['62838.xml','62839.xml','62840.xml']){
    let s=fs.readFileSync(SRC+'/greek/'+f,'utf8').replace(/<rdg[\s\S]*?<\/rdg>/g,' ').replace(/<note[\s\S]*?<\/note>/g,' ');
    all+=' '+s;
  }
  const S=norm(strip(all));const set=' '+S.join(' ')+' ';
  let ok=0;const fails=[];
  for(const fr of [0.2,0.4,0.6,0.8]){const i=Math.floor(gk.length*fr);const sp=gk.slice(i,i+6).join(' ');
    if(set.includes(' '+sp+' '))ok++;else fails.push('"'+sp+'"');}
  console.log('logia greek-only spans vs lemma:',ok+'/4',fails.join(' ; '));
  // contiguous run check with page's own order: sample exact 6-grams
  let miss6=0,tot=0;
  for(let i=0;i<gk.length-6;i+=250){tot++;if(!set.includes(' '+gk.slice(i,i+6).join(' ')+' '))miss6++;}
  console.log('logia sampled',tot,'greek 6-grams, misses:',miss6);
}
// 2) soter body
{
  const t=fs.readFileSync(SITE+'/greek/soter.html','utf8');
  const P=norm(strip(t));
  const S=norm(strip(fs.readFileSync(SRC+'/greek/oxy5575-mattison.md','utf8')));
  const set=' '+S.join(' ')+' ';let ok=0;const f=[];
  for(const fr of [0.4,0.6,0.8]){const i=Math.floor(P.length*fr);const sp=P.slice(i,i+8).join(' ');if(set.includes(' '+sp+' '))ok++;else f.push('"'+sp+'"');}
  console.log('soter deep spans:',ok+'/3',f.join(' ; '));
}
// 3) peter: test from Mattison section onward
{
  const t=fs.readFileSync(SITE+'/greek/peter.html','utf8');
  const P=norm(strip(t));
  const start=P.indexOf('mattison');
  const S=norm(strip(fs.readFileSync(SRC+'/greek/peter-mattison.md','utf8')));
  const set=' '+S.join(' ')+' ';let ok=0;const f=[];
  const seg=P.slice(start+30);
  for(const fr of [0.1,0.4,0.7,0.95]){const i=Math.floor(seg.length*fr);const sp=seg.slice(i,i+8).join(' ');if(set.includes(' '+sp+' '))ok++;else f.push('"'+sp+'"');}
  console.log('peter Mattison-section spans:',ok+'/4',f.join(' ; '));
}
// 4) ps060 debug
{
  let raw=fs.readFileSync(SRC+'/ps/ps060.htm','utf8');
  const after=raw.replace(/^[\s\S]*?<hr>/,'').replace(/<HR>[\s\S]*$/,'');
  console.log('ps060 src len raw/after:',raw.length,after.length);
  console.log('src contains "twelfth repentance":',/twelfth repentance/i.test(raw));
  const S=norm(strip(after));
  console.log('ps060 S words:',S.length);
  const P=norm(strip(fs.readFileSync(SITE+'/pistis-sophia/ps060.html','utf8')));
  const set=' '+S.join(' ')+' ';let ok=0;const f=[];
  for(const fr of [0.15,0.5,0.85]){const i=80+Math.floor((P.length-80)*fr);const sp=P.slice(i,i+8).join(' ');if(set.includes(' '+sp+' '))ok++;else f.push('@'+i+' "'+sp+'"');}
  console.log('ps060 spans:',ok+'/3',f.join(' ; '));
  // check a failing phrase in raw htm vs page order
  const ph='his overseership';console.log('raw has phrase:',raw.includes('overseership'),'| page has:',fs.readFileSync(SITE+'/pistis-sophia/ps060.html','utf8').includes('overseership'));
}
// 5) iii6 stale refs
let refs=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path_join(d,e.name);
  if(e.isDirectory())w(p);else if(/\.html$/.test(e.name)){const t=fs.readFileSync(p,'utf8');if(/iii6/.test(t))refs.push(p);}}})(SITE);
function path_join(a,b){return a+'/'+b;}
console.log('pages still referencing iii6:',refs.length?refs.slice(0,5):'none');
// 6) vi2 asterisk ctx + source
{
  const t=fs.readFileSync(SITE+'/nag-hammadi/texts/vi2.html','utf8');
  const i=t.indexOf('*fap*');console.log('vi2 *fap* ctx:',JSON.stringify(t.slice(i-100,i+100)));
  const s=fs.readFileSync(SRC+'/nhlk/NHC_VI_2_THUNDER_PERFECT_MIND_FR_LK.md','utf8');
  console.log('source has *fap*:',s.includes('*fap*'));
}
