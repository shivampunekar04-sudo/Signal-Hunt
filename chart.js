// Procedural nautical chart. Geography is decorative, with a uniform 20 m scale.
function chart(canvas) {
  const ctx=canvas.getContext('2d'), W=760, H=460;
  ctx.scale(2,2);
  const base=document.createElement('canvas');
  base.width=1520; base.height=920;
  const g=base.getContext('2d');
  g.scale(2,2);
  const islands=[
    [64,382,189,143], [23,210,94,85], [88,290,102,70], [182,427,149,109],
    [437,12,158,122], [515,72,104,88], [580,17,188,77], [719,44,65,85],
    [690,407,167,125], [748,305,105,102], [589,344,53,46],
    [330,286,44,28],[373,310,25,19],[222,109,47,36],[293,84,16,15],
    [104,34,40,26],[506,216,25,14],[402,419,32,25]
  ];
  const field=new Float32Array(W*H);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    let h=-10;
    for(const [cx,cy,w,d] of islands)
      h=Math.max(h,1-((x-cx)/w)**2-((y-cy)/d)**2);
    field[y*W+x]=h+.108*Math.sin(.089*x+.041*y)+.099*Math.cos(.12*y-.036*x)
      +.078*Math.sin(.23*x)*Math.sin(.21*y)+.045*Math.cos(.45*y+.32*x)
      +.024*Math.sin(1.3*x-.7*y);
  }
  const colors=['#0a1e2c','#0d2938','#103542','#184450','#23464a','#2a504f','#305850','#355e54'];
  const levels=[-1.3,-.66,-.32,0,.3,.59,.82];
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i=y*W+x,h=field[i], k=levels.filter(v=>h>=v).length;
    const coast=h>=0 && ((x && field[i-1]<0)||(y && field[i-W]<0)||field[i+1]<0||field[i+W]<0);
    g.fillStyle=coast?'#78a499':colors[k];g.fillRect(x,y,1,1);
  }
  function line(c,x,y,u,v,color,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function label(c,txt,x,y,color,size=13){
    c.font='bold '+size+'px monospace';c.fillStyle=color;c.textAlign='center';c.fillText(txt,x,y);
  }
  for(let x=30;x<W;x+=50) line(g,x,0,x,H,'#93dfdb1c');
  for(let y=30;y<H;y+=50) line(g,0,y,W,y,'#93dfdb1c');
  for(const [txt,x,y] of [['CAPE WEST',104,409],['BASIL HEAD',433,43],['EAST RIDGE',633,423],['N O R T H   S O U N D',349,208],['GULL IS.',332,333]])
    label(g,txt,x,y,'#b8d9d895',14);
  const white='#c5dfdf',amber='#ffb365',mint='#75f1c4';
  label(g,'N',717,33,white,17);
  g.fillStyle=white;g.beginPath();g.moveTo(717,40);g.lineTo(709,65);g.lineTo(717,60);g.lineTo(725,65);g.fill();
  line(g,21,438,121,438,white,3);label(g,'2 km',71,430,white);
  return function draw({active,angles,logs,fix,result,target,radius}){
    ctx.drawImage(base,0,0,W,H);
    const site=Radio.stations[active];
    const circle=(x,y,r,col,w=1)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
    };
    function ray(p,angle,color,dashed){
      const a=angle*Math.PI/180;
      ctx.setLineDash(dashed?[9,6]:[]);
      line(ctx,p.x,p.y,p.x+930*Math.sin(a),p.y-930*Math.cos(a),color,2);
      ctx.setLineDash([]);
    }
    if(!result){
      for(let i=1;i<=3;i++)circle(site.x,site.y,70*i,'#ffb36546');
      const a=(angles[active]-90)*Math.PI/180;
      ctx.beginPath();ctx.moveTo(site.x,site.y);ctx.arc(site.x,site.y,870,a-.106,a+.106);ctx.closePath();
      ctx.fillStyle='#ffb3651e';ctx.fill();
      ray(site,angles[active],amber,true);
    }
    for(const log of logs)if(log)ray(log.site,log.heading,mint,false);
    Radio.stations.forEach((p,i)=>{
      const col=i===active?amber:logs[i]?mint:white;
      ctx.fillStyle='#091a27';ctx.beginPath();ctx.arc(p.x,p.y,16,0,Math.PI*2);ctx.fill();
      circle(p.x,p.y,16,col,2);circle(p.x,p.y,22,col+'86');
      label(ctx,'ABC'[i],p.x,p.y+6,col,18);
    });
    if(fix){
      circle(fix.x,fix.y,radius,'#ecfaf872',1.5);
      label(ctx,'◇',fix.x,fix.y+9,white,30);
    }
    if(result){
      if(fix)line(ctx,fix.x,fix.y,target.x,target.y,amber,2);
      circle(target.x,target.y,9,amber,4);
      label(ctx,'BEACON',target.x,target.y-17,amber,16);
    }
  };
}
