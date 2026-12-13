const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
// greek logia raw body sample
const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
const m=t.match(/<p><font size="4" face="Times New Roman">([\s\S]*?)<\/p>/g)||[];
console.log('--- logia para count:',m.length,'first two:');
m.slice(0,2).forEach(x=>console.log(JSON.stringify(x.slice(0,240))));
// how many greek letters on page vs english
const body=t.replace(/^[\s\S]*?<hr noshade size="1">/,'').replace(/<hr[^>]*>\s*<p><font size="2"[\s\S]*$/,'');
const gk=(body.match(/[\u0370-\u03FF\u1F00-\u1FFF]/g)||[]).length;
const en=(body.match(/[a-zA-Z]/g)||[]).length;
console.log('logia greek chars=',gk,'latin chars=',en);
// source xml word sample to compare form
for(const f of ['62840.xml','62841.xml','62838.xml','63527.xml','64601.xml','107736.xml','107737.xml','62839.xml','62871.xml']){
  const s=fs.readFileSync(SRC+'/greek/'+f,'utf8');
  const g=(s.match(/[\u0370-\u03FF\u1F00-\u1FFF]/g)||[]).length;
  const t2=(s.match(/<title>([^<]*)/)||[])[1]||'';
  console.log(f,'greekchars',g,'title:',t2.slice(0,50));
}
