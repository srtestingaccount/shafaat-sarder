(function(){
 const c=document.getElementById('scan');if(!c)return;
 const ctx=c.getContext('2d');const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let W,H,dpr,pts=[],route=[],start=null;
 function rand(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
 function build(){
  dpr=Math.min(window.devicePixelRatio||1,2);W=c.clientWidth;H=c.clientHeight;c.width=W*dpr;c.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  const r=rand(42);pts=[];const cols=Math.max(5,Math.round(W/150)),rows=Math.max(4,Math.round(H/140));
  const cw=W/cols,rh=H/rows,gap=Math.min(cw,rh)*.22;
  const rx=Math.floor(cols*.7),ry=Math.floor(rows*.3);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const rubble=(i===rx&&j===ry);const x0=i*cw+gap/2,y0=j*rh+gap/2,w=cw-gap,h=rh-gap,n=Math.round(w*h/(rubble?55:85));
   for(let k=0;k<n;k++){let x,y;
    if(rubble){x=x0+w/2+(r()-.5)*w*1.3*r();y=y0+h/2+(r()-.5)*h*1.3*r();}else{x=x0+r()*w;y=y0+r()*h;}
    pts.push({x,y,a:.35+r()*.55,s:r()<.1?2:1.3,rub:rubble});}
  }
  // route along streets avoiding rubble block
  const sx=(i)=>i*cw,sy=(j)=>j*rh;
  route=[[0,sy(1)],[sx(rx-1),sy(1)],[sx(rx-1),sy(ry+2)],[sx(rx+2),sy(ry+2)],[sx(rx+2),sy(rows-1)],[W,sy(rows-1)]];
 }
 function len(p){let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L}
 function draw(t){
  const sweep=reduce?1:Math.min(1,t/2600), rt=reduce?1:Math.max(0,Math.min(1,(t-2300)/1600));
  const sxp=sweep*W*1.08;
  ctx.clearRect(0,0,W,H);
  for(const p of pts){if(p.x>sxp)continue;
   const near=Math.max(0,1-(sxp-p.x)/90);
   ctx.fillStyle=p.rub?`rgba(242,169,59,${p.a*.9})`:`rgba(159,196,232,${Math.min(1,p.a+near*.5)})`;
   ctx.fillRect(p.x,p.y,p.s+near*1.2,p.s+near*1.2);}
  if(sweep<1){const g=ctx.createLinearGradient(sxp-120,0,sxp,0);g.addColorStop(0,'rgba(159,196,232,0)');g.addColorStop(1,'rgba(159,196,232,.22)');ctx.fillStyle=g;ctx.fillRect(sxp-120,0,120,H);ctx.fillStyle='rgba(220,236,250,.9)';ctx.fillRect(sxp,0,1.5,H);}
  if(rt>0){const L=len(route)*rt;ctx.save();ctx.strokeStyle='#f2a93b';ctx.lineWidth=2.5;ctx.setLineDash([9,6]);ctx.beginPath();ctx.moveTo(route[0][0],route[0][1]);let acc=0;
   for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(acc+d>=L){const f=(L-acc)/d;ctx.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);break}ctx.lineTo(b[0],b[1]);acc+=d}
   ctx.stroke();ctx.restore();}
  // soft shade bottom-left for legibility
  const g2=ctx.createRadialGradient(W*.12,H*.78,0,W*.12,H*.78,Math.max(W,H)*.62);g2.addColorStop(0,'rgba(15,30,46,.94)');g2.addColorStop(.55,'rgba(15,30,46,.75)');g2.addColorStop(1,'rgba(15,30,46,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
 }
 function loop(ts){if(start===null)start=ts;const t=ts-start;draw(t);if(!reduce&&t<4200)requestAnimationFrame(loop)}
 build();requestAnimationFrame(loop);
 let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{build();draw(1e6)},150)});
})();
