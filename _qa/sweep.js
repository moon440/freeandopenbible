// QA sweep for genesis-site — read-only
const fs = require('fs'), path = require('path');
const ROOT = 'E:/AI JAN/genesis-site/site';
const files = [];
(function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true})) {
  const p = path.join(d,e.name);
  if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p);
}})(ROOT);

const PATTERNS = [
  ['guillemot', /\u00AB|\u00BB/],
  ['bold-markdown', /\*\*/],
  ['md-link', /\]\(http/],
  ['wiki-link', /\]\]\(/],
  ['ftn', /_ftn/],
  ['escaped-a', /&lt;a /i],
  ['escaped-font', /&lt;font/i],
  ['escaped-center', /&lt;center/i],
  ['class-marg', /class="marg/],
  ['ps-css', /ps\.css/],
  ['gnostic-soc', /GnosticSociety/i],
  ['viewer-path', /viewer-path/],
  ['source-id', /SOURCE-ID/],
  ['kind-comment', /<!-- KIND/],
  ['bracket-esc', /\\\[/],
  ['todo', /TODO/],
  ['en-fail', /\[The English text failed/],
  ['double-url', /([a-z0-9-]+\.(com|org|net))[^\s<]{0,20}\(?https?:\/\//i],
  ['coptic-bracket', /\u300C|\u300D/],
  ['buy-amazon', /Buy this Book/i],
  ['op-cit', /op\. cit\./i],
];

const hits = [];
const extLinks = [];
const bgProblems = [];
const navBroken = [];
const imgBroken = [];
const anchorBroken = [];
const emptyPages = [];

for (const f of files) {
  const txt = fs.readFileSync(f,'utf8');
  const rel = path.relative(ROOT,f).replace(/\\/g,'/');
  const lines = txt.split(/\r?\n/);
  PATTERNS.forEach(([name,re]) => {
    lines.forEach((ln,i)=>{
      if (re.test(ln)) hits.push(`${name} | ${rel}:${i+1} | ${ln.trim().slice(0,160)}`);
    });
  });
  // external links (allowed only in download.html)
  if (rel !== 'download.html') {
    const m = txt.match(/<a href="https?:\/\/[^"]+"/gi);
    if (m) for (const x of m) extLinks.push(rel+' :: '+x.slice(0,120));
  }
  // background resolves
  const bg = txt.match(/background="([^"]+)"/);
  if (!bg) bgProblems.push(rel+' :: NO background attr');
  else {
    const p = path.resolve(path.dirname(f), bg[1]);
    if (!fs.existsSync(p)) bgProblems.push(rel+' :: background -> '+bg[1]);
  }
  // local href/img targets exist
  const dir = path.dirname(f);
  for (const m of txt.matchAll(/(?:href|src)="([^"#]+?)(?:#[^"]*)?"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|data:)/i.test(u)) continue;
    const p = path.resolve(dir, decodeURIComponent(u));
    if (!fs.existsSync(p)) navBroken.push(rel+' :: '+u);
  }
  // anchors
  const names = new Set([...txt.matchAll(/<a name="([^"]+)"/gi)].map(m=>m[1]));
  for (const m of txt.matchAll(/href="#([^"]+)"/g)) if (!names.has(m[1])) anchorBroken.push(rel+' :: #'+m[1]);
  // visible text length
  const vis = txt.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&[a-z#0-9]+;/gi,' ').replace(/\s+/g,' ').trim();
  if (vis.length < 120) emptyPages.push(rel+' :: visible-text len '+vis.length);
}
console.log('FILES_SCANNED', files.length);
console.log('=== ARTIFACT HITS ('+hits.length+') ===');
hits.slice(0,200).forEach(h=>console.log(h));
if (hits.length>200) console.log('...and', hits.length-200, 'more');
console.log('=== EXTERNAL LINKS outside download.html ('+extLinks.length+') ===');
extLinks.slice(0,80).forEach(h=>console.log(h));
console.log('=== BACKGROUND PROBLEMS ('+bgProblems.length+') ===');
bgProblems.slice(0,50).forEach(h=>console.log(h));
console.log('=== BROKEN LOCAL LINK TARGETS ('+navBroken.length+') ===');
navBroken.slice(0,80).forEach(h=>console.log(h));
console.log('=== BROKEN ANCHORS ('+anchorBroken.length+') ===');
anchorBroken.slice(0,80).forEach(h=>console.log(h));
console.log('=== NEAR-EMPTY PAGES ('+emptyPages.length+') ===');
emptyPages.forEach(h=>console.log(h));
