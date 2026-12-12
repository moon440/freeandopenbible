const https = require("https"), fs = require("fs");
function get(url) {
  return new Promise(r => https.get(url, { headers: { "User-Agent": "Mozilla/5.0 Chrome/126.0" } }, res => {
    if (res.statusCode > 300 && res.statusCode < 400) return get(new URL(res.headers.location, url).href).then(r);
    const ch = []; res.on("data", c => ch.push(c));
    res.on("end", () => r({ code: res.statusCode, buf: Buffer.concat(ch) }));
  }).on("error", e => r({ code: "ERR", buf: Buffer.from(e.message) })));
}
(async () => {
  const m = await get("https://archive.org/metadata/koptischgnostis00schm");
  try {
    const j = JSON.parse(m.buf.toString());
    console.log("title:", j.metadata.title, "| date:", j.metadata.date, "| files:", j.files.filter(f => /txt|pdf/i.test(f.name)).map(f => f.name).join(","));
    const f = j.files.find(x => /_djvu\.txt$/.test(x.name));
    if (f) {
      const d = await get("https://archive.org/download/koptischgnostis00schm/" + f.name);
      const t = d.buf.toString("utf8");
      fs.writeFileSync("E:/AI JAN/genesis-site/_src/kgs1892.txt", t);
      console.log("len", t.length);
      console.log("has Apokryphon:", /Apokryphon|Geheimbuch/i.test(t));
      console.log("has Coptic chars:", (t.match(/[\u0386-\u03ff\u2c80-\u2cff]/g) || []).length);
      const i = t.search(/Apokryphon|Geheimbuch/i);
      console.log(JSON.stringify(t.slice(Math.max(0, i - 150), i + 400)));
    }
  } catch (e) { console.log("meta err", m.buf.toString().slice(0, 150)); }
})();
