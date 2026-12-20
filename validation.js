// Operator comparison, with no pre-populated manual timings.
let manual=null,manualRuns=load('manualRuns',[]);
function startManual(n=7){
 let order=Array.from({length:n},(_,i)=>i%7);
 for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 manual={order,ref,pins,batch,rev,operator,started:performance.now(),rows:[]};nextManual()
}
function nextManual(){
 let j=manual.rows.length,n=manual.order.length;
 if(j===n){
  const complete={...manual,duration:performance.now()-manual.started,time:new Date().toISOString()};
  manualRuns.unshift(complete);manualRuns=manualRuns.slice(0,20);save('manualRuns',manualRuns);
  manual=null;dialog.close();draw();toast('Blind comparison saved');return
 }
 let code=manual.order[j];let h=code?variants['V'+code]:manual.ref;
 let img=renderSample(h,['clean','oil','scratch','glare','clean'][Math.floor(j/7)%5],j*57+18);
 manual.img=img;manual.h=h;
 popup('Blind trial · '+(j+1)+' of '+n,'<p>Reference openings · <b>'+spaced(manual.ref)+'</b>. Does this image match? Skip if unsure.</p><img alt="Unlabelled inspection input" src="'+img.toDataURL()+'"><div class="group">'+btn('Matches',"judgeCall('match')",'primary')+btn('Different',"judgeCall('hold')")+btn('Unsure',"judgeCall('rescan')")+'</div><small>The other three methods score this same image. Closing discards the incomplete run.</small>');
 manual.t=performance.now()
}
function judgeCall(answer){
 const ms=performance.now()-manual.t,{h,img,ref:r,pins:p}=manual;
 const start=performance.now(),out=decode(pixels(img)),elapsed=performance.now()-start;
 let pin=diff(p,h)?'blocked':'match',camera=verdict(r,'',out.holes,out.unclear).code,hybrid=pin==='blocked'?'blocked':camera;
 manual.rows.push({truth:h===r?'match':'hold',pattern:h,answer,ms:Math.round(ms),pin,camera,hybrid,computeMs:+elapsed.toFixed(3)});
 delete manual.img;nextManual()
}
function comparison(rows){
 return ['answer','pin','camera','hybrid'].map((k,i)=>[['Human','Virtual pins','Image model','Hybrid'][i],rows.length,rows.filter(r=>r.truth==='hold'&&r[k]==='match').length,rows.filter(r=>r.truth==='match'&&!['match','rescan'].includes(r[k])).length,rows.filter(r=>r[k]==='rescan').length])
}
function manualPanel(){
 let m=manualRuns[0];
 return '<section class="card pad stack"><div class="between"><h2>Can you beat the camera?</h2><span class="tag">Blind trial</span></div><p>Sort unlabelled images yourself. Compare your calls with pins, the neural network and their combined decision on the same images.</p><div class="group">'+btn('Try 7 images','startManual(7)','primary','play')+btn('Run 70 images','startManual(70)')+'</div>'+
 (m?'<p>Last completed run · '+m.batch+' · '+new Date(m.time).toLocaleString()+' · '+(m.duration/1000).toFixed(1)+' s elapsed</p>'+table(['Method','Checks','Wrong accepted','Good held','Unsure'],comparison(m.rows))+btn('Download matched decisions','exportManual()','','save'):'<p>No completed human trials yet. A full run yields 280 decisions. Images are simulated, and human responses are entered live.</p>')+'</section>'
}
function exportManual(){
 let m=manualRuns[0],fields=['truth','pattern','answer','ms','pin','camera','hybrid','computeMs'];
 csv('PinProof-blind.csv',[['batch','operator','revision','reference','pins','completed',...fields],...m.rows.map(r=>[m.batch,m.operator,m.rev,m.ref,m.pins,m.time,...fields.map(k=>r[k])])])
}
function resultPanel(){
 const eligible=Object.values(catalog).filter(h=>!diff(pins,h));
 const escapes=eligible.filter(h=>diff(h,ref)&&!diff(ref,h));
 return '<section class="card pad stack"><div class="between"><h2>What gets through?</h2>'+btn('Try all pin layouts','escapeTest()','link')+'</div>'+
 '<p>With the active layout, '+eligible.length+' registered variants fit. '+escapes.length+' contain every required hole plus an extra one. No valid pin arrangement can reject those variants.</p>'+
 '<div class="group">'+btn('Review pin layout','go(1)')+btn('Open batch log','go(3)')+'</div></section>'
}

