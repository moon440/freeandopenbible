// build.js — regenerates the whole site (KJV Pure Cambridge + Apocrypha + Nag Hammadi library)
// Run:  node build.js     (needs internet only the first time, for the downloads)
"use strict";
const fs = require("fs");
const path = require("path");
const https = require("https");

const ROOT = __dirname;
const SRC = path.join(ROOT, "_src");
const OUT = path.join(ROOT, "site");
const NL = "\r\n";
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }

// ---------- retro page template ----------
// texture: warm sand tile, generated at build time, used via the HTML background attribute (no CSS, no JS)
function crc32(buf) {
  let c, table = crc32.t || (crc32.t = (() => { const t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })());
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function makeTexture(file) {
  const W = 96, H = 96;
  let seed = 19450401; // found at Nag Hammadi, 11 April 1945
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const raw = Buffer.alloc(H * (W * 4 + 1));
  let o = 0;
  for (let y = 0; y < H; y++) {
    raw[o++] = 0;
    for (let x = 0; x < W; x++) {
      let r = 250, g = 241, b = 212;                       // warm sand base
      const n = (rnd() - 0.5) * 10;                        // fine grain
      r += n; g += n * 0.95; b += n * 0.8;
      if (y % 24 < 1) { r -= 4; g -= 4; b -= 3; }          // faint weave lines
      if (rnd() < 0.006) { r -= 22; g -= 18; b -= 12; }    // sparse darker specks
      if (rnd() < 0.004) { r += 5; g += 4; b -= 2; }       // sparse warm flecks
      raw[o++] = Math.max(0, Math.min(255, r));
      raw[o++] = Math.max(0, Math.min(255, g));
      raw[o++] = Math.max(0, Math.min(255, b));
      raw[o++] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", require("zlib").deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
  fs.writeFileSync(file, png);
}

function page(title, body, nav, relHome) {
  const bg = (relHome || "./") + "texture.png";
  body = body.replace(/<\/b>\s*<b>/g, " ").replace(/<b><b>/g, "<b>").replace(/<\/b><\/b>/g, "</b>");
  return (
    "<!DOCTYPE HTML PUBLIC \"-//W3C//DTD HTML 4.01 Transitional//EN\">" + NL +
    "<html>" + NL + "<head>" + NL +
    "<title>" + esc(title) + "</title>" + NL +
    "<meta http-equiv=\"Content-Type\" content=\"text/html; charset=UTF-8\">" + NL +
    "</head>" + NL +
    "<body background=\"" + bg + "\" bgcolor=\"#FAF1D4\" text=\"#000000\" link=\"#0000EE\" vlink=\"#551A8B\" alink=\"#FF0000\">" + NL +
    (nav || "") + NL + body + NL +
    "<hr noshade size=\"1\">" + NL +
    "<p><font size=\"2\" face=\"Times New Roman\">King James Bible &amp; Nag Hammadi Library. A private offline reading room.<br>" +
    "No JavaScript. No cookies. Nothing to install.<br>" +
    "Last updated 12 December 2026.</font></p>" + NL +
    "</body></html>" + NL
  );
}

// relHome = path from current page up to site root, WITH trailing slash
function navBar(relHome) {
  return (
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\" width=\"100%\"><tr>" +
    "<td bgcolor=\"#EEEEEE\"><font size=\"2\" face=\"Times New Roman\">[" +
    "<a href=\"" + relHome + "index.html\">Home</a>] &nbsp; [" +
    "<a href=\"" + relHome + "bible/index.html\">King James Bible</a>] &nbsp; [" +
    "<a href=\"" + relHome + "apocrypha/index.html\">Apocrypha</a>] &nbsp; [" +
    "<a href=\"" + relHome + "nag-hammadi/index.html\">Nag Hammadi Library</a>] &nbsp; [" +
    "<a href=\"" + relHome + "pistis-sophia/index.html\">Pistis Sophia</a>] &nbsp; [" +
    "<a href=\"" + relHome + "greek/index.html\">Greek Gospels</a>]" +
    "</font></td></tr></table>" + NL
  );
}

// =========================================================
// PART 1 — KING JAMES BIBLE, PURE CAMBRIDGE EDITION (66 books)
// =========================================================
const BOOKS = {
  Ge:["Genesis","genesis","OT"], Ex:["Exodus","exodus","OT"], Le:["Leviticus","leviticus","OT"],
  Nu:["Numbers","numbers","OT"], De:["Deuteronomy","deuteronomy","OT"], Jos:["Joshua","joshua","OT"],
  Jg:["Judges","judges","OT"], Ru:["Ruth","ruth","OT"], "1Sa":["1 Samuel","1samuel","OT"],
  "2Sa":["2 Samuel","2samuel","OT"], "1Ki":["1 Kings","1kings","OT"], "2Ki":["2 Kings","2kings","OT"],
  "1Ch":["1 Chronicles","1chronicles","OT"], "2Ch":["2 Chronicles","2chronicles","OT"],
  Ezr:["Ezra","ezra","OT"], Ne:["Nehemiah","nehemiah","OT"], Es:["Esther","esther","OT"],
  Job:["Job","job","OT"], Ps:["Psalms","psalms","OT"], Pr:["Proverbs","proverbs","OT"],
  Ec:["Ecclesiastes","ecclesiastes","OT"], Song:["Song of Solomon","song","OT"],
  Isa:["Isaiah","isaiah","OT"], Jer:["Jeremiah","jeremiah","OT"], La:["Lamentations","lamentations","OT"],
  Eze:["Ezekiel","ezekiel","OT"], Da:["Daniel","daniel","OT"], Ho:["Hosea","hosea","OT"],
  Joe:["Joel","joel","OT"], Am:["Amos","amos","OT"], Ob:["Obadiah","obadiah","OT"],
  Jon:["Jonah","jonah","OT"], Mic:["Micah","micah","OT"], Na:["Nahum","nahum","OT"],
  Hab:["Habakkuk","habakkuk","OT"], Zep:["Zephaniah","zephaniah","OT"], Hag:["Haggai","haggai","OT"],
  Zec:["Zechariah","zechariah","OT"], Mal:["Malachi","malachi","OT"],
  Mt:["The Gospel According to St. Matthew","matthew","NT"],
  Mr:["The Gospel According to St. Mark","mark","NT"],
  Lu:["The Gospel According to St. Luke","luke","NT"],
  Joh:["The Gospel According to St. John","john","NT"],
  Ac:["The Acts of the Apostles","acts","NT"],
  Ro:["The Epistle of Paul the Apostle to the Romans","romans","NT"],
  "1Co":["The First Epistle of Paul the Apostle to the Corinthians","1corinthians","NT"],
  "2Co":["The Second Epistle of Paul the Apostle to the Corinthians","2corinthians","NT"],
  Ga:["The Epistle of Paul the Apostle to the Galatians","galatians","NT"],
  Eph:["The Epistle of Paul the Apostle to the Ephesians","ephesians","NT"],
  Php:["The Epistle of Paul the Apostle to the Philippians","philippians","NT"],
  Col:["The Epistle of Paul the Apostle to the Colossians","colossians","NT"],
  "1Th":["The First Epistle of Paul the Apostle to the Thessalonians","1thessalonians","NT"],
  "2Th":["The Second Epistle of Paul the Apostle to the Thessalonians","2thessalonians","NT"],
  "1Ti":["The First Epistle of Paul the Apostle to Timothy","1timothy","NT"],
  "2Ti":["The Second Epistle of Paul the Apostle to Timothy","2timothy","NT"],
  Tit:["The Epistle of Paul the Apostle to Titus","titus","NT"],
  Phm:["The Epistle of Paul the Apostle to Philemon","philemon","NT"],
  Heb:["The Epistle of Paul the Apostle to the Hebrews","hebrews","NT"],
  Jas:["The General Epistle of James","james","NT"],
  "1Pe":["The First Epistle General of Peter","1peter","NT"],
  "2Pe":["The Second Epistle General of Peter","2peter","NT"],
  "1Jo":["The First Epistle General of John","1john","NT"],
  "2Jo":["The Second Epistle General of John","2john","NT"],
  "3Jo":["The Third Epistle General of John","3john","NT"],
  Jude:["The General Epistle of Jude","jude","NT"],
  Re:["The Revelation of St. John the Divine","revelation","NT"]
};

function italics(t) {
  // PCE convention: words supplied by the translators are printed in italics.
  return esc(t)
    .replace(/\[([^\[\]<>]{1,80}?)\]/g, "<i>$1</i>")
    .replace(/<<([^<>]+)>>/g, "<i>$1</i>")
    .replace(/\u27e8([^\u27e8\u27e9]+)\u27e9/g, "<i>$1</i>")
    .replace(/&para;/g, "<font color=\"#800000\">&para;</font>");
}
function splitTitle(t) {
  // returns {title, rest} handling nested guillemets: <<To the chief <<Musician>>, A Psalm>> text...
  if (!/^<</.test(t)) return { title: null, rest: t };
  let depth = 0, i = 0;
  while (i < t.length) {
    if (t.startsWith("<<", i)) { depth++; i += 2; continue; }
    if (t.startsWith(">>", i)) { depth--; i += 2; if (depth === 0) break; continue; }
    i++;
  }
  if (depth !== 0) return { title: null, rest: t };
  let inner = t.slice(2, i - 2).replace(/<</g, "").replace(/>>/g, "");
  return { title: inner, rest: t.slice(i).replace(/^\s+/, "") };
}

function buildBible() {
  const raw = fs.readFileSync(path.join(SRC, "TEXT-PCE.txt"), "latin1");
  const lines = raw.split(/\r*\n|\r/);
  const re = /^([A-Za-z0-9]{2,4}) (\d+):(\d+) (.*)$/;
  const data = {};
  const order = [];
  for (const l of lines) {
    const m = l.match(re);
    if (!m) continue;
    if (!data[m[1]]) { data[m[1]] = {}; order.push(m[1]); }
    if (!data[m[1]][+m[2]]) data[m[1]][+m[2]] = {};
    data[m[1]][+m[2]][+m[3]] = m[4];
  }
  mkdirp(path.join(OUT, "bible"));

  for (const ab of order) {
    const [name, slug] = BOOKS[ab];
    mkdirp(path.join(OUT, "bible", slug));
    const chs = Object.keys(data[ab]).map(Number).sort((a, b) => a - b);
    const lastCh = chs[chs.length - 1];
    for (const ch of chs) {
      let body = "";
      const vs = Object.keys(data[ab][ch]).map(Number).sort((a, b) => a - b);
      for (const v of vs) {
        let t = data[ab][ch][v];
        const sp = splitTitle(t);
        if (sp.title) {
          body += "<p><font size=\"2\"><center><i>&#9670; " + italics(sp.title) + " &#9670;</i></center></font>\n";
          t = sp.rest;
        }
        body += "<font size=\"4\"><b><a name=\"" + v + "\">" + v + "</a></b> " + italics(t) + "</font><br>\n";
      }
      // chapter list (same folder: plain filenames)
      const mkLink = (c) => c === ch ? "<b>" + c + "</b>" : "<a href=\"" + c + ".html\">" + c + "</a>";
      let chaplinks;
      if (chs.length > 30) {
        const size = chs.length > 100 ? 10 : 30;
        const blocks = [];
        for (let i = 0; i < chs.length; i += size) blocks.push(chs.slice(i, i + size).map(mkLink).join(" "));
        chaplinks = blocks.join(" &nbsp;&#183;&nbsp; ");
      } else chaplinks = chs.map(mkLink).join(" ");

      const prev = ch > 1 ? (ch - 1) + ".html" : null;
      const next = ch < lastCh ? (ch + 1) + ".html" : null;
      const chapRow = (pp, nn) => "<p><font size=\"2\" face=\"Times New Roman\">[" +
        (pp ? "<a href=\"" + pp + "\">&lt;&lt; Previous Chapter</a>" : "<font color=\"#808080\">&lt;&lt; Previous Chapter</font>") +
        "] &nbsp; [<a href=\"index.html\">" + esc(name) + "</a>] &nbsp; [" +
        (nn ? "<a href=\"" + nn + "\">Next Chapter &gt;&gt;</a>" : "<font color=\"#808080\">Next Chapter &gt;&gt;</font>") +
        "]</font></p>\n";
      const nav = navBar("../../") + chapRow(prev, next);
      const html = page(name + " " + ch + " - Authorized King James Version (Pure Cambridge Edition)",
        "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(name) + "</b></font><br>" +
        "<font size=\"4\">CHAPTER " + ch + "</font></center>\n<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\">" + chaplinks + "</font></p>\n<hr noshade size=\"1\">\n" +
        body + "\n<hr noshade size=\"1\">\n" + chapRow(prev, next) +
        "<p><font size=\"2\" face=\"Times New Roman\">Words in <i>italics</i> are supplied by the translators. " +
        "Sentences marked &#9670; are the ancient chapter headings.</font></p>",
        nav, "../../");
      fs.writeFileSync(path.join(OUT, "bible", slug, ch + ".html"), html);
    }
    // book front page (same folder level)
    const links = chs.map(c => "<a href=\"" + c + ".html\">" + c + "</a>").join(" &nbsp;");
    const html = page(name + " - King James Bible contents",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(name) + "</b></font><br>" +
      "<font size=\"2\" face=\"Times New Roman\">" + chs.length + " chapters</font></center>\n" +
      "<hr noshade size=\"1\">\n" +
      "<p>Go to a chapter:<br><font size=\"4\">" + links + "</font></p>",
      navBar("../../"), "../../");
    fs.writeFileSync(path.join(OUT, "bible", slug, "index.html"), html);
  }

  // book list (depth 1 -> relHome "../")
  const col = (ab) => {
    const [name, slug] = BOOKS[ab];
    const chs = Object.keys(data[ab]).length;
    return "<td width=\"50%\"><font size=\"4\"><a href=\"" + slug + "/index.html\">" + esc(name) + "</a></font>" +
      "<font size=\"2\"> (" + chs + " ch.)</font></td>";
  };
  const ot = order.filter(a => BOOKS[a][2] === "OT");
  const nt = order.filter(a => BOOKS[a][2] === "NT");
  const twoCol = (list) => {
    let out = "";
    for (let i = 0; i < list.length; i += 2)
      out += "<tr>" + col(list[i]) + (list[i + 1] ? col(list[i + 1]) : "<td></td>") + "</tr>\n";
    return out;
  };
  const html = page("The Authorized King James Version - Pure Cambridge Edition - contents",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE HOLY BIBLE</b></font><br>" +
    "<font size=\"4\" face=\"Times New Roman\">Authorized King James Version</font><br>" +
    "<font size=\"3\">PURE CAMBRIDGE EDITION</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">The Old Testament (39 books):</font></p>\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\" width=\"100%\">\n" + twoCol(ot) + "</table>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">The New Testament (27 books):</font></p>\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\" width=\"100%\">\n" + twoCol(nt) + "</table>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">66 books, 1,189 chapters, 31,102 verses. " +
    "The apocryphal books added by some publishers are kept in their own place: " +
    "<a href=\"../apocrypha/index.html\">The Apocrypha</a>. " +
    "Electronic text of the Pure Cambridge Edition published freely at " +
    "<a href=\"http://www.bibleprotector.com\">bibleprotector.com</a>.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(OUT, "bible", "index.html"), html);
  return order.length;
}

// =========================================================
// PART 1b — THE APOCRYPHA (King James tradition, NOT the Pure Cambridge text)
// =========================================================
const APO_DIR = "https://raw.githubusercontent.com/school-of-prophets/bible-kjv/main/content/apo/";
const APO = [
  ["1-esdras", "1 Esdras"], ["2-esdras", "2 Esdras"], ["tobit", "Tobit"], ["judith", "Judith"],
  ["esther", "The Rest of Esther (Additions to Esther)"], ["wisdom-of-solomon", "The Wisdom of Solomon"],
  ["ecclesiasticus", "Ecclesiasticus (The Wisdom of Jesus the Son of Sirach)"], ["baruch", "Baruch"],
  ["letter-of-jeremiah", "The Epistle of Jeremiah"], ["prayer-of-azariah", "The Prayer of Azariah and the Song of the Three Holy Children"],
  ["susanna", "Susanna (Bel and the Dragon, Part I)"], ["bel-and-the-dragon", "Bel and the Dragon"],
  ["prayer-of-manasseh", "The Prayer of Manasseh"], ["1-maccabees", "1 Maccabees"], ["2-maccabees", "2 Maccabees"]
];

function parseApocryphaTxt(txt) {
  // format: "chapter: N" then "N. verse text" paragraphs
  const chapters = [];
  let cur = null;
  for (const raw of txt.split(/\r*\n/)) {
    const l = raw.trim();
    if (!l) continue;
    const cm = l.match(/^chapter:\s*(?:chapter\s+)?(\d+)\s*$/i);
    if (cm) { cur = { num: +cm[1], verses: [] }; chapters.push(cur); continue; }
    if (/^viewer-path:/i.test(l) || /^---/.test(l) || /^book:/i.test(l)) continue;
    if (!cur) continue;
    const vm = l.match(/^(\d+)\.\s+(.*)$/);
    if (vm) cur.verses.push({ n: +vm[1], t: vm[2] });
    else if (cur.verses.length) cur.verses[cur.verses.length - 1].t += " " + l;
  }
  return chapters;
}

async function buildApocrypha() {
  const cache = path.join(SRC, "apocrypha");
  mkdirp(cache);
  const dir = path.join(OUT, "apocrypha");
  mkdirp(dir);
  let rows = "";
  for (const [file, title] of APO) {
    const local = path.join(cache, file + ".txt");
    if (!fs.existsSync(local)) {
      try {
        const d = await fetchUrl(APO_DIR + file + ".txt");
        fs.writeFileSync(local, d);
        await new Promise(r => setTimeout(r, 120));
      } catch (e) { rows += "<tr><td><font size=\"4\">" + esc(title) + " <font size=\"2\">(not downloaded: " + esc(e.message) + ")</font></font></td></tr>\n"; continue; }
    }
    const slug = file;
    mkdirp(path.join(dir, slug));
    const chapters = parseApocryphaTxt(fs.readFileSync(local, "utf8"));
    for (const c of chapters) {
      let body = "";
      for (const v of c.verses) body += "<font size=\"4\"><b>" + v.n + "</b> " + italics(v.t) + "</font><br>\n";
      const mkLink = (cc) => cc.num === c.num ? "<b>" + cc.num + "</b>" : "<a href=\"" + cc.num + ".html\">" + cc.num + "</a>";
      const chaplinks = chapters.map(mkLink).join(" ");
      const prevC = chapters[chapters.indexOf(c) - 1], nextC = chapters[chapters.indexOf(c) + 1];
      const html = page(title + " " + c.num + " - Apocrypha",
        "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
        "<font size=\"4\">CHAPTER " + c.num + "</font></center>\n<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\">" + chaplinks + "</font></p>\n<hr noshade size=\"1\">\n" + body,
        navBar("../../") + "<p><font size=\"2\" face=\"Times New Roman\">[" +
        (prevC ? "<a href=\"" + prevC.num + ".html\">&lt;&lt; Previous Chapter</a>" : "<font color=\"#808080\">&lt;&lt; Previous Chapter</font>") +
        "] &nbsp; [<a href=\"index.html\">" + esc(title) + "</a>] &nbsp; [" +
        (nextC ? "<a href=\"" + nextC.num + ".html\">Next Chapter &gt;&gt;</a>" : "<font color=\"#808080\">Next Chapter &gt;&gt;</font>") + "]</font></p>", "../../");
      fs.writeFileSync(path.join(dir, slug, c.num + ".html"), html);
    }
    const links = chapters.map(cc => "<a href=\"" + cc.num + ".html\">" + cc.num + "</a>").join(" &nbsp;");
    const bi = page(title + " - Apocrypha contents",
      "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font></center>\n" +
      "<p>Go to a chapter:<br><font size=\"4\">" + links + "</font></p>",
      navBar("../../"), "../../");
    fs.writeFileSync(path.join(dir, slug, "index.html"), bi);
    rows += "<tr><td><font size=\"4\"><a href=\"" + slug + "/index.html\">" + esc(title) + "</a></font>" +
      "<font size=\"2\"> (" + chapters.length + " ch.)</font></td></tr>\n";
  }
  const html = page("The Apocrypha (King James Version)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE APOCRYPHA</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">books printed with some King James Bibles, in the order of the 1611 edition</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">These books are not part of the 66 books of the Pure Cambridge Edition. " +
    "They are kept here separately, in the plain King James tradition of the text, for reference. " +
    "The Jews did not receive them into the canon; the 1611 translators set them by themselves between the testaments.</font></p>\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\">\n" + rows + "</table>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

// =========================================================
// PART 2 — NAG HAMMADI LIBRARY
// =========================================================
const LK_REPO = "Lux-Kybernetica/NAG_HAMMADI_PUBLIC_RELEASE/main/translations/";

const CODEX = [
  ["I", "Codex I (The Jung Codex)", [
    ["I,1", "The Prayer of the Apostle Paul", "NHC_I_1_PRAYER_OF_PAUL_FR_LK.md", null],
    ["I,2", "The Secret Book of James (Apocryphon of James)", "NHC_I_2_SECRET_BOOK_OF_JAMES_FR_LK.md", null],
    ["I,3", "The Gospel of Truth", "NHC_I_3_GOSPEL_OF_TRUTH_FR_LK.md", "zj-truth.json"],
    ["I,4", "The Treatise on the Resurrection", "NHC_I_4_TREATISE_ON_THE_RESURRECTION_FR_LK.md", null],
    ["I,5", "The Tripartite Tractate", "NHC_I_5_TRIPARTATE_TRACTATE_FR_LK.md", null]
  ]],
  ["II", "Codex II", [
    ["II,1", "The Apocryphon of John (The Secret Book)", "PLACEHOLDER_APOCRYPHON_OF_JOHN", null],
    ["II,2", "The Gospel of Thomas", "NHC_II_2_GOSPEL_OF_THOMAS_FR_LK.md", "zj-thomas.json"],
    ["II,3", "The Gospel of Philip", "NHC_II_3_GOSPEL_OF_PHILIP_FR_LK.md", "zj-philip.json"],
    ["II,4", "The Hypostasis of the Archons", "NHC_II_4_SUBSTANCE_OF_THE_ARCHONS_FR_LK.md", null],
    ["II,5", "On the Origin of the World", "NHC_II_5_ON_THE_ORIGIN_OF_THE_WORLD_FR_LK.md", null],
    ["II,6", "The Exegesis on the Soul", "NHC_II_6_EXEGESIS_ON_THE_SOUL_FR_LK.md", null],
    ["II,7", "The Book of Thomas the Contender", "NHC_II_7_BOOK_OF_THOMAS_THE_CONTENDER_FR_LK.md", null]
  ]],
  ["III", "Codex III", [
    ["III,1", "The Apocryphon of John (shorter recension)", "PLACEHOLDER_APOCRYPHON_OF_JOHN", null],
    ["III,2", "The Sacred Book of the Great Unseen Spirit (Gospel of the Egyptians)", "NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md", null],
    ["III,3", "Eugnostos the Blessed", "NHC_III_3_V_1_EUGNOSTOS_THE_BLESSED_FR_LK.md", null],
    ["III,4", "The Sophia of Jesus Christ", "NHC_III_4_BG_8502_3_SOPHIA_OF_JESUS_CHRIST_FR_LK.md", null],
    ["III,5", "The Dialogue of the Saviour", "NHC_III_5_DIALOGUE_OF_THE_SAVIOR_FR_LK.md", null]
  ]],
  ["IV", "Codex IV", [
    ["IV,1", "The Apocryphon of John (final recension)", "PLACEHOLDER_APOCRYPHON_OF_JOHN", null],
    ["IV,2", "The Gospel according to the Egyptians", "NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md", null],
    ["IV,3", "The Revelation of Paul (Apocalypse of Paul)", "NHC_V_2_APOCALYPSE_OF_PAUL_FR_LK.md", null]
  ]],
  ["V", "Codex V", [
    ["V,1", "Eugnostos the Blessed", "NHC_III_3_V_1_EUGNOSTOS_THE_BLESSED_FR_LK.md", null],
    ["V,2", "The Revelation of Paul (Apocalypse of Paul)", "NHC_V_2_APOCALYPSE_OF_PAUL_FR_LK.md", null],
    ["V,3", "The First Revelation of James", "NHC_V_3_TC_2_POXY_5533_FIRST_APOCALYPSE_JAMES_FR_LK.md", null],
    ["V,4", "The Second Revelation of James", "NHC_V_4_SECOND_APOCALYPSE_OF_JAMES_FR_LK.md", null],
    ["V,5", "The Revelation of Adam (Apocalypse of Adam)", "NHC_V_5_APOCALYPSE_OF_ADAM_FR_LK.md", null]
  ]],
  ["VI", "Codex VI", [
    ["VI,1", "The Acts of Peter and the Twelve Apostles", "NHC_VI_1_ACTS_OF_PETER_AND_THE_TWELVE_FR_LK.md", null],
    ["VI,2", "The Thunder, a Perfect Mind", "NHC_VI_2_THUNDER_PERFECT_MIND_FR_LK.md", null],
    ["VI,3", "The Authoritative Teaching (The Authentic Logos)", "NHC_VI_3_AUTHENTIC_LOGOS_FR_LK.md", null],
    ["VI,4", "The Concept of Our Great Power", "NHC_VI_4_IDEA_OF_OUR_GREAT_POWER_FR_LK.md", null],
    ["VI,5", "Plato, Republic 588A-589B (excerpt)", "NHC_VI_5_PLATOS_REPUBLIC_FR_LK.md", "zj-plato.json"],
    ["VI,6", "The Discourse on the Eighth and Ninth", "NHC_VI_6_DISCOURSE_ON_THE_EIGHTH_AND_NINTH_FR_LK.md", null],
    ["VI,7", "The Prayer of Thanksgiving", "NHC_VI_7_PRAYER_OF_THANKSGIVING_FR_LK.md", null],
    ["VI,8", "The Divine Word (from the Perfect Discourse)", "NHC_VI_8_EXCERPT_FROM_THE_PERFECT_DISCOURSE_FR_LK.md", null]
  ]],
  ["VII", "Codex VII", [
    ["VII,1", "The Paraphrase of Shem", "NHC_VII_1_PARAPHRASE_OF_SHEM_FR_LK.md", null],
    ["VII,2", "The Second Treatise of the Great Seth", "NHC_VII_2_SECOND_DISCOURSE_GREAT_SETH_FR_LK.md", null],
    ["VII,3", "The Revelation of Peter (Apocalypse of Peter)", "NHC_VII_3_APOCALYPSE_OF_PETER_FR_LK.md", null],
    ["VII,4", "The Teachings of Silvanus", "NHC_VII_4_TEACHINGS_OF_SILVANUS_FR_LK.md", null],
    ["VII,5", "The Three Steles of Seth", "NHC_VII_5_THREE_STELES_OF_SETH_FR_LK.md", null]
  ]],
  ["VIII", "Codex VIII", [
    ["VIII,1", "Zostrianos", "NHC_VIII_1_ZOSTRIANOS_FR_LK.md", null],
    ["VIII,2", "The Letter of Peter to Philip", "NHC_VIII_2_TC_1_LETTER_OF_PETER_TO_PHILIP_FR_LK.md", null]
  ]],
  ["IX", "Codex IX", [
    ["IX,1", "Melchizedek", "NHC_IX_1_MELCHIZEDEK_FR_LK.md", null],
    ["IX,2", "The Thought of Norea", "NHC_IX_2_THOUGHT_OF_NOREA_FR_LK.md", null],
    ["IX,3", "The Testimony of Truth", "NHC_IX_3_TESTIMONY_OF_TRUTH_FR_LK.md", null]
  ]],
  ["X", "Codex X", [
    ["X", "Marsanes", "NHC_X_MARSANES_FR_LK.md", null]
  ]],
  ["XI", "Codex XI", [
    ["XI,1", "The Interpretation of Knowledge", "NHC_XI_1_INTERPRETATION_OF_KNOWLEDGE_FR_LK.md", null],
    ["XI,2", "A Valentinian Exposition (with the Great Declaration and an Eucharist Prayer)", "NHC_XI_2_VALENTINIAN_EXPOSITION_FR_LK.md", null],
    ["XI,3", "Allogenes (The Stranger)", "NHC_XI_3_THE_STRANGER_ALLOGENES_FR_LK.md", null],
    ["XI,4", "Hypsiphrone (The Perfect Proclamation)", "NHC_XI_4_HYPSIPHRONE_FR_LK.md", null]
  ]],
  ["XII", "Codex XII", [
    ["XII,1", "The Sentences of Sextus", "NHC_XII_1_SENTENCES_OF_SEXTUS_FR_LK.md", null],
    ["XII,2", "The Forms of Prayer (fragments, cf. XIII,1)", "PLACEHOLDER_FORMS_OF_PRAYER", null]
  ]],
  ["XIII", "Codex XIII", [
    ["XIII,1", "Trimorphic Protennoia (Three Forms of First Thought)", "NHC_XIII_1_THREE_FORMS_OF_PRIMAL_THOUGHT_FR_LK.md", null],
    ["XIII,2", "On the Origin of the World (copy)", "NHC_II_5_ON_THE_ORIGIN_OF_THE_WORLD_FR_LK.md", null]
  ]]
];

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "User-Agent": "Mozilla/5.0 (offline library builder)" } }, res => {
      if (res.statusCode >= 301 && res.statusCode < 400 && res.headers.location) {
        return fetchUrl(new URL(res.headers.location, url).href).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
      const ch = []; res.on("data", c => ch.push(c));
      res.on("end", () => resolve(Buffer.concat(ch).toString("utf8")));
      res.on("error", reject);
    }).on("error", reject);
  });
}

// parse LK markdown into aligned segments with their KIND
function lkSegments(md) {
  const segs = [];
  // block: <!-- SOURCE-ID: ... --> ... <!-- KIND: x --> ... <!-- EN ... -->
  const re = /<!-- SOURCE-ID:\s*([^\n>]+?)\s*-->[\s\S]*?<!-- KIND:\s*([a-z_]+)\s*-->[\s\S]*?<!-- EN\n([\s\S]*?)\n-->/g;
  let m;
  while ((m = re.exec(md))) {
    const kind = m[2];
    let en = m[3].trim();
    if (!en) continue;
    if (kind === "footnote") continue;               // apparatus, not text
    if (/^Notes$/i.test(en)) continue;
    if (/^\[?\[?\d+\]?\]?\(#_ftn/.test(en)) continue; // stray backlinks
    if (/op\. cit\.|Magnusson, Rethinking|\bcp\. Grobel/i.test(en)) continue; // misclassified apparatus blocks
    segs.push({ id: m[1], kind, en });
  }
  if (!segs.length) {
    for (const b of md.matchAll(/<!-- EN\n([\s\S]*?)\n-->/g)) {
      let en = b[1].trim();
      if (en && !/\(#_ftn/.test(en)) segs.push({ id: "", kind: en.length < 80 && !/[.;]$/.test(en) ? "section_heading" : "primary_text", en });
    }
  }
  return segs;
}

const CCDL = "https://ccdl.claremont.edu/digital/api/singleitem/image/nha/";
let localImgs = new Set(); // ids actually mirrored under site/nag-hammadi/coptic/images
const facsimiles = {}; // slug -> [{page, id}]
const IMG_SRC = path.join(SRC, "facimg");
const IMG_OUT = path.join(OUT, "nag-hammadi", "coptic", "images");

function fetchBinary(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "User-Agent": "Mozilla/5.0 (offline library builder)" } }, res => {
      if (res.statusCode >= 301 && res.statusCode < 400 && res.headers.location) {
        return fetchBinary(new URL(res.headers.location, url).href).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
      const ch = []; res.on("data", c => ch.push(c));
      res.on("end", () => resolve(Buffer.concat(ch)));
      res.on("error", reject);
    }).on("error", reject);
  });
}

async function mirrorImages(ids) {
  mkdirp(IMG_SRC); mkdirp(IMG_OUT);
  let ok = 0, skipped = 0, failed = [];
  let queue = ids.slice();
  async function worker() {
    while (queue.length) {
      const id = queue.shift();
      const cache = path.join(IMG_SRC, id + ".jpg");
      const dest = path.join(IMG_OUT, id + ".jpg");
      if (fs.existsSync(dest)) { skipped++; continue; }
      try {
        if (!fs.existsSync(cache)) {
          const buf = await fetchBinary(CCDL + id + "/default.jpg");
          if (buf.length < 3000) throw new Error("tiny " + buf.length);
          fs.writeFileSync(cache, buf);
        }
        fs.copyFileSync(cache, dest);
        ok++;
      } catch (e) { failed.push(id + ":" + e.message); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { ok, skipped, failed };
}

// rewrite any ccdl URL in generated text to the local mirror
function localiseImages(html, relImages) {
  return html.replace(/https:\/\/ccdl\.claremont\.edu\/digital\/(?:api\/singleitem\/image\/nha|collection\/nha\/id)\/(\d+)[^"']*/g,
    m => m) // keep full match to capture id below
    .replace(/(href=")https:\/\/ccdl\.claremont\.edu\/digital\/(?:api\/singleitem\/image\/nha|collection\/nha\/id)\/(\d+)[^"]*(")/g,
      '$1' + relImages + '$2.jpg$3');
}

function collectFacsimiles(slug, texts) {
  const list = [];
  const seen = new Set();
  const push = (page, id) => {
    if (id && !seen.has(id)) { seen.add(id); list.push({ page: page || "", id }); }
  };
  for (const t of texts) {
    for (const m of t.matchAll(/\[\[\*\*(\d+?)\*\*\]\((?:https:[^)]*?\/id\/|id\/)?(\d+)[^)]*\)\]/g)) push(m[1], m[2]);
    for (const m of t.matchAll(/\u00ab(\d+)\|(\d+)\/default\.jpg\u00bb/g)) push(m[1], m[2]);
    for (const m of t.matchAll(/ccdl\.claremont\.edu[^)"'\s]*\/id\/(\d+)/g)) push("", m[1]);
    for (const m of t.matchAll(/ccdl\.claremont\.edu[^)"'\s]*\/image\/nha\/(\d+)/g)) push("", m[1]);
  }
  if (list.length) facsimiles[slug] = list;
  return list;
}

function cleanEn(en) {
  let t = esc(en);
  // strip footnote backlinks first
  t = t.replace(/\[?(\\?\[?\d+\\?\]?)\]?\(#_ftn[a-z]*\d*\)/g, "");
  t = t.replace(/\(#_ftn[a-z]*\d*\)/g, "");
  // markdown page-marker links BEFORE bold conversion: [[**13**](url)], [[A](url)], [[<b>46</b>\]](url)
  t = t.replace(/\[\[([^\]]*?)\\?\]\]\((https?:\/\/[^)]+)\)/g, function (whole, label, url) {
    const plain = label.replace(/<[^>]+>/g, "").replace(/[*\[\]\\]/g, "").trim();
    if (/ccdl\.claremont\.edu/.test(url)) {
      const id = (url.match(/(?:\/id\/|image\/nha\/)(\d+)/) || [])[1];
      if (id && localImgs.has(id)) return ' <a href="../coptic/images/' + id + '.jpg" target="_blank"><font size="1" color="#800000">[p.' + plain + ']</font></a> ';
      if (id) return ' <font size="1" color="#800000">[p.' + plain + ']</font> ';
      if (id) return ' <font size="1" color="#800000">[p.' + plain + ']</font> ';
    }
    return ' <font size="1" color="#800000">[' + plain + ']</font> ';
  });
  // remaining simple markdown links: keep the label, drop the target
  t = t.replace(/\[([^\]\[]{1,40}?)\]\((?:https?:\/\/[^)]+|#[^)]*)\)/g, function (m, label) {
    return label.replace(/<[^>]+>/g, "").replace(/[*\\\[\]]/g, "").trim();
  });
  // markdown escape leftovers
  t = t.replace(/\[\\?\]\]\((https?:\/\/[^)]+)\)/g, function (m, url) {
    const id = (url.match(/(?:\/id\/|image\/nha\/)(\d+)/) || [])[1];
    return id ? (localImgs.has(id)
      ? ' <a href="../coptic/images/' + id + '.jpg" target="_blank"><font size="1" color="#800000">[codex]</font></a> '
      : ' <font size="1" color="#800000">[codex p]</font> ') : " ";
  });
  t = t.replace(/\\\[/g, "[").replace(/\\\]/g, "]");
  t = t.replace(/「/g, "[").replace(/」/g, "]");
  t = t.replace(/\[\s*(manuscript[^\]]*|elsewhere[^\]]*)\s*\]/gi, "");
  t = t.replace(/\]\((?:https?:\/\/[^)]+|#_ftn[a-z]*\d*)\)/g, "]");
  t = t.replace(/\s*(?:Cf\.|cf\.)[^<]{0,120}?op\. cit\.[^<]{0,80}?(\.|;)/g, "$1");
  t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  t = t.replace(/\[\*(\d+)\*\]/g, ' <font size="1" color="#800000">[$1]</font> ');
  t = t.replace(/(^|\s)\*(\d+)\*(?=$|\s|[).,;:!?])/g, "$1<i>$2</i>");
  t = t.replace(/\*([^*<>\n]{1,120}?)\*/g, "<i>$1</i>");
  t = t.replace(/\\?\[(\d+)\\?\]/g, "<font size=\"1\" color=\"#800000\">[$1]</font>");
  return t.replace(/[ \t]+\n/g, "\n");
}

function renderZinnerChapters(json) {
  // othergospels zinner.json: chapters[] {title, body[]} or {title, bodies:[{name, body[]}]}
  let out = "";
  json.chapters.forEach((c, ci) => {
    const hasText = (c.body || []).some(l => l.trim()) || (c.bodies || []).some(b => (b.body || []).some(l => l.trim()));
    if (!hasText) return; // navigation-only entries in the source data
    if (c.title) out += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + esc(cleanInline(c.title)) + "</b></font></p>\n";
    (c.body || []).forEach(line => {
      if (!line.trim()) return;
      out += "<p><font size=\"4\">" + zinnerLine(line) + "</font></p>\n";
    });
    const named = (c.bodies || []).filter(b => (b.body || []).some(l => l.trim()));
    named.forEach((b, bi) => {
      if (named.length > 1 && b.name)
        out += "<p><font size=\"3\" color=\"#800000\"><i>Witness: " + esc(b.name) + "</i></font></p>\n";
      (b.body || []).forEach(line => {
        if (!line.trim()) return;
        out += "<p><font size=\"4\">" + zinnerLine(line) + "</font></p>\n";
      });
    });
    // footers (scholarly notes) intentionally NOT rendered
  });
  return out;
}
function zinnerLine(line) {
  let t = line;
  // othergospels UI widgets and wrappers, not book text
  t = t.replace(/<center>([\s\S]*?)<\/center>/gi, "$1");
  t = t.replace(/「/g, "[").replace(/」/g, "]");
  t = t.replace(/\[\s*(manuscript[^\]]*|elsewhere[^\]]*)\s*\]/gi, "");
  t = esc(t);
  t = t.replace(/\u00ab(\d+)\|(\d+)(\/default\.jpg)?\u00bb/g, (mm, pg, id) =>
    localImgs.has(id)
      ? ' <a href="../coptic/images/' + id + '.jpg" target="_blank"><font size="1" color="#800000">[p.' + pg + ']</font></a> '
      : ' <font size="1" color="#800000">[p.' + pg + ']</font> ');
  t = t.replace(/\u00ab(\d+)\|\s*\u00bb/g, ' <font size="1" color="#800000">[p.$1]</font> ');
  t = t.replace(/\u00ab(\d+)\u00bb/g, ' <font size="1" color="#800000">[p.$1]</font> ');
  for (let pass = 0; pass < 3; pass++) t = t.replace(/\{([^{}|]*?):(\d+)\}/g, "$1");  // {word:note} -> word (handles nesting)
  t = t.replace(/\{([^{}|]+)\s*\|\s*[^{}]+\}/g, "$1");   // {Thomas 2 | /thomas/#2} -> Thomas 2
  t = t.replace(/\{\s*\d*\s*\}/g, "");                    // any leftover bare braces
  t = t.replace(/&lt;r&gt;|&lt;\/r&gt;/g, "");
  t = t.replace(/\(\(([^()]+)\)\)/g, "<i>$1</i>");        // ((coptic translit))
  t = t.replace(/「/g, "[").replace(/」/g, "]");            // cjk widget brackets
  t = t.replace(/\s*(?:Cf\.|cf\.)[^<]{0,120}?op\. cit\.[^<]{0,80}?\./g, "");
  t = t.replace(/op\. cit\.[^<]{0,80}/g, "");
  t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  t = t.replace(/\[\*(\d+)\*\]/g, ' <font size="1" color="#800000">[$1]</font> ');
  t = t.replace(/(^|\s)\*(\d+)\*(?=$|\s|[).,;:!?])/g, "$1<i>$2</i>");
  t = t.replace(/\*([^*<>\n]{1,120}?)\*/g, "<i>$1</i>");
  t = t.replace(/\[(\d+)\](?!\()/g, "");                  // orphan note refs
  t = t.replace(/\uFFFD/g, "[.]");                          // unrecoverable source glyphs
  return t;
}
function cleanInline(t) {
  t = t.replace(/\s*(?:Cf\.|cf\.)[^.]{0,120}?op\. cit\.[^.]{0,80}\./g, "");
  for (let i = 0; i < 3; i++) t = t.replace(/\{([^{}|]*?):(\d+)\}/g, "$1");
  return t.replace(/\{([^{}|]+)\s*\|\s*[^{}]+\}/g, "$1").replace(/\(\(([^()]+)\)\)/g, "$1");
}

function bodyClasses(b) {
  const c = b.classes;
  if (Array.isArray(c)) return c;
  if (typeof c === "string") return c.split(/[ ,]+/).filter(Boolean);
  return [];
}
const WITNESS_LABEL = { "codex-ii": "Codex II", "codex-iv": "Codex IV", "berlin-codex": "Berlin Codex", "codex-iii": "Codex III" };
function renderZinnerJohn(j, mode) {
  // mode: "all" (full synoptic, II,1) | "short" (Codex III, III,1) | "long" (Codex IV, IV,1)
  const order = ["codex-ii", "codex-iv", "berlin-codex", "codex-iii"];
  let out = "";
  j.chapters.forEach(c => {
    if (c.title) out += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + esc(cleanInline(c.title)) + "</b></font></p>\n";
    const rank = cl => Math.min(...cl.map(k => { const i = order.indexOf(k); return i < 0 ? 9 : i; }));
    const bodies = (c.bodies || []).map(b => ({ b, cl: bodyClasses(b) }))
      .filter(x => mode === "all" ? true : mode === "short" ? x.cl.includes("codex-iii") : x.cl.includes("codex-iv") || x.cl.includes("codex-ii"))
      .sort((x, y) => rank(x.cl) - rank(y.cl));
    const showLabels = mode === "all" && bodies.length > 1;
    for (const { b, cl } of bodies) {
      if (showLabels)
        out += "<p><font size=\"3\" color=\"#800000\"><i>Witness: " + esc(cl.map(k => WITNESS_LABEL[k] || k).join(" + ")) + "</i></font></p>\n";
      for (const line of (b.body || [])) {
        if (!line.trim()) continue;
        out += "<p><font size=\"4\">" + zinnerLine(line) + "</font></p>\n";
      } // zinnerLine handles widgets and page markers
    }
  });
  return out;
}

async function buildNH() {
  const lkDir = path.join(SRC, "nhlk");
  mkdirp(lkDir);
  const nhDir = path.join(OUT, "nag-hammadi");
  const txtDir = path.join(nhDir, "texts");
  const copDir = path.join(nhDir, "coptic");
  mkdirp(txtDir); mkdirp(copDir);

  const cache = {};
  // pre-collect every facsimile id from cached sources so pages can link safely
  {
    const probe = [];
    for (const f of fs.readdirSync(lkDir)) { try { probe.push(fs.readFileSync(path.join(lkDir, f), "utf8")); } catch (e) {} }
    for (const f of fs.readdirSync(path.join(SRC, "nh"))) { if (f.startsWith("zj-")) { try { probe.push(fs.readFileSync(path.join(SRC, "nh", f), "utf8")); } catch (e) {} } }
    const ids = new Set();
    for (const t of probe) {
      for (const m of t.matchAll(/(?:\/id\/|image\/nha\/)(\d+)/g)) ids.add(m[1]);
      for (const m of t.matchAll(/\u00ab(\d+)\|(\d+)(?:\/default\.jpg)?\u00bb/g)) ids.add(m[2]);
    }
    if (ids.size) {
      console.log("pre-mirroring", ids.size, "codex images...");
      const pre = await mirrorImages([...ids]);
      console.log("images new:", pre.ok, "cached:", pre.skipped, "failed:", pre.failed.length);
    }
    localImgs = new Set(fs.readdirSync(IMG_OUT).filter(f => f.endsWith(".jpg")).map(f => f.replace(".jpg", "")));
  }
  let indexRows = "";
  let done = 0, failed = [];
  for (const [num, cname, list] of CODEX) {
    indexRows += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + cname + "</b></font><br>\n<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">\n";
    for (const [sigla, title, lkFile, richFile] of list) {
      const slug = sigla.replace(",", "").toLowerCase();
      // Apocryphon of John: synoptic Zinner JSON (public domain)
      if (lkFile === "PLACEHOLDER_APOCRYPHON_OF_JOHN") {
        const jp = path.join(SRC, "nh", "zj-john.json");
        if (fs.existsSync(jp)) {
          const j = JSON.parse(fs.readFileSync(jp, "utf8"));
          const mode = sigla === "III,1" ? "short" : sigla === "IV,1" ? "long" : "all";
          const main = renderZinnerJohn(j, mode);
          const intro = {
            all: "The complete synoptic translation: the long version as copied in Codices II and IV, set beside the Berlin Codex copy and the damaged shorter copy of Codex III, so every bracketed gap in one witness stands beside the whole words of another.",
            short: "The shorter recension of the Secret Book of John, from Nag Hammadi Codex III (the most damaged of the four copies), in the public-domain translation of Samuel Zinner. The complete longer version is at II,1.",
            long: "The long version of the Secret Book of John as found in Nag Hammadi Codex IV, virtually identical to Codex II with minor variations, in the public-domain translation of Samuel Zinner."
          }[mode];
          const html = page(title + " - Nag Hammadi Library (" + sigla + ")",
            "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
            "<font size=\"2\" face=\"Times New Roman\">Nag Hammadi Codex " + num + ", tractate " + sigla + "</font></center>\n" +
            "<hr noshade size=\"1\">\n" +
            "<p><font size=\"2\" face=\"Times New Roman\"><i>English translation from the Coptic by Samuel Zinner, edited by Mark M. Mattison, committed to the public domain. " + esc(intro) + "</i></font></p>\n" +
            "<hr noshade size=\"1\">\n" + main,
            navBar("../../"), "../../");
          fs.writeFileSync(path.join(txtDir, slug + ".html"), localiseImages(html, "../coptic/images/"));
          indexRows += "<tr><td valign=\"top\"><font size=\"3\">" + sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/" + slug + ".html\">" + esc(title) + "</a></font></td></tr>\n";
          done++;
          continue;
        }
      }
      if (lkFile === "PLACEHOLDER_FORMS_OF_PRAYER") {
        const html = page(title + " - Nag Hammadi Library (" + sigla + ")",
          "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
          "<font size=\"2\" face=\"Times New Roman\">Nag Hammadi Codex " + num + ", tractate " + sigla + "</font></center>\n" +
          "<hr noshade size=\"1\">\n" +
          "<p><font size=\"4\" face=\"Times New Roman\">Codex XII leaf 2 held fragments of a \"Forms of Prayer\" text, badly burned and torn; only a handful of lines survive, printed in the scholarly edition of Codex XII (Bahnsen/Jacobs, Nag Hammadi Studies 13, Brill 1980). The complete parallel prayer-text of the same tradition is the Trimorphic Protennoia, <a href=\"xiii1.html\">readable here (XIII,1)</a>.</font></p>",
          navBar("../../"), "../../");
        fs.writeFileSync(path.join(txtDir, slug + ".html"), html);
        indexRows += "<tr><td valign=\"top\"><font size=\"3\">" + sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/" + slug + ".html\">" + esc(title) + "</a></font></td></tr>\n";
        continue;
      }
      if (!cache[lkFile]) {
        const local = path.join(lkDir, lkFile);
        let md = "";
        if (fs.existsSync(local)) md = fs.readFileSync(local, "utf8");
        else {
          try {
            md = await fetchUrl("https://raw.githubusercontent.com/" + LK_REPO + lkFile);
            fs.writeFileSync(local, md);
            await new Promise(r => setTimeout(r, 120));
          } catch (e) { failed.push(lkFile + ": " + e.message); }
        }
        if (md) {
          const segs = lkSegments(md);
          cache[lkFile] = {
            html: segs.map(s => {
              if (s.kind === "section_heading" || s.kind === "work_title" || s.kind === "witness_heading")
                return "<p><font size=\"5\" face=\"Times New Roman\"><b>" + cleanEn(s.en) + "</b></font></p>";
              return "<p><font size=\"4\">" + cleanEn(s.en) + "</font></p>";
            }).join("\n"),
            segs
          };
          done++;
        } else cache[lkFile] = { html: "", segs: [] };
      }
      const lkHtml = cache[lkFile].html ||
        "<p><font size=\"4\">[The English text failed to download. Run build.js again with internet.]</font></p>";

      let richBody = "";
      if (richFile) {
        const rp = path.join(SRC, "nh", richFile);
        if (fs.existsSync(rp)) {
          try { richBody = renderZinnerChapters(JSON.parse(fs.readFileSync(rp, "utf8"))); } catch (e) {}
        }
      }

      // facsimile gallery from page markers found in either source
      const allTexts = [richBody, cache[lkFile].html];
      if (richFile) {
        const rp = path.join(SRC, "nh", richFile);
        if (fs.existsSync(rp)) allTexts.push(fs.readFileSync(rp, "utf8"));
      }
      allTexts.push(fs.existsSync(path.join(lkDir, lkFile)) ? fs.readFileSync(path.join(lkDir, lkFile), "utf8") : "");
      collectFacsimiles(slug, allTexts);

      const main = richBody || cache[lkFile].html;
      let extra = "";
      if (richBody && cache[lkFile].html) {
        extra = "\n<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\"><b>Appendix.</b> " +
          "The same work from the aligned corpus reading, with full codex page numbers:</font></p>\n" + cache[lkFile].html;
      }
      const fac = facsimiles[slug] ?
        "<p><font size=\"4\">The Coptic original, page by page: <a href=\"../coptic/" + slug + ".html\">manuscript facsimiles</a></font></p>\n" : "";
      const html = page(title + " - Nag Hammadi Library (" + sigla + ")",
        "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
        "<font size=\"2\" face=\"Times New Roman\">Nag Hammadi Codex " + num + ", tractate " + sigla + "</font></center>\n" +
        "<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\" face=\"Times New Roman\"><i>English translation from the Coptic by Samuel Zinner, " +
        "edited by Mark M. Mattison, committed to the public domain. " +
        "Red [p.N] marks are the codex page numbers of the manuscript.</i></font></p>\n" + fac +
        "<hr noshade size=\"1\">\n" + main + extra,
        navBar("../../"), "../../");
      fs.writeFileSync(path.join(txtDir, slug + ".html"), localiseImages(html, "../coptic/images/"));
      indexRows += "<tr><td valign=\"top\"><font size=\"3\">" + sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/" + slug + ".html\">" + esc(title) + "</a></font></td></tr>\n";
    }
    indexRows += "</table></p>\n";
  }

  // Gospel of Thomas: full Coptic transcription
  const ct = path.join(SRC, "nh", "probe-thomas-coptic.json");
  let copticRows = "";
  if (fs.existsSync(ct)) {
    const j = JSON.parse(fs.readFileSync(ct, "utf8"));
    let body = "";
    j.chapters.forEach(c => {
      if (c.title) body += "<p><font size=\"4\"><b>" + esc(c.title) + "</b></font></p>\n";
      (c.body || []).forEach(line => {
        let t = esc(line).replace(/\uFFFD/g, "[.]");
        t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
        body += "<p><font size=\"4\" face=\"Times New Roman\">" + t + "</font></p>\n";
      });
    });
    const html = page("The Gospel of Thomas in Coptic (Sahidic)",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>ⲡⲉⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ ⲕⲁⲧⲁ ⲧⲱⲙⲁⲥ</b></font><br>" +
      "<font size=\"2\">The Gospel of Thomas, the Coptic text (Sahidic), Codex II, pages 32 to 41</font></center>\n" +
      "<hr noshade size=\"1\">\n" +
      "<p><font size=\"2\" face=\"Times New Roman\">The codices were written in Coptic about AD 340. " +
      "Brackets follow the editor: [ gap in the manuscript ] ( supplied reading ) &lt; scribal error &gt;. " +
      "If boxes appear instead of letters, install a Coptic font (Antinoou, free from Coptic SCRIPTORIUM); the English pages need no special font.</font></p>\n" +
      "<hr noshade size=\"1\">\n" + body + "\n<hr noshade size=\"1\">\n" +
      "<p><font size=\"2\">Transcription from the open Coptic SCRIPTORIUM corpus (CC-BY). Photographs of every leaf sit in the " +
      "<a href=\"ii2.html\">manuscript gallery of this site</a>. " +
      "English side: <a href=\"../texts/ii2.html\">The Gospel of Thomas in English</a>.</font></p>",
      navBar("../../"), "../../");
    fs.writeFileSync(path.join(copDir, "gospel-of-thomas.html"), html);
    copticRows += "<tr><td><font size=\"4\"><a href=\"coptic/gospel-of-thomas.html\">The Gospel of Thomas (II,2)</a></font> <font size=\"2\">(full Coptic transcription)</font></td></tr>\n";
  }

  // facsimile gallery pages — download every manuscript image first, then build local pages
  const allIds = [...new Set(Object.values(facsimiles).flat().map(p => p.id))];
  // any stragglers not caught by the pre-pass
  for (const id of allIds) if (!localImgs.has(id)) { const r = await mirrorImages([id]); localImgs.add(id); }
  let facRows = "";
  for (const [slug, pages] of Object.entries(facsimiles)) {
    let body = "";
    for (const p of pages) {
      body += "<hr noshade size=\"1\">\n<p><b><a href=\"images/" + p.id + ".jpg\">" + (p.page ? "Codex page " + esc(p.page) : "Manuscript leaf") + "</a></b> " +
        "<font size=\"2\" color=\"#800000\">(opens the photograph)</font><br>" +
        "<img src=\"images/" + p.id + ".jpg\" alt=\"Nag Hammadi codex page\" width=\"520\" border=\"1\"></p>\n";
    }
    const [sigla, title] = findTractate(slug);
    const html = page(title + " - Coptic manuscript pages (" + sigla + ")",
      "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
      "<font size=\"3\">the original Coptic: photographs of the codex, Nag Hammadi Codex " + sigla + "</font></center>\n" +
      "<p><font size=\"2\" face=\"Times New Roman\">The manuscript itself, leaf by leaf. The photographs are stored on this computer with the site, " +
      "so they open without internet. Original archive: Claremont Colleges, Nag Hammadi Archive. " +
      "Reading: English translation at <a href=\"../texts/" + slug + ".html\">texts/" + slug + ".html</a>.</font></p>" +
      body, navBar("../../"), "../../");
    fs.writeFileSync(path.join(copDir, slug + ".html"), html);
    facRows += "<tr><td valign=\"top\"><font size=\"3\">" + sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"coptic/" + slug + ".html\">" + esc(title) + "</a></font> <font size=\"2\">(" + pages.length + " pages)</font></td></tr>\n";
  }
  function findTractate(slug) {
    for (const [, , list] of CODEX) for (const [sigla, title] of list)
      if (sigla.replace(",", "").toLowerCase() === slug) return [sigla, title];
    return [slug, slug];
  }

  // ---- Berlin Codex companion block ----
  let berlinRows = "";
  {
    const mary = path.join(SRC, "nh", "zj-mary.json");
    if (fs.existsSync(mary)) {
      const j = JSON.parse(fs.readFileSync(mary, "utf8"));
      const html = page("The Gospel of Mary (Berlin Codex)",
        "<center><font size=\"6\" face=\"Times New Roman\"><b>The Gospel of Mary</b></font><br>" +
        "<font size=\"2\" face=\"Times New Roman\">Berlin Codex BG 8502,1 &mdash; not part of the 1945 Nag Hammadi find</font></center>\n" +
        "<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\" face=\"Times New Roman\"><i>English translation from the Coptic by Samuel Zinner, edited by Mark M. Mattison, committed to the public domain. " +
        "This codex was found at Akhmim in the 1890s and bought in Cairo by Carl Reinhardt; it has been in the Berlin Museum since. Five pages of it are missing.</i></font></p>\n" +
        "<hr noshade size=\"1\">\n" + renderZinnerChapters(j),
        navBar("../../"), "../../");
      fs.writeFileSync(path.join(txtDir, "bg1.html"), html);
      berlinRows += "<tr><td valign=\"top\"><font size=\"3\">BG 8502,1</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/bg1.html\">The Gospel of Mary</a></font> <font size=\"2\" color=\"#800000\"><i>(unique to the Berlin Codex)</i></font></td></tr>\n";
    }
    berlinRows += "<tr><td valign=\"top\"><font size=\"3\">BG 8502,2</font></td><td>&nbsp;</td><td><font size=\"4\">The Apocryphon of John (short version) &mdash; <a href=\"texts/ii1.html\">read it inside the synoptic Apocryphon pages</a></font> <font size=\"2\" color=\"#800000\"><i>(the Berlin witness is printed there beside the Nag Hammadi copies)</i></font></td></tr>\n";
    berlinRows += "<tr><td valign=\"top\"><font size=\"3\">BG 8502,3</font></td><td>&nbsp;</td><td><font size=\"4\">The Sophia of Jesus Christ &mdash; <a href=\"texts/iii4.html\">read it at NHC III,4</a></font> <font size=\"2\" color=\"#800000\"><i>(that page carries both the Nag Hammadi and Berlin copies together)</i></font></td></tr>\n";
    const act = path.join(SRC, "nh", "bg-act-peter.txt");
    if (fs.existsSync(act)) {
      const txt = fs.readFileSync(act, "utf8");
      const bodyStart = txt.indexOf("Introduction:");
      let body = "";
      txt.slice(bodyStart).split(/\n\s*\n/).forEach(par => {
        const p = par.trim();
        if (!p) return;
        if (/^\[1\] /.test(p)) { body += "<p><font size=\"2\" color=\"#555555\"><b>Note.</b> " + italics(p.slice(4)) + "</font></p>\n"; return; }
        if (/^Note$/i.test(p)) return;
        if (/^(Introduction|Peter Heals|Peter Shares|What Happened|Conclusion)/.test(p) && p.length < 60) { body += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + italics(p) + "</b></font></p>\n"; return; }
        if (/^The Act of Peter$/.test(p)) { body += "<p><font size=\"3\"><b>" + p + "</b></font></p>\n"; return; }
        body += "<p><font size=\"4\">" + italics(p) + "</font></p>\n";
      });
      const html = page("The Act of Peter (Berlin Codex)",
        "<center><font size=\"6\" face=\"Times New Roman\"><b>The Act of Peter</b></font><br>" +
        "<font size=\"2\" face=\"Times New Roman\">Berlin Codex BG 8502,4 &mdash; not part of the 1945 Nag Hammadi find</font></center>\n" +
        "<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\" face=\"Times New Roman\"><i>English translation from the Coptic by Samuel Zinner, edited by Mark M. Mattison, committed to the public domain. " +
        "The codex was found at Akhmim in the 1890s, acquired in Cairo by Carl Reinhardt in 1896, and is in the Berlin Museum. " +
        "Two pages of this tractate (133-134) are lost; the brackets are the translator's, marking gaps and clarifications.</i></font></p>\n" +
        "<hr noshade size=\"1\">\n" + body,
        navBar("../../"), "../../");
      fs.writeFileSync(path.join(txtDir, "bg4.html"), html);
      berlinRows += "<tr><td valign=\"top\"><font size=\"3\">BG 8502,4</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/bg4.html\">The Act of Peter</a></font> <font size=\"2\" color=\"#800000\"><i>(unique to the Berlin Codex)</i></font></td></tr>\n";
    }
  }
  const berlinBlock = "<hr noshade size=\"1\">\n<p><font size=\"4\" face=\"Times New Roman\"><b>The Berlin Codex (BG 8502) &mdash; companion codex, not part of the 1945 find.</b> " +
    "Found at Akhmim in the 1890s, bought in Cairo by Carl Reinhardt in 1896. Two of its four books are unique; two are other copies of books already above, printed with them rather than twice.</font></p>\n" +
    "<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">\n" + berlinRows + "</table>\n";

  const html = page("The Nag Hammadi Library (the Gnostic Gospels)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE NAG HAMMADI LIBRARY</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the Coptic gnostic codices found near Nag Hammadi in Egypt in 1945</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Fifty-two tractates in thirteen leather-bound codices, buried in a sealed jar " +
    "about AD 390, found again in 1945. Read here in the public-domain English translations by Samuel Zinner, " +
    "with the original Coptic: the Gospel of Thomas in transcription, and photographs of the actual manuscript pages for the other works.</font></p>\n" +
    "<p><font size=\"4\">How do we know these are the real texts? <a href=\"evidence.html\">Authenticity evidence</a></font></p>\n" +
    indexRows + berlinBlock +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"5\" face=\"Times New Roman\"><b>THE ORIGINAL COPTIC</b></font></p>\n" +
    "<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">" + copticRows + facRows + "</table>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Full scholarly Coptic transcriptions of every tractate are printed in the " +
    "Nag Hammadi Studies series (Brill). Facsimiles: <a href=\"https://ccdl.claremont.edu/digital/collection/nha\">Claremont Nag Hammadi Archive</a>. " +
    "French critical edition: <a href=\"https://www.naghammadi.org\">naghammadi.org</a>.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(nhDir, "index.html"), html);
  return { done, failed };
}

// =========================================================
// PART 3 — HOME
// =========================================================
function buildHome() {
  mkdirp(OUT);
  const html = page("King James Bible and the Nag Hammadi Library",
    "<center><br>\n" +
    "<font size=\"7\" face=\"Times New Roman\"><b>&#10013; SOLA SCRIPTURA &#10013;</b></font><br>\n" +
    "<font size=\"3\" face=\"Times New Roman\">an offline reading room, opened 12 December 2026</font>\n" +
    "</center>\n<hr noshade size=\"1\"><br>\n" +
    "<table border=\"1\" cellpadding=\"10\" cellspacing=\"0\" width=\"100%\">\n" +
    "<tr>" +
    "<td width=\"25%\" bgcolor=\"#F5F5F0\"><center>\n" +
    "<font size=\"5\" face=\"Times New Roman\"><b>THE HOLY BIBLE</b></font><br>\n" +
    "<font size=\"3\">King James Version</font><br>\n" +
    "<font size=\"2\">Pure Cambridge Edition, 66 books</font><br><br>\n" +
    "<font size=\"4\">[ <a href=\"bible/index.html\">READ</a> ]</font>\n" +
    "</center></td>\n" +
    "<td width=\"25%\" bgcolor=\"#F5F5F0\"><center>\n" +
    "<font size=\"5\" face=\"Times New Roman\"><b>THE APOCRYPHA</b></font><br>\n" +
    "<font size=\"3\">1 Esdras to 2 Maccabees</font><br>\n" +
    "<font size=\"2\">in the old KJB order, outside the 66</font><br><br>\n" +
    "<font size=\"4\">[ <a href=\"apocrypha/index.html\">READ</a> ]</font>\n" +
    "</center></td>\n" +
    "<td width=\"25%\" bgcolor=\"#F5F5F0\"><center>\n" +
    "<font size=\"5\" face=\"Times New Roman\"><b>NAG HAMMADI</b></font><br>\n" +
    "<font size=\"3\">The Gnostic Codices (AD ~340)</font><br>\n" +
    "<font size=\"2\">English &amp; the Coptic originals</font><br><br>\n" +
    "<font size=\"4\">[ <a href=\"nag-hammadi/index.html\">READ</a> ]</font>\n" +
    "</center></td>\n" +
    "<td width=\"25%\" bgcolor=\"#F5F5F0\"><center>\n" +
    "<font size=\"5\" face=\"Times New Roman\"><b>PISTIS SOPHIA</b></font><br>\n" +
    "<font size=\"3\">The Askew Codex</font><br>\n" +
    "<font size=\"2\">Mead 1921 &amp; the Coptic</font><br><br>\n" +
    "<font size=\"4\">[ <a href=\"pistis-sophia/index.html\">READ</a> ]</font>\n" +
    "</center></td></tr></table><br>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">" +
    "Reader's note. The Bible text is the Pure Cambridge Edition of the King James Version. " +
    "The Apocrypha is kept apart from it, exactly as the King James translators themselves placed it. " +
    "The Nag Hammadi codices and the Pistis Sophia book are placed beside them as scripture too: the Gospel of Thomas and these other books " +
    "are living historical words. They give knowledge (gnosis) to whoever reads them with an open mind. " +
    "It is knowledge that loosens the grip of this evil physical world and lets the spark of the light within you " +
    "separate itself from the flesh and the ruler of this place. Read slowly, read often, and the kingdom is inside you. " +
    "All texts here are public domain or freely given for copying. Nothing on these pages is for sale. " +
    "The pages use no JavaScript at all. Start reading <a href=\"bible/genesis/1.html\">here</a>." +
    "</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Want a copy of everything? <a href=\"download.html\">Download the whole site as one zip file</a> (backup of all pages, images and source). Also on these shelves: <a href=\"greek/index.html\">gospels and sermons that first circulated in Greek</a>.</font></p>",
    navBar("./"), "./");
  fs.writeFileSync(path.join(OUT, "index.html"), html);
}

// strips gnosis.org page furniture (banner, nav, promos) — keeps all book text
function psBody(s) {
  let b0 = s.search(/<body[^>]*>/i); b0 = b0 < 0 ? 0 : s.indexOf(">", b0) + 1;
  let end = s.search(/<\/BODY>/i);
  let body = s.slice(b0, end < 0 ? s.length : end);
  body = body.replace(/<link[^>]*>/gi, "");
  body = body.replace(/<img[^>]*GnosticSocietyLibrary[^>]*>/gi, "");
  body = body.replace(/<p[^>]*>\s*(<br>)?\s*<\/p>/gi, "");
  body = body.replace(/<CENTER>\s*(<p[^>]*>\s*(<br>)?\s*<\/p>)*\s*(<p><font size="\+2">[\s\S]*?)?<hr>/i, "<hr>");
  body = body.replace(/<A HREF="index\.htm">Index<\/A>[^<]*&nbsp;\s*/gi, "");
  body = body.replace(/<A HREF="ps\d{3}\.htm">Previous<\/A>[^<]*&nbsp;\s*/gi, "");
  body = body.replace(/<A HREF="ps\d{3}\.htm">Next[^<]*<\/A>/gi, "");
  body = body.replace(/<p><HR>\s*<CENTER>\s*<A HREF="ps\d{3}\.htm">Next[^<]*<\/A>\s*<\/CENTER>/gi, "");
  body = body.replace(/<p[^>]*align="center"[^>]*>\s*<A HREF="http:\/\/gnosis\.org[^>]*>[\s\S]*?<\/A>\s*<\/p>/gi, "");
  return body;
}
// full gnosis page -> retro body: furniture removal + margnotes + anchors + headings + local links
function psTransform(s) {
  let body = psBody(s);
  body = body.replace(/<p[^>]*>\s*<A[^>]*HREF="https?:\/\/[^"]*"[^>]*>[\s\S]*?<\/A>\s*<\/p>/gi, "");
  body = body.replace(/<\/?CENTER>/gi, "");
  body = body.replace(/<A[^>]*HREF="https?:\/\/[^"]*"[^>]*>([\s\S]*?)<\/A>/gi, "$1");
  body = body.replace(/<span class="margnote">([\s\S]*?)<\/span>/gi,
    (m, note) => '<font size="2" color="#006600"><i>' + note.replace(/<\/?FONT[^>]*>/gi, "") + "</i></font><br>");
  body = body.replace(/<span class="rmargnote">([\s\S]*?)<\/span>/gi,
    (m, note) => "<b>" + note.replace(/<\/?FONT[^>]*>/gi, "") + "</b>&nbsp;");
  body = body.replace(/<A NAME="page_([^"]+)"><FONT[^>]*>p\.\s*([^<]+)<\/FONT><\/A>/gi,
    '<font size="1" color="#006600">[p.&nbsp;$2]</font>');
  body = body.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '<center><font size="6"><b>$1</b></font></center>');
  body = body.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '<center><font size="5"><b>$1</b></font></center>');
  body = body.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '<center><font size="4"><b>$1</b></font></center>');
  body = body.replace(/<p[^>]*>/gi, "<p>");
  body = body.replace(/href="(ps\d{3})\.htm"/gi, 'href="$1.html"');
  return body;
}

// =========================================================
// PART 2c — PISTIS SOPHIA (Askew Codex; Mead 1921 English + Coptic)
// =========================================================
function buildPistisSophia() {
  const psSrc = path.join(SRC, "ps");
  if (!fs.existsSync(psSrc)) return { pages: 0, missing: true };
  const outDir = path.join(OUT, "pistis-sophia");
  mkdirp(outDir);

  const files = fs.readdirSync(psSrc).filter(f => /^ps\d{3}\.htm$/.test(f)).sort();
  const BOOKMAP = {
    "The First Book of Pistis Sophia": "The First Book of Pistis Sophia",
    "The Second Book of Pistis Sophia": "The Second Book of Pistis Sophia",
    "A Third Book": "The Third Book of Pistis Sophia",
    "A Fourth Book": "A Fourth Book (Books of the Saviour, part I)",
    "A Fifth Book": "A Fifth Book (Books of the Saviour, part II)",
    "A Sixth Book": "A Sixth Book (Books of the Saviour, part III)"
  };

  // ---- convert a gnosis page to retro HTML ----
  const meta = [];
  for (const f of files) {
    let s = fs.readFileSync(path.join(psSrc, f), "utf8");
    const titleFull = ((s.match(/<TITLE>([^<]*)<\/TITLE>/i) || [])[1] || f).trim();
    const title = titleFull.replace(/^Pistis Sophia:\s*/, "");
    let body = psTransform(s);
    const slug = f.replace(".htm", ".html");
    // find book for this page
    const bm = titleFull.match(/(The First Book of Pistis Sophia|The Second Book of Pistis Sophia|A Third Book|A Fourth Book|A Fifth Book|A Sixth Book)/);
    const cm = titleFull.match(/Chapter\s+(\d+)/);
    let t2 = title;
    if (!t2 || /^ps\d{3}\.htm$/.test(t2)) {
      const hd = s.match(/\[([A-Z][^\]<]{4,60})\]/);
      t2 = hd ? hd[1].trim() : f.replace(".htm", "");
    }
    meta.push({ slug, title: t2, book: bm ? BOOKMAP[bm[1]] : null, chap: cm ? +cm[1] : null });
    const idx = files.indexOf(f);
    const prev = idx > 0 ? files[idx - 1].replace(".htm", ".html") : null;
    const next = idx < files.length - 1 ? files[idx + 1].replace(".htm", ".html") : null;
    const pn = (pp, nx) => "<p><font size=\"2\" face=\"Times New Roman\">[" +
      (pp ? "<a href=\"" + pp + "\">&lt;&lt; Previous</a>" : "<font color=\"#808080\">&lt;&lt; Previous</font>") +
      "] &nbsp; [<a href=\"index.html\">Contents of this book</a>] &nbsp; [" +
      (nx ? "<a href=\"" + nx + "\">Next &gt;&gt;</a>" : "<font color=\"#808080\">Next &gt;&gt;</font>") + "]</font></p>\n";
    const html = page(title + " - Pistis Sophia (Mead translation)",
      "<center><font size=\"5\" face=\"Times New Roman\"><b>PISTIS SOPHIA</b></font><br>" +
      "<font size=\"3\" face=\"Times New Roman\">" + esc(title) + "</font></center>\n" +
      "<hr noshade size=\"1\">\n" + pn(prev, next) + body +
      "<hr noshade size=\"1\">\n" + pn(prev, next) +
      "<p><font size=\"2\" face=\"Times New Roman\">Translation by G. R. S. Mead, from the revised edition of 1921 " +
      "(public domain). Green notes are the translator's running comments from the margins of the printed book. " +
      "[p. N] is the printed page of that edition.</font></p>",
      navBar("../"), "../");
    fs.writeFileSync(path.join(outDir, slug), html);
  }

  // ---- Coptic pages (Coptic SCRIPTORIUM TEI) ----
  const optDir = path.join(SRC, "pscopt");
  let copticRows = "";
  const copOut = path.join(outDir, "coptic");
  if (fs.existsSync(optDir)) {
    mkdirp(copOut);
    const xmls = fs.readdirSync(optDir).filter(f => f.endsWith(".xml")).sort();
    for (const xf of xmls) {
      const x = fs.readFileSync(path.join(optDir, xf), "utf8");
      const xtitle = (x.match(/<title[^>]*>([^<]+)<\/title>/) || [])[1] || xf;
      // paragraphs: <p n="N"> ... words in <w ...>surface</w>
      let body = "";
      const pRe = /<p[^>]*>([\s\S]*?)<\/p>/g;
      let pm;
      while ((pm = pRe.exec(x))) {
        const words = [];
        const wRe = /<w[^>]*>([\s\S]*?)<\/w>/g; let wm;
        while ((wm = wRe.exec(pm[1]))) {
          const tok = wm[1].replace(/<[^>]+>/g, "").replace(/&apos;/g, "'").trim().replace(/\s+/g, "");
          if (tok) words.push(tok);
        }
        if (words.length) body += "<p><font size=\"4\" face=\"Times New Roman\">" + esc(words.join(" ")) + "</font></p>\n";
      }
      const out = copOut + "/" + xf.replace(".xml", ".html");
      const html = page(xtitle + " - Coptic (Pistis Sophia)",
        "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(xtitle) + "</b></font><br>" +
        "<font size=\"3\">the Coptic text (Sahidic), British Museum MS Add. 5114 (Askew Codex)</font></center>\n" +
        "<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\" face=\"Times New Roman\">Transcription from the open Coptic SCRIPTORIUM corpus (CC-BY). " +
        "Every word is tagged; here only the Coptic text is shown, paragraph by paragraph. " +
        "The manuscript is one book, bound in leather, 178 leaves; the English side is " +
        "<a href=\"../index.html\">here</a>.</font></p>\n<hr noshade size=\"1\">\n" + body,
        navBar("../../"), "../../");
      fs.writeFileSync(out, html);
      const nm = xf.match(/pistis\.sophia_(.+?)\.xml/)[1].replace(/_/g, " ");
      copticRows += "<tr><td><font size=\"4\"><a href=\"coptic/" + xf.replace(".xml", ".html") + "\">" + esc(nm) + "</a></font> " +
        "<font size=\"2\">(" + (body.match(/<p>/g) || []).length + " paragraphs)</font></td></tr>\n";
    }
  }

  // ---- index ----
  const front = meta.filter(m => !m.book);
  let idxBody = "";
  const orderBooks = [
    "The First Book of Pistis Sophia", "The Second Book of Pistis Sophia", "The Third Book of Pistis Sophia",
    "A Fourth Book (Books of the Saviour, part I)", "A Fifth Book (Books of the Saviour, part II)",
    "A Sixth Book (Books of the Saviour, part III)"
  ];
  if (front.length) {
    idxBody += "<p><font size=\"4\">" + front.map(m => "<a href=\"" + m.slug + "\">" + esc(m.title) + "</a>").join(" &nbsp;&#183;&nbsp; ") + "</font></p>\n";
  }
  for (const b of orderBooks) {
    const list = meta.filter(m => m.book === b);
    if (!list.length) continue;
    idxBody += "<p><font size=\"5\" face=\"Times New Roman\"><b>" + esc(b) + "</b></font><br><font size=\"4\">" +
      list.map(m => "<a href=\"" + m.slug + "\">" + (m.chap || esc(m.title.replace(/.*Chapter\s+\d+\s*:?/i, ""))) + "</a>").join(" &nbsp;") + "</font></p>\n";
  }
  const html = page("Pistis Sophia - contents",
    "<center><font size=\"7\" face=\"Times New Roman\"><b>PISTIS SOPHIA</b></font><br>" +
    "<font size=\"4\" face=\"Times New Roman\">the Pistis Sophia book of the Askew Codex, in the English of G. R. S. Mead (1921) and in the Coptic original</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">This book is not one of the thirteen Nag Hammadi codices &mdash; it came from the same soil of Egypt a thousand years earlier in history and much later in fortune: " +
    "bought in the eighteenth century, it has lain in the British Museum ever since as MS Add. 5114. In it the risen Jesus opens to his disciples the regions of light, the fall and the repentance of Pistis Sophia, and the " +
    "way of the soul upward. Read it with the same mind as the codices beside it: it is knowledge, and knowledge sets free.</font></p>\n" +
    idxBody +
    (copticRows ? "<hr noshade size=\"1\">\n<p><font size=\"5\" face=\"Times New Roman\"><b>THE COPTIC ORIGINAL</b></font><br>\n<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">" + copticRows + "</table></p>\n" : "") +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">English: Mead, <i>Pistis Sophia</i>, revised edition 1921 (public domain; text via the Gnostic Society Library, gnosis.org). " +
    "Coptic: Coptic SCRIPTORIUM corpus (CC-BY). The British Museum published a facsimile in 1938.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  return { pages: meta.length, coptic: copticRows ? (copticRows.match(/<tr>/g) || []).length : 0 };
}

// =========================================================
// PART 3b — DOWNLOAD PAGE (backup of everything)
// =========================================================
function countHtml(dirPath) {
  let n = 0;
  (function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (f.name.endsWith(".html")) n++; } })(dirPath);
  return n;
}
function buildDownload() {
  const total = countHtml(OUT) + 1; // + this page
  let photos = 0;
  try { photos = fs.readdirSync(path.join(OUT, "nag-hammadi", "coptic", "images")).filter(f => f.endsWith(".jpg")).length; } catch (e) {}
  const html = page("Download - the whole site as one file",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>DOWNLOAD</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">this entire library as a single file, for keeping</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Everything you are reading here: all " + total.toLocaleString("en-GB") + " pages, the Bible, the Apocrypha, " +
    "the Nag Hammadi codices, Pistis Sophia, the Coptic, the manuscript photographs, and the source code that builds it, " +
    "fits in one zip file. Download it once, keep it forever, give it to someone else. It opens with any browser, needs no internet, " +
    "no installation, no permission.</font></p>\n" +
    "<table border=\"1\" cellpadding=\"8\" cellspacing=\"0\">\n" +
    "<tr><td><font size=\"4\"><b>freeandopenbible-full.zip</b> (189 MB)</font><br>" +
    "<font size=\"2\">The complete site: every page plus all " + photos + " codex photographs plus build.js, README and LICENSE.</font><br>" +
    "<font size=\"4\">[ <a href=\"https://github.com/moon440/freeandopenbible/releases/download/v1.0.2/freeandopenbible-full.zip\">download from GitHub</a> ]</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><b>release-text.zip</b> (4.9 MB)</font><br>" +
    "<font size=\"2\">The whole readable library without the manuscript photographs. All text, all links, everything still works offline.</font><br>" +
    "<font size=\"4\">[ <a href=\"https://github.com/moon440/freeandopenbible/releases/download/v1.0.2/release-text.zip\">download from GitHub</a> ] " +
    "[ <a href=\"https://web.archive.org/web/20261212034456/https://github.com/moon440/freeandopenbible/releases/download/v1.0.2/release-text.zip\">same file, archived copy at the Internet Archive</a> ]</font></td></tr>\n" +
    "</table>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Why a download page: so the library survives. If this site ever goes down, the zip still opens. " +
    "The pages are also kept at the Internet Archive one by one " +
    "(<a href=\"https://web.archive.org/web/2026/https://moon440.github.io/freeandopenbible/\">archive of the home page</a>) " +
    "and the full source is at <a href=\"https://github.com/moon440/freeandopenbible\">github.com/moon440/freeandopenbible</a>. " +
    "Every text here is public domain or freely given. Copy these files, burn them to disc, hand them to someone. That is the point.</font></p>",
    navBar("./"), "./");
  fs.writeFileSync(path.join(OUT, "download.html"), html);
}

// ---------- authenticity evidence page ----------
function buildEvidence() {
  const rows = [];
  for (const [num, cname, list] of CODEX) {
    for (const [sigla, title, lkFile, richFile] of list) {
      if (lkFile === "PLACEHOLDER_APOCRYPHON_OF_JOHN") { rows.push({ sigla, title, witnesses: "NHC II,1 + NHC III,1 + NHC IV,1 + BG 8502,2 (four copies, synoptic)", note: "Samuel Zinner | synoptic JSON | embedded in full on this site" }); continue; }
      const local = path.join(SRC, "nhlk", lkFile);
      if (!fs.existsSync(local)) continue;
      const md = fs.readFileSync(local, "utf8");
      const w = [...new Set([...md.matchAll(/witness:\s*"([^"]+)"/g)].map(m => m[1]))].join(" + ");
      const tr = (md.match(/source_translator:\s*"([^"]+)"/) || [])[1] || "?";
      const sha = (md.match(/source_sha256:\s*"([0-9a-f]{16})/) || [])[1] || "";
      const last = [...md.matchAll(/<!-- KIND: primary_text -->[\s\S]*?<!-- EN\n([\s\S]*?)\n-->/g)]
        .filter(x => !/op\. cit\.|^\s*\[?\d*\]?\s*\(#_ftn/i.test(x[1]) && x[1].trim().length > 3).pop();
      let closing = last ? last[1].replace(/\[\[[^\]]*\]\]\([^)]*\)/g, " ").replace(/\[[^\]]*\]\([^)]*\)/g, "$1").replace(/\[[^\]]*\]\(#[^)]*\)/g, "").replace(/\]\([^)]*\)/g, "").replace(/\*+/g, "").replace(/\s+/g, " ").trim() : "";
      if (closing.length > 140) closing = "..." + closing.slice(-140);
      rows.push({ sigla, title, witnesses: w, note: tr + (sha ? " | sha256:" + sha + "..." : ""), closing });
    }
  }
  let body = "";
  for (const r of rows) {
    body += "<tr><td valign=\"top\"><font size=\"3\">" + r.sigla + "</font></td>" +
      "<td valign=\"top\"><font size=\"3\">" + esc(r.title) + "</font></td>" +
      "<td valign=\"top\"><font size=\"3\" color=\"#800000\">" + esc(r.witnesses) + "</font></td>" +
      "<td valign=\"top\"><font size=\"2\">" + esc(r.note) + "</font></td></tr>\n";
    if (r.closing) body += "<tr><td></td><td colspan=\"3\"><font size=\"2\" color=\"#555555\"><i>ends: \u201c" + esc(r.closing) + "\u201d</i></font></td></tr>\n";
  }
  const html = page("Authenticity of these texts - evidence",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>HOW DO WE KNOW THESE ARE THE REAL TEXTS?</b></font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Five independent checks, all reproducible:</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>1. The manuscripts themselves.</b> Every page of every codex is photographed in the Claremont Nag Hammadi Archive " +
    "(<a href=\"https://ccdl.claremont.edu/digital/collection/nha\">ccdl.claremont.edu/digital/collection/nha</a>), the institution that houses the codices since 1975. " +
    "The photographs on this site are those pages. Anyone can compare the words below against the ink.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>2. The translators' own declaration.</b> Luminescence, L.L.C. (Mark M. Mattison, editor) states on its Nag Hammadi page: " +
    "\u201cThe following new English translations have been committed to the public domain and may be freely copied and used, changed or unchanged, for any purpose. " +
    "These translations from the Coptic are by Samuel Zinner and were edited by Mark M. Mattison.\u201d " +
    "(<a href=\"https://www.luminescence-llc.net/nag-hammadi\">luminescence-llc.net/nag-hammadi</a>)</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>3. Machine-readable provenance.</b> Each text file in the aligned corpus this site builds from carries its own metadata: " +
    "which codex witness it translates, the translator's name, and the SHA-256 fingerprint of the source file at translation time. The table below is generated from that metadata, not typed by hand.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>4. The codex colophons.</b> Ancient books end by naming themselves. The closing lines of each tractate (shown below, where preserved) " +
    "match the titles handed down in the standard scholarly editions (the Nag Hammadi Studies series, Brill, and the French critical edition at naghammadi.org).</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>5. Torn pages.</b> The brackets [ . . . ] you see throughout are honest scholarship, not gaps in this copy: the manuscripts are damaged. " +
    "Where one codex is torn, another copy of the same book fills the hole (the Apocryphon of John survives in four copies, the First Apocalypse of James in three, Eugnostos in two). " +
    "The facsimile galleries show the actual damaged leaves.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>Is the translation itself reputable?</b> Samuel Zinner holds a Ph.D. from the University of Nebraska-Lincoln (2002) with eighteen credit hours of graduate Greek plus Coptic text work, has served as a peer-review referee for academic journals, and published his monograph <i>The Gospel of Thomas: In the Light of Early Jewish, Christian and Islamic Esoteric Trajectories</i> (Matheson Trust, 2011). His Nag Hammadi work was edited by Mark M. Mattison, editor of the Other Gospels research site, with the explicit purpose above: a translation free enough for anyone to copy. Where his rendering differs from the standard scholarly ones (for example, \"he wrote them, even Judah the Twin\" for the Coptic of Thomas 1, where Lambdin wrote \"Didymos Judas Thomas wrote them down\"), it is not error: the Coptic is genuinely ambiguous, and Zinner prints such choices openly with notes. Compare any passage against the manuscript photographs on this site: the translation follows the ink.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>Pistis Sophia</b> is a different manuscript with its own paper trail: one codex, British Library Add MS 10164 (the Askew Codex), " +
    "bought by the British Museum in 1785, photographed and published in full by Mead in 1921 and in a French critical edition today. Mead's own account of that history is on the Introduction page of this site.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>The King James text</b> is the Pure Cambridge Edition as published by bibleprotector.com, whose editor Matthew Verschuur documents the " +
    "edition's derivation from 20th-century Cambridge University Press Bibles; the site's electronic text was verified here verse-by-verse against that file (31,102 of 31,102 exact).</font></p>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>Tractate register</b> (generated from the corpus metadata):</font></p>\n" +
    "<table border=\"0\" cellpadding=\"3\" cellspacing=\"1\" width=\"100%\">\n" +
    "<tr bgcolor=\"#EFE4BE\"><td><font size=\"2\"><b>Sigla</b></font></td><td><font size=\"2\"><b>Title on this site</b></font></td>" +
    "<td><font size=\"2\"><b>Manuscript witnesses declared in source</b></font></td><td><font size=\"2\"><b>Translator / file fingerprint</b></font></td></tr>\n" +
    body + "</table>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(OUT, "nag-hammadi", "evidence.html"), html);
}

// turn every external hyperlink into plain text (offline purity); download.html keeps its links
function defangLinks(dirPath, skip) {
  let n = 0;
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith(".html") && p !== skip) {
        let s = fs.readFileSync(p, "utf8");
        const before = s;
        s = s.replace(/<a href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, url, text) => {
          n++;
          const t = text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
          // if the link text already IS the url (or the bare domain of it), print once
          if (!t || t.replace(/^www\./, "") === url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) return url;
          if (url.replace(/^https?:\/\/(www\.)?/, "").startsWith(t.replace(/^www\./, "")) && t.length > 8) return url;
          return t + " (" + url + ")";
        });
        if (s !== before) fs.writeFileSync(p, s);
      }
    }
  })(dirPath);
  return n;
}

// Mattison PD gospel translations (markdown from gospels.net mirror) -> offline HTML
function mattisonMd(md) {
  let t = md.replace(/^<!--[\s\S]*?-->\s*/m, "");            // source comment
  t = t.replace(/^The following translation has been committed to the public domain[^]*?manuscript information[^.]*\.\s*/im, "");
  t = t.split(/\n/).filter(l => !/^\s*$/.test(l) || true);
  let html = "";
  t.join("\n").split(/\n{2,}/).forEach(block => {
    const b0 = block.trim();
    if (!b0) return;
    // heading blocks render standalone
    const hm = b0.match(/^(#{1,3})\s+(.*)$/);
    if (hm && !b0.includes("\n")) {
      const txt = esc(hm[2].replace(/\*+/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
      if (hm[1] === "#") html += "<p><font size=\"5\" face=\"Times New Roman\"><b>" + txt + "</b></font></p>\n";
      else if (hm[1] === "##") html += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + txt + "</b></font></p>\n";
      else html += "<p><font size=\"3\" color=\"#800000\"><i>" + txt + "</i></font></p>\n";
      return;
    }
    let b = esc(b0);
    b = b.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");           // links -> plain text
    b = b.replace(/\*\*\*([^*]+)\*\*\*/g, "<b><i>$1</i></b>");
    b = b.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    b = b.replace(/\*([^*<]+)\*/g, "<i>$1</i>");
    b = b.replace(/^(#{1,3})\s+(.*)$/gm, "<b>$2</b>");
    html += "<p><font size=\"4\">" + b + "</font></p>\n";
  });
  return html;
}

// =========================================================
// PART 2d — IN THE ORIGINAL GREEK
// =========================================================
function fffBody(html) {
  let b = html.slice(html.indexOf("<BODY>") >= 0 ? html.indexOf("<BODY>") + 6 : 0);
  const endi = b.search(/<\/BODY>/i);
  if (endi > 0) b = b.slice(0, endi);
  // drop header CENTER (nav + title + amazon) up to second HR
  b = b.replace(/^[\s\S]*?<HR>[\s\S]*?<HR>/i, "");
  // drop footer: last HR onwards
  const lastHr = b.lastIndexOf("<HR");
  if (lastHr > 0) b = b.slice(0, lastHr);
  // strip intra-book navigation anchors, keep their text
  b = b.replace(/<A HREF="fff\d+\.htm"[^>]*>([\s\S]*?)<\/A>/gi, "$1");
  b = b.replace(/<A HREF="index\.htm"[^>]*>([\s\S]*?)<\/A>/gi, "$1");
  return psTransform("<body>" + b + "</body>");
}
function dclpGreek(xml) {
  const m = xml.match(/<div[^>]*type="edition"[^>]*>([\s\S]*)<\/div>/);
  let t = m ? m[1] : xml;
  // apparatus: keep the lemma, drop variant readings entirely (loop handles nesting)
  for (let guard = 0; guard < 50; guard++) {
    const ai = t.indexOf("<app");
    if (ai < 0) break;
    const close = t.indexOf("</app>", ai);
    if (close < 0) break;
    const inner = t.slice(ai, close + 6);
    const lem = inner.match(/<lem[^>]*>([\s\S]*?)<\/lem>/);
    t = t.slice(0, ai) + (lem ? lem[1] : "") + t.slice(close + 6);
  }
  t = t.replace(/<note[^>]*>[\s\S]*?<\/note>/g, " ");
  t = t.replace(/<wit[^>]*>[\s\S]*?<\/wit>/g, " ");
  t = t.replace(/<choice>\s*<reg>([\s\S]*?)<\/reg>\s*<orig>[\s\S]*?<\/orig>\s*<\/choice>/g, "$1");
  t = t.replace(/<supplied[^>]*>([\s\S]*?)<\/supplied>/g, "[$1]");
  t = t.replace(/<gap[^>]*extent="(\d+)"[^>]*\/>/g, (mm, n) => "[. ".repeat(Math.min(+n, 20)) + "]");
  t = t.replace(/<unclear[^>]*>([\s\S]*?)<\/unclear>/g, "$1");
  t = t.replace(/<lb[^>]*\/>/g, " ").replace(/<ab>/g, "\n").replace(/<\/ab>/g, "\n");
  t = t.replace(/<head>([\s\S]*?)<\/head>/g, "\n$1\n");
  t = t.replace(/<[^>]+>/g, "");
  return t.replace(/&alpha;/g, "\u03b1").replace(/&#\d+;/g, "")
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}
function buildGreek() {
  const outDir = path.join(OUT, "greek");
  mkdirp(outDir);
  const greek = (s) => (s.match(/[\u0386-\u03ff\u2c80-\u2cff]/g) || []).length;
  const noteAnti = "<p><font size=\"2\" face=\"Times New Roman\" color=\"#800000\"><i>These words survive because anti-Gnostic writers quoted them in books written to refute them. The gnostic text has been extracted from its enemy's book and stands here by itself, without the attack.</i></font></p>\n";
  const pages = [];
  function emit(file, title, subtitle, bodyHtml, extraNote) {
    const html = page(title + " - The Greek Gospels",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
      "<font size=\"3\" face=\"Times New Roman\">" + (subtitle || "") + "</font></center>\n<hr noshade size=\"1\">\n" +
      (extraNote || "") + bodyHtml,
      navBar("../"), "../");
    fs.writeFileSync(path.join(outDir, file), html);
    pages.push(file);
  }
  // 1. Thomas Greek fragments: DCLP xml + Mead english (fff72)
  const oxy = [["62840", "P.Oxy 654 &mdash; sayings 1&ndash;7 (3rd century)"], ["62838", "P.Oxy 1 &mdash; sayings 26&ndash;33 and 77 (3rd century)"], ["62839", "P.Oxy 655 &mdash; sayings 24(?), 36&ndash;39 (3rd century)"]];
  let gbody = "";
  for (const [id, label] of oxy) {
    const xml = fs.readFileSync(path.join(SRC, "greek", id + ".xml"), "utf8");
    const gr = dclpGreek(xml);
    gbody += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + label + "</b></font></p>\n" +
      "<p><font size=\"4\" face=\"Times New Roman\">" + esc(gr) + "</font></p>\n<hr noshade size=\"1\">\n";
  }
  const fff72 = fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff72.htm"), "utf8"));
  emit("logia.html", "The Gospel of Thomas in Greek", "three papyrus fragments, c. AD 200&ndash;300, found at Oxyrhynchus &mdash; older than the Coptic book",
    "<p><font size=\"4\" face=\"Times New Roman\">Before the Gospel of Thomas was ever copied into Coptic, it circulated in Greek. Three papyrus scraps survive from the rubbish town of Oxyrhynchus &mdash; found in 1897, a lifetime before the Nag Hammadi jar. They hold parts of sayings 1&ndash;7, 24, 26&ndash;39 and 77. The Coptic version of the whole book is <a href=\"../nag-hammadi/texts/ii2.html\">here</a>; where the two agree, you are reading the same words 1,500 years apart.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Greek text: the Oxyrhynchus papyri editions (Grenfell &amp; Hunt), transcribed in the open DCLP corpus (CC-BY). The brackets [ ] mark holes in the papyrus.</font></p>\n<hr noshade size=\"1\">\n" + gbody +
    "<p><font size=\"5\" face=\"Times New Roman\"><b>English, from Mead</b></font></p>\n" + fff72, null);
  // 2. Naassenes
  emit("naassenes.html", "The Sermon of the Naassenes - English from the Greek", "a gnostic sermon quoted in Greek by the anti-Gnostic Hippolytus, c. AD 220 &mdash; the oldest gnostic sermon we have",
    fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff27.htm"), "utf8")), noteAnti);
  // 3. Peratae
  emit("peratae.html", "The Peratic Prologue - English from the Greek", "gnostic writings preserved in Greek inside Hippolytus' attack, c. AD 220",
    fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff28.htm"), "utf8")), noteAnti);
  // 4. Ophites
  emit("ophites.html", "The Ophite Gospels - English from the Greek", "the serpent-worshippers' gospels, quoted by their enemies (Irenaeus c. 180, Epiphanius c. 375)",
    fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff24.htm"), "utf8")) +
    "<hr noshade size=\"1\">\n" + fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff26.htm"), "utf8")), noteAnti);
  // 5. Valentinus himself
  let vbody = "";
  for (const p of ["fff42", "fff43", "fff44", "fff45", "fff46", "fff47", "fff48", "fff50", "fff51"]) {
    vbody += fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-" + p + ".htm"), "utf8")) + "\n";
  }
  emit("valentinus.html", "Valentinus: Letters and a Psalm - English from the Greek", "the words of the great teacher himself (c. AD 140&ndash;160), quoted mostly by Clement of Alexandria, who admired him",
    vbody, null);
  // 6. Gospel of Peter: Mead (1900) + Mattison PD translation
  const ptm = path.join(SRC, "greek", "peter-mattison.md");
  emit("peter.html", "The Gospel of Peter - English from the Greek", "the Akhmim fragment, in Greek, c. AD 800 copy of a 2nd-century book &mdash; the walking cross gospel",
    fffBody(fs.readFileSync(path.join(SRC, "nh", "mead-fff71.htm"), "utf8")) +
    (fs.existsSync(ptm) ? "<hr noshade size=\"1\">\n<p><font size=\"5\" face=\"Times New Roman\"><b>The same gospel, newer translation</b></font></p>\n" + mattisonMd(fs.readFileSync(ptm, "utf8")) : ""), null);
  // 7. Egerton gospel: Mattison PD English + note on the Greek
  const egm = path.join(SRC, "greek", "egerton-mattison.md");
  const egText = fs.existsSync(egm) ? mattisonMd(fs.readFileSync(egm, "utf8")) : "";
  emit("egerton.html", "The Egerton Gospel - English from the Greek", "papyrus fragments, c. AD 150, in the British Library &mdash; a gospel independent of the four",
    "<p><font size=\"4\" face=\"Times New Roman\">Three small leaves, copied about AD 150 &mdash; among the oldest gospel fragments in existence, older than any complete canonical book. They were found at Oxyrhynchus and bought by the British Museum in 1934; a Cologne fragment joins the same codex. The papyrus itself is public domain and its photographs are in the British Library; the transcription of the Greek letters was printed by Bell and Skeat (1935), out of print and not yet openly digitised, so the Greek stands described rather than retranscribed here. What follows is the public-domain English translation by Mark M. Mattison, dedicated to the public domain by the translator, made from Bernhard's critical Greek edition.</font></p>\n" +
    "<hr noshade size=\"1\">\n" + egText, null);
  // 8. Gospel of the Savior: Greek-only stub replaced with Mattison PD sayings (P.Oxy 5575 joins P.Oxy 840)
  const svm = path.join(SRC, "greek", "oxy5575-mattison.md");
  const svText = fs.existsSync(svm) ? mattisonMd(fs.readFileSync(svm, "utf8")) : "";
  emit("soter.html", "The Gospel of the Savior - English from the Greek", "P.Oxy 840 and 5575 &mdash; the Lord's Last Supper discourses, 3rd-century papyri",
    "<p><font size=\"4\" face=\"Times New Roman\">Hunt found two leaves in 1905 and published them in 1920 as &ldquo;the most important addition to early Christian literature&rdquo; of his career: Jesus at table with the twelve, foretelling his passion, one disciple after another refusing the cup &mdash; and a whole further saying, &ldquo;the words which the living Lord spoke upon the cross,&rdquo; which no gospel book contains. A fourth fragment (P.Oxy 5575) joined them in 2015. The papyri are public domain; their full Greek transcription (P.Oxy IV, 1920) is out of print and its scans carry no readable Greek layer, so the Greek stands described here, with the public-domain English translation of Mark M. Mattison, dedicated to the public domain by the translator, covering the new fragment.</font></p>\n" +
    "<hr noshade size=\"1\">\n" + svText, null);
  // index
  const idx = page("The Greek Gospels - gnostic and apocryphal texts from Greek sources",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE GREEK GOSPELS</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the gospels and sermons that first circulated in Greek &mdash; the Thomas papyri in their own language, the rest in public-domain English from the Greek</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Nag Hammadi and the Berlin and Askew codices are Coptic. But older still: papyrus scraps of Thomas in Greek from Oxyrhynchus, the Naassene sermon preserved inside an attack upon it, Valentinus' own letters, the Gospel of Peter, the Egerton gospel. Where the Greek survives in open digital transcriptions it is printed here in full (the Thomas papyri); elsewhere these pages carry the public-domain English of G.R.S. Mead (1900&ndash;1921) and Mark M. Mattison, translated from the Greek, each page saying plainly which it is.</font></p>\n" +
    noteAnti +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\">\n" +
    "<tr><td><font size=\"4\"><a href=\"logia.html\">The Gospel of Thomas in Greek</a></font></td><td><font size=\"2\">&nbsp;THE GREEK ITSELF: Oxyrhynchus papyri, c. AD 200&ndash;300, + Mead's English</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"naassenes.html\">The Sermon of the Naassenes</a></font></td><td><font size=\"2\">&nbsp;English from the Greek sermon via Hippolytus, c. AD 220</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"peratae.html\">The Peratic Prologue</a></font></td><td><font size=\"2\">&nbsp;English from the Greek via Hippolytus, c. AD 220</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"ophites.html\">The Ophite Gospels</a></font></td><td><font size=\"2\">&nbsp;English from Greek quoted by Irenaeus and Epiphanius</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"valentinus.html\">Valentinus: Letters and a Psalm</a></font></td><td><font size=\"2\">&nbsp;English from the teacher's own Greek, c. AD 150</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"peter.html\">The Gospel of Peter</a></font></td><td><font size=\"2\">&nbsp;English from the Akhmim Greek fragment</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"egerton.html\">The Egerton Gospel</a></font></td><td><font size=\"2\">&nbsp;English from the c. AD 150 Greek papyri, British Library</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"soter.html\">The Gospel of the Savior</a></font></td><td><font size=\"2\">&nbsp;English from P.Oxy 840/5575 Greek, Last Supper discourses</font></td></tr>\n" +
    "</table>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Greek transcriptions: the open DCLP papyri.info corpus (CC-BY) for the papyri; Mead's <i>Fragments of a Faith Forgotten</i> (1900) and <i>The Gospel According to Peter</i> chapter for the English &mdash; all public domain. The papyri themselves died of old age; nobody's permission is needed to read them.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(outDir, "index.html"), idx);
  return pages.length + 1;
}

// =========================================================
async function main() {
  if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
  mkdirp(OUT);
  makeTexture(path.join(OUT, "texture.png"));
  const books = buildBible();
  await buildApocrypha();
  const nh = await buildNH();
  const ps = buildPistisSophia();
  const grk = buildGreek();
  buildHome();
  buildEvidence();
  const def = defangLinks(OUT, path.join(OUT, "download.html"));
  console.log("external links defanged to plain text:", def);
  // sitemap + robots (always regenerated with the site)
  {
    const BASE = "https://moon440.github.io/freeandopenbible/";
    const urls = [];
    (function w(d) {
      for (const f of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const p = path.join(d, f.name);
        if (f.isDirectory()) w(p);
        else if (f.name.endsWith(".html")) urls.push(BASE + path.relative(OUT, p).replace(/\\/g, "/"));
      }
    })(OUT);
    fs.writeFileSync(path.join(OUT, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(u => "  <url><loc>" + u + "</loc></url>").join("\n") + "\n</urlset>\n");
    fs.writeFileSync(path.join(OUT, "robots.txt"),
      "User-agent: *\nAllow: /\nSitemap: " + BASE + "sitemap.xml\n");
    console.log("sitemap urls:", urls.length);
  }
  buildDownload();
  console.log("KJV books:", books);
  console.log("NH english sources:", nh.done, nh.failed.length ? "FAILED: " + nh.failed.join("; ") : "");
  console.log("Facsimile galleries:", Object.keys(facsimiles).length);
  console.log("Pistis Sophia pages:", ps.pages, "coptic:", ps.coptic);
  console.log("Greek pages:", grk);
  console.log("Site written to", OUT);
}
// =========================================================
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
function refreshLocalImgs(dir) { try { localImgs = new Set(fs.readdirSync(dir).filter(f => f.endsWith(".jpg")).map(f => f.replace(".jpg", ""))); } catch (e) {} }
module.exports = { cleanEn, lkSegments, renderZinnerChapters, zinnerLine, esc, CODEX, LK_REPO, APO, parseApocryphaTxt, italics, psBody, psTransform, navBar, splitTitle, cleanInline, renderZinnerJohn, fffBody, dclpGreek, mattisonMd, refreshLocalImgs };
