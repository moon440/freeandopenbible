const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
for(const pg of ['naassenes','peter','peratae']){
  const t=fs.readFileSync(SITE+'/greek/'+pg+'.html','utf8');
  const note=(t.match(/<font size="2" face="Times New Roman">([\s\S]{0,400}?)<\/font>/)||[])[1]||'';
  console.log(pg,'NOTE:',note.replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').slice(0,280));
}
const xml=fs.readFileSync(SRC+'/greek/62840.xml','utf8');
console.log('62840.xml ? count:',(xml.match(/\?/g)||[]).length,'| latin-o-in-greek present in xml:',/οἱo|oὗτοι/.test(xml));
const page=fs.readFileSync(SITE+'/greek/logia.html','utf8');
console.log('logia.html &epsilon;? raw sample around basileia-join:');
const i=page.indexOf('βασιλεία τοῦ πατρὸς');
console.log(JSON.stringify(page.slice(i-60,i+180)));
// egerton/soter: any content between hr markers at all?
for(const pg of ['egerton','soter']){
  const t=fs.readFileSync(SITE+'/greek/'+pg+'.utf8'.replace('.utf8','.html'),'utf8');
  const vis=t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').length;
  console.log(pg,'visible chars total:',vis);
}
