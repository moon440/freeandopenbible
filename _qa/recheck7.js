const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const raw=fs.readFileSync(SRC+'/greek/62838.xml','utf8');
const raw2=fs.readFileSync(SRC+'/greek/62839.xml','utf8');
for(const [f,s] of [['62838',raw],['62839',raw2],['62840',fs.readFileSync(SRC+'/greek/62840.xml','utf8')]]){
  for(const probe of ['θαμβη','ἑλκοντες','ἀπόκρυφοι']){
    const i=s.indexOf(probe);
    if(i>=0)console.log(f,probe,'ctx:',JSON.stringify(s.slice(i-100,i+180)).slice(0,380));
  }
}
const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
const i=t.indexOf('θαμβη');console.log('PAGE ctx:',JSON.stringify(t.slice(i-150,i+200)).slice(0,420));
