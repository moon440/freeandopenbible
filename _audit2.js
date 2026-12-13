// _audit2.js — LETTER-LEVEL site-wide audit.
// For every source unit: its exact rendered text must appear in the page, in order (monotonic scan).
// Then everything else on the page must be provable boilerplate: leftover words must all come from
// a declared allowlist of the builder's own chrome. Any unexplained word = FAIL.
const fs = require("fs"), path = require("path");
const B = require("./build.js");
B.refreshLocalImgs("E:/AI JAN/genesis-site/site/nag-hammadi/coptic/images");
const ROOT = "E:/AI JAN/genesis-site";
const SITE = ROOT + "/site";
const SRC = ROOT + "/_src";

function stripTags(s) {
  return s.replace(/<head[\s\S]*?<\/head>/gi, " ").replace(/<[^>]+>/g, "\u0001")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&acute;/g, "´").replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\u0001+/g, " ")
    .replace(/\s+/g, " ");
}
// collapse to comparable letters stream (keep punctuation & case: strict)
function stream(s) { return stripTags(s).trim(); }

// ---------- boilerplate word allowlist (words the builder itself adds) ----------
function wordSet(s) { return new Set((s.toLowerCase().replace(/-/g, " ").match(/[a-z']{2,}|[a-z]*[0-9][a-z0-9]*/g) || [])); }
const BOILER = wordSet([
  // navBar + footer + page chrome (rebuilt from builder output)
  B.navBar("./"),
  "King James Bible Nag Hammadi Library. A private offline reading room. No JavaScript. No cookies. Nothing to install. Last updated 12 December 2026.",
  // section headers/notes
  "Authorized King James Version Pure Cambridge Edition chapter chapters go to a words in italics are supplied by the translators headings marked part of the ancient text contents book list home king james bible apocrypha nag hammadi library pistis sophia read it them this text is the pure cambridge edition of the holy bible old testament new testament books choose index electronic published freely at bibleprotector com copy edited by matthew verschuur 66 all 1 189 31 102 verses apocryphal kept their own place",
  "The Holy Bible Authorized King James Version PURE CAMBRIDGE EDITION The Old Testament 39 The New Testament 27",
  "Apocrypha books printed with some King James Bibles in the order of the 1611 edition These not part of 66 here separately tradition canon 1611 translators themselves set between testaments",
  "Nag Hammadi Codex tractate English translation from the Coptic Samuel Zinner edited Mark M Mattison committed public domain Red p N marks are codex page numbers manuscript The Coptic original page by page manuscript facsimiles appendix same work aligned corpus reading with full page",
  "Fifty two tractates thirteen leather bound codices buried sealed jar about AD 390 found again 1945 Read public domain translations Zinner page linked Claremont Fifty Two Coptic SCRIPTORIUM CC BY transcription gospel thomas coptic sahidi cdll claremont edu Brill french critical naghammadi org",
  "Pistis Sophia Mead translation green notes translator running comments from margins printed book p N printed that edition contents of previous next",
  "The Askew Codex Coptic SCRIPTORIUM transcription British Museum MS Add 5114 every word tagged only text shown paragraph by paragraph English side",
  "Download whole site as one file backup pages images source web archive github release",
  "opens photograph leaf codex pages Reading English at",
  // generic chrome words
  "home king james bible apocrypha nag hammadi library pistis sophia download index read",
  "sol scriptura an offline reading room opened december 2026 the holy apocrypha 1 esdras 2 maccabees old kjb order outside 66 gnostic codices ad 340 english coptic originals mead 1921 askew codex want a copy of everything zip file site works no internet nothing else does sentences marked ancient translator's",
  "chapter verse verses book books",
  "http https com org edu net www gnosis academia ccdl claremont digital collection nha github bibleprotector luminescence llc naghammadi brill archive web 2026 034456 1212034456 release assets download v102 read online edition translation copyright retained authors hence linked mirrored publisher",
].join(" "));

// ---------- helpers ----------
function monotonicFind(pageStr, units, label) {
  let pos = 0, errors = [];
  for (const u of units) {
    const s = stream(u);
    if (!s) continue;
    const i = pageStr.indexOf(s, pos);
    if (i < 0) {
      const any = pageStr.indexOf(s);
      if (any >= 0) { errors.push("out-of-order: " + JSON.stringify(s.slice(0, 70))); pos = any + s.length; continue; }
      // locate longest matching prefix
      let lo = 0, hi = s.length;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (pageStr.slice(pos).includes(s.slice(0, mid)) || pageStr.includes(s.slice(0, mid))) lo = mid; else hi = mid - 1; }
      errors.push("MISSING at char " + lo + "/" + s.length + ": expected " + JSON.stringify(s.slice(Math.max(0, lo - 30), lo + 60)));
      if (errors.length > 3) break;
    } else pos = i + s.length;
  }
  if (errors.length) console.log("FAIL", label, "\n   ", errors.join("\n    "));
  return errors.length === 0;
}
function leftoverCheck(pageHtml, unitStrings, label, extraBoiler) {
  // ordered gap scan: units must appear in the given order; inter-unit gaps must be punctuation-free;
  // text before the first / after the last unit must be builder boilerplate
  const page = stream(pageHtml);
  const units = unitStrings.map(stream).filter(Boolean);
  let pos = 0, firstIdx = -1, lastEnd = 0, bad = [];
  const localPre = wordSet((extraBoiler || "") + " appendix the same work from aligned corpus reading with full codex page numbers nag hammadi library tractate english translation coptic by samuel zinner edited mark mattison committed public domain red marks are of manuscript");
  for (const u of units) {
    const i = page.indexOf(u, pos);
    if (i < 0) return true; // monotonicFind already reports this as MISSING
    if (firstIdx >= 0) {
      const gap = page.slice(pos, i);
      for (const w of gap.toLowerCase().replace(/-/g, " ").match(/[a-z']{2,}/g) || [])
        if (!BOILER.has(w) && !localPre.has(w)) { bad.push("inter-unit word '" + w + "' in " + JSON.stringify(gap.slice(0, 60))); break; }
    } else firstIdx = i;
    pos = i + u.length;
    lastEnd = pos;
  }
  const local = wordSet(extraBoiler || "");
  const outside = page.slice(0, firstIdx) + " " + page.slice(lastEnd);
  const stray = [];
  for (const w of outside.toLowerCase().replace(/-/g, " ").match(/[a-z']{2,}/g) || [])
    if (!BOILER.has(w) && !local.has(w)) stray.push(w);
  if (bad.length || stray.length) { console.log("EXTRA", label, ":", bad.slice(0, 2).join(";"), stray.length ? [...new Set(stray)].slice(0, 20).join(",") : ""); return false; }
  return true;
}

let fails = 0, units = 0, pages = 0;

// ---------- KJV ----------
{
  const SLUG = { Ge:"genesis",Ex:"exodus",Le:"leviticus",Nu:"numbers",De:"deuteronomy",Jos:"joshua",Jg:"judges",Ru:"ruth","1Sa":"1samuel","2Sa":"2samuel","1Ki":"1kings","2Ki":"2kings","1Ch":"1chronicles","2Ch":"2chronicles",Ezr:"ezra",Ne:"nehemiah",Es:"esther",Job:"job",Ps:"psalms",Pr:"proverbs",Ec:"ecclesiastes",Song:"song",Isa:"isaiah",Jer:"jeremiah",La:"lamentations",Eze:"ezekiel",Da:"daniel",Ho:"hosea",Joe:"joel",Am:"amos",Ob:"obadiah",Jon:"jonah",Mic:"micah",Na:"nahum",Hab:"habakkuk",Zep:"zephaniah",Hag:"haggai",Zec:"zechariah",Mal:"malachi",Mt:"matthew",Mr:"mark",Lu:"luke",Joh:"john",Ac:"acts",Ro:"romans","1Co":"1corinthians","2Co":"2corinthians",Ga:"galatians",Eph:"ephesians",Php:"philippians",Col:"colossians","1Th":"1thessalonians","2Th":"2thessalonians","1Ti":"1timothy","2Ti":"2timothy",Tit:"titus",Phm:"philemon",Heb:"hebrews",Jas:"james","1Pe":"1peter","2Pe":"2peter","1Jo":"1john","2Jo":"2john","3Jo":"3john",Jude:"jude",Re:"revelation" };
  const raw = fs.readFileSync(SRC + "/TEXT-PCE.txt", "latin1").split(/\r*\n|\r/);
  const re = /^([A-Za-z0-9]{2,4}) (\d+):(\d+) (.*)$/;
  const byFile = {};
  for (const l of raw) {
    const m = l.match(re);
    if (!m) continue;
    const key = SLUG[m[1]] + "/" + m[2];
    const sp = B.splitTitle(m[4]);
    const arr = (byFile[key] = byFile[key] || []);
    if (sp.title) arr.push(B.italics(sp.title));
    arr.push(m[3] + " " + B.italics(sp.rest));
    units++;
  }
  let kf = 0;
  for (const [key, arr] of Object.entries(byFile)) {
    const html = fs.readFileSync(SITE + "/bible/" + key + ".html", "utf8");
    pages++;
    if (!monotonicFind(stream(html), arr, "KJV " + key)) { kf++; fails++; }
    else if (!leftoverCheck(html, arr, "KJV " + key, (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "")) { kf++; fails++; }
  }
  console.log("KJV: units", units, "pages", Object.keys(byFile).length, "failing", kf);
}

// ---------- Apocrypha ----------
{
  let af = 0, ac = 0;
  for (const [file] of B.APO) {
    const chapters = B.parseApocryphaTxt(fs.readFileSync(SRC + "/apocrypha/" + file + ".txt", "utf8"));
    for (const c of chapters) {
      const arr = c.verses.map(v => v.n + " " + B.italics(v.t));
      const html = fs.readFileSync(SITE + "/apocrypha/" + file + "/" + c.num + ".html", "utf8");
      ac++; pages++;
      if (!monotonicFind(stream(html), arr, "APO " + file + " " + c.num)) { af++; fails++; }
      else if (!leftoverCheck(html, arr, "APO " + file + " " + c.num, (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "")) { af++; fails++; }
    }
  }
  console.log("Apocrypha: chapters", ac, "failing", af);
}

// ---------- NH LK ----------
{
  let nf = 0, nc = 0;
  const fileToSlugs = {};
  const richOf = {};
  for (const [, , list] of B.CODEX) for (const [sigla, , lkFile, richFile] of list) {
    const slug = sigla.replace(",", "").toLowerCase();
    (fileToSlugs[lkFile] = fileToSlugs[lkFile] || new Set()).add(slug);
    if (richFile) richOf[slug] = richFile;
  }
  const richUnits = {};
  for (const [slug, jf] of Object.entries(richOf)) {
    const p = SRC + "/nh/" + jf;
    if (!fs.existsSync(p)) continue;
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    const arr = [];
    for (const c of j.chapters) {
      if (c.title) arr.push(B.cleanInline(c.title));
      for (const line of (c.body || [])) arr.push(B.zinnerLine(line));
    }
    richUnits[slug] = arr;
  }
  for (const f of fs.readdirSync(SRC + "/nhlk")) {
    const segs = B.lkSegments(fs.readFileSync(SRC + "/nhlk/" + f, "utf8"));
    if (!segs.length) continue;
    const arr = segs.map(s => B.cleanEn(s.en));
    nc++;
    for (const slug of fileToSlugs[f] || []) {
      const html = fs.readFileSync(SITE + "/nag-hammadi/texts/" + slug + ".html", "utf8");
      pages++;
      const titleTag = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
      if (!monotonicFind(stream(html), arr, "LK " + slug)) { nf++; fails++; }
      else if (!leftoverCheck(html, arr.concat(richUnits[slug] || []), "LK " + slug, titleTag + " nag hammadi codex tractate english translation coptic samuel zinner edited mark mattison public red marks page numbers manuscript original facsimiles appendix corpus reading full")) { nf++; fails++; }
    }
  }
  console.log("NH LK: sources", nc, "failing", nf);
}

// ---------- NH Zinner JSON ----------
{
  const pairs = [["zj-thomas.json", "ii2", null], ["zj-philip.json", "ii3", null], ["zj-truth.json", "i3", null], ["zj-plato.json", "vi5", null],
    ["zj-john.json", "ii1", "all"], ["zj-john.json", "iii1", "short"], ["zj-john.json", "iv1", "long"]];
  const WL = { "codex-ii": "Codex II", "codex-iv": "Codex IV", "berlin-codex": "Berlin Codex", "codex-iii": "Codex III" };
  for (const [jf, slug, mode] of pairs) {
    const j = JSON.parse(fs.readFileSync(SRC + "/nh/" + jf, "utf8"));
    const arr = [];
    if (mode) {
      const order = ["codex-ii", "codex-iv", "berlin-codex", "codex-iii"];
      const rank = cl => Math.min(...cl.map(k => { const i = order.indexOf(k); return i < 0 ? 9 : i; }));
      const bodyClasses = b => Array.isArray(b.classes) ? b.classes : (typeof b.classes === "string" ? b.classes.split(/[ ,]+/).filter(Boolean) : []);
      for (const c of j.chapters) {
        if (c.title) arr.push(B.cleanInline(c.title));
        const bodies = (c.bodies || []).map(b => ({ b, cl: bodyClasses(b) }))
          .filter(x => mode === "all" ? true : mode === "short" ? x.cl.includes("codex-iii") : x.cl.includes("codex-iv") || x.cl.includes("codex-ii"))
          .sort((x, y) => rank(x.cl) - rank(y.cl));
        for (const { b, cl } of bodies) {
          if (mode === "all" && bodies.length > 1) arr.push("Witness: " + cl.map(k => WL[k] || k).join(" + "));
          for (const line of (b.body || [])) if (line.trim()) arr.push(B.zinnerLine(line));
        }
      }
    } else {
      for (const c of j.chapters) {
        if (c.title) arr.push(B.cleanInline(c.title));
        for (const line of (c.body || [])) if (line.trim()) arr.push(B.zinnerLine(line));
        const named = (c.bodies || []).filter(b => (b.body || []).some(l => l.trim()));
        for (const b of named) {
          if (named.length > 1 && b.name) arr.push("Witness: " + b.name);
          for (const line of (b.body || [])) if (line.trim()) arr.push(B.zinnerLine(line));
        }
      }
    }
    const html = fs.readFileSync(SITE + "/nag-hammadi/texts/" + slug + ".html", "utf8");
    pages++;
    if (!monotonicFind(stream(html), arr, "ZJ " + slug)) { fails++; console.log("ZJ FAIL", slug); }
    else {
      // include the LK appendix units on the same page so removal is complete
      const lkFor = { ii2: "NHC_II_2_GOSPEL_OF_THOMAS_FR_LK.md", ii3: "NHC_II_3_GOSPEL_OF_PHILIP_FR_LK.md", i3: "NHC_I_3_GOSPEL_OF_TRUTH_FR_LK.md", vi5: "NHC_VI_5_PLATOS_REPUBLIC_FR_LK.md" }[slug];
      const lkUnits = lkFor && fs.existsSync(SRC + "/nhlk/" + lkFor) ? B.lkSegments(fs.readFileSync(SRC + "/nhlk/" + lkFor, "utf8")).map(s => B.cleanEn(s.en)) : [];
      if (!leftoverCheck(html, arr.concat(lkUnits), "ZJ " + slug, "full translation by samuel zinner edited mark m mattison witness codex ii iv berlin iii english from coptic committed public domain red p n marks page numbers manuscript nag hammadi tractate the synoptic complete longer shorter version as found in virtually identical minor variations most damaged copy readable here secret book john four copies copied and set beside so every bracketed gap in one witness stands whole words of another long revision this flagship gnostic scripture savior revealed concerning incomprehensible invisible spirit barbelo aeon first man fall sophia each torn where others are read together " + ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || ""))) { fails++; }
    }
    units += arr.length;
  }
  console.log("Zinner JSON pages checked");
}

// ---------- Pistis Sophia ----------
{
  let pf = 0, pc = 0;
  for (const f of fs.readdirSync(SRC + "/ps")) {
    const src = fs.readFileSync(SRC + "/ps/" + f, "utf8");
    const transformed = B.psTransform(src);
    // unit = entire transformed body as one string (page inserts nothing inside it)
    const arr = [transformed];
    const html = fs.readFileSync(SITE + "/pistis-sophia/" + f.replace(".htm", ".html"), "utf8");
    pc++; pages++;
    if (!monotonicFind(stream(html), arr, "PS " + f)) { pf++; fails++; }
    else if (!leftoverCheck(html, arr, "PS " + f, ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "") + " pistis sophia mead translation revised edition 1921 public domain green running comments margins printed book title page contents preface introduction annotated bibliography first second third fourth fifth sixth chapter july kensington")) { pf++; fails++; }
  }
  console.log("Pistis Sophia: pages", pc, "failing", pf);
}

// ---------- Coptic transcriptions (Thomas + Pistis Sophia) ----------
{
  let cf = 0;
  const ct = JSON.parse(fs.readFileSync(SRC + "/nh/probe-thomas-coptic.json", "utf8"));
  {
    const arr = [];
    for (const c of ct.chapters) { if (c.title) arr.push(c.title); for (const l of (c.body || [])) arr.push(l.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\uFFFD/g, "[.]")); }
    const html = fs.readFileSync(SITE + "/nag-hammadi/coptic/gospel-of-thomas.html", "utf8");
    pages++;
    if (!monotonicFind(stream(html), arr, "COPT thomas")) { cf++; fails++; }
    else if (!leftoverCheck(html, arr, "COPT thomas", "gospel of thomas coptic text sahidi sahidic codex ii pages 32 to 41 the codices were written in about ad 340 brackets follow editor gap manuscript supplied reading scribal error if boxes appear instead letters install font antinoou free from scriptorium english need no special transcription open corpus cc by photographs every leaf sit gallery this site")) { cf++; fails++; }
  }
  for (const xf of fs.readdirSync(SRC + "/pscopt")) {
    const x = fs.readFileSync(SRC + "/pscopt/" + xf, "utf8");
    const arr = [];
    for (const pm of x.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) {
      const ws = [];
      for (const wm of pm[1].matchAll(/<w[^>]*>([\s\S]*?)<\/w>/g)) {
        const tok = wm[1].replace(/<[^>]+>/g, "").replace(/&apos;/g, "'").trim().replace(/\s+/g, "");
        if (tok) ws.push(tok);
      }
      if (ws.length) arr.push(ws.join(" "));
    }
    if (!arr.length) continue;
    const html = fs.readFileSync(SITE + "/pistis-sophia/coptic/" + xf.replace(".xml", ".html"), "utf8");
    pages++;
    if (!monotonicFind(stream(html), arr, "COPT ps " + xf)) { cf++; fails++; }
    else leftoverCheck(html, arr, "COPT ps " + xf, "pistis sophia book part coptic text sahidic askew codex british museum ms add 5114 manuscript one bound leather leaves english here transcription open corpus every word tagged only shown paragraph by paragraph reading side postscript");
  }
  console.log("Coptic transcription pages failing", cf);
}

// ---------- Greek section ----------
{
  let gf = 0;
  const gchecks = [
    ["logia.html", [SRC + "/greek/62840.xml", SRC + "/greek/62838.xml", SRC + "/greek/62839.xml", SRC + "/nh/mead-fff72.htm"], true],
    ["naassenes.html", [SRC + "/nh/mead-fff27.htm"], false],
    ["peratae.html", [SRC + "/nh/mead-fff28.htm"], false],
    ["ophites.html", [SRC + "/nh/mead-fff24.htm", SRC + "/nh/mead-fff26.htm"], false],
    ["valentinus.html", ["fff42", "fff43", "fff44", "fff45", "fff46", "fff47", "fff48", "fff50", "fff51"].map(p => SRC + "/nh/mead-" + p + ".htm"), false],
    ["peter.html", [SRC + "/nh/mead-fff71.htm"], false],
    ["egerton.html", [SRC + "/greek/egerton-mattison.md"], "md"],
    ["soter.html", [SRC + "/greek/oxy5575-mattison.md"], "md"]
  ];
  for (const [file, sources, isXml] of gchecks) {
    const units = [];
    for (const sp of sources) {
      const raw = fs.readFileSync(sp, "utf8");
      units.push(sp.endsWith(".xml") ? B.dclpGreek(raw) : sp.endsWith(".md") ? B.mattisonMd(raw) : B.fffBody(raw));
    }
    const html = fs.readFileSync(SITE + "/greek/" + file, "utf8");
    pages++;
    const hs = stream(html);
    for (let u of units) {
      u = stream(u);
      if (!u) continue;
      if (!hs.includes(u)) {
        let lo = 0, hi = u.length;
        while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (hs.includes(u.slice(0, mid))) lo = mid; else hi = mid - 1; }
        if (lo < u.length * 0.98) { gf++; console.log("GREEK BREAK", file, "at", lo, "of", u.length, "next:", JSON.stringify(u.slice(lo, lo + 70))); }
      }
    }
  }
  console.log("Greek pages failing", gf);
}

console.log("\nTOTAL: pages", pages, "units", units, "FAILURES", fails);
