// Wayback Save-Page-Now worker v2: true retry on throttle, failures stay in queue
const https = require("https"), fs = require("fs");
const QUEUE = "E:/AI JAN/genesis-site/_wb_queue.json";
const DONE = "E:/AI JAN/genesis-site/_wb_done.json";
const queue = JSON.parse(fs.readFileSync(QUEUE, "utf8"));
const done = new Set(JSON.parse(fs.readFileSync(DONE, "utf8")).filter(x => !x.includes("#fail")));
function save(url) {
  return new Promise(res => {
    const req = https.get("https://web.archive.org/save/" + url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/126.0", Accept: "text/html", Connection: "close" },
      timeout: 90000
    }, r => {
      const loc = r.headers.location || "";
      r.resume();
      r.on("end", () => res(((r.statusCode >= 300 && r.statusCode < 400) && loc.includes("/web/")) ? 200 : r.statusCode));
    });
    req.on("error", e => res("ERR " + e.code));
    req.on("timeout", () => { req.destroy(); res("TIMEOUT"); });
  });
}
(async () => {
  let ok = 0, throttles = 0;
  for (const url of queue) {
    if (done.has(url)) continue;
    let st = null, tries = 0;
    while (tries < 3) {
      st = await save(url);
      if (st === 200) break;
      if (st === 429 || st === 430 || st === 403 || st === 503 || st === 520 || st === "TIMEOUT" || String(st).startsWith("ERR")) {
        throttles++;
        const wait = throttles > 20 ? 3600000 : 600000; // after repeated walls, wait an hour
        console.log("throttled (" + st + ") on " + url.slice(-40) + ", waiting " + (wait / 60000) + "min");
        await new Promise(r => setTimeout(r, wait));
        tries++;
        continue;
      }
      console.log("skip", st, url.slice(-50));
      break; // real error (404 etc): skip, log
    }
    if (st === 200) {
      done.add(url); ok++;
      fs.writeFileSync(DONE, JSON.stringify([...done]));
      if (ok % 25 === 0) console.log("saved this run:", ok, "total:", done.size);
      await new Promise(r => setTimeout(r, 7000));
    }
  }
  console.log("RUN COMPLETE. total saved:", done.size, "of", queue.length);
})();
