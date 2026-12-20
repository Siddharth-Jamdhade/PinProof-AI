const $=id=>document.getElementById(id),app=$('app'),dialog=$('dialog');
const paths={scan:'M3 8V4a1 1 0 0 1 1-1h4m8 0h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M2 12h20',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',report:'M4 3v18h17M9 16v-5m5 5V5m5 11V9',log:'M5 4h14v17H5zM9 2v4m6-4v4M9 11h6m-6 5h5',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',close:'M5 5l14 14M5 19L19 5',alert:'M12 3 2 21h20zM12 9v5m0 3v.1',check:'M4 13l5 5L20 6',more:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 11v5m0-9v.2',camera:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',pin:'M4 17h16v4H4zM9 17V6a3 3 0 0 1 6 0v11M9 8h6',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',play:'M6 4v16l13-8z',reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',save:'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4'};
function icon(k,s=18){return '<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>'}
function btn(label,action,cls='',sym=''){return '<button class="'+cls+'" onclick="'+action+'">'+(sym?icon(sym):'')+label+'</button>'}
function load(k,d){try{return JSON.parse(localStorage.getItem('pp8'+k))??d}catch{return d}}
let persistent=true;function save(k,v){try{localStorage.setItem('pp8'+k,JSON.stringify(v))}catch{persistent=false}}
let page=0,ref=load('ref','ABCDEF'),catalog=load('catalog',Object.fromEntries(Object.entries(variants).slice(1,7))),rev=load('rev',1),pins=load('pins','ABC'),logs=load('logs',[]),station=load('station','Unchecked'),sample='V6',mask=variants.V6,condition='clean',covered=false,source=null,scan=null,stream=null,busy=false,timer,tick,stamp=0,planPins=pins,layout=solve(ref,Object.values(catalog)),sound=false;
const codeNames={hold:'Hold',blocked:'Blocked',rescan:'Rescan',match:'Match',gauge:'Pending',ready:'Ready'};
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3300)}
function popup(title,html){dialog.innerHTML='<div class="between"><h2>'+title+'</h2>'+btn('Close','dialog.close()','link','close')+'</div><div class="content">'+html+'</div>';if(!dialog.open)dialog.showModal()}
function stopCamera(){camSequence++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null}
dialog.onclose=stopCamera;
function header(){
 $('bar').innerHTML='<div class="logo"><svg width="34" height="34" viewBox="0 0 34 34"><path fill="#ffc149" d="M9 1h19q5 0 5 5v22q0 5-5 5H6q-5 0-5-5V9Z"/>'+[[11,11],[23,11],[11,23],[23,23]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+(i===3?'white':'#142431')+'"/>').join('')+'</svg><span>PinProof <b>AI</b></span></div><nav>'+['Inspect','Pin planner','Validation','Batch log'].map((t,i)=>btn(t,'go('+i+')',i===page?'active':'',['scan','grid','report','log'][i])).join('')+'</nav><div class="group">'+btn('Start demo','guide()','plain','play')+btn('<span>'+(document.fullscreenElement?'Exit full screen':'Full screen')+'</span>','full()','present','expand')+'</div>';
}
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use the browser full screen command or F11.')}}document.onfullscreenchange=header;
function go(i){if(tour>=0)exitTour();cancel();page=i;planPins=pins;draw();scrollTo(0,0)}
function cancel(){clearTimeout(tick);busy=false;stamp++}
function intro(t,p,side=''){return '<div class="between intro"><div><h1>'+t+'</h1><p class="sub">'+p+'</p></div><div class="group">'+side+'</div></div>'}
function draw(){header();app.innerHTML=[bench,planner,validation,historyPage][page]()+'<div class="foot"><span>PinProof AI · Software prototype · '+(persistent?'Data stays in this browser':'Session only')+'</span>'+btn('Model & limitations','limitations()','link','more')+'</div>'}
function thumb(s){
 return '<svg width="38" height="31" viewBox="0 0 38 31"><path d="M7 1H36V30H1V7Z" fill="#dbe3e7" stroke="#96a8b3"/>'+[...keys].map((k,i)=>'<circle cx="'+(9+i%3*10)+'" cy="'+(7+Math.floor(i/3)*8.5)+'" r="2.6" fill="'+(s.includes(k)?ref.includes(k)?'#364854':'#dd4934':'none')+'" stroke="'+(ref.includes(k)&&!s.includes(k)?'#dd4934':'none')+'"/>').join('')+'</svg>';
}
function board(holes,pp,res,interactive=true){
 const grad=(id,colors,attrs='x2="1" y2=".35"')=>'<linearGradient id="'+id+'" '+attrs+'>'+colors.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
 const metal='M-8 40L40 -8H700Q728 -8 728 20V460Q728 488 700 488H20Q-8 488 -8 460Z';
 const circle=(r,fill,stroke='none',sw=1)=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const holesSvg=[...keys].map((k,i)=>{
 let [x,y]=xy(i),open=holes.includes(k),pin=pp.includes(k),bad=!!res&&((res.block||'')+(res.extra||'')+(res.missing||'')).includes(k),color=bad?'#d52819':pin?'#573901':'#1c3340';
 return '<g transform="translate('+x+' '+y+')" '+(interactive?'class="hole" role="button" tabindex="0" aria-label="Toggle hole '+k+'" onclick="editHole(\''+k+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();editHole(\''+k+'\')} "':'')+'>'+
 (open?'<g transform="translate(0,2)">'+circle(39,'#edf3f5')+'</g>'+circle(39,'url(#bore)','#475460',1.5)+'<g transform="translate(0,5)">'+circle(33,'#101b23')+'</g>':circle(35,'#ffffff08'))+
 (pin&&open?'<g transform="translate(6,4)" opacity=".47" filter="url(#shadow)">'+circle(36,'#1a1b1f')+'</g><rect x="-31" y="-17" width="62" height="45" rx="15" fill="url(#gold)"/><ellipse cy="16" rx="31" ry="16" fill="url(#gold)"/><g transform="translate(0,-13)">'+circle(31,'url(#cap)','#835619',2)+circle(28,'none','#fff0aa',2)+circle(21,'none','#bd7b1e',1)+circle(18,'url(#cap)')+'</g>':'')+
 '<circle class="ring" r="'+(bad?49:44)+'" fill="'+(bad?'#ff3d1812':'transparent')+'" stroke="'+(bad?'#ed3826':open?'transparent':'#65777f')+'" stroke-width="'+(bad?6:2.4)+'" stroke-dasharray="'+(open||bad?'none':'7 6')+'"/>'+
 (bad?'<rect x="46" y="-58" width="44" height="42" fill="#cf3324" rx="10"/>':'')+
 '<text x="'+(bad?68:65)+'" y="'+(bad?-28:-23)+'" font-size="27" text-anchor="middle" fill="'+(bad?'white':color)+'" font-weight="700">'+k+'</text></g>';
 }).join('');
 return '<div class="board"><svg class="stage" viewBox="-133 -80 986 650" role="group" aria-label="Virtual plate, nine hole positions">'+
 '<defs>'+grad('steel','98a7ae e0e6e8 bdc9ce 9caab3 d4dce0 afbbc1')+grad('edge','455763 8495a0 536572 85949e 364550')+grad('bore','01070b 1b2730 556675','x2="0" y2="1"')+grad('gold','78400a ffc652 ffe496 d88c14 905009','x2="1" y2="0"')+grad('cap','f3a417 ffd46e ffe393 f1b139 d38b11')+grad('base','70838e 3c515f 263c49 415865')+
 '<filter id="shadow" x="-40%" y="-40%" width="180%" height="190%"><feGaussianBlur stdDeviation="9"/></filter><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".014 .74" numOctaves="3" stitchTiles="stitch"/></filter><clipPath id="cut"><path d="'+metal+'"/></clipPath></defs>'+
 '<rect x="-79" y="-40" rx="35" width="878" height="592" fill="#000a" filter="url(#shadow)"/><rect x="-74" y="-45" rx="34" width="868" height="581" fill="#0e1921" stroke="#0c1a23" stroke-width="7"/><rect x="-74" y="-53" rx="34" width="868" height="575" fill="url(#base)" stroke="#91a3ae" stroke-width="2"/><rect x="-58" y="-37" width="836" height="545" rx="24" fill="#1d303b" stroke="#13202a" stroke-width="3"/>'+
 [[-39,-14],[757,-14],[-39,483],[757,483]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+circle(15,'url(#steel)','#0d202b',3)+'<path d="M-8 0l4-7h8l4 7-4 7h-8z" fill="#324654"/></g>').join('')+
 '<path d="'+metal+'" transform="translate(0 13)" fill="url(#edge)" stroke="#182730" stroke-width="3"/><path d="'+metal+'" fill="url(#steel)" stroke="#e6eef2" stroke-width="3"/><g clip-path="url(#cut)"><rect width="780" height="550" filter="url(#grain)" opacity=".28"/></g>'+holesSvg+
 '</svg>'+(busy?'<div class="scanline"></div>':'')+'</div>';
}
function sampleName(k){return k==='Ref'?'Reference':k==='Image'?'Image scan':k==='Custom'?'Custom plate':k}
function pick(k){cancel();source=null;sample=k;mask=k==='Ref'?ref:k==='Custom'?mask:catalog[k]??variants[k];condition='clean';covered=false;scan=null;page=0;draw()}
function editHole(k){cancel();source=null;mask=toggle(mask,k);sample='Custom';scan=null;draw()}
function lighting(v){cancel();condition=v;scan=null;draw()}
function cover(){if(tour===2){showStep(3);return}cancel();covered=!covered;scan=null;if(!covered)runScan();else draw()}
function calculate(){
 if(!source&&diff(pins,mask))return {...verdict(ref,pins,mask),physical:mask,ms:0};
 if(covered)return {code:'rescan',title:'Camera covered',desc:'The virtual pins fit. Uncover the camera to check for extra openings.',physical:mask,ms:0};
 const start=performance.now(),img=source||renderSample(mask,condition,123,sample==='V7'),out=decode(pixels(img));
 const physical=source?out.holes:mask;
 const result=verdict(ref,pins,out.holes,out.unclear,sample==='V7');
 return {...result,...out,ms:performance.now()-start,physical};
}
function runScan(){
 if(busy)return;busy=true;scan=null;draw();let now=stamp;
 tick=setTimeout(()=>{if(now!==stamp)return;busy=false;scan=releaseRule(calculate(),station);
 record({part:sampleName(sample),code:scan.code,detail:scan.title,ms:Math.round(scan.ms),mode:covered?'Covered':source?imageOrigin:'Rendered / '+condition,pattern:covered||(scan.code==='blocked'&&!source)?'—':scan.holes,kind:'Inspection'});
 if(sound&&['hold','blocked'].includes(scan.code))beep();draw();
 if(innerWidth<=950)$('result').scrollIntoView({behavior:'smooth',block:'nearest'});
 },810)
}
function record(d){logs.unshift({batch,operator,time:new Date().toISOString(),rev,pins,ref,...d});logs=logs.slice(0,3000);save('logs',logs)}
function beep(){try{const ctx=new AudioContext(),o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=540;v.gain.value=.06;o.connect(v);v.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.15);o.onended=()=>ctx.close();navigator.vibrate?.(100)}catch{}}
function mapping(s){
 let a='<span></span>'+[...keys].map(k=>'<b>'+k+'</b>').join('');
 for(let [t,m] of [['Reference',ref],['Observed',s]]){a+='<span>'+t+'</span>'+[...keys].map(k=>'<div class="cell '+(m?.includes(k)?'filled ':'')+(t==='Observed'&&m!=null&&ref.includes(k)!==m.includes(k)?'alert':'')+'" aria-label="'+k+' '+(m==null?'unknown':m.includes(k)?'open':'closed')+'">'+(m==null?'?':m.includes(k)?'<i></i>':'–')+'</div>').join('')}
 return '<div class="map">'+a+'</div>';
}
function step(i,t,d,st,cl){return '<div class="step '+cl+'"><span class="glyph">'+icon(i,22)+'</span><div><strong>'+t+'</strong><small>'+d+'</small></div><span class="pill">'+st+'</span></div>'}
function bench(){
 const s=scan||{code:'ready',title:busy?'Inspecting plate…':'Ready to inspect',desc:busy?'Testing the pin layout and reading the image.':'Run an inspection to compare this plate with the saved reference.'};
 let blocked=s.code==='blocked',known=!!scan&&!covered&&(!blocked||!!source)&&s.code!=='rescan',pass=s.code==='match'||s.title==='Station on hold',ok=scan&&(!source||s.code!=='rescan');
 let presets=[['Ref','Reference','Good plate'],['V1','Missing holes','Variant 1'],['V6','Extra hole','Variant 6'],['Custom','Custom','Edit holes']];
 return tourBanner()+intro('Inspection bench','The wrong part can still fit. Find the opening that the pins miss.', '<span class="tag">'+icon('box',16)+'Virtual fixture</span>'+btn('Pin challenge','escapeTest()','','pin')+btn('Scan image','captureDialog()','','camera'))+
 '<div class="grid"><section class="card bench"><div class="viewport dark"><div class="between viewhead"><div class="micro">'+(source?'Image scan':sampleName(sample)+(sample==='V6'?' <span> / Extra hole</span>':sample==='V1'?' <span> / Missing holes</span>':''))+'</div><div class="group">'+(source?'':'<select aria-label="Surface condition" onchange="lighting(this.value)">'+Object.entries({clean:'Clean',oil:'Oil spots',scratch:'Scratches',glare:'Glare'}).map(([v,t])=>'<option value="'+v+'" '+(condition===v?'selected':'')+'>'+t+'</option>').join('')+'</select>')+btn(covered?'Uncover':'Cover camera','cover()',covered?'on':'','camera')+'</div></div>'+
 (source?photoOverlay():board(mask,pins,scan))+
 '<div class="legend"><span><i class="dot pin"></i>Pin</span><span><i class="dot"></i>Open hole</span><span><i class="dot bad"></i>Mismatch</span></div></div>'+
 '<div class="samples"><div class="between"><strong class="label">Test plate</strong>'+btn('All variants','allPlates()','link')+'</div><div class="choices">'+presets.map(([k,t,d])=>btn((k==='Custom'?icon('edit',24):thumb(k==='Ref'?ref:catalog[k]||variants[k]))+'<span>'+t+'<small>'+d+'</small></span>',"pick('"+k+"')",'choice '+(sample===k?'active':''))).join('')+'</div></div></section>'+
 '<section id="result" class="card pad result"><div class="between"><h2>Inspection result</h2>'+btn('Evidence','evidence()','link','more')+'</div>'+
 '<div role="status" class="verdict '+s.code+'"><div class="row tight micro">'+icon(pass?'check':s.code==='ready'?'scan':'alert',17)+(busy?'Scanning':codeNames[s.code])+'</div><strong>'+s.title+'</strong><p>'+s.desc+'</p></div>'+
 '<div class="steps">'+step('pin','Virtual pin fit',pins?'Pins '+spaced(pins):'Empty fixture',!ok?'Pending':blocked?'Blocked':'Fits',!ok?'ready':blocked?'hold':'match')+step('scan','Optical inspection',blocked&&!source?'Stopped at pin check':covered?'Lens covered':source?imageOrigin:'Generated image · 9 sites',!scan?'Pending':blocked&&!source?'Skipped':covered?'Hidden':pass||s.code==='gauge'?'Matches':s.code==='hold'?'Mismatch':'Rescan',!scan||blocked?'ready':pass||s.code==='gauge'?'match':s.code)+'</div>'+
 '<div class="line"><div class="between"><strong class="label">Hole comparison</strong><small>● Open &nbsp; – Solid</small></div>'+mapping(known?s.holes:null)+'</div>'+
 '<div class="actions">'+btn(busy?'Inspecting…':'Run inspection','runScan()','primary big','scan')+'<p>'+(scan?.preview?'Sample preview · Run to save a result':scan?'Saved in batch log · '+(covered||(blocked&&!source)?'Optical check skipped':Math.round(scan.ms)+' ms processing'):'Results are saved on this device')+'</p></div></section></div>'+
 '<section class="strip card">'+icon('edit',22)+'<div><strong>Judge challenge</strong><p>Click any position A–I to add or remove a hole. Then run the inspection.</p></div><div class="group push">'+btn('Random plate','randomPlate()')+btn('Reset','resetBench()','','reset')+'</div></section>'+
 (station==='Failed'?'<p class="note">Station on hold. Repeat verification under Validation. All results are demonstration only.</p>':'')
}
function randomPlate(){pick('Custom');mask=toggle(ref,keys[Math.floor(Math.random()*keys.length)]);draw()}
function resetBench(){pick('V6');scan={...releaseRule(calculate(),station),preview:true};draw()}
function allPlates(){popup('Test plates','<p>Choose a saved plate to load on the virtual fixture.</p>'+Object.entries({Ref:ref,...catalog,V7:variants.V7}).map(([k,v])=>btn(thumb(v)+'<span>'+sampleName(k)+' · '+spaced(v)+(k==='V7'?' · Gauge pending':'')+'</span>',"dialog.close();pick('"+k+"')")).join(''))}

function planner(){
 let total=Object.values(catalog),count=total.filter(h=>diff(planPins,h)).length;
 return intro('Pin planner','Find the fewest pins that block all mechanically distinguishable variants.',btn('Register plate','register()','','edit')+btn('Restore defaults','restoreDialog()','','reset'))+
 '<div class="grid"><section class="stack"><div class="card pad"><div class="between"><h2>Fixture layout</h2><span class="tag">Revision '+rev+'</span></div><div class="blueprint viewport">'+board(ref,planPins,null,false)+'</div><p>Toggle any reference position to preview a different layout.</p><div class="group">'+[...ref].map(k=>btn(k,"planToggle('"+k+"')",planPins.includes(k)?'sel':'')).join('')+'</div></div></section>'+
 '<section class="stack"><div class="card pad"><h2>Minimum pin search</h2>'+stats([[layout.all,'Layouts evaluated'],[layout.best[0].length,'Minimum pins'],[layout.best.length,'Optimal layouts'],[count+' / '+total.length,'Blocked by preview']])+'<h3>Optimal combinations</h3><div class="group">'+layout.best.map(p=>btn(p||'No pins',"planPins='"+p+"';draw()",p===planPins?'sel':'')).join('')+'</div><p>Each pin must fit the reference. For every other plate, the search tries to hit at least one missing reference hole. Extra holes alone cannot be blocked.</p><p><b>Preview</b> · '+spaced(planPins)+'<br><b>Installed</b> · '+spaced(pins)+'</p>'+btn('Apply layout & inspect','install()','primary big','pin')+'</div></section></div>'+
 '<section class="card pad" style="margin-top:18px"><h2>Predicted coverage</h2><p class="sub">Pin blockers depend on the preview. Optical differences are relative to your reference.</p>'+table(['Plate','Open holes','Blocked by','Missing','Extra','Test'],Object.entries(catalog).map(([k,h])=>[k,spaced(h),spaced(diff(planPins,h)),spaced(diff(ref,h)),spaced(diff(h,ref)),btn('Inspect',"install('"+k+"')")]))+'</section>'
}
function planToggle(k){planPins=toggle(planPins,k);draw()}
function revision(){rev++;station='Unchecked';for(let [k,v] of Object.entries({ref,catalog,rev,station,pins}))save(k,v);scan=null;layout=solve(ref,Object.values(catalog));planPins=pins;trial=null}
function install(k='Ref'){if(planPins!==pins){pins=planPins;revision()}pick(k);scrollTo(0,0);toast('Virtual layout applied · '+spaced(pins))}
function stats(arr){return '<div class="statgrid">'+arr.map(([n,t])=>'<div><b>'+n+'</b><span>'+t+'</span></div>').join('')+'</div>'}
function table(h,r){return '<div class="scroll"><table><thead><tr>'+h.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+r.map(c=>'<tr>'+c.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
let draft='';
function register(h=mask){draft=h;popup('Register a plate','<p>Use the current plate, edit the nine sites, or scan a marked image. Green positions represent openings.</p><div class="tilegrid" id="tiles"></div><div class="group">'+btn('Scan image','captureDialog()','','camera')+btn('Clear holes',"draft='';tiles()")+'</div><p>Review the pattern before saving. Updating the reference recalculates the minimum pin set.</p><div class="group">'+btn('Save as reference','storePlate(true)','primary')+btn('Add as variant','storePlate(false)')+'</div><p id="err"></p>');tiles()}
function tiles(){$('tiles').innerHTML=[...keys].map(k=>btn(k+(draft.includes(k)?' ●':' –'),"draft=toggle(draft,'"+k+"');tiles()",draft.includes(k)?'sel':'')).join('')}
function storePlate(isRef){if(isRef&&!draft){$('err').textContent='Select at least one reference hole.';return}
 if(isRef)ref=draft;else{if(Object.values(catalog).includes(draft)||ref===draft){$('err').textContent='This pattern is already registered.';return}catalog['U'+(Object.keys(catalog).length-5)]=draft}
 pins=solve(ref,Object.values(catalog)).best[0];revision();dialog.close();go(1);toast('Saved on this device · Revision '+rev)}
function restoreDialog(){popup('Restore original job?','<p>This removes custom variants and resets the reference and pins. The batch log is retained.</p>'+btn('Restore original job',"ref='ABCDEF';pins='ABC';catalog=Object.fromEntries(Object.entries(variants).slice(1,7));revision();dialog.close();go(1)",'primary'))}
function evidence(){
 if(!scan||covered||(scan.code==='blocked'&&!source)){popup('Inspection evidence','<p>'+(covered?'The optical stage is paused while the camera is covered.':scan?'The pin check stopped this inspection before the optical stage.':'Run an inspection to see the model’s input and predictions.')+'</p>');return}
 let img=source||renderSample(mask,condition,123,sample==='V7');
 popup('Optical evidence','<p>'+(source?'Aligned input · '+imageOrigin:'Generated image before virtual pins and overlays. The model reads pixels, without access to the variant name.')+'</p><img src="'+img.toDataURL()+'" alt="Optical input">'+table(['Site','Threshold','Neural network','Top score'],scan.patches.map((v,i)=>[keys[i],v.threshold?'Open':'Solid',['Solid','Open','Review'][v.kind],(v.prob*100).toFixed(1)+'%']))+'<p>'+scan.ms.toFixed(1)+' ms for image preparation and classification on this device. A score is a model output, not a measured accuracy.</p>'+btn('Save input image','downloadImage()','','save'))
}
function downloadImage(){let im=source||renderSample(mask,condition,123,sample==='V7');download('PinProof-'+sample+'.png',im.toDataURL())}
function download(name,url){let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()}
function captureDialog(){if(tour>=0)exitTour();cancel();draw();stopCamera();popup('Inspect a photo','<p>Use the camera on a second screen, upload a sample, or choose an unmarked photo of the same grid and tap its corners.</p><img id="example" alt="Marked sample" src="'+(source||renderSample(mask,condition,123,sample==='V7')).toDataURL()+'"><video id="video" hidden autoplay playsinline muted></video><div class="group">'+btn('Read sample','sampleCapture()','primary')+btn('Save sample','downloadImage()','','save')+btn('Choose image',"$('file').click()")+'<button id="cam" class="primary" onclick="camera()">'+icon('camera')+'Use camera</button></div><p id="msg" role="status">Images are processed locally. Keep the plate upright in landscape. Camera capture requires all four pink markers.</p>')}
async function camera(){try{if(stream){await stableCamera();return}
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Choose a saved sample image instead.');
 let s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});if(!dialog.open||!$('video')){s.getTracks().forEach(t=>t.stop());return}
 stream=s;$('video').srcObject=s;$('video').hidden=false;$('example').hidden=true;$('cam').textContent='Check 5 frames';$('msg').textContent='Hold still and keep all four markers in view.'}
 catch(e){if($('msg'))$('msg').textContent='Camera unavailable or permission denied. Choose an image instead.'}}
$('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value='';try{let im=await createImageBitmap(f);takeImage(im);im.close()}catch{if($('msg'))$('msg').textContent='Could not read this image. Try a PNG or JPEG.'}}
function limitations(){popup('Model & limitations','<p><b>Virtual fixture.</b> Seating is predicted from the hole map. No physical seating, diameter, material or manufacturing tolerances are measured. Uploaded photos use the same optical readings to predict pin fit. The board illustration is a reconstruction.</p><p><b>Optical check.</b> Four pink markers align imported images. A small neural network classifies intensity features from 16 regions per site as solid, open or unreadable. Low scores and heavy glare trigger review.</p><p><b>Training.</b> '+MODEL.train.toLocaleString()+' generated patches including spot, scratch and exposure variations. The quantized weights scored '+MODEL.correct+' / '+MODEL.test+' on a separate synthetic set. This does not establish performance on real metal.</p><p>Only the nine marked sites are checked. Use this prototype for demonstrations, not production release.</p>'+btn('View validation','dialog.close();go(2)','primary'))}
let trial=null;
function validation(){
 const canTest=ref==='ABCDEF'&&pins==='ABC';
 return intro('Validation lab','Compare detection methods on labelled, generated plates.',btn('Run simulation','simulate()','primary','play'))+
 '<div class="stack">'+manualPanel()+resultPanel()+'<section class="card pad"><div class="between"><h2>Batch comparison</h2><span class="tag">Synthetic test</span></div><p>Ten runs per plate, from the reference through V6. Each method sees the same images in a shuffled sequence. Manual timing and physical trials require an operator.</p>'+
 (trial?table(['Method','Decisions','Wrong accepted','Good held','Rescans','Compute time'],trial.map(t=>[t.name,t.n,t.fa,t.fr,t.re,t.ms.toFixed(1)+' ms']))+'<p>Computed locally with the active reference and installed pins. Rescans are separate from wrong decisions. Timing excludes image generation, handling and seating.</p>'+btn('Export simulation CSV','exportTrial()','','save'):'<div class="mini">Run the simulation to measure 70 decisions per method under clean, scratched, oily and glare conditions.</div>')+'</section>'+
 '<div class="grid"><section class="card pad stack"><h2>Classifier test set</h2>'+stats([[MODEL.train.toLocaleString(),'Synthetic training pool'],[MODEL.test.toLocaleString(),'Held-out patches'],[(MODEL.correct/MODEL.test*100).toFixed(1)+'%','Synthetic accuracy']])+table(['True / Predicted','Solid','Open','Unreadable'],MODEL.confusion.map((v,i)=>[['Solid','Open','Unreadable'][i],...v]))+'<p>Separate generated patches, sampled from the same generator. Real-world accuracy is unknown.</p></section>'+
 '<section class="card pad stack"><div class="between"><h2>Station check</h2><span class="tag">'+station+'</span></div><p>Verify the original job against three known cases. A failed check puts the station on hold until a clean rerun passes.</p>'+
 (canTest?'<div class="group">'+btn('Run check','challenge(false)','primary')+btn('Test with glare','challenge(true)')+'</div>':'<p class="note">Restore the original A–F reference and A, B, C pins to run the standard challenge.</p>')+
 '<p>Reference must match, V1 must be blocked, and V6 must flag G. Each check appears in the batch log.</p>'+btn('See batch log','go(3)','','log')+'</section></div></div>'
}
function challenge(fault){let ok=true;
 for(let [k,expected] of [['Ref','match'],['V1','blocked'],['V6','hold']]){
 let x=decode(pixels(renderSample(variants[k],fault&&k==='V6'?'glare':'clean'))),v=verdict(ref,pins,x.holes,x.unclear);
 let yes=v.code===expected&&(k!=='V6'||v.extra==='G');ok=ok&&yes;
 record({kind:'Challenge',part:k,mode:fault?'Glare test':'Clean test',detail:'Expected '+expected+' · '+v.title,code:v.code,pattern:x.holes})}
 scan=null;station=ok?'Passed':'Failed';save('station',station);draw();toast(ok?'Three simulated checks passed':'Station on hold · repeat without glare')
}
function simulate(){
 let arr=Array.from({length:70},(_,i)=>i);for(let i=69;i>0;i--){let j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
 trial=['Pins only','Threshold only','Neural network only','Hybrid'].map(name=>({name,n:0,fa:0,fr:0,re:0,ms:0}));
 for(let i of arr){let h=i%7===0?ref:variants['V'+i%7],g=i/7|0,c=renderSample(h,['clean','oil','scratch','glare','clean'][g%5],47*i+3);
 for(let j=0;j<4;j++){
 let start=performance.now(),v='match',t=trial[j];
 if((j===0||j===3)&&diff(pins,h))v='blocked';
 else if(j===1){let get=pixels(c),det=[...keys].filter((k,i)=>{let [x,y]=xy(i);let sum=0;for(let l=-12;l<=12;l++)for(let m=-12;m<=12;m++)sum+=get(x+l,y+m);return sum/625<.4}).join('');v=det===ref?'match':'hold'}
 else if(j>1){let d=decode(pixels(c));v=verdict(ref,'',d.holes,d.unclear).code}
 t.n++;t.ms+=performance.now()-start;if(v==='rescan')t.re++;else if(v==='match'&&h!==ref)t.fa++;else if(v!=='match'&&h===ref)t.fr++;
 }}
 draw()
}
function csv(name,rows){download(name,'data:text/csv;charset=utf-8,'+encodeURIComponent(rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')))}
function exportTrial(){csv('PinProof-Simulation.csv',[['Generated images','Decisions','Wrong accepted','Good held','Rescans','Compute ms'],...trial.map(t=>Object.values(t))])}
function historyPage(){
 return intro('Batch log','Inspection and challenge records stored on this device.',btn('Export CSV','exportLog()','','save')+btn('Print / PDF','window.print()'))+
 '<div class="stack">'+batchStrip()+'<div class="card pad">'+stats([[logs.length,'Records'],[logs.filter(x=>x.code==='match').length,'Matches'],[logs.filter(x=>['hold','blocked'].includes(x.code)).length,'Holds / blocks'],[logs.filter(x=>x.code==='rescan').length,'Rescans']])+'</div><section class="card pad"><div class="between"><h2>Activity</h2>'+btn('Clear log','clearDialog()','link')+'</div>'+
 (logs.length?table(['Local time','Batch','Operator','Type','Plate','Revision','Pins','Result','Detail','Source'],logs.map(x=>[new Date(x.time).toLocaleString(),x.batch,x.operator,x.kind,x.part,x.rev,x.pins||'None','<span class="pill '+x.code+'">'+codeNames[x.code]+'</span>',x.detail,x.mode])):'<p>No inspections saved yet. Run a plate on the bench to start a batch.</p>')+
 '</section><div class="group">'+btn('Inspect another plate','go(0)','primary','scan')+btn(sound?'Sound on':'Sound off','sound=!sound;if(sound)beep();draw()')+'</div><p>Local demonstration records only. Maximum 3,000 recent records. Export before clearing browser data.</p></div>'
}
function exportLog(){if(!logs.length){toast('Run an inspection first.');return}let f=['time','batch','operator','kind','part','rev','pins','ref','code','detail','mode','pattern','ms'];csv('PinProof-Batch.csv',[f,...logs.map(x=>f.map(k=>x[k]))])}
function clearDialog(){popup('Clear this device’s batch log?','<p>This will permanently remove the local inspection records. Export first if you need a copy.</p>'+btn('Clear records',"logs=[];save('logs',logs);dialog.close();draw()",'primary'))}

