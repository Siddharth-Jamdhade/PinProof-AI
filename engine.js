const keys='ABCDEFGHI',variants={Ref:'ABCDEF',V1:'BDEFGH',V2:'BCEFGI',V3:'ACDFHI',V4:'ACDEGH',V5:'ABDFGI',V6:'ABCDEFG',V7:'ABCDEF'};
const diff=(a,b)=>[...a].filter(k=>!b.includes(k)).join(''), both=(a,b)=>diff(a,diff(a,b)),toggle=(a,k)=>both(keys,a.includes(k)?diff(a,k):a+k);
const xy=i=>[150+i%3*210,104+Math.floor(i/3)*136], marks=[[28,28],[692,28],[692,452],[28,452]];
function solve(ref,list){
 const misses=list.map(x=>diff(ref,x)).filter(Boolean),sets=[];
 for(let i=0;i<2**ref.length;i++){const p=[...ref].filter((_,j)=>i>>j&1).join('');if(misses.every(m=>both(p,m)))sets.push(p)}
 const min=Math.min(...sets.map(p=>p.length));
 return {all:2**ref.length,sets,best:sets.filter(p=>p.length===min)};
}
function infer(a){
 MODEL.layers.forEach(({w,b},i)=>{a=b.map((v,j)=>{let z=a.reduce((s,x,k)=>s+x*w.v[k][j]*w.s,v);return i<2?Math.max(0,z):z})});
 let m=Math.max(...a),prob=1/a.reduce((s,x)=>s+Math.exp(x-m),0);
 return {kind:prob<.72?2:a.indexOf(m),prob};
}
function classify(get,x,y){
 let a=Array(16).fill(0),n=a.slice(),glare=0,mean=0,t=0;
 for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
 const r=Math.hypot(i,j)/15;if(r>1)continue;
 let k=(r<=.38?0:r<=.65?4:r<=.84?8:12)+(i>=0?(j>=0?0:3):(j>=0?1:2));
 let v=get(x+i*4,y+j*4); a[k]+=v;n[k]++;glare+=v>.988;mean+=v;t++;
 }
 a=a.map((v,i)=>v/n[i]);let ml=infer(a);
 if(glare/t>.18||mean/t<.156||a.some(isNaN))ml.kind=2;
 return {...ml,threshold:a.slice(0,4).reduce((s,x)=>s+x,0)<1.6?1:0};
}
function decode(get){
 const patches=[...keys].map((k,i)=>classify(get,...xy(i)));
 const mask=f=>[...keys].filter((k,i)=>f(patches[i])).join('');
 return {patches,holes:mask(p=>p.kind===1),unclear:mask(p=>p.kind===2),threshold:mask(p=>p.threshold)};
}
function verdict(ref,pins,holes,unclear='',gauge=false){
 const block=diff(pins,holes),missing=diff(ref,holes),extra=diff(holes,ref);
 if(unclear)return {code:'rescan',title:'Rescan required',desc:'Unclear image at '+spaced(unclear)+'. Restore even light and keep all markers visible.'};
 if(block)return {code:'blocked',title:'Blocked at '+spaced(block),desc:'Solid metal meets '+(block.length>1?'pins ':'pin ')+spaced(block)+'. The plate cannot sit flat.',block};
 if(missing||extra)return {code:'hold',title:missing&&extra?'Pattern mismatch':missing?'Missing '+(missing.length>1?'holes':'hole')+' at '+spaced(missing):'Extra '+(extra.length>1?'holes':'hole')+' at '+spaced(extra),desc:missing&&extra?'Missing '+spaced(missing)+' · Extra '+spaced(extra):extra?'The plate fits the pins. The camera found an unexpected opening.':'The plate fits the pins. A required opening is absent.',missing,extra};
 if(gauge)return {code:'gauge',title:'Gauge check needed',desc:'The hole pattern matches. An undersized hole requires a measured gauge test.'};
 return {code:'match',title:'Reference match',desc:'The plate fits. All nine checked positions match the reference pattern.'};
}
const spaced=s=>[...s].join(', ')||'None';
function makeCanvas(w=720,h=480){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function renderSample(holes,condition='clean',seed=123,gauge=false){
 let c=makeCanvas(),g=c.getContext('2d'),im=g.createImageData(720,480),rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let j=0;j<480;j++){
 let noise=rand()*13-6;
 for(let i=0;i<720;i++){
 let v=184+23*Math.cos((i+j*.55)*.012)+13*Math.sin((i-j)*.008)+noise+rand()*14;
 let p=(j*720+i)*4;im.data.set([v-6,v,v+5,255],p);
 }}
 g.putImageData(im,0,0);
 for(let i=0;i<9;i++){
 let [x,y]=xy(i);
 if(holes.includes(keys[i])){
 let r=gauge&&i===0?33:36;
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);
 let grad=g.createRadialGradient(x,y+5,18,x,y,r);grad.addColorStop(0,'#0e151c');grad.addColorStop(.88,'#19232a');grad.addColorStop(1,'#333e46');
 g.fillStyle=grad;g.fill();g.strokeStyle='#7b878d';g.lineWidth=2;g.stroke();
 if(condition==='scratch'){g.strokeStyle='#545960';g.beginPath();g.moveTo(x-53,y-13);g.lineTo(x+47,y+8);g.lineWidth=3;g.stroke()}
 }else if(condition==='oil'){
 let grad=g.createRadialGradient(x,y,0,x,y,37);grad.addColorStop(0,'rgba(25,16,5,.93)');grad.addColorStop(.6,'rgba(38,28,18,.67)');grad.addColorStop(1,'rgba(55,39,14,0)');g.fillStyle=grad;g.fillRect(x-39,y-39,78,78);
 }}
 if(condition==='glare'){g.fillStyle='white';g.fillRect(117,320,65,113)}
 for(let [x,y] of marks){g.fillStyle='#fff';g.fillRect(x-19,y-19,38,38);g.fillStyle='#ee008c';g.fillRect(x-14,y-14,28,28)}
 return c;
}
function pixels(c){
 const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data;
 return (x,y)=>{let i=4*(Math.round(y)*w+Math.round(x));return (d[i]+2*d[i+1]+d[i+2])/1020}
}
function rectify(src,manual=null){
 const w=src.width,h=src.height,p=src.getContext('2d').getImageData(0,0,w,h).data;
 let corners=manual;
 if(!manual){
 let seen=new Uint8Array(w*h),blobs=[];
 for(let i=0;i<w*h;i++){let [r,g,b]=[p[i*4],p[i*4+1],p[i*4+2]];seen[i]=+(r>105&&r>g*1.55&&b>g*1.24&&b>56&&r>b*1.08)}
 for(let i=0;i<seen.length;i++)if(seen[i]){
 let q=[i],sx=0,sy=0;seen[i]=0;
 for(let a=0;a<q.length;a++){let k=q[a];sx+=k%w;sy+=Math.floor(k/w);for(let j of [k+1,k-1,k+w,k-w])if(seen[j]){seen[j]=0;q.push(j)}}
 if(q.length>16)blobs.push([sx/q.length,sy/q.length,q.length]);
 }
 corners=blobs.sort((a,b)=>b[2]-a[2]).slice(0,4).sort((a,b)=>a[1]-b[1]);
 const fail=()=>{throw Error('Show the full landscape sample with four pink corners. Reduce tilt or glare.')};
 if(corners.length!==4)fail();
 corners=[...corners.slice(0,2).sort((a,b)=>a[0]-b[0]),...corners.slice(2).sort((a,b)=>b[0]-a[0])];
 if(corners[1][0]-corners[0][0]<140||corners[3][1]-corners[0][1]<90)fail();
 if(Math.max(...corners.map(v=>v[2]))>Math.min(...corners.map(v=>v[2]))*4)fail();
 }
 for(let i=0;i<4;i++){
 let [x,y]=corners[i],[u,v]=corners[(i+1)%4],[a,b]=corners[(i+2)%4];
 if((u-x)*(b-v)-(v-y)*(a-u)<10000)throw Error('Use a larger upright plate and select the corners clockwise.');
 }
 const targets=manual?[[0,0],[719,0],[719,479],[0,479]]:marks;
 let A=targets.flatMap(([x,y],i)=>{let [u,v]=corners[i];return [[x,y,1,0,0,0,-x*u,-y*u,u],[0,0,0,x,y,1,-x*v,-y*v,v]]});
 for(let i=0;i<8;i++){let j=i;for(let k=i+1;k<8;k++)if(Math.abs(A[k][i])>Math.abs(A[j][i]))j=k;
 [A[i],A[j]]=[A[j],A[i]];let d=A[i][i];if(Math.abs(d)<1e-8)fail();A[i]=A[i].map(x=>x/d);
 for(let k=0;k<8;k++)if(k!==i){let b=A[k][i];A[k]=A[k].map((x,l)=>x-b*A[i][l])}}
 let [a,b,c,d,e,f,g,z]=A.map(row=>row[8]);
 let out=makeCanvas(),ctx=out.getContext('2d'),img=ctx.createImageData(720,480);
 for(let y=0;y<480;y++)for(let x=0;x<720;x++){let den=g*x+z*y+1,u=Math.round((a*x+b*y+c)/den),v=Math.round((d*x+e*y+f)/den),j=4*(v*w+u),k=4*(y*720+x);
 for(let l=0;l<3;l++)img.data[k+l]=p[j+l];img.data[k+3]=255}
 ctx.putImageData(img,0,0);out.corners=corners;return out;
}
