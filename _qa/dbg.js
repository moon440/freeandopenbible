const fs = require("fs");
const h = fs.readFileSync("E:/AI JAN/genesis-site/site/nag-hammadi/texts/ii3.html", "utf8").replace(/<[^>]+>/g, " ");
let pos = 0, n = 0;
while (n < 2) {
  const i = h.indexOf("*", pos);
  if (i < 0) break;
  console.log(JSON.stringify(h.slice(Math.max(0, i - 80), i + 80)));
  pos = i + 1; n++;
}
