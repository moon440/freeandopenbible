const fs = require("fs");
const SITE = "E:/AI JAN/genesis-site/site";
// titles honest?
["logia", "naassenes", "peratae", "ophites", "valentinus", "peter", "egerton", "soter"].forEach(p => {
  const h = fs.readFileSync(SITE + "/greek/" + p + ".html", "utf8");
  const t = (h.match(/<title>([^<]*)/) || [])[1] || "";
  const g = (h.replace(/<[^>]+>/g, " ").match(/[\u0386-\u03ff]{3,}/g) || []).length;
  const claimsGreek = /\bin Greek\b/i.test(t);
  const honest = g > 50 || !claimsGreek;
  console.log((honest ? "OK  " : "LIE ") + p.padEnd(10) + "greek:" + String(g).padEnd(5) + t.slice(0, 70));
});
// nav label updated everywhere?
const home = fs.readFileSync(SITE + "/index.html", "utf8");
console.log("nav label:", /Greek Gospels/.test(home), "| home old claim:", /their original Greek/.test(home));
// index page
const idx = fs.readFileSync(SITE + "/greek/index.html", "utf8");
console.log("index h1:", /THE GREEK GOSPELS/.test(idx), "| index subtitle honest:", /their own language, the rest in public-domain English/.test(idx));
// audit entities in titles across whole site
let badTitles = 0;
(function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) w(p); else if (f.name.endsWith(".html")) { const t = (fs.readFileSync(p, "utf8").match(/<title>([^<]*)/) || [])[1] || ""; if (/&(mdash|nbsp|amp|quot);/.test(t)) { badTitles++; if (badTitles < 4) console.log("entity in title:", p.slice(30), t.slice(0, 80)); } } } })(SITE);
console.log("pages with entities in <title>:", badTitles);
