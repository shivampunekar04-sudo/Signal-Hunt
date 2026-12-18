const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('./radio.js');
let seed=31957;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
test('FFT recovers two sinusoids, amplitudes and DC',()=>{
  const x=Array.from({length:256},(_,j)=>.2+Math.cos(2*Math.PI*71*j/256)+.7*Math.sin(2*Math.PI*12*j/256));
  R.fft(x).forEach((a,i)=>assert.ok(Math.abs(a-({0:.2,71:1,12:.7}[i]||0))<1e-10));
  assert.throws(()=>R.fft([1,2,3]),RangeError);
});
test('FFT agrees with direct DFT for random real data',()=>{
  const x=Array.from({length:128},random);
  R.fft(x).forEach((a,i)=>{
    let re=0,im=0;
    x.forEach((s,j)=>{
      re+=s*Math.cos(2*Math.PI*i*j/x.length);
      im-=s*Math.sin(2*Math.PI*i*j/x.length);
    });
    assert.ok(Math.abs(a-Math.hypot(re,im)*(i?2:1)/x.length)<1e-10);
  });
});
test('Only the rescue signal keys short, short, long',()=>{
  for(let i=0;i<4;i++){
    const pattern=Array.from({length:10},(_,j)=>R.pulse(i,(j+.5)*.23)).join('');
    assert.equal(pattern==='1010111000',i===0);
  }
});
test('Spectrum separates the keyed signal from noise and other carriers',()=>{
  for(let i=0;i<200;i++){
    const s=R.mission(true,random),bin=s[0].bin;
    assert.ok(R.spectrum(s,.1,true,random)[bin]>.5);
    assert.ok(R.spectrum(s,.3,true,random)[bin]<.4);
  }
});
test('Compass follows north, east, south, west and wraps',()=>{
  const o={x:0,y:0};
  [[0,-1],[1,0],[0,1],[-1,0]].forEach(([x,y],i)=>assert.equal(R.bearing(o,{x,y}),90*i));
  assert.ok(Math.abs(R.gain(359)-R.gain(-1))<1e-10);
});
test('Parallel and backward bearings do not yield a dispatch',()=>{
  const a={site:{x:0,y:0},heading:90}, b={site:{x:10,y:10},heading:90};
  assert.equal(R.fix([a]),null);
  assert.equal(R.fix([a,b]),null);
  assert.equal(R.fix([a,{...b,heading:180}]),null);
  assert.ok(R.dist(R.fix([a,{...b,heading:0}]),{x:10,y:0})<1e-6);
});
test('Recover 10,000 expert missions from nearest integer headings including site bias',()=>{
  let worst=0;
  for(let i=0;i<10000;i++){
    const {signals:s,bias:offsets}=R.round(true,random);
    s.forEach((a,j)=>s.slice(j+1).forEach(b=>assert.ok(Math.abs(a.bin-b.bin)>=10)));
    const logs=R.stations.map((site,index)=>{
      const bias=offsets[index];
      const heading=Math.round(R.bearing(site,s[0])+bias);
      const level=h=>R.meter(site,s[0],h,bias);
      assert.ok(level(heading)>=level(heading+1)&&level(heading)>=level(heading-1));
      return {site,heading};
    });
    const fix=R.fix(logs);
    assert.ok(fix);
    worst=Math.max(worst,R.dist(fix,s[0])*20);
  }
  console.log('Largest simulated miss in metres',worst);
  assert.ok(worst<320);
});
