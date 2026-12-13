const fs = require("fs");
const SITE = "E:/AI JAN/genesis-site/site";
const R = (p) => fs.readFileSync(SITE + "/" + p, "utf8");
const t = (p) => R(p).replace(/<[^>]+>/g, " ");
const chk = (label, cond, detail) => console.log((cond ? "PASS" : "FAIL") + " | " + label + (detail ? " | " + detail : ""));

// 1. logia apparatus
const lg = t("greek/logia.html");
chk("logia: no concatenated lemma+variants", !/θεοῦ]βασιλεία|οἱ οἱoὗτοι/.test(lg));
chk("logia: no Latin o in Greek", !/[\u03bf\u03b1]{2}o[\u03b1-\u03c9]/.test(lg));
chk("logia: greek present", (lg.match(/[\u0386-\u03ff]{4,}/g) || []).length > 100, (lg.match(/[\u0386-\u03ff]{4,}/g) || []).length + " runs");
chk("logia: no stray ? runs", !/\?\?\?/.test(lg));
// 2. egerton/soter filled
const eg = t("greek/egerton.html"), sv = t("greek/soter.html");
chk("egerton: Mattison text", /Egerton|unknown gospel/i.test(eg) && eg.length > 4000, eg.length + " chars");
chk("egerton: no false 'no english' claim", !/No free English version may be set here/.test(eg));
chk("soter: Mattison 5575 text", sv.length > 2500, sv.length + " chars");
chk("soter: no false claim", !/No free English version may be set here/.test(sv));
// 3. bg1
const bg = R("nag-hammadi/texts/bg1.html");
chk("bg1: no dead image links", !/(href="[^"]*images\/415\d+\.jpg")/.test(bg));
chk("bg1: no trailing nav titles", !/The Conflict<\/b><\/font><\/p>\s*$/.test(bg.slice(bg.indexOf("The Conflict") + 20)) || (bg.match(/The Conflict/g) || []).length <= 1, (bg.match(/The Conflict/g) || []).length + " hits");
// 4. evidence
const ev = R("nag-hammadi/evidence.html");
chk("evidence: no ftn markdown", !/_ftn/.test(ev));
chk("evidence: no mangled ....cit", !/\.\.\.\. cit/.test(ev));
// 5. vi2/vii5 markdown leaks
for (const f of ["nag-hammadi/texts/vi2.html", "nag-hammadi/texts/vii5.html", "nag-hammadi/texts/ix3.html", "nag-hammadi/texts/vii4.html"]) {
  const h = t(f);
  chk(f + ": no ](http leak", !/\]\(https?:/.test(h) && !/\[\[/.test(h));
}
// 6. coptic thomas mojibake
const ct = R("nag-hammadi/coptic/gospel-of-thomas.html");
chk("coptic thomas: no U+FFFD", !/\uFFFD/.test(ct), (ct.match(/\uFFFD/g) || []).length + " found");
// 7. v3 cjk
chk("v3: no cjk brackets", !/[「」]/.test(t("nag-hammadi/texts/v3.html")));
// 8. op cit remnants
for (const f of ["nag-hammadi/texts/i3.html", "nag-hammadi/texts/ii2.html"]) {
  chk(f + ": no op. cit.", !/op\. cit\./.test(t(f)));
}
// 9. download count
const dl = t("download.html");
const m = dl.match(/all ([\d,]+) pages/);
const actual = (function w(d) { let n = 0; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) n += w(p); else if (f.name.endsWith(".html")) n++; } return n; })(SITE);
chk("download: count matches", !m || m[1].replace(/,/g, "") === String(actual), "page says " + (m ? m[1] : "?") + ", actual " + actual);
// 10. double b
let dbl = 0;
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) walk(p); else if (f.name.endsWith(".html")) { const s = fs.readFileSync(p, "utf8"); if (/<b><b>|<\/b>\s*<b>/.test(s)) dbl++; } } })(SITE);
chk("no doubled <b> anywhere", dbl === 0, dbl + " files");
// 11. naassenes etc english present
for (const f of ["naassenes", "peratae", "ophites", "valentinus", "peter"]) {
  const x = t("greek/" + f + ".html");
  chk("greek/" + f + ": substantial text", x.length > 3000, x.length + " chars");
}
