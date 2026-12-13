// Independent authenticity spot-check, word-span based. Read-only.
const fs = require('fs'), path = require('path');
const SITE = 'E:/AI JAN/genesis-site/site';
const SRC = 'E:/AI JAN/genesis-site/_src';

const strip = h => h
  .replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d))
  .replace(/&[a-zA-Z]+;/g,' ');
// normalized word stream: letters only (keep unicode letters incl greek/coptic), lowercase
const norm = s => s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim().split(/\s+/).filter(Boolean);

function spans(words, n) { // pick first, middle, last spans of n words
  if (words.length < n) return [[0, words.join(' ')]];
  const out = [];
  out.push([0, words.slice(0,n).join(' ')]);
  out.push([Math.floor(words.length/2), words.slice(Math.floor(words.length/2), Math.floor(words.length/2)+n).join(' ')]);
  out.push([words.length-n, words.slice(words.length-n).join(' ')]);
  return out;
}
function bodyWords(html, cutNav) {
  let t = html.replace(/^[\s\S]*?<hr noshade size="1">\s*<hr noshade size="1">/, '');
  // cut footer + chapter-nav p tags by taking from first content <p after title hr
  let w = norm(strip(t));
  return w;
}
function check(label, pageFile, srcWords, opts={}) {
  const html = fs.readFileSync(pageFile,'utf8');
  // content = between main <hr> after heading and footer <hr>
  const body = html.replace(/^[\s\S]*?<\/center>\s*<hr[^>]*>/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'');
  const pw = norm(strip(body));
  const sw = srcWords; // array
  const sSet = ' ' + sw.join(' ') + ' ';
  let bad = 0;
  for (const [i,sp] of spans(pw, 12)) {
    if (!sSet.includes(' '+sp+' ')) { bad++; console.log(`MISS page-span @${i} in ${label}: "${sp}"`); }
  }
  console.log(`${label}: page words=${pw.length} spans_ok=${3-bad}/3`);
  return pw;
}

// ---- 1-5 BIBLE vs TEXT-PCE
const pce = fs.readFileSync(SRC+'/TEXT-PCE.txt','utf8').split(/\r?\n/);
const abbr = {Genesis:'Ge',Job:'Job',Esther:'Es',Luke:'Lu',Psalms:'Ps',Revelation:'Re',Romans:'Ro'};
for (const [book,ch] of [['Job',3],['Esther',4],['Luke',15],['Psalms',119],['Romans',8]]) {
  const lines = pce.filter(l=>l.startsWith(`${abbr[book]} ${ch}:`));
  const sw = norm(lines.map(l=>l.replace(/^\S+ /,'')).join(' '));
  check(`bible/${book.toLowerCase()}/${ch}.html`, `${SITE}/bible/${book.toLowerCase()}/${ch}.html`, sw);
}
// ---- 6-7 APOCRYPHA
for (const [bk,ch] of [['ecclesiasticus',24],['2-maccabees',7]]) {
  const raw = fs.readFileSync(`${SRC}/apocrypha/${bk}.txt`,'utf8');
  // split on chapter markers
  const m = raw.split(/^-{3,}\s*\nchapter: Chapter (\d+)/m);
  // fallback: take all "N. " paragraphs; use whole file stream
  check(`apocrypha/${bk}/${ch}.html`, `${SITE}/apocrypha/${bk}/${ch}.html`, norm(raw));
}
// ---- 8-10 NH TEXTS vs nhlk EN blocks
function nhlkEN(file) {
  const raw = fs.readFileSync(file,'utf8');
  const blocks = [...raw.matchAll(/<!-- EN\n([\s\S]*?)-->/g)].map(x=>x[1]).join(' ');
  return norm(blocks.replace(/\[\d+\]\(#_ftnref\d+\)/g,' ').replace(/\{\{p\.\d+\}\}/g,' '));
}
// match by title
const titles = {};
for (const f of fs.readdirSync(SRC+'/nhlk')) {
  const raw = fs.readFileSync(SRC+'/nhlk/'+f,'utf8').slice(0,2000);
  const t = raw.match(/title:\s*"([^"]+)"/); if (t) titles[t[1].toLowerCase()] = f;
}
function findByPageTitle(pageFile) {
  const h = fs.readFileSync(pageFile,'utf8');
  const t = h.match(/<title>([^<]*) -/); return t ? t[1].trim().toLowerCase() : null;
}
for (const tf of ['ii1','v2','i3']) {
  const pf = `${SITE}/nag-hammadi/texts/${tf}.html`;
  const pt = findByPageTitle(pf);
  // find source whose title words overlap
  let best=null,bestov=0;
  for (const [k,v] of Object.entries(titles)) {
    const a=new Set(norm(pt||'')), b=norm(k); let ov=0;
    for (const w of b) if (a.has(w)) ov++;
    if (ov>bestov){bestov=ov;best=v;}
  }
  console.log(`nhlk match for ${tf} title "${pt}" -> ${best} (overlap ${bestov})`);
  if (best) check(`nag-hammadi/texts/${tf}.html`, pf, nhlkEN(SRC+'/nhlk/'+best));
}
// ---- 11-12 PISTIS SOPHIA vs _src/ps
for (const n of ['ps042','ps124']) {
  const raw = fs.readFileSync(`${SRC}/ps/${n}.htm`,'utf8')
    .replace(/<span class="m[a-z]*note">[\s\S]*?<\/span>/gi,' ')
    .replace(/<p><A NAME="page_\d+">[\s\S]*?<\/A><\/p>/gi,'[p]');
  check(`pistis-sophia/${n}.html`, `${SITE}/pistis-sophia/${n}.html`, norm(strip(raw)));
}
// ---- 13 PS COPTIC vs pscopt xml
{
  const pf = `${SITE}/pistis-sophia/coptic/pistis.sophia_book_1_part1.html`;
  const raw = fs.readFileSync(`${SRC}/pscopt/pistis.sophia_book_1_part1.xml`,'utf8');
  check('pscopt book1p1', pf, norm(strip(raw)));
}
// ---- 14-15 GREEK pages: check words appear in some _src/greek file
for (const [pg, srcGlob] of [['greek/logia.html', ['logia1897.txt','mead-fff27.htm','mead-fff28.htm','mead-fff29.htm','mead-fff30.htm']],
                              ['greek/naassenes.html', null]]) {
  const html = fs.readFileSync(`${SITE}/${pg}`,'utf8');
  const body = html.replace(/^[\s\S]*?<\/center>\s*<hr[^>]*>/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'');
  const pw = norm(strip(body));
  const gkFiles = srcGlob || fs.readdirSync(SRC+'/greek');
  let found = 0, total = 0;
  for (const [i,sp] of spans(pw, 8)) {
    total++;
    for (const gf of gkFiles) {
      const sw = norm(fs.readFileSync(`${SRC}/greek/${gf}`,'utf8'));
      if ((' '+sw.join(' ')+' ').includes(' '+sp+' ')) { found++; break; }
    }
  }
  console.log(`${pg}: ${found}/${total} page-spans found verbatim in _src/greek`);
}
