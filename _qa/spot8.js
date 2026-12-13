const fs=require('fs');
const SITE='E:/AI JAN/genesis-site/site';
const strip=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
  .replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&[a-zA-Z]+;/g,' ');
for(const pg of fs.readdirSync(SITE+'/greek').filter(x=>x.endsWith('.html')&&x!=='index.html')){
  const t=fs.readFileSync(SITE+'/greek/'+pg,'utf8');
  const v=strip(t);
  // run-together greek: a greek word ending in a letter immediately followed by capital greek (no space)
  const run=[...new Set(v.match(/[\u03B1-\u03C9\u03AC-\u03FF\u1F00-\u1FFF]{3,}[\u0391-\u03A9\u1F08-\u1F0F][\u03B1-\u03C9]{3,}/g)||[])];
  // stray latin inside greek-looking context (letter+greekword or greekword+latinletter)
  const strayO=(v.match(/[\u0370-\u03FF][oO][\u0370-\u03FF]{2}/g)||[]).slice(0,3);
  const qmark=(v.match(/[\u0370-\u03FF]\?/g)||[]).length;
  const gl=[...v.matchAll(/[\u0370-\u03FF\u1F00-\u1FFF]{2,}\[[\s\S]{0,20}?\][\s\S]{0,6}?\1/g)].slice(0,2).map(m=>m[0].replace(/\s+/g,' '));
  const greekCount=(v.match(/[\u0370-\u03FF\u1F00-\u1FFF]/g)||[]).length;
  console.log(`greek/${pg}: greekChars=${greekCount} runtogether=${run.length} sample=${JSON.stringify(run.slice(0,4))}`);
  if(strayO.length)console.log('   stray-latin:',JSON.stringify(strayO));
  if(qmark)console.log('   qmark-in-greek:',qmark);
  if(gl.length)console.log('   repeat-bracket:',JSON.stringify(gl));
}
