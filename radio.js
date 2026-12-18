// Simulation coordinates are in map units (20 m per unit). North is up.
const Radio = (() => {
  const rad = Math.PI / 180, size = 256;
  const stations = [{x:100,y:325}, {x:495,y:93}, {x:651,y:353}];
  const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const bearing = (a,b) => (Math.atan2(b.x-a.x,a.y-b.y)/rad+360)%360;
  const gain = delta => .013 + .987*((1+Math.cos(delta*rad))/2)**14;
  const keys = ['1010111000', '1111111111', '1111000000', '1010101010'];
  const pulse = (id,t) => +keys[id][Math.floor(t/0.23)%10];

  function mission(hard, rng=Math.random) {
    const signals = [];
    // Separate carriers and positions so that each transmission is recoverable.
    for(let attempts=0; signals.length < (hard?4:2); attempts++){
      if(attempts>1000) throw new Error('Could not assign carriers');
      const s={x:190+rng()*360,y:150+rng()*155,bin:12+Math.floor(rng()*97)};
      if(signals.every(other=>Math.abs(other.bin-s.bin)>=10 && dist(other,s)>64))
        signals.push(s);
    }
    return signals;
  }

  // Radix-2 decimation-in-time FFT. Compute linear amplitudes for the positive bins.
  function fft(samples) {
    const n=samples.length, x=Float64Array.from(samples), y=new Float64Array(n);
    if(n<2 || (n & (n-1))) throw RangeError('Power-of-two frame required');
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;
      while(j&bit){j^=bit;bit>>=1}
      j^=bit;
      if(i<j) [x[i],x[j]]=[x[j],x[i]];
    }
    for(let span=2;span<=n;span*=2){
      for(let k=0;k<span/2;k++){
        const a=-2*Math.PI*k/span, c=Math.cos(a), s=Math.sin(a);
        for(let i=k;i<n;i+=span){
          const j=i+span/2, re=c*x[j]-s*y[j], im=c*y[j]+s*x[j];
          x[j]=x[i]-re; y[j]=y[i]-im; x[i]+=re; y[i]+=im;
        }
      }
    }
    return x.slice(0,n/2).map((v,i)=>Math.hypot(v,y[i])*(i?2:1)/n);
  }

  function spectrum(signals,time,hard,rng=Math.random){
    const samples=Float64Array.from({length:size},()=> (rng()-.5)*(hard?1.4:.62));
    signals.forEach((s,i)=>{
      const level=(i===1?.76:.94)*(pulse(i,time)?1:.09);
      for(let j=0;j<size;j++) samples[j]+=level*Math.sin(2*Math.PI*j*s.bin/size);
    });
    return fft(samples);
  }

  // Smoothed peak level, independent of key-up gaps. One fixed bias per site.
  function meter(site,source,heading,bias=0){
    const delta=heading-bearing(site,source)-bias;
    return -46 - 20*Math.log10(dist(site,source)/100) + 20*Math.log10(gain(delta));
  }

  // Fit the point minimizing sum of squared perpendicular distances to bearing lines.
  function fix(lines){
    if(lines.length<2) return null;
    let xx=0,xy=0,yy=0,bx=0,by=0;
    for(const {site,heading} of lines){
      const u=Math.cos(heading*rad),v=Math.sin(heading*rad),d=site.x*u+site.y*v;
      xx+=u*u; xy+=u*v; yy+=v*v; bx+=u*d; by+=v*d;
    }
    const det=xx*yy-xy*xy;
    if(det<.01) return null;
    const point={x:(yy*bx-xy*by)/det,y:(xx*by-xy*bx)/det};
    for(const {site,heading} of lines)
      if((point.x-site.x)*Math.sin(heading*rad)-(point.y-site.y)*Math.cos(heading*rad)<0)
        return null;
    return point;
  }
  // Reject geometries where perfectly tuned integer headings cannot rescue.
  function round(hard, rng=Math.random){
    for(let n=0;n<100;n++){
      const signals=mission(hard,rng);
      const bias=stations.map(()=>hard?rng()*1.4-.7:0);
      const logs=stations.map((site,i)=>({
        site, heading:Math.round(bearing(site,signals[0])+bias[i])
      }));
      const best=fix(logs);
      if(best && dist(best,signals[0])<12) return {signals,bias};
    }
    throw Error('No stable bearing geometry');
  }
  return {round,stations,dist,bearing,gain,pulse,mission,fft,spectrum,meter,fix};
})();
if(typeof module!=='undefined') module.exports=Radio;
