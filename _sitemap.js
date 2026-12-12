// generate sitemap.xml for the Pages site
const fs = require("fs"), path = require("path");
const SITE = "E:/AI JAN/genesis-site/site";
const BASE = "https://moon440.github.io/freeandopenbible/";
let urls = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name.endsWith(".html")) urls.push(BASE + path.relative(SITE, p).replace(/\\/g, "/"));
  }
})(SITE);
urls.sort();
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => "  <url><loc>" + u + "</loc></url>").join("\n") + "\n</urlset>\n";
fs.writeFileSync(SITE + "/sitemap.xml", xml);
fs.writeFileSync(SITE + "/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + BASE + "sitemap.xml\n");
// priority queue: home, genesis, indexes, then everything else
const order = [];
const has = u => urls.includes(u);
order.push(BASE + "index.html");
for (let c = 1; c <= 50; c++) order.push(BASE + "bible/genesis/" + c + ".html");
["bible", "apocrypha", "nag-hammadi", "pistis-sophia"].forEach(s => order.push(BASE + s + "/index.html"));
for (let c = 1; c <= 21; c++) order.push(BASE + "bible/john/" + c + ".html");
["ii2", "ii3", "i3", "i1", "iii2", "vi2", "vii2", "viii1"].forEach(s => order.push(BASE + "nag-hammadi/texts/" + s + ".html"));
order.push(BASE + "pistis-sophia/index.html", BASE + "pistis-sophia/ps005.html", BASE + "pistis-sophia/coptic/pistis.sophia_book_1_part1.html");
// book indexes
const books = fs.readdirSync(SITE + "/bible").filter(f => fs.statSync(path.join(SITE, "bible", f)).isDirectory());
books.forEach(b => order.push(BASE + "bible/" + b + "/index.html"));
// remaining: canonical order bible chapters, then NH texts, then PS
for (const u of urls) if (!order.includes(u)) order.push(u);
const queue = order.filter(has);
fs.writeFileSync("E:/AI JAN/genesis-site/_wb_queue.json", JSON.stringify(queue));
console.log("sitemap urls:", urls.length, "| queue:", queue.length);
