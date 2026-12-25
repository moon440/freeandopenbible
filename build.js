// build.js — regenerates the whole site (KJV Pure Cambridge + Apocrypha + Nag Hammadi library)
// Run:  node build.js     (needs internet only the first time, for the downloads)
"use strict";
const fs = require("fs");
const path = require("path");
const https = require("https");

const ROOT = __dirname;
const { toPrint, PISTIS_SOPHIA, FRAGMENTS, PEARL_MEAD, PEARL_WRIGHT } = require("./print-corrections.js");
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
    "Last updated 25 December 2026.</font></p>" + NL +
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
    "<a href=\"" + relHome + "greek/index.html\">Greek Gospels</a>] &nbsp; [" +
    "<a href=\"" + relHome + "hermetica/index.html\">Hermetica</a>] &nbsp; [" +
    "<a href=\"" + relHome + "gnostic/index.html\">More Gnostic Scriptures</a>]" +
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
    // <<...>> inside a verse = a subscription (Paul's closing notes, "THE END").
    // esc() has already turned << >> into entities, so match those. The note is set
    // in italics on its own line, as printed; supplied words inside it go upright.
    .replace(/&lt;&lt;([\s\S]+?)&gt;&gt;/g, (m, inner) =>
      "<br><font size=\"3\"><i>" + inner.replace(/^\[([\s\S]*)\]$/, "$1").replace(/<i>([^<]*)<\/i>/g, "</i>$1<i>") + "</i></font>")
    .replace(/\u27e8([^\u27e8\u27e9]+)\u27e9/g, "<i>$1</i>")
    .replace(/&para;/g, "<font color=\"#800000\">&para;</font>");
}

// TEXT-PCE.txt is a Windows-1252 file (bibleprotector.com, 2010). Bytes 0x80-0x9F are
// printable characters there (0x92 = right single quote / apostrophe, 0x97 = em dash);
// reading the file as ISO-8859-1 turned them into invisible C1 control codes.
const CP1252_HI = "\u20ac\ufffd\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\ufffd\u017d\ufffd" +
  "\ufffd\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\ufffd\u017e\u0178";
function decodeCp1252(buf) {
  let s = "";
  for (const b of buf) s += (b >= 0x80 && b < 0xa0) ? CP1252_HI[b - 0x80] : String.fromCharCode(b);
  if (s.includes("\ufffd")) throw new Error("byte undefined in Windows-1252 found in source");
  return s;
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
  const raw = decodeCp1252(fs.readFileSync(path.join(SRC, "TEXT-PCE.txt")));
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
          // upright, as in the printed Bible: only the words the translators supplied (e.g. "A Psalm") are italic
          body += "<p><font size=\"2\"><center>&#9670; " + italics(sp.title) + " &#9670;</center></font>\n";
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
    "<a href=\"http://www.bibleprotector.com\">bibleprotector.com</a>.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Exactness: every verse is the source file's text letter for letter, checked verse by verse " +
    "(31,102 of 31,102). The source file is in the Windows-1252 character set: its apostrophe (&#8217;, as in <i>Noah&#8217;s</i>) and the dash of Exodus 32:32 " +
    "are shown here as those very characters. Square brackets in the file mark the italic words; double angle brackets mark the psalm titles and the " +
    "closing notes of the epistles, set here as small lines of their own. No letter, word or punctuation mark has been altered.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(OUT, "bible", "index.html"), html);
  return order.length;
}

// =========================================================
// PART 1b — THE APOCRYPHA (King James Version, 1769 standard text; NOT the Pure Cambridge text)
// Source: eBible.org / CrossWire "King James Version + Apocrypha" (eng-kjv, public domain),
// USFM files kept verbatim in _src/apocrypha-kjv/. Words in \add ... \add* are the
// translators' supplied words, printed in italics as in the 1611/1769 Bibles.
// =========================================================
const APO = [
  // [slug, title, USFM book code, chapter filter, note]
  ["1-esdras", "1 Esdras", "1ES"], ["2-esdras", "2 Esdras", "2ES"], ["tobit", "Tobit", "TOB"], ["judith", "Judith", "JDT"],
  ["esther", "The Rest of the Chapters of the Book of Esther", "ESG", null,
    "The chapters of Esther found in the Greek but neither in the Hebrew nor in the Chaldee, numbered 10:4 to 16:24 as in the King James Bible; the bracketed headings say where each part stands in the Greek."],
  ["wisdom-of-solomon", "The Wisdom of Solomon", "WIS"],
  ["ecclesiasticus", "Ecclesiasticus (The Wisdom of Jesus the Son of Sirach)", "SIR", null, "With both prologues printed before chapter 1 in the King James Bible."],
  ["baruch", "Baruch", "BAR", c => c <= 5],
  ["letter-of-jeremiah", "The Epistle of Jeremy", "BAR", c => c === 6, "Printed in the King James Bible as the sixth chapter of Baruch."],
  ["prayer-of-azariah", "The Song of the Three Holy Children", "S3Y"],
  ["susanna", "The History of Susanna", "SUS"], ["bel-and-the-dragon", "The History of the Destruction of Bel and the Dragon", "BEL"],
  ["prayer-of-manasseh", "The Prayer of Manasses", "MAN"], ["1-maccabees", "1 Maccabees", "1MA"], ["2-maccabees", "2 Maccabees", "2MA"]
];

// USFM -> [{num, items:[{t:"h"|"p"|"v", n, html}]}]
function parseUsfm(text) {
  const chapters = []; let cur = null, last = null; const pre = [];
  const inline = s => esc(s.trim()).replace(/\\add (.*?)\\add\*/g, "<i>$1</i>");
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.replace(/\s+$/, "");
    if (!l.trim()) continue;
    let m;
    if ((m = l.match(/^\\c (\d+)/))) { cur = { num: +m[1], items: chapters.length ? [] : pre.splice(0) }; chapters.push(cur); last = null; continue; }
    if (/^\\(id|ide|h|toc\d|mt\d)\b/.test(l)) continue;
    if ((m = l.match(/^\\(?:s\d|ms\d|is\d) (.*)$/))) { last = { t: "h", html: inline(m[1]) }; (cur ? cur.items : pre).push(last); continue; }
    if (!cur) throw new Error("USFM text before first chapter: " + l);
    if ((m = l.match(/^\\v (\d+) ?(.*)$/))) { last = { t: "v", n: +m[1], html: inline(m[2]) }; cur.items.push(last); continue; }
    if ((m = l.match(/^\\p(?: (.*))?$/))) { if (m[1] && m[1].trim()) { last = { t: "p", html: inline(m[1]) }; cur.items.push(last); } else last = null; continue; }
    if (/^\\/.test(l)) throw new Error("unhandled USFM marker: " + l.slice(0, 40));
    if (!last) throw new Error("orphan USFM line: " + l.slice(0, 60));
    last.html += " " + inline(l);
  }
  for (const s of text.matchAll(/\\(?!add\b|add\*|c\b|v\b|p\b|s\d|ms\d|is\d|id\b|ide\b|h\b|toc\d|mt\d)\w+\*?/g)) throw new Error("unhandled USFM marker " + s[0]);
  return chapters;
}
// The eBible file is corrected to the 1769 Oxford (Blayney) text at the verses listed in
// apocrypha-1769-corrections.json (word and punctuation readings, each with its evidence; see CHANGES.md).
// A correction is applied only if the verse still reads exactly as recorded; otherwise the build stops.
const APO_1769 = JSON.parse(fs.readFileSync(path.join(__dirname, "apocrypha-1769-corrections.json"), "utf8"));
function apoUsfm(code) {
  const f = fs.readdirSync(path.join(SRC, "apocrypha-kjv")).find(n => n.endsWith("-" + code + "eng-kjv.usfm"));
  const lines = fs.readFileSync(path.join(SRC, "apocrypha-kjv", f), "utf8").split("\n");
  const todo = APO_1769.filter(c => c.book === code);
  let ch = 0, applied = 0;
  for (let i = 0; i < lines.length; i++) {
    const cr = lines[i].endsWith("\r") ? "\r" : "";
    const line = lines[i].slice(0, lines[i].length - cr.length);
    const lc = todo.find(t => t.line && t.from === line);                 // a whole line that is not a verse (prologue)
    if (lc) { lines[i] = lc.to + cr; applied++; continue; }
    const cm = line.match(/^\\c (\d+)/); if (cm) { ch = +cm[1]; continue; }
    const vm = line.match(/^\\v (\d+)\s?(.*)$/); if (!vm) continue;
    const c = todo.find(t => !t.line && t.ch === ch && t.v === +vm[1]);
    if (!c) continue;
    if (vm[2] !== c.from) throw new Error("1769 correction " + code + " " + ch + ":" + vm[1] + ": verse text is not as recorded");
    lines[i] = "\\v " + vm[1] + " " + c.to + cr; applied++;
  }
  if (applied !== todo.length) throw new Error("1769 corrections for " + code + ": applied " + applied + " of " + todo.length);
  return lines.join("\n");
}

function buildApocrypha() {
  const dir = path.join(OUT, "apocrypha");
  mkdirp(dir);
  let rows = "";
  for (const [slug, title, code, filter, note] of APO) {
    mkdirp(path.join(dir, slug));
    let chapters = parseUsfm(apoUsfm(code));
    if (filter) chapters = chapters.filter(c => filter(c.num));
    // the Epistle of Jeremy keeps its own page (and old link): chapter 6 of Baruch shown as its one chapter
    const label = c => slug === "letter-of-jeremiah" ? "Baruch 6" : String(c.num);
    const fileNum = c => slug === "letter-of-jeremiah" ? 1 : c.num;
    for (const c of chapters) {
      let body = "";
      for (const it of c.items) {
        if (it.t === "h") body += "<p><center><font size=\"3\" face=\"Times New Roman\"><i>" + it.html + "</i></font></center></p>\n";
        else if (it.t === "p") body += "<p><font size=\"4\">" + it.html + "</font></p>\n";
        else body += "<font size=\"4\"><b><a name=\"" + it.n + "\">" + it.n + "</a></b> " + it.html + "</font><br>\n";
      }
      const mkLink = (cc) => cc === c ? "<b>" + label(cc) + "</b>" : "<a href=\"" + fileNum(cc) + ".html\">" + label(cc) + "</a>";
      const chaplinks = chapters.map(mkLink).join(" ");
      const i = chapters.indexOf(c), prevC = chapters[i - 1], nextC = chapters[i + 1];
      const html = page(title + " " + label(c) + " - Apocrypha (King James Version)",
        "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
        "<font size=\"4\">CHAPTER " + label(c).toUpperCase() + "</font></center>\n<hr noshade size=\"1\">\n" +
        "<p><font size=\"2\">" + chaplinks + "</font></p>\n<hr noshade size=\"1\">\n" + body +
        "\n<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\">Words in <i>italics</i> are supplied by the translators.</font></p>",
        navBar("../../") + "<p><font size=\"2\" face=\"Times New Roman\">[" +
        (prevC ? "<a href=\"" + fileNum(prevC) + ".html\">&lt;&lt; Previous Chapter</a>" : "<font color=\"#808080\">&lt;&lt; Previous Chapter</font>") +
        "] &nbsp; [<a href=\"index.html\">" + esc(title) + "</a>] &nbsp; [" +
        (nextC ? "<a href=\"" + fileNum(nextC) + ".html\">Next Chapter &gt;&gt;</a>" : "<font color=\"#808080\">Next Chapter &gt;&gt;</font>") + "]</font></p>", "../../");
      fs.writeFileSync(path.join(dir, slug, fileNum(c) + ".html"), html);
    }
    const links = chapters.map(cc => "<a href=\"" + fileNum(cc) + ".html\">" + label(cc) + "</a>").join(" &nbsp;");
    const bi = page(title + " - Apocrypha contents",
      "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font></center>\n" +
      (note ? "<p><font size=\"2\" face=\"Times New Roman\">" + esc(note) + "</font></p>\n" : "") +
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
    "They are kept here separately, in the King James Version, for reference. " +
    "The Jews did not receive them into the canon; the 1611 translators set them by themselves between the testaments.</font></p>\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\">\n" + rows + "</table>\n" +
    "<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\">Text: the King James Version with Apocrypha, standard text of 1769, " +
    "with the translators' italic words, from the edition published (public domain) by eBible.org and the CrossWire Bible Society. " +
    "That file departs from the 1769 Oxford text of Benjamin Blayney in a number of places (misprints, dropped words, modernised names and spellings, punctuation); " +
    "at " + APO_1769.length + " verses it has been brought back to the 1769 reading, each one checked against the printed Oxford text. " +
    "Every correction is listed, with its evidence, in the file apocrypha-1769-corrections.json and in CHANGES.md; no other letter has been touched.</font></p>",
    navBar("../"), "../");
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

// =========================================================
// PART 2 — NAG HAMMADI LIBRARY, BERLIN CODEX, CODEX TCHACOS
// English: Samuel Zinner, ed. Mark M. Mattison, committed to the public domain
// (luminescence-llc.net/nag-hammadi). Primary source: the translator's own files as
// published by Other Gospels (_src/zinner/<slug>.json). Seven tractates not published
// there come from the English of the aligned corpus Lux-Kybernetica/NAG_HAMMADI_PUBLIC_RELEASE.
// =========================================================
const LK_REPO = "Lux-Kybernetica/NAG_HAMMADI_PUBLIC_RELEASE/main/translations/";

// [sigla, title, source]   source: {og: slug, mode?} | {lk: file} | {note: html}
const CODEX = [
  ["I", "Codex I (The Jung Codex)", [
    ["I,1", "The Prayer of the Apostle Paul", { og: "prayer" }],
    ["I,2", "The Secret Book of James (Apocryphon of James)", { og: "james" }],
    ["I,3", "The Gospel of Truth", { og: "truth" }],
    ["I,4", "The Treatise on the Resurrection", { og: "resurrection" }],
    ["I,5", "The Tripartite Tractate", { og: "tripartite" }]
  ]],
  ["II", "Codex II", [
    ["II,1", "The Apocryphon of John (The Secret Book)", { og: "john", mode: "all" }],
    ["II,2", "The Gospel of Thomas", { og: "thomas" }],
    ["II,3", "The Gospel of Philip", { og: "philip" }],
    ["II,4", "The Hypostasis of the Archons", { og: "archons" }],
    ["II,5", "On the Origin of the World", { og: "origin" }],
    ["II,6", "The Exegesis on the Soul", { og: "soul" }],
    ["II,7", "The Book of Thomas the Contender", { og: "contender" }]
  ]],
  ["III", "Codex III", [
    ["III,1", "The Apocryphon of John (shorter recension)", { og: "john", mode: "codex-iii" }],
    ["III,2", "The Sacred Book of the Great Unseen Spirit (Gospel of the Egyptians)", { lk: "NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md" }],
    ["III,3", "Eugnostos the Blessed", { og: "eugnostos" }],
    ["III,4", "The Sophia of Jesus Christ", { og: "sophia" }],
    ["III,5", "The Dialogue of the Saviour", { og: "dialogue" }]
  ]],
  ["IV", "Codex IV", [
    ["IV,1", "The Apocryphon of John (longer recension)", { og: "john", mode: "codex-iv" }],
    ["IV,2", "The Gospel according to the Egyptians", { lk: "NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md" }]
  ]],
  ["V", "Codex V", [
    ["V,1", "Eugnostos the Blessed", { og: "eugnostos" }],
    ["V,2", "The Revelation of Paul (Apocalypse of Paul)", { og: "paul" }],
    ["V,3", "The First Revelation of James", { og: "1james" }],
    ["V,4", "The Second Revelation of James", { og: "2james" }],
    ["V,5", "The Revelation of Adam (Apocalypse of Adam)", { og: "adam" }]
  ]],
  ["VI", "Codex VI", [
    ["VI,1", "The Acts of Peter and the Twelve Apostles", { lk: "NHC_VI_1_ACTS_OF_PETER_AND_THE_TWELVE_FR_LK.md" }],
    ["VI,2", "The Thunder, a Perfect Mind", { og: "thunder" }],
    ["VI,3", "The Authoritative Teaching (The Authentic Logos)", { og: "logos" }],
    ["VI,4", "The Concept of Our Great Power", { og: "power" }],
    ["VI,5", "Plato, Republic 588A-589B (excerpt)", { og: "plato" }],
    ["VI,6", "The Discourse on the Eighth and Ninth", { og: "89" }],
    ["VI,7", "The Prayer of Thanksgiving", { og: "thanksgiving" }],
    ["VI,8", "The Divine Word (from the Perfect Discourse)", { og: "asclepius" }]
  ]],
  ["VII", "Codex VII", [
    ["VII,1", "The Paraphrase of Shem", { lk: "NHC_VII_1_PARAPHRASE_OF_SHEM_FR_LK.md" }],
    ["VII,2", "The Second Treatise of the Great Seth", { og: "2seth" }],
    ["VII,3", "The Revelation of Peter (Apocalypse of Peter)", { lk: "NHC_VII_3_APOCALYPSE_OF_PETER_FR_LK.md" }],
    ["VII,4", "The Teachings of Silvanus", { og: "silvanus" }],
    ["VII,5", "The Three Steles of Seth", { og: "3seth" }]
  ]],
  ["VIII", "Codex VIII", [
    ["VIII,1", "Zostrianos", { og: "zostrianos" }],
    ["VIII,2", "The Letter of Peter to Philip", { og: "peter-philip" }]
  ]],
  ["IX", "Codex IX", [
    ["IX,1", "Melchizedek", { og: "melchizedek" }],
    ["IX,2", "The Thought of Norea", { og: "norea" }],
    ["IX,3", "The Testimony of Truth", { og: "testimony" }]
  ]],
  ["X", "Codex X", [
    ["X", "Marsanes", { og: "marsanes" }]
  ]],
  ["XI", "Codex XI", [
    ["XI,1", "The Interpretation of Knowledge", { lk: "NHC_XI_1_INTERPRETATION_OF_KNOWLEDGE_FR_LK.md" }],
    ["XI,2", "A Valentinian Exposition (with the liturgical readings)", { og: "exposition" }],
    ["XI,3", "Allogenes (The Stranger)", { lk: "NHC_XI_3_THE_STRANGER_ALLOGENES_FR_LK.md" }],
    ["XI,4", "Hypsiphrone", { og: "hypsiphrone" }]
  ]],
  ["XII", "Codex XII", [
    ["XII,1", "The Sentences of Sextus", { og: "sextus" }],
    ["XII,2", "The Gospel of Truth (fragments)", { note:
      "Codex XII preserves torn leaves of a second copy of the Gospel of Truth. The translator printed them beside the Codex I text, passage by passage: " +
      "they are on the page of <a href=\"i3.html\">The Gospel of Truth (I,3)</a>, under the heading <i>Witness: Codex XII</i>. The photographs of these leaves are in the " +
      "<a href=\"../coptic/xii2.html\">manuscript gallery of XII,2</a>." }],
    ["XII,3", "Unidentified fragments", { note:
      "The last remains of Codex XII are a few small scraps whose work has not been identified. Only scattered letters survive on them, " +
      "and no translation of them has been published, so there is no English text to print here." }]
  ]],
  ["XIII", "Codex XIII", [
    ["XIII,1", "Trimorphic Protennoia (Three Forms of First Thought)", { og: "thought" }],
    ["XIII,2", "On the Origin of the World (opening lines)", { note:
      "Codex XIII preserves only the opening of On the Origin of the World, a few lines copied on the last page after the Trimorphic Protennoia. " +
      "The whole work survives in Codex II: read it at <a href=\"ii5.html\">On the Origin of the World (II,5)</a>." }]
  ]]
];
const BERLIN = [
  ["BG 8502,1", "bg1", "The Gospel of Mary", { og: "mary" }, "unique to the Berlin Codex; with the Greek papyrus fragments P. Oxy. 3525 and P. Ryl. 463"],
  ["BG 8502,2", "ii1", "The Apocryphon of John (short version)", null, "the Berlin witness is printed beside the Nag Hammadi copies on the synoptic page"],
  ["BG 8502,3", "iii4", "The Sophia of Jesus Christ", null, "that page carries both the Nag Hammadi and the Berlin copies"],
  ["BG 8502,4", "bg4", "The Act of Peter", { txt: "bg-act-peter.txt" }, "unique to the Berlin Codex"]
];
const TCHACOS = [
  ["TC 1", "viii2", "The Letter of Peter to Philip", null, "printed beside the Codex VIII copy"],
  ["TC 2", "v3", "James (The First Revelation of James)", null, "printed beside the Codex V copy"],
  ["TC 3", "tc3", "The Gospel of Judas", { og: "judas" }, "unique to the Codex Tchacos"],
  ["TC 4", "tc4", "The Book of Allogenes", { og: "2allogenes" }, "unique to the Codex Tchacos; not the same work as Allogenes in Codex XI"]
];
// Page-photograph links found in the aligned corpus for each tractate. Used ONLY to fill the photograph galleries
// (every photograph is then labelled and placed by the archive's own catalogue), never for the text.
const GALLERY_LK = {"I,1":"NHC_I_1_PRAYER_OF_PAUL_FR_LK.md",
  "I,2":"NHC_I_2_SECRET_BOOK_OF_JAMES_FR_LK.md",
  "I,3":"NHC_I_3_GOSPEL_OF_TRUTH_FR_LK.md",
  "I,4":"NHC_I_4_TREATISE_ON_THE_RESURRECTION_FR_LK.md",
  "I,5":"NHC_I_5_TRIPARTATE_TRACTATE_FR_LK.md",
  "II,2":"NHC_II_2_GOSPEL_OF_THOMAS_FR_LK.md",
  "II,3":"NHC_II_3_GOSPEL_OF_PHILIP_FR_LK.md",
  "II,4":"NHC_II_4_SUBSTANCE_OF_THE_ARCHONS_FR_LK.md",
  "II,5":"NHC_II_5_ON_THE_ORIGIN_OF_THE_WORLD_FR_LK.md",
  "II,6":"NHC_II_6_EXEGESIS_ON_THE_SOUL_FR_LK.md",
  "II,7":"NHC_II_7_BOOK_OF_THOMAS_THE_CONTENDER_FR_LK.md",
  "III,2":"NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md",
  "III,3":"NHC_III_3_V_1_EUGNOSTOS_THE_BLESSED_FR_LK.md",
  "III,4":"NHC_III_4_BG_8502_3_SOPHIA_OF_JESUS_CHRIST_FR_LK.md",
  "III,5":"NHC_III_5_DIALOGUE_OF_THE_SAVIOR_FR_LK.md",
  "IV,2":"NHC_III_2_IV_2_SACRED_BOOK_GREAT_UNSEEN_SPIRIT_FR_LK.md",
  "V,1":"NHC_III_3_V_1_EUGNOSTOS_THE_BLESSED_FR_LK.md",
  "V,2":"NHC_V_2_APOCALYPSE_OF_PAUL_FR_LK.md",
  "V,3":"NHC_V_3_TC_2_POXY_5533_FIRST_APOCALYPSE_JAMES_FR_LK.md",
  "V,4":"NHC_V_4_SECOND_APOCALYPSE_OF_JAMES_FR_LK.md",
  "V,5":"NHC_V_5_APOCALYPSE_OF_ADAM_FR_LK.md",
  "VI,1":"NHC_VI_1_ACTS_OF_PETER_AND_THE_TWELVE_FR_LK.md",
  "VI,2":"NHC_VI_2_THUNDER_PERFECT_MIND_FR_LK.md",
  "VI,3":"NHC_VI_3_AUTHENTIC_LOGOS_FR_LK.md",
  "VI,4":"NHC_VI_4_IDEA_OF_OUR_GREAT_POWER_FR_LK.md",
  "VI,5":"NHC_VI_5_PLATOS_REPUBLIC_FR_LK.md",
  "VI,6":"NHC_VI_6_DISCOURSE_ON_THE_EIGHTH_AND_NINTH_FR_LK.md",
  "VI,7":"NHC_VI_7_PRAYER_OF_THANKSGIVING_FR_LK.md",
  "VI,8":"NHC_VI_8_EXCERPT_FROM_THE_PERFECT_DISCOURSE_FR_LK.md",
  "VII,1":"NHC_VII_1_PARAPHRASE_OF_SHEM_FR_LK.md",
  "VII,2":"NHC_VII_2_SECOND_DISCOURSE_GREAT_SETH_FR_LK.md",
  "VII,3":"NHC_VII_3_APOCALYPSE_OF_PETER_FR_LK.md",
  "VII,4":"NHC_VII_4_TEACHINGS_OF_SILVANUS_FR_LK.md",
  "VII,5":"NHC_VII_5_THREE_STELES_OF_SETH_FR_LK.md",
  "VIII,1":"NHC_VIII_1_ZOSTRIANOS_FR_LK.md",
  "VIII,2":"NHC_VIII_2_TC_1_LETTER_OF_PETER_TO_PHILIP_FR_LK.md",
  "IX,1":"NHC_IX_1_MELCHIZEDEK_FR_LK.md",
  "IX,2":"NHC_IX_2_THOUGHT_OF_NOREA_FR_LK.md",
  "IX,3":"NHC_IX_3_TESTIMONY_OF_TRUTH_FR_LK.md",
  "X":"NHC_X_MARSANES_FR_LK.md",
  "XI,1":"NHC_XI_1_INTERPRETATION_OF_KNOWLEDGE_FR_LK.md",
  "XI,2":"NHC_XI_2_VALENTINIAN_EXPOSITION_FR_LK.md",
  "XI,3":"NHC_XI_3_THE_STRANGER_ALLOGENES_FR_LK.md",
  "XI,4":"NHC_XI_4_HYPSIPHRONE_FR_LK.md",
  "XII,1":"NHC_XII_1_SENTENCES_OF_SEXTUS_FR_LK.md",
  "XIII,1":"NHC_XIII_1_THREE_FORMS_OF_PRIMAL_THOUGHT_FR_LK.md"};
const slugOf = sigla => sigla.replace(",", "").toLowerCase();

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "User-Agent": "Mozilla/5.0 (offline library builder)" } }, res => {
      if (res.statusCode >= 301 && res.statusCode < 400 && res.headers.location) {
        return fetchUrl(new URL(res.headers.location, url).href).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
      const ch = []; res.on("data", c => ch.push(c));
      res.on("end", () => resolve(Buffer.concat(ch).toString("utf8")));   // decode the whole body at once: never split a character
      res.on("error", reject);
    }).on("error", reject);
  });
}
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

// ---- manuscript photographs (Claremont Colleges, Nag Hammadi Archive) ----
const CCDL = "https://ccdl.claremont.edu/digital/api/singleitem/image/nha/";
const IMG_SRC = path.join(SRC, "facimg");
const IMG_OUT = path.join(OUT, "nag-hammadi", "coptic", "images");
// catalogue record of every photograph, as returned by the archive (dmGetItemInfo); labels come from here, not from guesses
const CATALOG = (() => { try { return JSON.parse(fs.readFileSync(path.join(SRC, "ccdl-catalogue.json"), "utf8")); } catch (e) { return {}; } })();
const isJpeg = b => b.length > 3000 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
function catTitle(id) { const c = CATALOG[id]; return c && c.title && !c.error ? String(c.title).replace(/\s+/g, " ").replace(/\s+,/g, ",").trim() : null; }
function catCodex(id) { const t = catTitle(id); const m = t && t.match(/Codex\s+([IVX]+)\b/); return m ? m[1] : null; }
function catPage(id) { const t = catTitle(id); const m = t && t.match(/pages?\s+(\d+)/i); return m ? +m[1] : null; }
let localImgs = new Set();   // ids with a valid local JPEG
async function mirrorImages(ids) {
  mkdirp(IMG_SRC); mkdirp(IMG_OUT);
  let ok = 0, failed = [];
  const queue = ids.slice();
  async function worker() {
    while (queue.length) {
      const id = queue.shift();
      const cache = path.join(IMG_SRC, id + ".jpg"), dest = path.join(IMG_OUT, id + ".jpg");
      try {
        if (fs.existsSync(cache) && !isJpeg(fs.readFileSync(cache))) fs.unlinkSync(cache);   // e.g. an error page saved as .jpg
        if (!fs.existsSync(cache)) {
          const buf = await fetchBinary(CCDL + id + "/default.jpg");
          if (!isJpeg(buf)) throw new Error("not a JPEG (" + buf.length + " bytes)");
          fs.writeFileSync(cache, buf);
        }
        fs.copyFileSync(cache, dest); localImgs.add(id); ok++;
      } catch (e) { failed.push(id + ":" + e.message); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { ok, failed };
}

// page marker: label is the codex page; a link is made only to a catalogued, locally stored photograph.
// If the photograph belongs to another codex than the page's (a parallel copy), the label says so.
function pageMark(label, ref, codex, seen, allow) {
  const id = (String(ref || "").match(/^(\d+)(?:\/default\.jpg)?$/) || [])[1];
  const lab = /^\d+$/.test(label) ? "p." + label : label;
  const cc = id && catCodex(id);
  if (id && cc && localImgs.has(id) && (!codex || cc === codex || !allow || allow.has(cc))) {
    if (seen) seen.push({ id, label });
    const pre = cc !== codex ? cc + " " : "";
    return ' <a href="../coptic/images/' + id + '.jpg" target="_blank"><font size="1" color="#800000">[' + esc(pre + lab) + ']</font></a> ';
  }
  return ' <font size="1" color="#800000">[' + esc(lab) + ']</font> ';
}

// ---- the translator's files (Other Gospels JSON) ----
function ogLoad(slug) { return JSON.parse(fs.readFileSync(path.join(SRC, "zinner", slug + ".json"), "utf8")); }
function ogLine(line, ctx) {
  if (Array.isArray(line)) {   // "multiverse": [verse-number, text, ...]
    const flat = line.flat(9).map(String);
    return "<b>" + esc(flat[0]) + "</b> " + ogLine(flat.slice(1).join(" "), ctx);
  }
  let t = String(line);
  t = t.replace(/<a class=.papyrus.[^>]*?image\/nha\/(\d+)\/default\.jpg.>\s*\[([^\]<]*)\]\s*<\/a>/g, "«$2|$1» ");   // photo link written as HTML
  t = t.replace(/\\([\[\]])/g, "$1");                                         // markdown-escaped \[ \] are plain brackets
  t = t.replace(/\[「[^」]*↓」\]/g, "");                     // site widgets: [「elsewhere ↓」] [「verso ↓」]
  for (let i = 0; i < 4; i++) t = t.replace(/\{([^{}|]*?):(\d+)\}/g, "$1\u0005$2\u0006");   // {word:N} -> word + note N
  t = t.replace(/\{([^{}|]+?)\s*\|\s*[^{}]*\}/g, "$1");                         // {Thomas 2 | /thomas/#2} -> Thomas 2
  t = t.replace(/\[「([^」]*)」\]/g, "\u0001$1\u0002");              // translator's notes on the manuscript
  t = t.replace(/«([^|»]*)(?:\|([^»]*))?»/g, "\u0003$1\u0007$2\u0004");   // page markers
  t = t.replace(/\[([^\]\[]+)\]\((?:https?:\/\/[^)]+|\/[^)]*|#[^)]*)\)/g, "$1");   // markdown links: keep the words
  t = esc(t);
  t = t.replace(/&lt;div class=['"][^'"]*['"]&gt;|&lt;quote&gt;/g, "<blockquote>").replace(/&lt;\/(?:div|quote)&gt;/g, "</blockquote>");
  t = t.replace(/&lt;(\/?)(table|tr|td|sup)(?: (?:(?!&gt;).)*?)?&gt;/g, "<$1$2>");
  t = t.replace(/&lt;(\/?)em&gt;/g, "<$1i>").replace(/&lt;br ?\/?&gt;/g, "<br>");
  t = t.replace(/&lt;(\/?)(ul|ol|li|b)(?: (?:(?!&gt;).)*?)?&gt;/g, "<$1$2>").replace(/&lt;(\/?)h\d(?: (?:(?!&gt;).)*?)?&gt;/g, "<$1b>");
  t = t.replace(/&lt;\/p&gt;/g, "").replace(/&lt;p(?: (?:(?!&gt;).)*?)?&gt;/g, "");
  t = t.replace(/&lt;\/?(?:a|r|w|center|span)(?: (?:(?!&gt;).)*?)?\/?&gt;/g, "");
  // anything left that looks like markup is an error; a lone <word> is the translator's emendation bracket and stays as text
  if (/&lt;\/[a-z]+&gt;|&lt;[a-z]+ [a-z_-]+=/.test(t)) throw new Error("unhandled tag in translator's file: " + t.match(/&lt;\/?[a-z]+[^&]{0,30}/)[0]);
  t = t.replace(/\[\[([^\[\]]*)\]\]/g, "[$1]");                                  // [[x]]: the translator's own square brackets
  t = t.replace(/\(\(([^()]+)\)\)/g, "<i>$1</i>");                               // ((Coptic/Greek transliteration))
  t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  t = t.replace(/\*([^*<>\n]{1,200}?)\*/g, "<i>$1</i>");
  t = t.replace(/\u0001([^\u0002]*)\u0002/g, "<font color=\"#800000\">[<i>$1</i>]</font>");
  t = t.replace(/\u0003([^\u0007]*)\u0007([^\u0004]*)\u0004/g, (m, lab, ref) => pageMark(lab, ref, ctx.codex, ctx.seen, ctx.allow));
  t = t.replace(/\u0005(\d+)\u0006/g, (m, n) => "<sup><font size=\"1\">" + n + "</font></sup>");
  t = t.replace(/�/g, () => { throw new Error("U+FFFD in translator's file"); });
  return t.replace(/\n/g, "<br>\n");
}
function ogNotes(footers, ctx) {
  if (!footers || !footers.length) return "";
  return "<p><font size=\"2\" color=\"#555555\">" +
    footers.map((f, i) => "<sup>" + (i + 1) + "</sup> " + ogLine(f, ctx)).join("<br>\n") + "</font></p>\n";
}
const bodyClassList = b => Array.isArray(b.classes) ? b.classes : String(b.classes || "").split(/[ ,]+/).filter(Boolean);
function renderOG(j, ctx) {
  // ctx.mode: undefined (everything) or a witness class (e.g. "codex-iii"): show only that copy
  let out = j.prologue ? "<p><center><font size=\"4\">" + ogLine(j.prologue, ctx) + "</font></center></p>\n" : "";
  let ci = -1;
  for (const c of j.chapters) {
    ci++;
    const lines = (c.body || []);
    let bodies = (c.bodies || []);
    if (ctx.mode) bodies = bodies.filter(b => bodyClassList(b).includes(ctx.mode));
    const has = lines.some(l => String(l).trim()) || bodies.some(b => (b.body || []).some(l => String(l).trim()));
    if (!has) continue;
    if (c.section) out += "<p><center><font size=\"5\" face=\"Times New Roman\"><b>" + ogLine(c.section, ctx) + "</b></font></center></p>\n";
    if (ctx.chapterLabel) out += "<a name=\"" + (ci + 1) + "\"></a><p><font size=\"5\" face=\"Times New Roman\"><b>" + ctx.chapterLabel(ci) + "</b></font></p>\n";
    if (c.title) out += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + ogLine(c.title, ctx) + "</b></font></p>\n";
    if (c.codex) out += "<p><font size=\"3\" color=\"#800000\"><i>Witness: " + esc(c.codex) + "</i></font></p>\n";
    for (const l of lines) if (String(l).trim()) out += "<p><font size=\"4\">" + ogLine(l, ctx) + "</font></p>\n";
    out += ogNotes(c.footers, ctx);
    const labelled = !ctx.mode && bodies.length > 0;
    for (const b of bodies) {
      if (!(b.body || []).some(l => String(l).trim())) continue;
      if (b.title) out += "<p><font size=\"3\" face=\"Times New Roman\"><b><i>" + ogLine(b.title, ctx) + "</i></b></font></p>\n";
      const wl = b.name || bodyClassList(b).map(k => WITNESS_LABEL[k] || k).join(" + ");
      if (labelled && wl && !b.title) out += "<p><font size=\"3\" color=\"#800000\"><i>Witness: " + esc(wl) + "</i></font></p>\n";
      for (const l of b.body) if (String(l).trim()) out += "<p><font size=\"4\">" + ogLine(l, ctx) + "</font></p>\n";
      out += ogNotes(b.footers, ctx);
    }
  }
  return out;
}
const WITNESS_LABEL = { "codex-ii": "Codex II", "codex-iii": "Codex III", "codex-iv": "Codex IV", "codex-v": "Codex V", "codex-viii": "Codex VIII",
  "berlin-codex": "Berlin Codex", "berlin-8502": "Berlin Codex 8502", "tchacos-1": "Codex Tchacos 1", "tchacos-2": "Codex Tchacos 2", "po-5533": "P. Oxy. 5533" };

// ---- the aligned corpus (seven tractates not published as translator's files) ----
function lkSegments(md) {
  const segs = [];
  const re = /<!-- SOURCE-ID:\s*([^\n>]+?)\s*-->[\s\S]*?<!-- KIND:\s*([a-z_]+)\s*-->[\s\S]*?<!-- EN\n([\s\S]*?)\n-->/g;
  let m;
  while ((m = re.exec(md))) {
    const kind = m[2], en = m[3].trim();
    if (!en || kind === "footnote" || kind === "editorial_note") continue;   // the notes: see lkNotes
    if (/^Notes$/i.test(en) || /^\[?\[?\d+\]?\]?\(#_ftn/.test(en)) continue;
    segs.push({ id: m[1], kind, en });
  }
  return segs;
}
// the translator's numbered notes: "[\[1\]](#_ftnref1) text" -> Map(1 -> text). The link targets are
// unreliable in the corpus (note 3 links to _ftnref1); the printed number is right.
function lkNotes(md) {
  const notes = new Map();
  for (const m of md.matchAll(/<!-- KIND:\s*footnote\s*-->[\s\S]*?<!-- EN\n([\s\S]*?)\n-->/g)) {
    const n = m[1].trim().match(/^\[\\\[(\d+)\\\]\]\(#_ftnref\d+\)\s*([\s\S]+)$/);
    if (!n || notes.has(n[1])) throw new Error("aligned corpus: unreadable note " + m[1].slice(0, 60));
    notes.set(n[1], n[2]);
  }
  return notes;
}
function cleanEn(en, ctx) {
  // note numbers in the text, "[\[4\]](#_ftn4)" or in three pieces "[\[](#_ftn1)[3](#_ftn3)[\]](#_ftn1)"
  en = en.replace(/\[\\\[\]\(#_ftn\d+\)\[(\d+)\]\(#_ftn\d+\)\[\\\]\]\(#_ftn\d+\)/g, "\u0005$1\u0006")
    .replace(/\[\\\[(\d+)\\\]\]\(#_ftn\d+\)/g, "\u0005$1\u0006");
  let t = esc(en.replace(/^#{1,6}\s+/, "").replace(/\[\\?[\[\]]\]\(#_ftn[a-z]*\d*\)/g, ""));   // bracket halves linked to a footnote                                    // markdown heading marks
  t = t.replace(/\[?(\\?\[?\d+\\?\]?)\]?\(#_ftn[a-z]*\d*\)/g, "").replace(/\(#_ftn[a-z]*\d*\)/g, "");
  t = t.replace(/\[\[([^\]]*?)\\?\]\]\((https?:\/\/[^)]+)\)/g, (whole, label, url) => {
    const plain = label.replace(/<[^>]+>/g, "").replace(/[*\[\]\\]/g, "").trim();
    const id = /ccdl\.claremont\.edu/.test(url) ? (url.match(/(?:\/id\/|image\/nha\/)(\d+)/) || [])[1] : null;
    return pageMark(plain, id, ctx.codex, ctx.seen, ctx.allow);
  });
  t = t.replace(/\[([^\]\[]{1,40}?)\]\((?:https?:\/\/[^)]+|#[^)]*)\)/g, (m, label) => label.replace(/<[^>]+>/g, "").replace(/[*\\\[\]]/g, "").trim());
  t = t.replace(/\[\\?\]\]\((https?:\/\/[^)]+)\)/g, " ");
  t = t.replace(/\\([\[\]*_])/g, "$1");
  t = t.replace(/\]\((?:https?:\/\/[^)]+|#_ftn[a-z]*\d*)\)/g, "]");
  t = t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  t = t.replace(/\[\*(\d+)\*\]/g, ' <font size="1" color="#800000">[$1]</font> ');
  t = t.replace(/(^|\s)\*(\d+)\*(?=$|\s|[).,;:!?])/g, "$1<i>$2</i>");
  t = t.replace(/\*([^*<>\n]{1,120}?)\*/g, "<i>$1</i>");
  t = t.replace(/(^|[^\w])_([^_<>\n]{1,120}?)_(?=[^\w]|$)/g, "$1<i>$2</i>");
  t = t.replace(/\\?\[(\d+)\\?\](?!\()/g, "<font size=\"1\" color=\"#800000\">[$1]</font>");
  if (/\]\(|#_ftn|«|»/.test(t)) throw new Error("markdown left in aligned-corpus text: " + t.slice(0, 120));
  t = t.replace(/\u0005(\d+)\u0006/g, "<sup><font size=\"1\">$1</font></sup>");
  return t.replace(/[ \t]+\n/g, "\n");
}
async function lkLoad(file) {
  const local = path.join(SRC, "nhlk", file);
  if (!fs.existsSync(local)) { mkdirp(path.dirname(local)); fs.writeFileSync(local, await fetchUrl("https://raw.githubusercontent.com/" + LK_REPO + file)); }
  return fs.readFileSync(local, "utf8");
}
function renderLK(md, ctx) {
  const text = lkSegments(md).map(s => (s.kind === "section_heading" || s.kind === "work_title" || s.kind === "witness_heading")
    ? "<p><font size=\"5\" face=\"Times New Roman\"><b>" + cleanEn(s.en, ctx) + "</b></font></p>"
    : "<p><font size=\"4\">" + cleanEn(s.en, ctx) + "</font></p>").join("\n");
  const notes = lkNotes(md), refs = [...text.matchAll(/<sup><font size="1">(\d+)<\/font><\/sup>/g)].map(m => m[1]);
  if ([...refs].sort().join() !== [...notes.keys()].sort().join()) throw new Error("aligned corpus: notes and note numbers disagree: " + refs + " / " + [...notes.keys()]);
  if (!notes.size) return text;
  return text + "\n<p><font size=\"2\" color=\"#555555\">" + [...notes].map(([n, t]) => "<sup>" + n + "</sup> " + cleanEn(t, ctx)).join("<br>\n") + "</font></p>\n";
}

// ---- Berlin Codex: The Act of Peter (plain-text file of the translator) ----
function renderActOfPeter(txt) {
  const bodyStart = txt.indexOf("Introduction:");
  let body = "";
  txt.slice(bodyStart).split(/\n\s*\n/).forEach(par => {
    const p = par.trim();
    if (!p || /^Note$/i.test(p)) return;
    const t = esc(p).replace(/\n/g, "<br>\n");
    if (/^\[1\] /.test(p)) { body += "<p><font size=\"2\" color=\"#555555\"><b>Note.</b> " + t.slice(4) + "</font></p>\n"; return; }
    if (/^(Introduction|Peter Heals|Peter Shares|What Happened|Conclusion)/.test(p) && p.length < 60) { body += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + t + "</b></font></p>\n"; return; }
    if (/^The Act of Peter$/.test(p)) { body += "<p><font size=\"3\"><b>" + t + "</b></font></p>\n"; return; }
    body += "<p><font size=\"4\">" + t + "</font></p>\n";
  });
  return body;
}

const PD_LINE = "English translation from the Coptic by Samuel Zinner, edited by Mark M. Mattison, committed to the public domain. ";
const KEY_LINE = "Red [p.N] marks are the page numbers of the manuscript and open its photograph; a Roman numeral before the page (e.g. [XII p.54]) means the photograph is of another codex's copy of the same words. " +
  "In the text, [ ] marks a hole in the manuscript and words restored there, ‹ › a correction of the scribe, { } letters written in error, ( ) words added for sense; small raised numbers point to the translator's notes, printed after each section.";

async function buildNH() {
  const nhDir = path.join(OUT, "nag-hammadi"), txtDir = path.join(nhDir, "texts"), copDir = path.join(nhDir, "coptic");
  mkdirp(txtDir); mkdirp(copDir); mkdirp(IMG_OUT);

  // 1. photographs: every catalogued id referenced by any source, mirrored and verified first
  const allSrc = [];
  for (const f of fs.readdirSync(path.join(SRC, "zinner")).filter(f => f.endsWith(".json"))) allSrc.push(fs.readFileSync(path.join(SRC, "zinner", f), "utf8"));
  for (const [, , list] of CODEX) for (const [, , s] of list) if (s.lk) allSrc.push(await lkLoad(s.lk));
  for (const f of new Set(Object.values(GALLERY_LK))) allSrc.push(await lkLoad(f));
  const ids = new Set();
  for (const t of allSrc) {
    for (const m of t.matchAll(/ccdl\.claremont\.edu[^)\s"']*(?:\/id\/|image\/nha\/)(\d+)/g)) ids.add(m[1]);
    for (const m of t.matchAll(/«[^|»]*\|(\d+)(?:\/default\.jpg)?»/g)) ids.add(m[1]);
  }
  const want = [...ids].filter(id => catCodex(id));
  const mir = await mirrorImages(want);
  console.log("photographs: catalogued", want.length, "ready", localImgs.size, "failed", mir.failed.length, mir.failed.slice(0, 5).join(" "));

  // 2. text pages
  const galleries = {};   // slug -> Map(id -> label)
  const work = [];        // {slug, sigla, codex}
  const writeText = (slug, title, subtitle, intro, main, codex) => {
    const html = page(title + " - Nag Hammadi Library (" + subtitle.replace(/<[^>]+>/g, "").replace(/&mdash;/g, "\u2014") + ")",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
      "<font size=\"2\" face=\"Times New Roman\">" + subtitle + "</font></center>\n<hr noshade size=\"1\">\n" + intro +
      "<hr noshade size=\"1\">\n" + main, navBar("../../"), "../../");
    fs.writeFileSync(path.join(txtDir, slug + ".html"), html);
  };
  const introFor = (extra, slug) =>
    "<p><font size=\"2\" face=\"Times New Roman\"><i>" + PD_LINE + (extra ? esc(extra) + " " : "") + KEY_LINE + "</i></font></p>\n" +
    "<p><font size=\"4\">The Coptic original, page by page: <a href=\"../coptic/" + slug + ".html\">manuscript photographs</a></font></p>\n";
  const JOHN_INTRO = {
    all: "The complete synoptic translation: the long version as copied in Codices II and IV, set beside the Berlin Codex copy and the damaged shorter copy of Codex III, so every gap in one copy stands beside the whole words of another.",
    "codex-iii": "The shorter recension as copied in Codex III, the most damaged of the four copies. The complete synoptic text is at II,1.",
    "codex-iv": "The longer recension as copied in Codex IV, only the passages that survive in this copy; the complete synoptic text, with Codex II where Codex IV is torn, is at II,1."
  };
  let indexRows = "";
  for (const [num, cname, list] of CODEX) {
    indexRows += "<p><font size=\"4\" face=\"Times New Roman\"><b>" + cname + "</b></font><br>\n<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">\n";
    for (const [sigla, title, s] of list) {
      const slug = slugOf(sigla), codex = num;
      // codices holding another copy of the same work: only their photographs may be linked from this page
      const allow = new Set(CODEX.flatMap(([n, , l]) => l.filter(([, , o]) => (s.og && o.og === s.og) || (s.lk && o.lk === s.lk)).map(() => n)));
      if (s.og === "truth") allow.add("XII");
      if (s.og === "john" || s.og === "sophia") allow.add("BG");
      const ctx = { codex, seen: [], allow, mode: s.mode && s.mode !== "all" ? s.mode : undefined };
      const sub = "Nag Hammadi Codex " + num + ", tractate " + sigla;
      if (s.note) {
        writeText(slug, title, sub, "", "<p><font size=\"4\" face=\"Times New Roman\">" + s.note + "</font></p>\n", codex);
      } else if (s.og) {
        const j = ogLoad(s.og);
        const main = renderOG(j, ctx);
        writeText(slug, title, sub, introFor(s.og === "john" ? JOHN_INTRO[s.mode] : "", slug), main, codex);
      } else {
        const md = await lkLoad(s.lk);
        const main = renderLK(md, ctx);
        writeText(slug, title, sub, introFor("This tractate is taken from the English of the aligned corpus Lux-Kybernetica / Nag Hammadi Public Release, which carries this translation.", slug), main, codex);
      }
      work.push({ slug, sigla, codex, title, src: s, seen: ctx.seen, allow: ctx.allow });
      indexRows += "<tr><td valign=\"top\"><font size=\"3\">" + sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/" + slug + ".html\">" + esc(title) + "</a></font></td></tr>\n";
    }
    indexRows += "</table></p>\n";
  }
  const companion = async (rows, codexLabel) => {
    let out = "";
    for (const [sig, slug, title, s, note] of rows) {
      if (s) {
        const ctx = { codex: null, seen: [] };
        let main, intro = "";
        if (s.og) { main = renderOG(ogLoad(s.og), ctx); intro = "<p><font size=\"2\" face=\"Times New Roman\"><i>" + PD_LINE + KEY_LINE + "</i></font></p>\n"; }
        else { main = renderActOfPeter(fs.readFileSync(path.join(SRC, "nh", s.txt), "utf8")); intro = "<p><font size=\"2\" face=\"Times New Roman\"><i>" + PD_LINE + "Two pages of this tractate (133-134) are lost; the brackets are the translator's, marking gaps and clarifications.</i></font></p>\n"; }
        writeText(slug, title, codexLabel + ", " + sig + " &mdash; not part of the 1945 Nag Hammadi find", intro, main, null);
        work.push({ slug, sigla: sig, codex: null, title, src: s, seen: ctx.seen });
      }
      out += "<tr><td valign=\"top\"><font size=\"3\">" + sig + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"texts/" + slug + ".html\">" + esc(title) + "</a></font> <font size=\"2\" color=\"#800000\"><i>(" + esc(note) + ")</i></font></td></tr>\n";
    }
    return out;
  };
  const berlinRows = await companion(BERLIN, "Berlin Codex");
  const tchacosRows = await companion(TCHACOS, "Codex Tchacos");

  // 3. galleries: each photograph goes to the gallery of the codex the archive says it belongs to
  for (const w of work) if (GALLERY_LK[w.sigla]) {
    const md = await lkLoad(GALLERY_LK[w.sigla]);
    for (const m of md.matchAll(/ccdl\.claremont\.edu[^)\s"']*(?:\/id\/|image\/nha\/)(\d+)/g)) if (catCodex(m[1]) && localImgs.has(m[1]) && (catCodex(m[1]) === w.codex || !w.allow || w.allow.has(catCodex(m[1])))) w.seen.push({ id: m[1], label: "" });
  }
  const bySlug = Object.fromEntries(work.map(w => [w.slug, w]));
  const siblings = (w, codex) => work.filter(x => x.codex === codex && (
    (x.src && w.src && ((x.src.og && x.src.og === w.src.og) || (x.src.lk && x.src.lk === w.src.lk))) ||
    (w.slug === "i3" && x.slug === "xii2")));
  const unplaced = [];
  for (const w of work) for (const { id } of w.seen) {
    const cc = catCodex(id);
    let target = cc === w.codex ? w : siblings(w, cc)[0];
    if (!target) { unplaced.push(w.sigla + " -> " + id + " (" + catTitle(id) + ")"); continue; }
    (galleries[target.slug] ||= new Map()).set(id, catTitle(id));
  }
  if (unplaced.length) console.log("photographs linked from a page but belonging to no copy on this site (kept as links, not in galleries):", unplaced.join("; "));
  let facRows = "";
  for (const w of work) {
    const g = galleries[w.slug];
    const intro = "<p><font size=\"2\" face=\"Times New Roman\">The manuscript itself, leaf by leaf, as catalogued by the Claremont Colleges Nag Hammadi Archive; each caption is the archive's own description of the photograph. " +
      "The photographs are stored with the site, so they open without internet. Reading: <a href=\"../texts/" + w.slug + ".html\">the English translation</a>.</font></p>";
    let body = "";
    if (g) {
      const list = [...g.entries()].sort((a, b) => (catPage(a[0]) || 0) - (catPage(b[0]) || 0) || a[0] - b[0]);
      for (const [id, t] of list)
        body += "<hr noshade size=\"1\">\n<p><b><a href=\"images/" + id + ".jpg\">" + esc(t) + "</a></b> <font size=\"2\" color=\"#800000\">(opens the photograph)</font><br>" +
          "<img src=\"images/" + id + ".jpg\" alt=\"" + esc(t) + "\" width=\"520\" border=\"1\"></p>\n";
    } else {
      // no photograph, no gallery page: the text page must not offer one (the three copies of the Apocryphon of John)
      const tp = path.join(txtDir, w.slug + ".html"), t = fs.readFileSync(tp, "utf8");
      fs.writeFileSync(tp, t.replace("The Coptic original, page by page: <a href=\"../coptic/" + w.slug + ".html\">manuscript photographs</a>", "The photographs of these manuscript pages are not on this site yet."));
      continue;
    }
    fs.writeFileSync(path.join(copDir, w.slug + ".html"), page(w.title + " - Coptic manuscript pages (" + w.sigla + ")",
      "<center><font size=\"5\" face=\"Times New Roman\"><b>" + esc(w.title) + "</b></font><br>" +
      "<font size=\"3\">the original Coptic: photographs of the codex, " + (w.codex ? "Nag Hammadi Codex " + w.sigla : esc(w.sigla)) + "</font></center>\n" + intro + body,
      navBar("../../"), "../../"));
    if (g) facRows += "<tr><td valign=\"top\"><font size=\"3\">" + w.sigla + "</font></td><td>&nbsp;</td><td><font size=\"4\"><a href=\"coptic/" + w.slug + ".html\">" + esc(w.title) + "</a></font> <font size=\"2\">(" + g.size + " photographs)</font></td></tr>\n";
  }

  // 4. Gospel of Thomas in Coptic (transcription, Coptic SCRIPTORIUM via Other Gospels)
  let copticRows = "";
  {
    const j = JSON.parse(fs.readFileSync(path.join(SRC, "nh", "thomas-coptic.json"), "utf8"));
    let body = "";
    j.chapters.forEach(c => {
      if (c.title) body += "<p><font size=\"4\"><b>" + esc(c.title) + "</b></font></p>\n";
      (c.body || []).forEach(line => {
        if (/�/.test(line)) throw new Error("corrupted character in Coptic Thomas source");
        body += "<p><font size=\"4\" face=\"Times New Roman\">" + esc(line).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") + "</font></p>\n";
      });
    });
    fs.writeFileSync(path.join(copDir, "gospel-of-thomas.html"), page("The Gospel of Thomas in Coptic (Sahidic)",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>ⲡⲉⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ ⲕⲁⲧⲁ ⲑⲱⲙⲁⲥ</b></font><br>" +
      "<font size=\"2\">The Gospel of Thomas, the Coptic text (Sahidic), Codex II, pages 32 to 51</font></center>\n<hr noshade size=\"1\">\n" +
      "<p><font size=\"2\" face=\"Times New Roman\">The codices were written in Coptic about AD 340. " +
      "Brackets follow the editor: [ gap in the manuscript ] ( supplied reading ) &lt; scribal error &gt; { letters written in error }. " +
      "If boxes appear instead of letters, install a Coptic font (Antinoou, free from Coptic SCRIPTORIUM); the English pages need no special font.</font></p>\n" +
      "<hr noshade size=\"1\">\n" + body + "\n<hr noshade size=\"1\">\n" +
      "<p><font size=\"2\">Transcription from the open Coptic SCRIPTORIUM corpus (CC-BY). Photographs of every leaf: <a href=\"ii2.html\">manuscript gallery</a>. " +
      "English: <a href=\"../texts/ii2.html\">The Gospel of Thomas in English</a>.</font></p>", navBar("../../"), "../../"));
    copticRows += "<tr><td><font size=\"4\"><a href=\"coptic/gospel-of-thomas.html\">The Gospel of Thomas (II,2)</a></font> <font size=\"2\">(full Coptic transcription)</font></td></tr>\n";
  }

  // 5. index
  const block = (head, text, rows) => "<hr noshade size=\"1\">\n<p><font size=\"4\" face=\"Times New Roman\"><b>" + head + "</b> " + text + "</font></p>\n<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">\n" + rows + "</table>\n";
  fs.writeFileSync(path.join(nhDir, "index.html"), page("The Nag Hammadi Library (the Gnostic Gospels)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE NAG HAMMADI LIBRARY</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the Coptic gnostic codices found near Nag Hammadi in Egypt in 1945, with the Berlin Codex and the Codex Tchacos</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Fifty-two tractates in thirteen leather-bound codices, buried in a sealed jar " +
    "about AD 390, found again in 1945. Read here in the public-domain English translations by Samuel Zinner, " +
    "with the original Coptic: the Gospel of Thomas in transcription, and photographs of the actual manuscript pages for the other works.</font></p>\n" +
    "<p><font size=\"4\">How do we know these are the real texts? <a href=\"evidence.html\">Authenticity evidence</a></font></p>\n" +
    indexRows +
    block("The Berlin Codex (BG 8502) &mdash; companion codex, not part of the 1945 find.", "Found at Akhmim in the 1890s, bought in Cairo by Carl Reinhardt in 1896. Two of its four books are unique; the other two are printed with their Nag Hammadi copies.", berlinRows) +
    block("The Codex Tchacos &mdash; companion codex, not part of the 1945 find.", "A Coptic codex of the fourth century, found in Middle Egypt in the 1970s and published in 2006. Two of its books are other copies of Nag Hammadi works, printed with them; two are unique.", tchacosRows) +
    "<hr noshade size=\"1\">\n<p><font size=\"5\" face=\"Times New Roman\"><b>THE ORIGINAL COPTIC</b></font></p>\n" +
    "<table border=\"0\" cellpadding=\"1\" cellspacing=\"0\">" + copticRows + facRows + "</table>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Full scholarly Coptic transcriptions of every tractate are printed in the " +
    "Nag Hammadi Studies series (Brill). Photographs: Claremont Colleges, Nag Hammadi Archive (ccdl.claremont.edu/digital/collection/nha). " +
    "French critical edition: naghammadi.org.</font></p>", navBar("../"), "../"));
  return { work, galleries: Object.keys(galleries).length, photos: localImgs.size };
}

// =========================================================
// PART 2e — THE HERMETICA (G.R.S. Mead, Thrice-Greatest Hermes, 1906; public domain)
// Source: the page-by-page transcription of volume 2 of the book on gnosis.org (library/grs-mead/TGH-v2/),
// with Mead's notes and page numbers. Tractates I-XIII used to come from that library's separate web edition
// (hermes1.html...), which has modernised spelling, dropped words and typing errors; do not go back to it.
// =========================================================
const HERMETICA = [
  ["ch1", "I. Poemandres, the Shepherd of Men", ["th202.html"]], ["general-sermon", "(II.) The General Sermon", ["th204.html"]],
  ["ch2", "II. To Asclepius", ["th205.html"]], ["ch3", "III. The Sacred Sermon", ["th207.html"]],
  ["ch4", "IV. The Cup or Monad", ["th209.html"]], ["ch5", "V. Though Unmanifest God Is Most Manifest", ["th211.html"]],
  ["ch6", "VI. In God Alone Is Good and Elsewhere Nowhere", ["th213.html"]], ["ch7", "VII. The Greatest Ill among Men Is Ignorance of God", ["th215.html"]],
  ["ch8", "VIII. That No One of Existing Things Doth Perish", ["th217.html"]], ["ch9", "IX. On Thought and Sense", ["th219.html"]],
  ["ch10", "X. The Key", ["th221.html"]], ["ch11", "XI. Mind unto Hermes", ["th223.html"]],
  ["ch12", "XII. About the Common Mind", ["th225.html"]], ["ch13", "XIII. The Secret Sermon on the Mountain", ["th227.html"]],
  ["ch14", "XIV. A Letter of Thrice-Greatest Hermes to Asclepius", ["th229.html"]],
  ["ch16", "XVI. The Definitions of Asclepius unto King Ammon", ["th231.html"]],
  ["ch17", "XVII. Of Asclepius to the King", ["th233.html"]],
  ["ch18", "XVIII. The Encomium of Kings", ["th235.html"]],
  ["asclepius", "The Perfect Sermon, or the Asclepius", ["th237.html", "th238.html", "th239.html", "th240.html", "th241.html", "th242.html", "th243.html",
    "th244.html", "th245.html", "th246.html", "th247.html", "th248.html", "th249.html", "th250.html", "th251.html"]]
];
// gnosis.org numeric references from the Windows character set (&#146; etc.) are the same characters as these
const fixCp1252Refs = h => h.replace(/&#(1[2-5]\d);/g, (m, n) => { const c = CP1252_HI[+n - 0x80]; return c && c !== "�" ? "&#" + c.codePointAt(0) + ";" : m; });
function buildHermetica() {
  const dir = path.join(OUT, "hermetica"); mkdirp(dir);
  let rows = "";
  HERMETICA.forEach(([slug, title, src], i) => {
    // a note links back to its place as "th237.html#fr_669": that place is on this same page
    const body = src.map(f => fixCp1252Refs(fffBody(fs.readFileSync(path.join(SRC, "hermetica", f), "utf8")))).join("\n<hr noshade size=\"1\">\n")
      .replace(/href="th\d+\.html#/gi, 'href="#');
    const prev = HERMETICA[i - 1], next = HERMETICA[i + 1];
    const pn = "<p><font size=\"2\" face=\"Times New Roman\">[" + (prev ? "<a href=\"" + prev[0] + ".html\">&lt;&lt; Previous</a>" : "<font color=\"#808080\">&lt;&lt; Previous</font>") +
      "] &nbsp; [<a href=\"index.html\">The Hermetica</a>] &nbsp; [" + (next ? "<a href=\"" + next[0] + ".html\">Next &gt;&gt;</a>" : "<font color=\"#808080\">Next &gt;&gt;</font>") + "]</font></p>\n";
    fs.writeFileSync(path.join(dir, slug + ".html"), page(title + " - The Hermetica (Mead)",
      "<center><font size=\"6\" face=\"Times New Roman\"><b>" + esc(title) + "</b></font><br>" +
      "<font size=\"3\" face=\"Times New Roman\">" + (slug === "asclepius" ? "the Latin Asclepius" : "Corpus Hermeticum") + ", translated by G. R. S. Mead (1906)</font></center>\n" +
      "<hr noshade size=\"1\">\n" + pn + body + "\n<hr noshade size=\"1\">\n" + pn +
      "<p><font size=\"2\" face=\"Times New Roman\">From G. R. S. Mead, <i>Thrice-Greatest Hermes</i>, volume 2 (London, 1906), public domain. " +
      "Square brackets are Mead's own: words he supplied, or gaps in the manuscripts. [p. N] is the page of his book; the numbered notes are his.</font></p>",
      navBar("../"), "../"));
    rows += "<tr><td><font size=\"4\"><a href=\"" + slug + ".html\">" + esc(title) + "</a></font></td></tr>\n";
  });
  fs.writeFileSync(path.join(dir, "index.html"), page("The Hermetica - Corpus Hermeticum and Asclepius",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE HERMETICA</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the sermons of Thrice-Greatest Hermes: the Corpus Hermeticum and the Perfect Sermon (Asclepius), in the English of G. R. S. Mead</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Greek teachings of the second and third centuries, written in Egypt under the name of Hermes Thrice-Greatest: " +
    "the mind's ascent through the spheres, rebirth, and the knowledge of God. Three of them were found again in Coptic among the Nag Hammadi codices " +
    "(Codex VI: <a href=\"../nag-hammadi/texts/vi6.html\">the Eighth and the Ninth</a>, <a href=\"../nag-hammadi/texts/vi7.html\">the Prayer of Thanksgiving</a>, " +
    "and <a href=\"../nag-hammadi/texts/vi8.html\">a part of the Asclepius</a>).</font></p>\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\">\n" + rows + "</table>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Mead numbers the Corpus as in the manuscripts; there is no tractate XV in the standard numbering. " +
    "Of (II.) the General Sermon only the title survives. Translation and notes: G. R. S. Mead, <i>Thrice-Greatest Hermes</i>, volume 2 (1906), public domain, " +
    "from the page-by-page transcription of the Gnostic Society Library (gnosis.org). His separate commentaries on each sermon are not reproduced here.</font></p>",
    navBar("../"), "../"));
  return HERMETICA.length;
}

// =========================================================
// PART 2f — MORE GNOSTIC SCRIPTURES: the Hymn of the Pearl, the Odes of Solomon
// =========================================================
function pearlBody(raw) {
  const b = raw.slice(raw.search(/<body[^>]*>/i));
  const at = (str, from) => { const i = b.indexOf(str, from || 0); if (i < 0) throw new Error("pearl: marker " + str); return i; };
  // Mead: his introduction (without the library's line naming the book it comes from), then his translation up to the subscription
  const introHead = b.lastIndexOf("<h3", at("Introduction <strong>by G"));
  const introHeadEnd = at("</h3>", introHead) + 5;
  const introText = at("</p>", at("(This introduction is")) + 4;
  const meadHymn = at("Translated by G.R.S. Mead");
  const meadEnd = at("</div>", at("is ended.", meadHymn)) + 6;
  // Wright: from his heading to his subscription
  const wTr = at("Translated by William Wright");
  const wStart = b.lastIndexOf("<h3", wTr);
  const wEnd = at("</p>", at("is ended.", wTr)) + 4;
  const close = x => psTransform("<body>" + fixCp1252Refs(x) + "</body>").replace(/<img[^>]*>/gi, "");
  return {
    mead: close(toPrint(b.slice(introHead, introHeadEnd) + "<blockquote>" + b.slice(introText, meadEnd), PEARL_MEAD, "Hymn of the Pearl, Mead")),
    wright: close(toPrint(b.slice(wStart, wEnd), PEARL_WRIGHT, "Hymn of the Pearl, Wright"))
  };
}
function buildMoreGnostic() {
  const dir = path.join(OUT, "gnostic"); mkdirp(dir);
  // Hymn of the Pearl
  const p = pearlBody(fs.readFileSync(path.join(SRC, "pearl", "hymnpearl.htm"), "utf8"));
  fs.writeFileSync(path.join(dir, "hymn-of-the-pearl.html"), page("The Hymn of the Pearl (Acts of Thomas)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE HYMN OF THE PEARL</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the Hymn of Judas Thomas the Apostle, from the Syriac Acts of Thomas</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">A king's son is sent down into Egypt to bring back the one pearl guarded by the serpent; he forgets who he is, " +
    "until a letter from his father wakes him, and he returns to put on his robe of glory. Two translations are given: G. R. S. Mead's (1908), with his introduction, " +
    "and William Wright's (1871), made directly from the Syriac manuscript in the British Museum.</font></p>\n" +
    "<p><font size=\"4\"><a href=\"#wright\">Go to Wright's translation</a></font></p>\n<hr noshade size=\"1\">\n" +
    p.mead + "\n<hr noshade size=\"1\">\n<a name=\"wright\"></a>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\"><i>The second translation, by William Wright, Apocryphal Acts of the Apostles (London, 1871), pages 238-245. " +
    "Illegible words of the manuscript are marked (...). The lines are set out in couplets, after A. F. J. Klijn, <i>The Acts of Thomas</i> (Leiden, 1962).</i></font></p>\n" + p.wright +
    "\n<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\">G. R. S. Mead, <i>The Hymn of the Robe of Glory</i> (London, 1908); William Wright, " +
    "<i>Apocryphal Acts of the Apostles</i> (London, 1871); both public domain, as transcribed by the Gnostic Society Library (gnosis.org), whose own introductory notes are not reproduced; corrected here to the printed books.</font></p>",
    navBar("../"), "../"));
  // Odes of Solomon
  const ctx = { codex: null, seen: [], chapterLabel: i => "Ode " + (i + 1) };
  fs.writeFileSync(path.join(dir, "odes-of-solomon.html"), page("The Odes of Solomon",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE ODES OF SOLOMON</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">forty-two hymns of the early second century, from the Syriac, with the Coptic and Greek where they survive</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\"><i>Translated by Samuel Zinner and Mark M. Mattison, committed to the public domain. Five of the Odes are quoted in Coptic inside the " +
    "<a href=\"../pistis-sophia/index.html\">Pistis Sophia</a>, and Ode 11 survives in Greek on a papyrus (Bodmer XI); where these witnesses exist they are printed under their own headings. " +
    "Small raised numbers point to the translators' notes, printed after each Ode.</i></font></p>\n<hr noshade size=\"1\">\n" +
    renderOG(ogLoad("odes"), ctx), navBar("../"), "../"));
  fs.writeFileSync(path.join(dir, "index.html"), page("More Gnostic Scriptures",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>MORE GNOSTIC SCRIPTURES</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">hymns and sermons of the gnosis outside the Coptic codices</font></center>\n<hr noshade size=\"1\">\n" +
    "<table border=\"0\" cellpadding=\"2\" cellspacing=\"0\">\n" +
    "<tr><td><font size=\"4\"><a href=\"hymn-of-the-pearl.html\">The Hymn of the Pearl</a></font></td><td><font size=\"2\">&nbsp;from the Acts of Thomas (Syriac); Mead 1908 and Wright 1871</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"odes-of-solomon.html\">The Odes of Solomon</a></font></td><td><font size=\"2\">&nbsp;42 hymns (Syriac, Coptic, Greek); Zinner and Mattison, public domain</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"bruce-codex.html\">The Bruce Codex</a></font></td><td><font size=\"2\">&nbsp;the Untitled Apocalypse (Coptic); Lamplugh 1918, with his introduction and notes</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"books-of-jeu.html\">The Books of Jeu</a></font></td><td><font size=\"2\">&nbsp;the first work of the Bruce Codex; Mead’s summary (1906) and Schmidt’s German translation (1905)</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"../hermetica/index.html\">The Hermetica</a></font></td><td><font size=\"2\">&nbsp;Corpus Hermeticum and the Asclepius; Mead 1906</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"../greek/index.html\">The Greek Gospels</a></font></td><td><font size=\"2\">&nbsp;Thomas in Greek, the Naassene sermon, Valentinus, Peter, and more</font></td></tr>\n" +
    "<tr><td><font size=\"4\"><a href=\"../pistis-sophia/index.html\">Pistis Sophia</a></font></td><td><font size=\"2\">&nbsp;the Askew Codex, Mead 1921 and the Coptic</font></td></tr>\n" +
    "</table>", navBar("../"), "../"));
  return 3;
}

// =========================================================
// PART 2g: THE BRUCE CODEX, Lamplugh 1918, from sources/bruce-lamplugh-1918.txt
// =========================================================
// Turns the line-for-line proofread transcript into paragraphs. Only layout changes:
// print line breaks are joined, end-of-line hyphens are joined unless the word is a
// real compound, OCR straight quotes become the curly quotes of the print, and the
// space that 1918 printers set before ; : ? ! and inside quotation marks is closed up.
// line-end hyphens kept although the compound is not seen whole inside a line: checked against
// the print's usage elsewhere (super-luminous, super-shines; pre-existence; triple-powered, triple-born)
const LAMPLUGH_KEEP = new Set(["that-which-really-is", "alone-begotten", "super-essential", "super-lucent", "super-beautiful",
  "pre-existent", "triple-named", "cross-beaming", "out-rayed"]);
function lamplughParse(src, KEEP = LAMPLUGH_KEEP) {
  const lines = src.split(/\r?\n/).filter(l => !l.startsWith("%% "));
  // compounds and words seen inside lines decide end-of-line hyphens
  const word = s => s.replace(/<[^>]+>/g, "").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLowerCase();
  const comp = new Set(), words = new Set();
  for (const l of lines) {
    const toks = l.replace(/<[^>]+>/g, "").split(/\s+/);
    toks.forEach((t, i) => { if (i === toks.length - 1 && /-$/.test(t)) return; const w = word(t); if (!w) return; (w.includes("-") ? comp : words).add(w); w.split("-").forEach(x => x && words.add(x)); });
  }
  const log = [], kept = [];
  const blocks = []; const notes = {}; let buf = null, page = "-", front = [], fn = null;
  const flush = () => { if (buf !== null && buf.replace(/\u0001[^\u0002]*\u0002/g, "").trim()) blocks.push({ t: "p", s: buf }); buf = null; };
  // a page mark at the very end of a paragraph moves to the start of the next one
  const takeMark = () => {
    if (buf === null) return "";
    const m = buf.match(/\s*((?:\u0001[^\u0002]*\u0002)+)$/);
    if (!m) return "";
    buf = buf.slice(0, -m[0].length); return m[1];
  };
  const add = s => {
    if (buf === null || buf === "") { buf = (buf || "") + s; return; }
    const pm = buf.match(/(\u0001[^\u0002]*\u0002)$/);
    if (pm) {
      const before = buf.slice(0, -pm[1].length);
      if (!before.replace(/\u0001[^\u0002]*\u0002/g, "").trim()) { buf += s; return; }
      if (/[^-]-$/.test(before)) { buf = before; const sp = s.indexOf(" "); s = sp < 0 ? s + " " + pm[1] : s.slice(0, sp) + " " + pm[1] + s.slice(sp); }
      else { buf += s; return; }
    }
    if (/[^-]-$/.test(buf) && !/—$/.test(buf)) {
      const L = buf.split(/\s+/).pop(), R = s.split(/[\s—]+/)[0];
      const lw = word(L.slice(0, -1)), rw = word(R), whole = (lw + "-" + rw);
      let keep;
      if (comp.has(whole) || KEEP.has(whole)) { keep = true; if (!comp.has(whole)) kept.push(whole); }
      else if (words.has(lw + rw)) keep = false;
      else if (/^[\p{Lu}]/u.test(R.replace(/^[^\p{L}]+/u, ""))) { keep = true; kept.push(whole); }
      else { keep = false; log.push(lw + "-|" + rw); }
      buf = keep ? buf + s : buf.slice(0, -1) + s;
    } else if (/—$/.test(buf) || /^—/.test(s)) buf += s;
    else buf += " " + s;
  };
  for (let l of lines) {
    if (l.startsWith("@page ")) { page = l.slice(6); fn = null; if (page !== "-") { if (buf === null) buf = ""; buf += (buf && !/-$/.test(buf) ? " " : "") + "\u0001" + page + "\u0002"; } continue; }
    if (page === "-") { if (l.trim()) front.push(l.replace(/^¶/, "")); continue; }
    if (!l.trim()) { fn = null; continue; }
    const fm = l.match(/^¶?\[\^(\d+)\]: (.*)$/);
    if (fm) { fn = page + "-" + fm[1]; notes[fn] = fm[2]; continue; }
    if (fn) { notes[fn] = /-$/.test(notes[fn]) ? notes[fn].slice(0, -1) + l : notes[fn] + " " + l; continue; }
    if (l.startsWith("@img ")) { flush(); blocks.push({ t: "img", s: l.slice(5) }); continue; }
    const hm = l.match(/^¶?# (.*)$/);
    if (hm) { const c = takeMark(); flush(); blocks.push({ t: "h", s: hm[1] }); buf = c || null; continue; }
    if (l.startsWith("¶")) { const c = takeMark(); flush(); buf = c; add(l.slice(1)); continue; }
    add(l);
  }
  flush();
  return { blocks, notes, front, log, kept };
}
function lamplughNorm(s) {
  return s
    .replace(/(^|[\s(\[—\u0002])"/g, "$1“").replace(/"/g, "”")
    .replace(/(^|[\s(\[—\u0002])'/g, "$1‘").replace(/'/g, "’")
    .replace(/([“‘]) +/g, "$1").replace(/ +([”’;:?!])/g, "$1")
    .replace(/ {2,}/g, " ").replace(/\u0002 +/g, "\u0002").trim();
}
function lamplughHtml(src, keep) {
  const { blocks, notes, front, log, kept } = lamplughParse(src, keep);
  const pageMark = s => s.replace(/\u0001([^\u0002]*)\u0002/g, (m, n) => "<a name=\"p" + n + "\"></a><font size=\"1\" color=\"#806040\">[p.&nbsp;" + n + "]</font> ");
  let pageOf = "-";
  const refs = (s, pg) => s.replace(/\[\^(\d+)\]/g, (m, n) => "\u0003" + pg + "-" + n + "\u0004");
  const refHtml = s => s.replace(/\u0003([^\u0004]*)-(\d+)\u0004/g, (m, pg, n) => "<sup><a name=\"r" + pg + "-" + n + "\" href=\"#n" + pg + "-" + n + "\">" + n + "</a></sup>");
  let html = "", used = [];
  for (const b of blocks) {
    if (b.t === "img") { html += "<center><img src=\"img/bruce-" + b.s + ".jpg\" width=\"450\" alt=\"The Gnôstic Cross (Codex Brucianus)\"></center>\n"; continue; }
    if (b.t === "h") { html += "<center><font size=\"5\" face=\"Times New Roman\"><b>" + lamplughNorm(b.s) + "</b></font></center>\n"; continue; }
    // footnote references belong to the page they sit on
    let out = "", rest = b.s, m;
    const parts = rest.split(/(\u0001[^\u0002]*\u0002)/);
    const fnHere = [];
    for (const p of parts) {
      const pm = p.match(/^\u0001([^\u0002]*)\u0002$/);
      if (pm) { pageOf = pm[1]; out += p; continue; }
      out += refs(p, pageOf);
      (p.match(/\[\^(\d+)\]/g) || []).forEach(r => fnHere.push(pageOf + "-" + r.slice(2, -1)));
    }
    html += "<p><font size=\"4\" face=\"Times New Roman\">" + refHtml(pageMark(lamplughNorm(out))) + "</font></p>\n";
    for (const k of fnHere) {
      if (!(k in notes)) throw new Error("bruce: footnote text missing for " + k);
      used.push(k);
      html += "<blockquote><font size=\"2\" face=\"Times New Roman\"><a name=\"n" + k + "\"></a><a href=\"#r" + k + "\">" + k.split("-")[1] + "</a>. " + lamplughNorm(notes[k]) + "</font></blockquote>\n";
    }
  }
  const unused = Object.keys(notes).filter(k => !used.includes(k));
  if (unused.length) throw new Error("bruce: footnote never referenced: " + unused.join(", "));
  return { html, front, log, kept };
}

function lamplughFront(front) {
  let h = "<center>", open = false;
  for (let l of front) {
    if (open) l = "<i>" + l;                                   // an italic title running over the line end
    open = l.lastIndexOf("<i>") > l.lastIndexOf("</i>");
    if (open) l += "</i>";
    if (l.startsWith("# ")) h += "<font size=\"6\" face=\"Times New Roman\"><b>" + lamplughNorm(l.slice(2)) + "</b></font><br>\n";
    else if (l.startsWith("@img ")) h += "<p><img src=\"img/bruce-" + l.slice(5) + ".jpg\" width=\"450\" alt=\"The Gnôstic Cross (Codex Brucianus)\"></p>\n";
    else if (l.startsWith("¶")) h += "<br>\n<font size=\"4\" face=\"Times New Roman\">" + lamplughNorm(l.slice(1)) + "</font><br>\n";
    else h += (/^(BY|London|I have loved)/.test(l) ? "<br>\n" : "") + "<font size=\"4\" face=\"Times New Roman\">" + lamplughNorm(l) + "</font><br>\n";
  }
  return h + "</center>\n";
}
function buildBruce() {
  const dir = path.join(OUT, "gnostic"); mkdirp(path.join(dir, "img"));
  fs.copyFileSync(path.join(ROOT, "sources", "bruce-frontispiece.jpg"), path.join(dir, "img", "bruce-frontispiece.jpg"));
  const r = lamplughHtml(fs.readFileSync(path.join(ROOT, "sources", "bruce-lamplugh-1918.txt"), "utf8"));
  fs.writeFileSync(path.join(dir, "bruce-codex.html"), page("The Bruce Codex: the Untitled Apocalypse (Lamplugh 1918)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE BRUCE CODEX</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the Untitled Apocalypse, translated as <i>The Gnôsis of the Light</i> by F. Lamplugh (1918)</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">The Codex Brucianus is a Coptic papyrus book bought at Thebes by James Bruce in 1769 and now in the Bodleian Library, Oxford. " +
    "It holds two works: the two <a href=\"books-of-jeu.html\">Books of Jeu</a>, and the long untitled treatise on the Father, the Spaces and the Light-Spark that is given here " +
    "in full, with Lamplugh's introduction and notes.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\"><i>Every page has been read against the 1918 printing. Page numbers of the print are shown in brackets, " +
    "numbers in round brackets in the text point to Lamplugh's notes at the end, and raised numbers to his footnotes.</i></font></p>\n" +
    "<p><font size=\"4\"><a href=\"#p21\">Go to the text</a> &nbsp; <a href=\"#p63\">Go to the notes</a></font></p>\n<hr noshade size=\"1\">\n" +
    lamplughFront(r.front) + "<hr noshade size=\"1\">\n" + r.html +
    "\n<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\">F. Lamplugh, <i>The Gnôsis of the Light: A Translation of the Untitled Apocalypse " +
    "contained in the Codex Brucianus</i> (London: John M. Watkins, 1918), public domain. Transcribed from the scan of the University of California copy " +
    "(archive.org, 1918-lamplugh-the-gnosis-of-light-codex-brucianus). Line breaks are joined; the text of each page is unchanged. See CHANGES.md in the download for every reading checked.</font></p>",
    navBar("../"), "../"));
  return 1;
}

// =========================================================
// PART 2h: THE BOOKS OF JEU, Mead 1906, from sources/jeu-mead-1906.txt
// =========================================================
// Same line-for-line format as the Lamplugh file, plus "@side" lines: a marginal note
// of the print, placed before the line it stands beside. The note is set in the text
// after the first word of that line, so line-end hyphen joining is not disturbed.
function meadSides(src) {
  const L = src.split(/\r?\n/), out = []; let pend = [];
  for (const l of L) {
    if (l.startsWith("@side ")) { pend.push(l.slice(6)); continue; }
    if (pend.length && l.trim() && !l.startsWith("@") && !l.startsWith("%% ")) {
      const tag = pend.map(s => "<side>" + s + "</side>").join("");
      const m = l.match(/^(\S+)(\s.*)?$/);
      out.push(m[2] ? m[1] + " " + tag + m[2] : l + " " + tag); pend = []; continue;
    }
    out.push(l);
  }
  if (pend.length) throw new Error("mead: marginal note with no line after it");
  return out.join("\n");
}
// Schmidt 1905, sources/jeu-schmidt-1905.txt: shown line for line as printed, because the
// apparatus at the foot of each page cites lines by the numbers in the margin.
//   {ms 39} manuscript page in the margin   {5} line number in the margin   ¶ indented line
//   # centred line   @rule short rule   @fig x0 y0 x1 y1 | what   @figtext words in the drawing
//   @ref Bible references   @app variant readings   <sc> small capitals   <sp> letter-spaced
function schmidtInline(s) {
  const e = s.replace(/&/g, "&amp;").replace(/<(?!\/?(i|b|sub|sup|sc|sp)>)/g, "&lt;");
  return e
    .replace(/<sc>(.*?)<\/sc>/g, (m, t) => t.replace(/(\p{Lu})(\p{Ll}+)/gu, (m2, a, b) => a + "<font size=\"-1\">" + b.toUpperCase() + "</font>"))
    .replace(/<sp>(.*?)<\/sp>/g, (m, t) => Array.from(t).join("&#8202;"));
}
function schmidtHtml(src) {
  const pages = []; let cur = null;
  for (const l of src.split(/\r?\n/)) {
    if (l.startsWith("%% ") || !l.trim()) continue;
    if (l.startsWith("@page ")) { cur = { n: l.slice(6).trim(), lines: [], ref: [], app: [], figs: [] }; pages.push(cur); continue; }
    if (!cur) throw new Error("schmidt: text before the first page");
    if (l.startsWith("@ref ")) { cur.ref.push(l.slice(5)); continue; }
    if (l.startsWith("@app ")) { cur.app.push(l.slice(5)); continue; }
    if (l.startsWith("@figtext ")) { if (!cur.lines.length || cur.lines[cur.lines.length - 1].fig === undefined) throw new Error("schmidt: @figtext without @fig on p. " + cur.n); cur.lines[cur.lines.length - 1].text.push(l.slice(9)); continue; }
    const fm = l.match(/^(?:\{ms (\d+)\} )?(?:\{(\d+)\} )?@fig (\d+) (\d+) (\d+) (\d+) \| (.*)$/);
    if (fm) { const k = cur.figs.length + 1; cur.figs.push(k); cur.lines.push({ fig: cur.n + "-" + k, ms: fm[1], ln: fm[2], what: fm[7], text: [] }); continue; }
    if (l === "@rule") { cur.lines.push({ rule: true }); continue; }
    if (l.startsWith("@")) throw new Error("schmidt: unknown line on p. " + cur.n + ": " + l);
    const m = l.match(/^(?:\{ms (\d+)\} )?(?:\{(\d+)\} )?(¶)?(# )?(.*)$/);
    cur.lines.push({ ms: m[1], ln: m[2], para: !!m[3], head: !!m[4], s: m[5] });
  }
  let html = "";
  for (const p of pages) {
    html += "<a name=\"p" + p.n + "\"></a><p><font size=\"2\" color=\"#806040\">[p.&nbsp;" + p.n + "]</font> <font size=\"1\"><a href=\"https://archive.org/details/koptischgnostisc01schmuoft/page/n" + (Number(p.n) + 33) + "/mode/1up\">scan of this page</a></font></p>\n<table border=\"0\" cellpadding=\"0\" cellspacing=\"0\">\n";
    for (const x of p.lines) {
      if (x.rule) { html += "<tr><td></td><td><center><hr width=\"25%\" noshade size=\"1\"></center></td></tr>\n"; continue; }
      if (x.fig) {
        html += "<tr><td valign=\"top\" align=\"right\" width=\"48\"><font size=\"2\" color=\"#806040\">" + ((x.ms ? "<b>" + x.ms + "</b>" : "") + (x.ms && x.ln ? " " : "") + (x.ln || "") || "&nbsp;") + "&nbsp;&nbsp;</font></td><td><center><img src=\"img/jeu/schmidt-" + x.fig + ".jpg\" alt=\"" + schmidtInline(x.what).replace(/<[^>]*>/g, "").replace(/"/g, "&quot;").replace(/>/g, "&gt;") + "\"></center>" +
          (x.text.length ? "<center><font size=\"2\" color=\"#806040\">In the drawing: " + x.text.map(schmidtInline).join(" &nbsp;/&nbsp; ") + "</font></center>" : "") + "</td></tr>\n";
        continue;
      }
      const marg = (x.ms ? "<b>" + x.ms + "</b>" : "") + (x.ms && x.ln ? " " : "") + (x.ln || "");
      const t = (x.para ? "&nbsp;&nbsp;&nbsp;&nbsp;" : "") + schmidtInline(x.s);
      html += "<tr><td valign=\"top\" align=\"right\" width=\"48\"><font size=\"2\" color=\"#806040\">" + (marg || "&nbsp;") + "&nbsp;&nbsp;</font></td><td>" +
        (x.head ? "<center><font size=\"4\" face=\"Times New Roman\"><b>" + t + "</b></font></center>" : "<font size=\"3\" face=\"Times New Roman\">" + t + "</font>") + "</td></tr>\n";
    }
    html += "</table>\n";
    if (p.ref.length || p.app.length)
      html += "<blockquote><font size=\"2\" face=\"Times New Roman\">" + [p.ref, p.app].filter(a => a.length).map(a => a.map(schmidtInline).join("<br>\n")).join("<br><br>\n") + "</font></blockquote>\n";
    html += "<hr noshade size=\"1\" width=\"50%\" align=\"left\">\n";
  }
  return { html, pages };
}

// Mead hyphenates these compounds inside lines elsewhere in the book (store-house, praise-giving, Light-…)
const MEAD_KEEP = new Set(["incense-offering", "store-houses", "praise-givings", "light-image"]);
function buildJeu() {
  const dir = path.join(OUT, "gnostic"); mkdirp(dir);
  const r = lamplughHtml(meadSides(fs.readFileSync(path.join(ROOT, "sources", "jeu-mead-1906.txt"), "utf8")), MEAD_KEEP);
  if (r.log.length) console.log("  jeu (Mead) joined line-end hyphens: " + r.log.join(" "));
  if (r.kept.length) console.log("  jeu (Mead) kept line-end hyphens: " + r.kept.join(" "));
  const body = r.html.replace(/ ?<side>(.*?)<\/side> ?/g, (m, s) => " <font size=\"2\" color=\"#806040\"><i>[" + s.replace(/\.$/, "") + "]</i></font> ");
  fs.writeFileSync(path.join(dir, "books-of-jeu.html"), page("The Books of Jeu (Codex Brucianus): Mead's summary, 1906",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>THE BOOKS OF JEU</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the two Books of Jeu of the <a href=\"bruce-codex.html\">Codex Brucianus</a>, as summarised by G. R. S. Mead (1906)</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">The Books of Jeu (or Ieou) are the first work in the Codex Brucianus, a Coptic papyrus book now in the Bodleian Library, Oxford. " +
    "They give the mysteries that Jesus, the Living One, teaches his disciples: the sixty treasures of the Jeus with their seals, names and diagrams, and the baptisms and seals that carry the soul through the Æons. " +
    "No full English translation is in the public domain; Mead's summary from <i>Fragments of a Faith Forgotten</i> is given here in full.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\"><i>Every page has been read against the 1906 printing. Page numbers of the print are shown in brackets; " +
    "Mead's marginal notes are shown in small brown italics in square brackets where they stand in the margin.</i></font></p>\n<hr noshade size=\"1\">\n" +
    (fs.existsSync(path.join(ROOT, "sources", "jeu-schmidt-1905.txt")) ? "<p><font size=\"4\">Also here: <a href=\"books-of-jeu-schmidt.html\">the complete German translation by Carl Schmidt (1905)</a>, with the seal diagrams.</font></p>\n<hr noshade size=\"1\">\n" : "") +
    body +
    "\n<hr noshade size=\"1\">\n<p><font size=\"2\" face=\"Times New Roman\">G. R. S. Mead, <i>Fragments of a Faith Forgotten</i>, 2nd ed. " +
    "(London: Theosophical Publishing Society, 1906), pp. 518&ndash;546, public domain. Transcribed from the scan of the University of Toronto copy " +
    "(archive.org, fragmentsoffaith00meaduoft). Line breaks are joined; the text of each page is unchanged. See CHANGES.md in the download for every reading checked.</font></p>",
    navBar("../"), "../"));
  // Schmidt's German translation, on its own page
  const sp = path.join(ROOT, "sources", "jeu-schmidt-1905.txt");
  if (!fs.existsSync(sp)) return 1; // added once all 73 pages are proofread
  const sr = schmidtHtml(fs.readFileSync(sp, "utf8"));
  const figDir = path.join(ROOT, "sources", "jeu-schmidt-fig"), imgDir = path.join(dir, "img", "jeu"); mkdirp(imgDir);
  for (const pg of sr.pages) for (const k of pg.figs) {
    const f = "schmidt-" + pg.n + "-" + k + ".jpg";
    if (!fs.existsSync(path.join(figDir, f))) throw new Error("schmidt: figure missing: " + f);
    fs.copyFileSync(path.join(figDir, f), path.join(imgDir, f));
  }
  const first = sr.pages[0].n, last = sr.pages[sr.pages.length - 1].n;
  fs.writeFileSync(path.join(dir, "books-of-jeu-schmidt.html"), page("Die beiden B\u00fccher des Je\u00fb (Schmidt 1905)",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>DIE BEIDEN B\u00dcCHER DES JE\u00db</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">the two Books of Jeu in Carl Schmidt\u2019s German translation (1905), pp. " + first + "&ndash;" + last + "</font></center>\n<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">This is the first complete translation of the <a href=\"books-of-jeu.html\">Books of Jeu</a>, " +
    "made by Carl Schmidt from the Coptic of the Codex Brucianus. It is given here page for page and line for line as printed, " +
    "because the notes at the foot of each page cite the lines by the numbers in the margin. Bold numbers in the margin are the pages of the Coptic manuscript; " +
    "the bar | in the text marks where a manuscript page begins. The seal diagrams are shown as drawn in the book.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\"><i>Every page has been read against the 1905 printing. Under each page, the first block of notes gives the Bible references " +
    "and the second Schmidt\u2019s notes on the readings of the text.</i></font></p>\n<hr noshade size=\"1\">\n" +
    sr.html +
    "\n<p><font size=\"2\" face=\"Times New Roman\">Carl Schmidt, <i>Koptisch-gnostische Schriften</i>, Bd. 1: <i>Die Pistis Sophia. Die beiden B\u00fccher des Je\u00fb. " +
    "Unbekanntes altgnostisches Werk</i> (Leipzig: J. C. Hinrichs, 1905), pp. " + first + "&ndash;" + last + ", public domain. Transcribed from the scan of the University of Toronto copy " +
    "(archive.org, koptischgnostisc01schmuoft). See CHANGES.md in the download for every reading checked.</font></p>",
    navBar("../"), "../"));
  return 2;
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
    "<p><font size=\"2\" face=\"Times New Roman\">Want a copy of everything? <a href=\"download.html\">Download the whole site as one zip file</a> (backup of all pages, images and source). Also on these shelves: <a href=\"greek/index.html\">gospels and sermons that first circulated in Greek</a>, <a href=\"hermetica/index.html\">the Hermetica</a> (Corpus Hermeticum and Asclepius), and <a href=\"gnostic/index.html\">the Hymn of the Pearl, the Odes of Solomon, the Bruce Codex and the Books of Jeu</a>.</font></p>",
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
  // a marginal note at the head of a paragraph gets its own line; one beside the middle of a paragraph is set off by spaces
  body = body.replace(/(<p[^>]*>\s*)?<span class="margnote">([\s\S]*?)<\/span>/gi, (m, para, note) => {
    const n = '<font size="2" color="#006600"><i>' + note.replace(/<\/?FONT[^>]*>/gi, "") + "</i></font>";
    return para ? para + n + "<br>" : " " + n + " ";
  });
  body = body.replace(/<span class="rmargnote">([\s\S]*?)<\/span>/gi,
    (m, note) => "<b>" + note.replace(/<\/?FONT[^>]*>/gi, "") + "</b>&nbsp;");
  body = body.replace(/<A NAME="page_([^"]+)"><FONT[^>]*>p\.\s*([^<]+)<\/FONT><\/A>/gi,
    '<a name="page_$1"></a><font size="1" color="#006600">[p.&nbsp;$2]</font>');
  body = body.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '<center><font size="6"><b>$1</b></font></center>');
  body = body.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '<center><font size="5"><b>$1</b></font></center>');
  body = body.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '<center><font size="4"><b>$1</b></font></center>');
  body = body.replace(/<p[^>]*>/gi, "<p>");
  body = body.replace(/href="(ps\d{3})\.htm(#[^"]*)?"/gi, (m, f, frag) => 'href="' + f + ".html" + (frag || "") + '"');
  body = body.replace(/<a href="errata\.htm[^"]*">([\s\S]*?)<\/a>/gi, "$1");   // the transcriber's list of corrections is not on this site
  return joinPages(body);
}
// The transcribers end the paragraph at every page of the printed book, and write "[paragraph continues]" where the
// next page would otherwise look like a new paragraph. Join the halves again, with the page number inside the line.
function joinPages(body) {
  const seen = s => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
  const CONT = /^((?:\s|<[^>]+>)*)\[?paragraph continues\]?/i;
  const parts = body.split(/<\/p>\s*<p>(<a name="page_[^"]+"><\/a><font size="1" color="#006600">\[p\.&nbsp;[^\]]+\]<\/font>)<\/p>\s*(?=<p>)/i);
  let out = parts[0];
  for (let i = 1; i < parts.length; i += 2) {
    const mark = parts[i], next = parts[i + 1].replace(/^<p>/, "");
    const before = seen(out.slice(out.lastIndexOf("<p>"))).trimEnd().replace(/\s\d$/, ""), after = seen(next).trimStart();
    const cont = CONT.test(next);
    if (cont || /[\p{L},;\-\u2014]$/u.test(before) || /^\p{Ll}/u.test(after)) {
      const tight = /[-\u2014]$/.test(before) ? "" : " ";
      out = out.trimEnd() + tight + mark + tight + next.trimStart();
    } else out += "</p>\n<p>" + mark + "</p>\n<p>" + next;
  }
  // the remark itself (inside its own small green font) is the transcriber's, not Mead's
  return out.replace(/<span class="contnote">[\s\S]*?<\/span>\s*/gi, "").replace(/(?:<font[^>]*>)?\[paragraph continues\](?:<\/font>)?\s*/gi, "");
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
  // gnosis.org holds two pairs of chapters under each other's file names (114/115 and 127/128), so its pages run
  // 113, 115, 114, 116. The page numbers of the book and Mead's own table of contents (ps001) give the right order.
  const SWAPPED = { "ps119.htm": "ps120.htm", "ps120.htm": "ps119.htm", "ps132.htm": "ps133.htm", "ps133.htm": "ps132.htm" };
  let lastChapter = 0;
  for (const f of files) {
    let s = fs.readFileSync(path.join(psSrc, SWAPPED[f] || f), "utf8");
    s = toPrint(s, PISTIS_SOPHIA[f], "Pistis Sophia " + f);
    const titleFull = ((s.match(/<TITLE>([^<]*)<\/TITLE>/i) || [])[1] || f).trim();
    const bodyChapter = (s.match(/<h[1-3][^>]*>\s*CHAPTER\s+(\d+)/i) || [])[1];
    if (bodyChapter) {
      if (+bodyChapter !== lastChapter + 1) throw new Error("Pistis Sophia: chapter " + bodyChapter + " follows chapter " + lastChapter + " in " + f);
      lastChapter = +bodyChapter;
    }
    const title = titleFull.replace(/^Pistis Sophia:\s*/, "").replace(/Chapter\s+\d+/, m => bodyChapter ? "Chapter " + bodyChapter : m);
    let body = psTransform(s);
    const slug = f.replace(".htm", ".html");
    // find book for this page
    const bm = titleFull.match(/(The First Book of Pistis Sophia|The Second Book of Pistis Sophia|A Third Book|A Fourth Book|A Fifth Book|A Sixth Book)/);
    const cm = bodyChapter ? [null, bodyChapter] : titleFull.match(/Chapter\s+(\d+)/);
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
    const isPost = f => /Postscript/.test(f) ? 1 : 0;   // the postscript closes the codex
    const xmls = fs.readdirSync(optDir).filter(f => f.endsWith(".xml")).sort((a, b) => isPost(a) - isPost(b) || (a < b ? -1 : 1));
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
  // release.json is written by make-release.js (tag, file names, sizes); without it the page says the files are being prepared
  let rel = null;
  try { rel = JSON.parse(fs.readFileSync(path.join(__dirname, "release.json"), "utf8")); } catch (e) {}
  const count = d => { try { return countHtml(path.join(OUT, d)); } catch (e) { return 0; } };
  let photos = 0;
  try { photos = fs.readdirSync(path.join(OUT, "nag-hammadi", "coptic", "images")).filter(f => f.endsWith(".jpg")).length; } catch (e) {}
  const total = countHtml(OUT) + (fs.existsSync(path.join(OUT, "download.html")) ? 0 : 1);
  const mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + " MB";
  const GH = "https://github.com/moon440/freeandopenbible";
  const file = (f, what) => !rel ? "" :
    "<tr><td><font size=\"4\"><b>" + f.name + "</b> (" + mb(f.bytes) + ")</font><br><font size=\"2\">" + what + "</font><br>" +
    "<font size=\"4\">[ <a href=\"" + GH + "/releases/download/" + rel.tag + "/" + f.name + "\">download from GitHub</a> ]</font></td></tr>\n";
  const shelf = (label, dir, note) => "<tr><td><font size=\"3\">" + label + "</font></td><td align=\"right\"><font size=\"3\">" + count(dir).toLocaleString("en-GB") + "</font></td><td><font size=\"2\">" + note + "</font></td></tr>\n";
  const html = page("Download - the whole site as one file",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>DOWNLOAD</b></font><br>" +
    "<font size=\"3\" face=\"Times New Roman\">this entire library as a single file, for keeping</font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Everything you are reading here, all " + total.toLocaleString("en-GB") + " pages and the source code that builds them, " +
    "fits in one zip file. Download it once, keep it forever, give it to someone else. It opens with any browser, needs no internet, " +
    "no installation, no permission. Unzip it and open <b>index.html</b>.</font></p>\n" +
    (rel ? "<p><font size=\"4\" face=\"Times New Roman\"><b>Current release: " + rel.tag + "</b> (" + rel.date + ")</font></p>\n" +
      "<table border=\"1\" cellpadding=\"8\" cellspacing=\"0\">\n" +
      file(rel.full, "The complete site: every page, all " + photos.toLocaleString("en-GB") + " photographs of the codices, plus build.js, README, CHANGES and LICENSE.") +
      file(rel.text, "The whole readable library without the manuscript photographs. All text, all links between texts, everything still works offline.") +
      "</table>\n" +
      "<p><font size=\"2\" face=\"Times New Roman\">To check that your copy is complete and unaltered, compare its SHA-256 fingerprint with " +
      "<a href=\"" + GH + "/releases/download/" + rel.tag + "/SHA256SUMS.txt\">SHA256SUMS.txt</a> " +
      "(on Windows: <tt>certutil -hashfile file.zip SHA256</tt>; on Mac or Linux: <tt>shasum -a 256 file.zip</tt>). " +
      "Older releases: <a href=\"" + GH + "/releases\">all releases</a>.</font></p>\n"
    : "<p><font size=\"4\">The files of the current release are being prepared; meanwhile every release is at <a href=\"" + GH + "/releases\">" + GH.replace("https://", "") + "/releases</a>.</font></p>\n") +
    "<hr noshade size=\"1\">\n<p><font size=\"4\" face=\"Times New Roman\"><b>What is inside</b></font></p>\n" +
    "<table border=\"0\" cellpadding=\"3\" cellspacing=\"0\">\n" +
    "<tr><td><font size=\"2\"><b>Shelf</b></font></td><td align=\"right\"><font size=\"2\"><b>Pages</b></font></td><td></td></tr>\n" +
    shelf("King James Bible", "bible", "Pure Cambridge Edition, 66 books, 31,102 verses, letter for letter") +
    shelf("Apocrypha", "apocrypha", "KJV, 15 books, 1769 Oxford text") +
    shelf("Nag Hammadi Library", "nag-hammadi", "all 13 codices, the Berlin Codex and the Codex Tchacos; English, Coptic Thomas, and " + photos.toLocaleString("en-GB") + " manuscript photographs") +
    shelf("Pistis Sophia", "pistis-sophia", "Mead\u2019s English and the Coptic of the Askew Codex") +
    shelf("Greek Gospels", "greek", "Greek papyri of Thomas, the Naassene sermon, Valentinus, Peter, and more") +
    shelf("Hermetica", "hermetica", "Corpus Hermeticum and the Asclepius, Mead 1906") +
    shelf("More Gnostic Scriptures", "gnostic", "the Hymn of the Pearl, the Odes of Solomon, the Bruce Codex (Lamplugh 1918) and the Books of Jeu (Mead 1906, Schmidt 1905)") +
    "</table>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">What changed in each release, and how every text was checked letter for letter against its source: " +
    "<a href=\"" + GH + "/blob/main/CHANGES.md\">CHANGES.md</a>.</font></p>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Why a download page: so the library survives. If this site ever goes down, the zip still opens. " +
    "The pages are also kept at the Internet Archive one by one " +
    "(<a href=\"https://web.archive.org/web/2026/https://moon440.github.io/freeandopenbible/\">archive of the home page</a>) " +
    "and the full source is at <a href=\"" + GH + "\">github.com/moon440/freeandopenbible</a>. " +
    "Every text here is public domain or freely given. Copy these files, burn them to disc, hand them to someone. That is the point.</font></p>",
    navBar("./"), "./");
  fs.writeFileSync(path.join(OUT, "download.html"), html);
}

// ---------- authenticity evidence page ----------
function buildEvidence(nh) {
  const crypto = require("crypto");
  const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 16);
  const rows = [];
  for (const w of nh.work) {
    const s = w.src;
    if (!s || s.note) continue;
    let file, witnesses = "", note = "";
    if (s.og) {
      file = path.join(SRC, "zinner", s.og + ".json");
      const j = ogLoad(s.og);
      const names = new Set();
      for (const c of j.chapters) { if (c.codex) names.add(c.codex); for (const b of c.bodies || []) { if (b.name) names.add(b.name); else bodyClassList(b).forEach(k => names.add(WITNESS_LABEL[k] || k)); } }
      witnesses = names.size ? [...names].join(" + ") : w.sigla;
      if (s.mode && s.mode !== "all") witnesses = WITNESS_LABEL[s.mode] + " only (from the synoptic file)";
      note = "Samuel Zinner (ed. Mark M. Mattison), translator\u2019s file " + s.og + ".json via Other Gospels | sha256:" + sha(file) + "...";
    } else if (s.lk) {
      file = path.join(SRC, "nhlk", s.lk);
      const md = fs.readFileSync(file, "utf8");
      witnesses = [...new Set([...md.matchAll(/witness:\s*"([^"]+)"/g)].map(m => m[1]))].join(" + ");
      const tr = (md.match(/source_translator:\s*"([^"]+)"/) || [])[1] || "?";
      const src = (md.match(/source_sha256:\s*"([0-9a-f]{16})/) || [])[1] || "";
      note = tr + ", English of the aligned corpus (Lux-Kybernetica) | translation source sha256:" + src + "...";
    } else if (s.txt) {
      file = path.join(SRC, "nh", s.txt); witnesses = w.sigla;
      note = "Samuel Zinner (ed. Mark M. Mattison), plain-text release | sha256:" + sha(file) + "...";
    }
    rows.push({ sigla: w.sigla, title: w.title, witnesses, note });
  }
  let body = "";
  for (const r of rows) {
    body += "<tr><td valign=\"top\"><font size=\"3\">" + r.sigla + "</font></td>" +
      "<td valign=\"top\"><font size=\"3\">" + esc(r.title) + "</font></td>" +
      "<td valign=\"top\"><font size=\"3\" color=\"#800000\">" + esc(r.witnesses) + "</font></td>" +
      "<td valign=\"top\"><font size=\"2\">" + esc(r.note) + "</font></td></tr>\n";
  }
  const html = page("Authenticity of these texts - evidence",
    "<center><font size=\"6\" face=\"Times New Roman\"><b>HOW DO WE KNOW THESE ARE THE REAL TEXTS?</b></font></center>\n" +
    "<hr noshade size=\"1\">\n" +
    "<p><font size=\"4\" face=\"Times New Roman\">Five independent checks, all reproducible:</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>1. The manuscripts themselves.</b> Every page of every codex is photographed in the Claremont Nag Hammadi Archive " +
    "(<a href=\"https://ccdl.claremont.edu/digital/collection/nha\">ccdl.claremont.edu/digital/collection/nha</a>), the photographic archive of the codices, which are kept in the Coptic Museum in Cairo. " +
    "The photographs on this site are those pages, each captioned with the archive\u2019s own catalogue description. Anyone can compare the words below against the ink.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>2. The translators' own declaration.</b> Luminescence, L.L.C. (Mark M. Mattison, editor) states on its Nag Hammadi page: " +
    "\u201cThe following new English translations have been committed to the public domain and may be freely copied and used, changed or unchanged, for any purpose. " +
    "These translations from the Coptic are by Samuel Zinner and were edited by Mark M. Mattison.\u201d " +
    "(<a href=\"https://www.luminescence-llc.net/nag-hammadi\">luminescence-llc.net/nag-hammadi</a>)</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>3. Machine-readable provenance.</b> The table below is generated by the build from the source files themselves, not typed by hand: which manuscript copies each file translates, " +
    "who translated it, and the SHA-256 fingerprint of the exact file the page was built from, so anyone can check that the page is that file, letter for letter.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>4. The codex colophons.</b> Ancient books end by naming themselves. The closing lines of the tractates (where preserved, at the end of each text page) " +
    "match the titles handed down in the standard scholarly editions (the Nag Hammadi Studies series, Brill, and the French critical edition at naghammadi.org).</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>5. Torn pages.</b> The brackets [ . . . ] you see throughout are honest scholarship, not gaps in this copy: the manuscripts are damaged. " +
    "Where one codex is torn, another copy of the same book fills the hole (the Apocryphon of John survives in four copies, the First Apocalypse of James in three, Eugnostos in two). " +
    "The facsimile galleries show the actual damaged leaves.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>Is the translation itself reputable?</b> Samuel Zinner holds a Ph.D. from the University of Nebraska-Lincoln (2002) with eighteen credit hours of graduate Greek plus Coptic text work, has served as a peer-review referee for academic journals, and published his monograph <i>The Gospel of Thomas: In the Light of Early Jewish, Christian and Islamic Esoteric Trajectories</i> (Matheson Trust, 2011). His Nag Hammadi work was edited by Mark M. Mattison, editor of the Other Gospels research site, with the explicit purpose above: a translation free enough for anyone to copy. Where his rendering differs from the standard scholarly ones (for example, \"he wrote them, even Judah the Twin\" for the Coptic of Thomas 1, where Lambdin wrote \"Didymos Judas Thomas wrote them down\"), it is not error: the Coptic is genuinely ambiguous, and Zinner prints such choices openly with notes. Compare any passage against the manuscript photographs on this site: the translation follows the ink.</font></p>\n" +
    "<p><font size=\"4\" face=\"Times New Roman\"><b>Pistis Sophia</b> is a different manuscript with its own paper trail: one codex, British Library Add MS 5114 (the Askew Codex), " +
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
  // the scribe's own spelling stands in the text, the usual spelling after it (as papyri.info prints it)
  t = t.replace(/<choice>\s*<reg>([\s\S]*?)<\/reg>\s*<orig>([\s\S]*?)<\/orig>\s*<\/choice>/g, (m, reg, orig) => orig + " (read: " + reg.replace(/\s*<lb[^>]*\/>\s*/g, "") + ")");
  t = t.replace(/<choice>\s*<orig>([\s\S]*?)<\/orig>\s*<reg>([\s\S]*?)<\/reg>\s*<\/choice>/g, (m, orig, reg) => orig + " (read: " + reg.replace(/\s*<lb[^>]*\/>\s*/g, "") + ")");
  t = t.replace(/<surplus[^>]*>([\s\S]*?)<\/surplus>/g, "{$1}");                 // written twice by the scribe
  t = t.replace(/<del[^>]*>([\s\S]*?)<\/del>/g, "\u27e6$1\u27e7");                // letters the scribe struck out
  t = t.replace(/<supplied[^>]*reason="omitted"[^>]*>([\s\S]*?)<\/supplied>/g, "\u27e8$1\u27e9");   // left out by the scribe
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
  const fff72 = fffBody(toPrint(fs.readFileSync(path.join(SRC, "nh", "mead-fff72.htm"), "utf8"), FRAGMENTS["mead-fff72.htm"], "Fragments 72"));
  emit("logia.html", "The Gospel of Thomas in Greek", "three papyrus fragments, c. AD 200&ndash;300, found at Oxyrhynchus &mdash; older than the Coptic book",
    "<p><font size=\"4\" face=\"Times New Roman\">Before the Gospel of Thomas was ever copied into Coptic, it circulated in Greek. Three papyrus scraps survive from the rubbish town of Oxyrhynchus &mdash; found in 1897, a lifetime before the Nag Hammadi jar. They hold parts of sayings 1&ndash;7, 24, 26&ndash;39 and 77. The Coptic version of the whole book is <a href=\"../nag-hammadi/texts/ii2.html\">here</a>; where the two agree, you are reading the same words 1,500 years apart.</font></p>\n" +
    "<p><font size=\"2\" face=\"Times New Roman\">Greek text: the Oxyrhynchus papyri editions (Grenfell &amp; Hunt), transcribed in the open DCLP corpus (CC-BY). The brackets [ ] mark holes in the papyrus and the letters restored in them; &#10216; &#10217; letters the scribe left out; { } letters the scribe wrote in error; &#10214; &#10215; letters the scribe struck out (the correction stands before them); (read: &hellip;) the usual spelling of a word the scribe spelled his own way.</font></p>\n<hr noshade size=\"1\">\n" + gbody +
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
  for (const p of ["fff42", "fff43", "fff44", "fff45", "fff46", "fff47", "fff48", "fff49", "fff50", "fff51"]) {
    vbody += fffBody(toPrint(fs.readFileSync(path.join(SRC, "nh", "mead-" + p + ".htm"), "utf8"), FRAGMENTS["mead-" + p + ".htm"], "Fragments " + p)) + "\n";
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
  buildApocrypha();
  const nh = await buildNH();
  const ps = buildPistisSophia();
  const grk = buildGreek();
  const her = buildHermetica();
  const more = buildMoreGnostic();
  buildBruce();
  buildJeu();
  buildHome();
  buildEvidence(nh);
  const def = defangLinks(OUT, path.join(OUT, "download.html"));
  console.log("external links defanged to plain text:", def);
  buildDownload();
  // sitemap + robots (always regenerated with the site; after the last page is written)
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
  console.log("KJV books:", books);
  console.log("NH/Berlin/Tchacos text pages:", nh.work.length, "galleries:", nh.galleries, "photographs:", nh.photos);
  console.log("Pistis Sophia pages:", ps.pages, "coptic:", ps.coptic);
  console.log("Greek pages:", grk, "Hermetica pages:", her, "More gnostic pages:", more);
  console.log("Site written to", OUT);
}
// =========================================================
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { buildDownload, cleanEn, lkSegments, renderOG, ogLine, ogLoad, renderLK, esc, CODEX, BERLIN, TCHACOS, LK_REPO, APO, parseUsfm, apoUsfm, italics, decodeCp1252, psBody, psTransform, navBar, splitTitle, fffBody, dclpGreek, mattisonMd, CATALOG };
