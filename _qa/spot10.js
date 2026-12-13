const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site';
for(const pg of ['naassenes','ophites','peratae','valentinus','peter','logia','egerton','soter']){
  const t=fs.readFileSync(SITE+'/greek/'+pg+'.html','utf8');
  const h=(t.match(/<center><font size="6"[^>]*><b>([\s\S]*?)<\/b>/)||[])[1]||'';
  const sub=(t.match(/size="3"[^>]*>([\s\S]*?)<\/font><\/center>/)||[])[1]||'';
  const claim=/greek|original/i.test(h+sub);
  console.log(`${pg}: title="${h.replace(/<[^>]*>/g,'').trim()}" sub="${sub.replace(/<[^>]*>/g,'').trim().slice(0,90)}" claimsGreek=${claim}`);
}
// greek index listing
const gi=fs.readFileSync(SITE+'/greek/index.html','utf8');
console.log('--- greek/index links ---');
[...gi.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)].filter(m=>!/index|home|bible|apocrypha|nag-ham|pistis/i.test(m[2])).forEach(m=>console.log('  ',m[1],'=',m[2].trim()));
