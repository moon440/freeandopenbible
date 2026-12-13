const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site';
const strip=h=>h.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ').replace(/\s+/g,' ');
for(const pg of ['peter','naassenes','ophites','valentinus','peratae']){
  const t=fs.readFileSync(SITE+'/greek/'+pg+'.html','utf8');
  const v=strip(t);
  console.log('=====',pg,'len',v.length);
  console.log(JSON.stringify(v.slice(400,1100)));
}
