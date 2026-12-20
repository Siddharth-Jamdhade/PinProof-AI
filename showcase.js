// The workshop photograph documents the problem, not a labelled validation sample.
function guide(){
 popup('The wrong part can still fit',
 '<img alt="Two similarly shaped workshop blanks on a steel table" src="'+WORKSHOP+'">'+
 '<small>Two-wheeler component workshop · Original project photograph</small>'+
 '<p>Before bending, look-alike blanks can be mixed up. Pins can stop a part that lacks a hole. What happens if a part has every required hole and one more?</p>'+
 '<div class="mini"><b>Try the challenge</b><p>Choose a pin layout. You get every reference hole. Can you stop the plate with an extra opening without blocking the correct part?</p></div>'+
 btn('Try to stop the wrong plate','escapeTest()','primary big','pin')+
 btn('Run the guided demo','startTour()','','play')+
 '<small>The interactive test uses a synthetic nine-site plate and a virtual fixture. No physical trials are claimed.</small>');
}
let attempt='',tour=-1;
function escapeTest(p='ABC'){
 attempt=p;
 let passes=0,valid=0;
 for(let n=0;n<512;n++){
  let trialPins=[...keys].filter((k,i)=>n>>i&1).join('');
  if(!diff(trialPins,variants.Ref)){valid++;if(!diff(trialPins,variants.V6))passes++}
 }
 let invalid=diff(p,variants.Ref),seats=!diff(p,variants.V6);
 popup('Can pins alone catch V6?',
 '<p>Toggle a pin below. The reference has holes A–F. The other plate also has G.</p>'+
 '<div class="tilegrid">'+[...keys].map(k=>btn(k+(p.includes(k)?' · Pin':''),"escapeTest(toggle(attempt,'"+k+"'))",p.includes(k)?'active':'')).join('')+'</div>'+
 '<div class="step">'+thumb(variants.Ref)+'<strong>Correct plate</strong><span class="pill '+(invalid?'blocked':'match')+'">'+(invalid?'Blocked at '+spaced(invalid):'Fits')+'</span></div>'+
 '<div class="step">'+thumb(variants.V6)+'<strong>Extra G</strong><span class="pill '+(seats?'blocked':'match')+'">'+(seats?'Slips through':'Blocked')+'</span></div>'+
 '<div class="verdict '+(invalid?'hold':'ready')+'"><b>'+(invalid?'This also rejects the correct part.':passes+' of '+valid+' valid layouts let V6 through.')+'</b><p>Any pin that fits the reference already has a matching hole in V6. Even six pins cannot detect G.</p></div>'+
 btn('Reveal G with the optical check','startTour(2)','primary big','scan')+
 '<small>Uses the original demonstration job. Saved jobs and logs are preserved.</small>');
}
const tourSteps=[
 ['Reference','The correct plate sits over all three pins. Check that all nine sites match.','Ref'],
 ['Mechanical rejection','V1 is missing A and C. Those pins hit solid metal.','V1'],
 ['Blind spot','V6 fits with the lens covered. Can pins alone catch the extra hole?','V6'],
 ['Optical reveal','The model reads the generated image. Select Evidence to see the nine predictions.','V6'],
 ['Your turn','Ask a judge to name a position. Toggle it on the plate, then run the inspection.','Ref']
];
let originalJob=null;
function startTour(i=0){
 dialog.close();
 if(!originalJob)originalJob={ref,pins,catalog,station,rev,trial};
 ref=variants.Ref;pins='ABC';catalog=Object.fromEntries(Object.entries(variants).slice(1,7));rev='Demo';station='Unchecked';trial=null;layout=solve(ref,Object.values(catalog));showStep(i)
}
function showStep(i){
 if(i>=tourSteps.length){exitTour();return}
 tour=i;pick(tourSteps[i][2]);covered=i===2;draw();scrollTo(0,0);
 if(i!==4)runScan()
}
function exitTour(){
 if(originalJob){({ref,pins,catalog,station,rev,trial}=originalJob);originalJob=null;layout=solve(ref,Object.values(catalog));planPins=pins}
 tour=-1;pick('Ref')
}
function tourBanner(){
 if(tour<0)return '';
 let [title,tip]=tourSteps[tour];
 return '<div class="card strip tour"><div><strong>'+ (tour+1)+' / 5 · '+title+'</strong><p>'+tip+'</p></div><div class="group push">'+btn('End demo','exitTour()','link')+(tour?btn('Back','showStep(tour-1)'):'')+btn(tour===2?'Uncover camera':tour===4?'Finish':'Next step','showStep(tour+1)','primary')+'</div></div>'
}
function photoOverlay(){
 const data=source.toDataURL('image/jpeg',.92);
 const spots=[...keys].map((k,i)=>{
  const [x,y]=xy(i),bad=((scan?.missing||'')+(scan?.extra||'')+(scan?.block||'')).includes(k),shade=bad?'#e33723':pins.includes(k)?'#ffc149':'#0e6061';
  return '<g transform="translate('+x+' '+y+')"><circle r="45" stroke="'+shade+'" stroke-width="'+(bad?8:3)+'" fill="none"/><circle cx="48" cy="-38" r="17" fill="'+shade+'"/><text x="48" y="-31" text-anchor="middle" fill="'+(shade==='#ffc149'?'#182633':'white')+'" font-size="20" font-weight="700">'+k+'</text></g>'
 }).join('');
 return '<div class="board"><svg class="stage" viewBox="-25 -15 770 510"><image href="'+data+'" width="720" height="480"/>'+spots+'</svg>'+(busy?'<div class="scanline"></div>':'')+'</div>'
}
function imageCanvas(im){
 let w=im.videoWidth||im.width,h=im.videoHeight||im.height;
 if(!w||!h)throw Error('Wait for the preview to load.');
 let k=Math.min(1,1400/Math.max(w,h)),c=makeCanvas(Math.round(w*k),Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c;
}
function acceptImage(img,kind){
 const out=decode(pixels(img));
 if(out.unclear)throw Error('Review '+spaced(out.unclear)+'. Reduce glare and hold steady.');
 source=img;imageOrigin=kind;mask=out.holes;sample='Image';condition='clean';covered=false;scan=null;stopCamera();
 popup('Review detected pattern','<img alt="Aligned input" src="'+img.toDataURL()+'"><p>Detected openings · <strong>'+spaced(mask)+'</strong></p><div class="group">'+btn('Inspect image','dialog.close();go(0);runScan()','primary')+btn('Register pattern','register()')+btn('Try again','captureDialog()')+'</div>');draw()
}
let imageOrigin='Imported image',rawPhoto=null,points=[],camSequence=0;
function takeImage(im){
 try{
  rawPhoto=imageCanvas(im);
  let aligned;
  try{aligned=rectify(rawPhoto)}catch(e){manualCorners();return}
  acceptImage(aligned,'Marked image')
 }catch(e){if($('msg'))$('msg').textContent='Rescan · '+e.message}
}
function manualCorners(){
 stopCamera();points=[];
 popup('Align an unmarked photo','<p>Use only a bright rectangular plate with dark holes on the same 3 × 3 grid as the sample. Tap the four outer corners in order, starting at the top left and moving clockwise.</p><canvas id="align" style="width:100%;cursor:crosshair;touch-action:manipulation"></canvas><b id="nextPoint"></b><div class="group">'+btn('Undo','points.pop();paintPoints()')+btn('Choose another','captureDialog()')+btn('Read sites','readSites()','primary')+'</div><p id="msg">Check the overlay before accepting any result.</p>');
 const c=$('align');c.width=rawPhoto.width;c.height=rawPhoto.height;
 c.onclick=e=>{if(points.length>=4)return;let r=c.getBoundingClientRect();points.push([(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]);paintPoints()};paintPoints()
}
function paintPoints(){
 let c=$('align'),g=c.getContext('2d');g.drawImage(rawPhoto,0,0);g.strokeStyle='#13ffcf';g.lineWidth=c.width/170;g.beginPath();
 points.forEach(([x,y],i)=>{g.lineTo(x,y);g.fillStyle='#ffac21';g.fillRect(x-c.width/80,y-c.width/80,c.width/40,c.width/40)});
 if(points.length===4)g.closePath();g.stroke();$('nextPoint').textContent=['1 · Top left','2 · Top right','3 · Bottom right','4 · Bottom left','Ready to read the nine sites'][points.length]
}
function readSites(){
 try{if(points.length!==4)throw Error('Mark all four corners.');
 let a=rectify(rawPhoto,points);acceptImage(a,'Four-corner photo')}
 catch(e){$('msg').textContent=e.message}
}
function sampleCapture(){
 let c=renderSample(mask,condition,123,sample==='V7');try{acceptImage(rectify(c),'Rendered sample')}catch(e){$('msg').textContent=e.message}
}
async function stableCamera(){
 let token=++camSequence;let last='',count=0,lastCentre=null;
 const video=$('video'),button=$('cam');button.disabled=true;
 for(let i=0;i<34;i++){
  if(!stream||token!==camSequence||!dialog.open||!video.isConnected)return;
  try{
   let frame=imageCanvas(video),a=rectify(frame),result=decode(pixels(a)),id=':'+result.holes;
   const motion=lastCentre?Math.max(...a.corners.map(([x,y],j)=>Math.hypot(x-lastCentre[j][0],y-lastCentre[j][1]))):0;
   lastCentre=a.corners;
   if(result.unclear||motion>frame.width*.012)throw Error('Reduce glare or movement.');
   count=id===last?count+1:1;last=id;$('msg').textContent='Stable frames · '+count+' / 5';
   if(count===5){acceptImage(a,'Camera · 5 frames');return}
  }catch(e){count=0;last='';$('msg').textContent=e.message}
  await new Promise(resolve=>video.requestVideoFrameCallback?Promise.race([new Promise(done=>video.requestVideoFrameCallback(done)),new Promise(done=>setTimeout(()=>done('no frame'),600))]).then(v=>{if(v==='no frame')count=0;resolve()}):setTimeout(resolve,150))
 }
 if(button.isConnected){button.disabled=false;$('msg').textContent='No stable reading. Show the four markers, or choose an image for manual alignment.'}
}
function batchDialog(){
 popup('Inspection batch','<p>Use short local job identifiers. Only letters, digits, spaces, underscores and hyphens are saved.</p><label>Batch ID<input id="batchName" maxlength="32"></label><label>Operator code<input id="operatorName" maxlength="24"></label>'+btn('Use batch','saveBatch()','primary'));
 $('batchName').value=batch;$('operatorName').value=operator
}
function cleanID(v,fallback){return String(v).replace(/[^a-zA-Z0-9 _-]/g,'').replace(/^[ -]+/,'').slice(0,32).trim()||fallback}
let batch=cleanID(load('batch','DEMO-01'),'DEMO-01'),operator=cleanID(load('operator','Guest'),'Guest');
function saveBatch(){batch=cleanID($('batchName').value,'DEMO-01');operator=cleanID($('operatorName').value,'Guest');save('batch',batch);save('operator',operator);dialog.close();draw()}
function batchStrip(){return '<div class="between mini"><p><b>Batch '+batch+'</b> · Operator '+operator+' · Job revision '+rev+'</p>'+btn('Change batch','batchDialog()','link','edit')+'</div>'}
function releaseRule(observed,stationStatus){
 return stationStatus==='Failed'&&observed.code==='match'?{...observed,code:'hold',title:'Station on hold',desc:'Pattern matches, but the last challenge failed. Repeat the clean station check in Validation.'}:observed
}

