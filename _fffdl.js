const http = require("http"), fs = require("fs");
const DIR = "E:/AI JAN/genesis-site/_src/nh/";
const pages = ["fff24", "fff26", "fff42", "fff43", "fff44", "fff45", "fff46", "fff47", "fff48", "fff50", "fff51", "fff71", "fff72"];
function step(i) {
  if (i >= pages.length) { console.log("ALL DONE"); return; }
  const p = pages[i];
  const local = DIR + "mead-" + p + ".htm";
  if (fs.existsSync(local) && fs.statSync(local).size > 800) return step(i + 1);
  http.get("http://www.gnosis.org/library/grs-mead/fragments_faith_forgotten/" + p + ".htm",
    { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/126.0", Connection: "close" } }, res => {
      const ch = []; res.on("data", c => ch.push(c));
      res.on("end", () => {
        const b = Buffer.concat(ch);
        console.log(p, res.statusCode, b.length);
        if (res.statusCode === 200 && b.length > 800) fs.writeFileSync(local, b);
        setTimeout(() => step(i + 1), 200);
      });
    }).on("error", e => { console.log(p, "ERR", e.code); step(i + 1); });
}
step(0);
