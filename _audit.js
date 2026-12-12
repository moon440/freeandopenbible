// final audit v3: sweep + fidelity using builder's own transforms for expected output
const fs = require("fs"), path = require("path");
const ROOT = "E:/AI JAN/genesis-site";
const SITE = ROOT + "/site";
const SRC = ROOT + "/_src";
const B = require("./build.js");

function stripTags(s) { return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&acute;/g, "´").replace(/&#\d+;/g, " ").replace(/&[a-z]+;/g, " "); }
function words(s) { return (stripTags(s).toLowerCase().match(/[a-z0-9\u0386-\u03ff\u2c80-\u2cff]+/g) || []); }

// ---------- 1. sweep ----------
const badPats = [
  ["escaped anchor", /&lt;a href/i], ["escaped font", /&lt;font/i],
  ["raw markdown bold", /\*\*\w/], ["markdown remnant", /\]\]\(/],
  ["markdown link", /\[[^\]]{1,40}\]\(http/], ["footnote anchor", /_ftn/],
  ["angle quote", /\u00ab|\u00bb/], ["brace-note", /\{[A-Za-z][^}]{0,30}:\d+\}/],
  ["css leftover", /ps\.css/], ["gnosis banner", /GnosticSocietyLibrary/],
  ["margnote class", /class="marg/], ["viewer-path", /viewer-path/],
  ["SOURCE-ID", /SOURCE-ID/], ["KIND comment", /<!-- KIND/], ["backslash bracket", /\\\[/]
];
let files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith(".html")) files.push(p); } })(SITE);
let sweepIssues = 0;
for (const p of files) {
  const s = fs.readFileSync(p, "utf8");
  for (const [nm, re] of badPats) {
    const m = s.match(re);
    if (m) { sweepIssues++; if (sweepIssues < 15) console.log("SWEEP", path.relative(SITE, p), ":", nm, "::", JSON.stringify(s.slice(Math.max(0, m.index - 50), m.index + 90))); }
  }
}
console.log("SWEEP: files", files.length, "issues", sweepIssues);

// ---------- 2. KJV (31,102 verses) ----------
{
  const SLUG = { Ge:"genesis",Ex:"exodus",Le:"leviticus",Nu:"numbers",De:"deuteronomy",Jos:"joshua",Jg:"judges",Ru:"ruth","1Sa":"1samuel","2Sa":"2samuel","1Ki":"1kings","2Ki":"2kings","1Ch":"1chronicles","2Ch":"2chronicles",Ezr:"ezra",Ne:"nehemiah",Es:"esther",Job:"job",Ps:"psalms",Pr:"proverbs",Ec:"ecclesiastes",Song:"song",Isa:"isaiah",Jer:"jeremiah",La:"lamentations",Eze:"ezekiel",Da:"daniel",Ho:"hosea",Joe:"joel",Am:"amos",Ob:"obadiah",Jon:"jonah",Mic:"micah",Na:"nahum",Hab:"habakkuk",Zep:"zephaniah",Hag:"haggai",Zec:"zechariah",Mal:"malachi",Mt:"matthew",Mr:"mark",Lu:"luke",Joh:"john",Ac:"acts",Ro:"romans","1Co":"1corinthians","2Co":"2corinthians",Ga:"galatians",Eph:"ephesians",Php:"philippians",Col:"colossians","1Th":"1thessalonians","2Th":"2thessalonians","1Ti":"1timothy","2Ti":"2timothy",Tit:"titus",Phm:"philemon",Heb:"hebrews",Jas:"james","1Pe":"1peter","2Pe":"2peter","1Jo":"1john","2Jo":"2john","3Jo":"3john",Jude:"jude",Re:"revelation" };
  const raw = fs.readFileSync(SRC + "/TEXT-PCE.txt", "latin1").split(/\r*\n|\r/);
  const re = /^([A-Za-z0-9]{2,4}) (\d+):(\d+) (.*)$/;
  const byFile = {};
  let verses = 0;
  for (const l of raw) {
    const m = l.match(re);
    if (!m) continue;
    verses++;
    const key = SLUG[m[1]] + "/" + m[2];
    let t = m[4].replace(/<<THE END\.>>/g, " ");
    const tm = t.match(/^<<(.+?)>>\s*(.*)$/);
    const arr = (byFile[key] = byFile[key] || []);
    if (tm) { arr.push(...words(tm[1])); t = tm[2]; }
    arr.push(m[3]);
    arr.push(...words(t));
  }
  let fail = 0;
  for (const [key, ws] of Object.entries(byFile)) {
    const have = words(fs.readFileSync(SITE + "/bible/" + key + ".html", "utf8")).join(" ");
    if (!have.includes(ws.join(" "))) { fail++; if (fail < 4) console.log("KJV DIFF", key); }
  }
  console.log("KJV: verses", verses, "chapters", Object.keys(byFile).length, "mismatched", fail);
}

// ---------- 3. Apocrypha ----------
{
  let fail = 0, count = 0;
  for (const [file] of B.APO) {
    const txt = fs.readFileSync(SRC + "/apocrypha/" + file + ".txt", "utf8");
    const chapters = B.parseApocryphaTxt(txt);
    for (const c of chapters) {
      count++;
      let ws = [];
      for (const v of c.verses) { ws.push(String(v.n)); ws.push(...words(v.t)); }
      const have = words(fs.readFileSync(SITE + "/apocrypha/" + file + "/" + c.num + ".html", "utf8")).join(" ");
      if (!have.includes(ws.join(" "))) { fail++; if (fail < 4) console.log("APO DIFF", file, c.num); }
    }
  }
  console.log("Apocrypha: chapters", count, "mismatched", fail);
}

// ---------- 4. NH LK: rebuild expected with builder's own cleanEn ----------
{
  const pageWords = {};
  for (const p of fs.readdirSync(SITE + "/nag-hammadi/texts")) pageWords[p] = words(fs.readFileSync(SITE + "/nag-hammadi/texts/" + p, "utf8")).join(" ");
  const fileToSlugs = {};
  for (const [, , list] of B.CODEX) for (const [sigla, , lkFile] of list) {
    const slug = sigla.replace(",", "").toLowerCase();
    (fileToSlugs[lkFile] = fileToSlugs[lkFile] || new Set()).add(slug + ".html");
  }
  let fail = 0, count = 0;
  for (const f of fs.readdirSync(SRC + "/nhlk")) {
    const md = fs.readFileSync(SRC + "/nhlk/" + f, "utf8");
    const segs = B.lkSegments(md);
    if (!segs.length) continue;
    count++;
    let ws = [];
    for (const s of segs) ws.push(...words(B.cleanEn(s.en)));
    const slugs = [...(fileToSlugs[f] || [])];
    let found = null;
    for (const slug of slugs) if (pageWords[slug] && pageWords[slug].includes(ws.slice(0, 30).join(" "))) { found = slug; break; }
    if (!found) { fail++; console.log("LK HEAD:", f, "->", slugs.join(","), JSON.stringify(ws.slice(0, 10).join(" "))); continue; }
    const hay = pageWords[found];
    let lo = 0, hi = ws.length;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (hay.includes(ws.slice(0, mid).join(" "))) lo = mid; else hi = mid - 1; }
    if (lo < ws.length - 1) { fail++; console.log("LK BREAK:", f, "at word", lo, "of", ws.length, "next:", JSON.stringify(ws.slice(lo, lo + 8).join(" ")), "| page:", JSON.stringify(hay.slice(hay.indexOf(ws.slice(Math.max(0, lo - 6), lo).join(" ")), hay.indexOf(ws.slice(Math.max(0, lo - 6), lo).join(" ")) + 120))); }
  }
  console.log("NH LK: sources", count, "problems", fail);
}

// ---------- 5. NH Zinner JSON: expected via builder's renderer ----------
{
  const pairs = [["zj-thomas.json", "ii2.html"], ["zj-philip.json", "ii3.html"], ["zj-truth.json", "i3.html"], ["zj-plato.json", "vi5.html"]];
  for (const [jf, slug] of pairs) {
    const j = JSON.parse(fs.readFileSync(SRC + "/nh/" + jf, "utf8"));
    const exp = words(B.renderZinnerChapters(j)).join(" ");
    const have = words(fs.readFileSync(SITE + "/nag-hammadi/texts/" + slug, "utf8")).join(" ");
    if (!have.includes(exp)) {
      let lo = 0, hi = exp.length;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (have.includes(exp.slice(0, mid))) lo = mid; else hi = mid - 1; }
      console.log("ZJ BREAK", slug, "at char", lo, "expected:", JSON.stringify(exp.slice(lo, lo + 90)));
    } else console.log("ZJ", slug, "OK, words:", exp.split(" ").length);
  }
}

// ---------- 6. Pistis Sophia: expected = source minus nav/header/footer, builder keeps all words ----------
{
  let fail = 0;
  for (const f of fs.readdirSync(SRC + "/ps")) {
    let body = B.psBody(fs.readFileSync(SRC + "/ps/" + f, "utf8"));
    const exp = words(body);
    const out = SITE + "/pistis-sophia/" + f.replace(".htm", ".html");
    if (!fs.existsSync(out)) { fail++; console.log("PS MISSING", f); continue; }
    const have = words(fs.readFileSync(out, "utf8")).join(" ");
    let lo = 0, hi = exp.length;
    const exps = exp.join(" ");
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (have.includes(exps.slice(0, mid))) lo = mid; else hi = mid - 1; }
    if (lo < exp.length - 1) { fail++; if (fail < 8) console.log("PS BREAK", f, "at word", lo, "of", exp.length, "next:", JSON.stringify(exps.slice(Math.max(0, exps.slice(0, lo).lastIndexOf(" ", lo - 80)), lo + 90))); }
  }
  console.log("Pistis Sophia: pages", fs.readdirSync(SRC + "/ps").length, "with diffs", fail);
}
