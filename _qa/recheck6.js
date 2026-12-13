const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site', SRC='E:/AI JAN/genesis-site/_src';
const t=fs.readFileSync(SITE+'/greek/logia.html','utf8');
const P=(t.match(/[\u0370-\u03FF\u1F00-\u1FFF]+/g)||[]).join('').toLowerCase();
function windows(label,srcRaw){
  const letters=srcRaw.replace(/[^\u0370-\u03FF\u1F00-\u1FFF]/g,'').toLowerCase();
  let miss=0,tot=0;const ex=[];
  for(let i=0;i+40<=P.length;i+=20){tot++;if(!letters.includes(P.slice(i,i+40))){miss++;if(ex.length<3)ex.push(P.slice(i,i+40));}}
  console.log(`${label}: windows=${tot} absent=${miss}`,ex);
}
// strip rdg/note from xmls
let lem='';
for(const f of fs.readdirSync(SRC+'/greek').filter(x=>x.endsWith('.xml'))){
  lem+=' '+fs.readFileSync(SRC+'/greek/'+f,'utf8').replace(/<rdg[\s\S]*?<\/rdg>/g,' ').replace(/<note[\s\S]*?<\/note>/g,' ');
}
windows('all-xml lemma-only',lem);
let allg='';for(const f of fs.readdirSync(SRC+'/greek')){allg+=fs.readFileSync(SRC+'/greek/'+f,'utf8');}
windows('EVERY _src/greek file concatenated',allg);
