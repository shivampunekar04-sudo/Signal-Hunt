// Drive the shipped handlers with minimal DOM doubles, without a browser dependency.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function play(){
  const ui={};
  const html=fs.readFileSync('index.html','utf8');
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g)){
    ui[id]={style:{},classList:{toggle(){}},setAttribute(){},getContext:()=>({clearRect(){}}),
      showModal(){this.open=true},close(){this.open=false},selectedIndex:0};
  }
  const context=vm.createContext({
    document:{getElementById:id=>ui[id],addEventListener(){}},
    chart:()=>()=>{},performance:{now:()=>0},requestAnimationFrame(){}
  });
  const run=code=>vm.runInContext(code,context);
  for(const name of ['radio.js','game.js'])run(fs.readFileSync(name,'utf8'));
  run('paintSpectrum=()=>{}');
  const aim=(index=0)=>{
    ui.tune.value=run('signals['+index+'].bin');
    ui.tune.oninput();
    const degrees=run('Radio.bearing(Radio.stations[active],signals['+index+'])+bias[active]');
    ui.angle.oninput({target:{value:Math.round(degrees)}});
    ui.save.onclick();
  };
  const expert=()=>{ui.mode.selectedIndex=1;ui.mode.onchange()};
  return {ui,run,aim,expert};
}
test('Training rejects decoys and enables rescue at a valid intersection',()=>{
  const {ui,aim,run}=play();
  aim(1);
  assert.equal(run('logs.filter(Boolean).length'),0);
  aim();assert.ok(ui.send.disabled);
  aim();
  if(ui.send.disabled)aim();
  assert.equal(ui.send.disabled,false);
  ui.send.onclick();
  assert.ok(run('result.length')>0);
  ui.send.onclick();
  assert.equal(run('result'),'');
});
test('Expert accepts a correct three-site fix and carries over the score',()=>{
  const {ui,aim,expert,run}=play();
  expert();aim();aim();assert.ok(ui.send.disabled);aim();
  ui.send.onclick();
  assert.match(ui.note.textContent,/Beacon found/);
  const score=run('score');
  assert.ok(score>0);
  ui.send.onclick();
  assert.equal(run('score'),score);
  assert.ok(ui.send.disabled);
});
test('A steady decoy can fool all three receivers but cannot win',()=>{
  const {ui,aim,expert,run}=play();
  expert();
  run('signals[1].x=360;signals[1].y=245');
  aim(1);aim(1);aim(1);ui.send.onclick();
  assert.match(ui.note.textContent,/Wrong transmission/);
});
test('Countdown waits for input, pauses for help, and expires once',()=>{
  const {ui,expert,run}=play();
  expert();run('frame(50000)');assert.equal(run('seconds'),120);
  ui.tune.oninput();run('frame(51000)');assert.equal(run('seconds'),119);
  ui.guide.onclick();run('frame(180000)');assert.equal(run('seconds'),119);
  ui.close.onclick();run('frame(300000)');
  assert.match(ui.note.textContent,/Time expired/);
  assert.equal(ui.save.disabled,true);
});
