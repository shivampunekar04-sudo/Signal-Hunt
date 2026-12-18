'use strict';
const $=id=>document.getElementById(id);
const draw=chart($('map')), scope=$('scope').getContext('2d');
let signals,active,angles,logs,bias,hard,seconds,started,result,score=0;
let audio,tone,volume,sound=false,elapsed=0,previous=performance.now(),lastFrame=-1;

function reset(){
  hard=$('mode').selectedIndex===1;
  ({signals,bias}=Radio.round(hard));
  active=0;angles=[45,210,300];logs=[null,null,null];
  started=false;result='';seconds=120;elapsed=0;lastFrame=-1;
  $('tune').value=45;
  scope.clearRect(0,0,660,216);
  previous=performance.now();
  render();
}

const channel=()=>signals.findIndex(s=>s.bin===+$('tune').value);
const reading=()=>Radio.meter(Radio.stations[active],signals[channel()],angles[active],bias[active]);
const radius=()=>hard?16:32.5;
function position(){
  const point=Radio.fix(logs.filter(Boolean));
  return point && point.x>=0 && point.y>=0 && point.x<=760 && point.y<=460 ? point : null;
}
function render(){
  const id=channel(), have=logs.filter(Boolean).length, need=hard?3:2;
  const accept=hard?id>=0:id===0;
  const fix=position();
  const db=id<0?-100:reading();
  $('hz').textContent=20*$('tune').value+' Hz';
  $('angle').value=angles[active];
  $('degrees').textContent=String(angles[active]).padStart(3,'0')+'°';
  $('level').textContent=id<0?'Noise':db.toFixed(2)+' dB';
  $('bar').style.width=Math.max(0,Math.min(100,(db+100)*1.72))+'%';
  $('count').textContent=have+' logged · '+need+' min';
  $('lock').textContent=id<0?'Scanning':hard?'Carrier':id===0?'Beacon':'Decoy';
  $('timer').textContent=hard?Math.ceil(seconds)+' s':'Untimed';
  $('save').textContent=(logs[active]?'Replace':'Log')+' bearing '+ 'ABC'[active];
  $('save').disabled=!!result||!accept;
  $('send').disabled=!result && (have<need||!fix);
  $('send').textContent=result?'Play again':'Send rescue';
  $('score').textContent='Score '+score;
  for(const name of ['angle','tune','s0','s1','s2']) $(name).disabled=!!result;
  for(let i=0;i<3;i++){
    const b=$('s'+i);
    b.setAttribute('aria-pressed',i===active?'true':'false');
    b.textContent='ABC'[i]+(logs[i]?' '+logs[i].heading+'°':'');
    b.title=logs[i]?'Logged at '+logs[i].bin*20+' Hz':'Select station '+ 'ABC'[i];
  }
  const mixed=new Set(logs.filter(Boolean).map(l=>l.bin)).size>1;
  let note;
  if(result) note=result;
  else if(mixed) note='Your logs use different frequencies. Revisit the stations and use one channel.';
  else if(have>=need && !fix) note='No forward intersection on the map. Adjust your bearings or use a third station.';
  else if(have>=need) note='Diamond marks your fix. Send rescue within '+radius()*20+' m or refine the bearings.';
  else if(!accept) note=id>=0?'Steady tone detected. Look for two short flashes and one long.':'Tap the flashing peak in the spectrum. Match the short–short–long pattern.';
  else note='Station '+ 'ABC'[active]+' · Sweep the heading for the highest dB reading, then log it. Try the map to aim.';
  $('step').textContent=result?'MISSION REPORT':hard?'EXPERT · ONE DISPATCH':'TRAINING · FIELD NOTES';
  $('note').textContent=note;
  draw({active,angles,logs,fix,result,target:signals[0],radius:radius()});
}
function select(i){
  active=i;
  if(logs[i]) $('tune').value=logs[i].bin;
  render();
}
function logBearing(){
  if(result || $('save').disabled) return;
  started=true;
  logs[active]={site:Radio.stations[active],heading:angles[active],bin:+$('tune').value};
  const next=logs.indexOf(null);
  if(next>=0 && (logs.filter(Boolean).length<(hard?3:2) || !position())) select(next);
  else render();
}
function finish(timeout){
  const fix=position();
  const error=fix?Radio.dist(fix,signals[0]):Infinity;
  const correct=logs.filter(Boolean).every(l=>l.bin===signals[0].bin);
  const distance=Number.isFinite(error)?Math.round(error*20)+' m':'no fix';
  if(timeout) result='Time expired. The orange ring shows the beacon.';
  else if(!correct) result='Wrong transmission. Look for the short–short–long pulse next time.';
  else if(error>radius()) result='Missed by '+distance+'. Find the strongest angle at each station.';
  else {
    const pts=Math.round((hard?2000:1000)*(1-.5*error/radius())+(hard?seconds*3:0));
    score+=pts;result='Beacon found! Error '+distance+' · +'+pts+' points.';
  }
  result+=' Channel '+signals[0].bin*20+' Hz.';
  render();
}
function dispatch(){
  if(result) reset();
  else if(!$('send').disabled) finish(false);
}
function changeHeading(deg){
  started=true;
  angles[active]=Math.round(deg)%360;
  render();
}
function drag(canvas,cb){
  const edit=e=>{
    if(result) return;
    const rect=canvas.getBoundingClientRect();
    cb(Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),
       Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height)));
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);edit(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)) edit(e)};
}
drag($('map'),(x,y)=>changeHeading(Radio.bearing(Radio.stations[active],{x:x*760,y:y*460})));
drag($('scope'),x=>{started=true;$('tune').value=5+Math.round(110*x);render()});
$('angle').oninput=e=>changeHeading(+e.target.value);
$('tune').oninput=()=>{started=true;render()};
for(let i=0;i<3;i++) $('s'+i).onclick=()=>select(i);
$('save').onclick=logBearing;
$('send').onclick=dispatch;
$('mode').onchange=reset;
$('new').onclick=reset;
$('guide').onclick=()=>$('help').showModal();
$('close').onclick=()=>$('help').close();

$('audio').onclick=async()=>{
  try {
    if(!audio){
      audio=new AudioContext();
      tone=audio.createOscillator();volume=audio.createGain();
      volume.gain.value=0;tone.connect(volume);volume.connect(audio.destination);tone.start();
    }
    await audio.resume();
    sound=!sound;
    $('audio').textContent=sound?'Sound on':'Sound off';
  } catch { $('audio').textContent='No audio'; $('audio').disabled=true; }
};
function paintSpectrum(){
  const bins=Radio.spectrum(signals,elapsed,hard);
  const c=scope;
  c.drawImage(c.canvas,0,95,660,117,0,99,660,117);
  c.clearRect(0,0,660,95);
  for(let i=5;i<=115;i++){
    const x=6*(i-5);
    const v=Math.min(1,bins[i]);
    c.fillStyle='hsl('+(196-37*v)+',72%,'+(10+67*v)+'%)';
    c.fillRect(x-3,95,6,4);
    c.fillStyle=v>.36?'#78ffcb':'#3d8496';
    c.fillRect(x-2,90-83*v,4,Math.max(2,83*v));
  }
  const x=6*(+$('tune').value-5);
  c.fillStyle='#ffb365';
  c.fillRect(x-1,0,2,95);c.fillRect(x-7,0,14,6);
}
function frame(now){
  const dt=Math.max(0,(now-previous)/1000);
  previous=now;
  const live=!$('help').open&&!result;
  if(live){
    elapsed+=dt;
    if(hard && started){
      seconds=Math.max(0,seconds-dt);
      $('timer').textContent=Math.ceil(seconds)+' s';
      if(seconds===0) finish(true);
    }
  }
  if(elapsed-lastFrame>=.06){
    paintSpectrum();lastFrame=elapsed;
  }
  const id=channel(), on=live&&!result&&id>=0&&Radio.pulse(id,elapsed);
  $('pulse').classList.toggle('lit',!!on);
  if(audio && volume && tone){
    tone.frequency.value=+$('tune').value*20;
    const strength=on?Radio.gain(angles[active]-Radio.bearing(Radio.stations[active],signals[id])-bias[active]):0;
    volume.gain.setTargetAtTime(sound && on ? .025+.045*strength : 0,audio.currentTime,.008);
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && volume) volume.gain.setTargetAtTime(0,audio.currentTime,.008);
});
reset();
requestAnimationFrame(frame);
