const fs=require('fs'),path=require('path');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
const norm=s=>s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);
const page=f=>{const t=fs.readFileSync(f,'utf8');return t;};
function spansOK(label,pageFile,srcText,skip=60,fr=[0.15,0.5,0.85],n=10){
  const P=norm(strip(page(pageFile).replace(/^[\s\S]*?<hr noshade size="1">/,'')));
  const S=norm(strip(srcText));const set=' '+S.join(' ')+' ';
  let ok=0,fails=[];
  for(const f of fr){const i=skip+Math.floor((P.length-skip)*f);const sp=P.slice(i,i+n).join(' ');
    if(set.includes(' '+sp+' '))ok++;else fails.push('@'+i+' "'+sp+'"');}
  console.log(`${label}: ${ok}/${fr.length} spans verbatim in source`+(fails.length?' | MISS: '+fails.join(' ; '):''));
}
// 1) logia vs DCLP lemma-only (strip rdg/note, keep lem)
{
  let all='';
  for(const f of ['62838.xml','62839.xml','62840.xml']){
    let s=fs.readFileSync(SRC+'/greek/'+f,'utf8');
    s=s.replace(/<rdg[\s\S]*?<\/rdg>/g,' ').replace(/<note[\s\S]*?<\/note>/g,' ').replace(/<app[^>]*>/g,' ').replace(/<\/app>/g,' ');
    all+=' '+s;
  }
  spansOK('greek/logia.html vs 62838-40.xml (lemma-only)',SITE+'/greek/logia.html',all,140);
  console.log('  xml has προσ line-bracket:', /προσ\]/.test(fs.readFileSync(SRC+'/greek/62840.xml','utf8')) || /προσ[\s\S]{0,40}]/.test(fs.readFileSync(SRC+'/greek/62840.xml','utf8')));
}
// 2-4) greek mattison pages
spansOK('greek/egerton.html vs egerton-mattison.md',SITE+'/greek/egerton.html',fs.readFileSync(SRC+'/greek/egerton-mattison.md','utf8'),80);
spansOK('greek/soter.html vs oxy5575-mattison.md',SITE+'/greek/soter.html',fs.readFileSync(SRC+'/greek/oxy5575-mattison.md','utf8'),80);
{
  const pm=fs.readFileSync(SRC+'/greek/peter-mattison.md','utf8');
  spansOK('greek/peter.html vs peter-mattison.md (appended part)',SITE+'/greek/peter.html',pm,400);
}
// 5) bg4 Act of Peter — find matching source
{
  const cand=['bg-act-peter.txt','dialogue-of-the-savior.html'];
  const t=fs.readFileSync(SITE+'/nag-hammadi/texts/bg4.html','utf8');
  const P=norm(strip(t));
  let done=false;
  for(const f of fs.readdirSync(SRC+'/nh')){
    const s=norm(strip(fs.readFileSync(SRC+'/nh/'+f,'utf8')));const set=' '+s.join(' ')+' ';
    let h=0;for(const fr of [0.2,0.5,0.8]){const i=Math.floor(P.length*fr);if(set.includes(' '+P.slice(i,i+8).join(' ')+' '))h++;}
    if(h>=2){console.log(`texts/bg4.html: ${h}/3 spans found in _src/nh/${f}`);done=true;break;}
  }
  if(!done)console.log('bg4: NO source file matched — investigate');
}
// 6) i1 Prayer of Paul vs nhlk EN
{
  const raw=fs.readFileSync(SRC+'/nhlk/NHC_I_1_PRAYER_OF_PAUL_FR_LK.md','utf8');
  const blocks=[...raw.matchAll(/<!-- EN\n([\s\S]*?)-->/g)].map(x=>x[1]).join(' ');
  spansOK('texts/i1.html vs NHC_I_1 EN',SITE+'/nag-hammadi/texts/i1.html',blocks,60);
}
// 7-8) bible vs TEXT-PCE
{
  const pce=fs.readFileSync(SRC+'/TEXT-PCE.txt','utf8').split(/\r?\n/);
  for(const [ab,bk,ch] of [['Ps','psalms',119],['Ac','acts',2]]){
    const lines=pce.filter(l=>l.startsWith(ab+' '+ch+':')).map(l=>l.replace(/^\S+ /,'')).join(' ');
    spansOK(`bible/${bk}/${ch}.html vs TEXT-PCE`,SITE+`/bible/${bk}/${ch}.html`,lines,40);
  }
}
// 9) ps060 vs htm
{
  let raw=fs.readFileSync(SRC+'/ps/ps060.htm','utf8');
  raw=raw.replace(/^[\s\S]*?<hr>/,'').replace(/<HR>[\s\S]*$/,'').replace(/<p><A NAME="page_\d+">[\s\S]*?<\/A><\/p>/gi,' ');
  spansOK('pistis-sophia/ps060.html vs ps060.htm',SITE+'/pistis-sophia/ps060.html',raw,80);
}
// 10) ps coptic book2 part3 vs TEI xml
spansOK('pscopt book_2_part3 vs xml',SITE+'/pistis-sophia/coptic/pistis.sophia_book_2_part3.html',fs.readFileSync(SRC+'/pscopt/pistis.sophia_book_2_part3.xml','utf8'),80);
// 11) apocrypha 1-esdras 3
spansOK('apocrypha/1-esdras/3.html vs txt',SITE+'/apocrypha/1-esdras/3.html',fs.readFileSync(SRC+'/apocrypha/1-esdras.txt','utf8'),40);
// 12) naassenes vs mead-fff
{
  let all='';for(const f of fs.readdirSync(SRC+'/greek').filter(x=>/^mead-fff/.test(x)))all+=fs.readFileSync(SRC+'/greek/'+f,'utf8');
  spansOK('greek/naassenes.html vs mead-fff*.htm',SITE+'/greek/naassenes.html',all,120);
}
// asterisk sweep site-wide (visible md italics)
let stars=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
  if(e.isDirectory())w(p);else if(e.name.endsWith('.html')){const v=strip(fs.readFileSync(p,'utf8'));
  const m=v.match(/\*[A-Za-zⲀ-⳿][^*<>]{1,25}\*/g);if(m)stars.push([p.replace(SITE,''),m.length,m[0].slice(0,40)]);}}})(SITE);
console.log('pages with *italic* markdown visible:',stars.length,stars.slice(0,10));
// iii6 + sitemap freshness
console.log('iii6 exists:',fs.existsSync(SITE+'/nag-hammadi/texts/iii6.html'),'coptic iii6:',fs.existsSync(SITE+'/nag-hammadi/coptic/iii6.html'));
const sm=fs.readFileSync(SITE+'/sitemap.xml','utf8');
console.log('sitemap url count:',(sm.match(/<loc>/g)||[]).length,'| lastmod sample:',(sm.match(/<lastmod>([^<]+)/)||[])[1]);
// stray empty <font> paragraphs in greek pages
for(const g of ['egerton','soter','peter','logia']){const t=page(SITE+'/greek/'+g+'.html');
const bad=(t.match(/<p><font[^>]*><\/p>/g)||[]).length+(t.match(/<p><\/font><\/p>/g)||[]).length;
console.log('greek/'+g+' mismatched-paragraph artifacts:',bad);}
