const fs = require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
// 1) dump logia page greek body
const t = fs.readFileSync(SITE+'/greek/logia.html','utf8');
const body = t.split('<hr noshade size="1">').slice(2).join('');
console.log('--- logia body first 1500 chars ---');
console.log(body.replace(/<[^>]+>/g,'').slice(0,1500));
// 2) source oxy4.txt/oxy5.txt/62840.xml first lines
for (const f of ['oxy4.txt','oxy5.txt','62840.xml','62841.xml','oxy1.txt']) {
  const s = fs.readFileSync(SRC+'/greek/'+f,'utf8');
  const m = s.match(/οὗτοι[^\n]{0,120}/); if (m) console.log(f,'::',JSON.stringify(m[0]));
}
