const fs=require('fs'), assert=require('assert');
const script=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
const test=()=>{
 let combos=solve('ABCDEF',Object.values(variants));assert.deepEqual(combos.best.sort(),['ABC','ABE','AEF','BCD']);assert.equal(combos.sets.length,21);
 let counts={};
 for(let n=0;n<512;n++){
 let h=[...keys].filter((k,i)=>n>>i&1).join('');
 let d=decode((x,y)=>{let base=(184+23*Math.cos((x+y*.55)*.012)+13*Math.sin((x-y)*.008)+7)/255;
 return [...h].some(k=>{let [a,b]=xy(keys.indexOf(k));return Math.hypot(x-a,y-b)<36})?.095:base});
 assert.equal(d.holes,h);assert.equal(d.unclear,'');let v=verdict(ref,pins,d.holes,d.unclear);
 assert.equal(v.code,(n&7)!==7?'blocked':n===63?'match':'hold');counts[v.code]=(counts[v.code]||0)+1
 }
 console.log('512 clean synthetic pixel maps:',counts);
 assert.equal(verdict(ref,pins,'ABCDEFG').extra,'G');
 assert.equal(verdict(ref,pins,'BDEFGH').block,'AC');
 assert.equal(verdict(ref,pins,'ABCDEF','G').code,'rescan');
 assert.equal(verdict(ref,pins,'ABCDEF','',true).code,'gauge');
 scan=verdict(ref,pins,mask);scan.holes=mask;scan.ms=4;
 for(let f of [bench,planner,validation,historyPage]){let html=f();assert(html.length>280);for(let m of html.matchAll(/onclick="([^"]+)"/g))new Function(m[1]);console.log(f.name,html.length)}
};
const elements={},document={getElementById:id=>elements[id]??={}};
new Function('document','assert',script.replace(/resetBench\(\);\s*$/,'')+'\n('+test.toString()+')()')(document,assert);
