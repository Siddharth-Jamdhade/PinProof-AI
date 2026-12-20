// Independent raster generator, PNG encoder and test harness. Only Node built-ins are used.
const fs = require('node:fs'), z = require('node:zlib'), assert = require('node:assert/strict');
const script=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
function chunk(name,b){
 const a=Buffer.alloc(b.length+12);a.writeUInt32BE(b.length);a.write(name,4);b.copy(a,8);
 a.writeUInt32BE(z.crc32(a.subarray(4,-4)),a.length-4);return a
}
function png(c){
 const {width:w,height:h,data}=c,header=Buffer.alloc(13),stride=w*4+1;
 header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;
 const b=Buffer.alloc(stride*h);for(let y=0;y<h;y++)b.set(data.subarray(y*w*4,(y+1)*w*4),y*stride+1);
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',z.deflateSync(b)),chunk('IEND',Buffer.alloc(0))])
}
function canvas(){
 const c={width:0,height:0,toDataURL(){return 'data:image/png;base64,'}};
 const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(im){c.data=im.data},getImageData(){return {data:c.data}},beginPath(){},arc(x,y,r){this.circle=[x,y,r]},createRadialGradient(){return {addColorStop(){}}},fill(){
  const [x,y,r]=this.circle;for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)if((x-i)**2+(y-j)**2<=r*r)c.data.set([16,25,31,255],4*(j*c.width+i))
 },stroke(){},fillRect(x,y,w,h){
 const color=this.fillStyle==='#ee008c'?[238,0,140,255]:[255,255,255,255];
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)c.data.set(color,4*(j*c.width+i))
 }};
 c.getContext=()=>ctx;return c
}
function image(h,mode,i){
 const c=canvas();c.width=880;c.height=610;c.data=new Uint8ClampedArray(880*610*4);let state=i*123+101;
 const noise=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296-.5);
 const shift=(i%5-2)*.022,warp=(i%7-3)*.000035;
 for(let Y=0;Y<610;Y++){
 const grain=noise()*15;
 for(let X=0;X<880;X++){
 let x=(X-80+shift*(Y-300))/(1+warp*(Y-300)),y=(Y-65-.035*(X-440))/(1+warp*(Y-300));
 const b=(Y*880+X)*4;let value=40+8*Math.cos(X/41);
 if(x>=0&&y>=0&&x<720&&y<480){
 const col=Math.round((x-150)/210),row=Math.round((y-104)/136);
 const dx=x-(150+col*210),dy=y-(104+row*136),r=Math.hypot(dx,dy);
 const exists=col>=0&&col<3&&row>=0&&row<3&&h.includes('ABCDEFGHI'[row*3+col]);
 value=190+grain+Math.sin(x/100+y/110+i)*27+Math.round(noise()*7);
 if(exists&&r<36)value=19+Math.max(0,dy*.7)+noise()*5;
 if(mode==='scratch'&&Math.abs(dy-.22*dx)<1.3)value=68;
 if(mode==='oil'&&!exists&&r<32)value-=132*Math.exp(-r*r/460);
 if(mode==='glare'&&x>116&&x<185&&y>316&&y<436)value=255;
 if(mode!=='plain'&&Math.min(Math.abs(x-28),Math.abs(x-692))<14&&Math.min(Math.abs(y-28),Math.abs(y-452))<14){
 c.data.set([238,0,140,255],b);continue}
 }
 c.data[b]=value-3;c.data[b+1]=value;c.data[b+2]=value+2;c.data[b+3]=255
 }}
 return c
}
const dom={},document={getElementById(id){return dom[id]??={showModal(){this.open=true},close(){this.open=false}}},createElement:canvas};
const run=()=>{
 assert.match(app.innerHTML,/Extra hole at G/);
 for(let x of ['Ref','V1','V6','V7']){pick(x);assert.equal(calculate().code,{Ref:'match',V1:'blocked',V6:'hold',V7:'gauge'}[x])}
 pick('V6');covered=true;assert.equal(calculate().code,'rescan');covered=false;
 lighting('glare');assert.equal(calculate().code,'rescan');
 guide();escapeTest();assert.match(dialog.innerHTML,/64 of 64/);
 assert.equal(releaseRule({code:'match'},'Failed').code,'hold');
 assert.equal(releaseRule({code:'match'},'Passed').code,'match');
 const testResults=[],times=[];
 for(let i=0;i<70;i++){
 const n=i%7,part=n?'V'+n:'Ref',pattern=variants[part],mode=['clean','oil','scratch','glare','clean'][Math.floor(i/7)%5];
 const sample=image(pattern,mode,i);
 const files={0:'reference.png',1:'missing.png',6:'extra.png',27:'glare.png'}; if(files[i])fs.writeFileSync(files[i],png(sample));
 let t=performance.now(),aligned=rectify(sample),prediction=decode(pixels(aligned)),elapsed=performance.now()-t;
 const truth=pattern===variants.Ref?'match':'hold';
 const mechanical=diff('ABC',pattern)?'blocked':'match';
 const threshold=prediction.threshold===variants.Ref?'match':'hold';
 const optical=verdict(variants.Ref,'',prediction.holes,prediction.unclear).code;
 const hybrid=mechanical==='blocked'?'blocked':optical;
 if(mode==='clean'){assert.equal(prediction.holes,pattern);assert.equal(prediction.unclear,'')}
 if(mode==='glare')assert.equal(optical,'rescan');
 testResults.push({i,part,mode,truth,pattern,read:prediction.holes,unclear:prediction.unclear,mechanical,threshold,optical,hybrid,ms:elapsed.toFixed(3)});
 times.push(elapsed)
 }
 let plain=image('ABCDEFG','plain',0);
 assert.throws(()=>rectify(plain));

 // A separate unwarped sample exercises the manual-corner path.
 let clean=renderSample('ABCDEFG');
 let cropped=rectify(clean,[[0,0],[719,0],[719,479],[0,479]]);
 assert.equal(decode(pixels(cropped)).holes,'ABCDEFG');
 challenge(true);assert.equal(station,'Failed');challenge(false);assert.equal(station,'Passed');
 const keysOut=Object.keys(testResults[0]);
 fs.writeFileSync('benchmark.csv',[keysOut.join(','),...testResults.map(row=>keysOut.map(k=>row[k]).join(','))].join('\n')+'\n');
 const scores=['mechanical','threshold','optical','hybrid'].map(k=>({method:k,wrongAccepted:testResults.filter(x=>x.truth==='hold'&&x[k]==='match').length,goodHeld:testResults.filter(x=>x.truth==='match'&&!['match','rescan'].includes(x[k])).length,rescan:testResults.filter(x=>x[k]==='rescan').length}));
 console.table(scores);times.sort((a,b)=>a-b);console.log('Node alignment and inference, median / p95 ms',times[34].toFixed(2),times[66].toFixed(2));
 console.log('PASS: UI startup, virtual cases, cover, glare, manual alignment, station hold and 70 raster tests.')
};
new Function('document','assert','fs','image','png',script+'\n('+run.toString()+')()')(document,assert,fs,image,png);
