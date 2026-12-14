(function(){
 const c=document.getElementById('scan');if(!c)return;
 const ctx=c.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // timeline (ms)
 const SWEEP=1800,R0=1300,R1=2800,Z0=2900,Z1=4100,OFF=3700,END=OFF+11500;
 let W,H,dpr,map=[],route=[],dest={},pts=[],figs=[],fires=[],parts=[],start=null,last=null,done=false,G={};
 function rng(seed){let s=seed;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
 const R=rng(11);
 const cl=t=>Math.min(1,Math.max(0,t));
 const ease=t=>{t=cl(t);return 1-Math.pow(1-t,3)};
 const inout=t=>{t=cl(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
 function layout(){
  dpr=Math.min(window.devicePixelRatio||1,2);W=c.clientWidth;H=c.clientHeight;
  c.width=W*dpr;c.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  const wide=W>=820,r=rng(7);
  // building geometry (final scene)
  const bw=wide?Math.min(W*0.28,380):Math.min(W*0.46,230);
  const gy=wide?H*0.86:Math.min(330,H*0.5);
  const bh=wide?Math.min(H*0.64,bw*1.6):Math.min(175,bw*1.3);
  const bx=wide?W*0.78:W*0.64;
  const L=bx-bw/2,Rt=bx+bw/2,T=gy-bh;
  G={wide,bw,bh,gy,bx,L,Rt,T,cx:bx,cy:gy-bh*0.5};
  map=[];route=[];pts=[];figs=[];fires=[];parts=[];
  // ---- the map ----
  const cols=Math.max(5,Math.round(W/150)),rows=Math.max(4,Math.round(H/140));
  const cw=W/cols,rh=H/rows,gap=Math.min(cw,rh)*.22;
  const rx=Math.min(cols-1,Math.floor(cols*.7)),ry=wide?Math.floor(rows*.3):Math.max(0,Math.min(Math.floor(rows*.3),Math.floor(gy/rh)-1));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x0=i*cw+gap/2,y0=j*rh+gap/2,w=cw-gap,h=rh-gap,rub=(i===rx&&j===ry);
   const n=Math.round(w*h/(rub?55:85));
   for(let k=0;k<n;k++){let x,y;if(rub){x=x0+w/2+(r()-.5)*w*1.3*r();y=y0+h/2+(r()-.5)*h*1.3*r()}else{x=x0+r()*w;y=y0+r()*h}
    map.push({x,y,a:.35+r()*.55,s:r()<.1?2:1.3,rub})}
  }
  dest={x:rx*cw+cw/2,y:ry*rh+rh/2,w:cw-gap,h:rh-gap};
  const sy=ry*rh+rh+0.0; // street below the destroyed block
  const sx0=Math.max(1,rx-1)*cw;route=[[sx0,0],[sx0,sy],[rx*cw,sy],[rx*cw,dest.y],[dest.x-dest.w*0.18,dest.y]];
  G.zoom=Math.max(2.2,Math.min(6,(bh*1.05)/dest.h));
  // ---- building, rising out of the rubble ----
  const spreadW=dest.w*G.zoom*0.9,spreadH=dest.h*G.zoom*0.9;
  const add=(x,y,a,kind,d0)=>pts.push({tx:x,ty:y,sx:G.cx+(r()-.5)*spreadW*r(),sy:G.cy+(r()-.5)*spreadH*r(),a,s:r()<.08?1.9:1.25,delay:(d0||0)+(gy-y)/bh*1500+r()*500,k:kind||0});
  const line=(x1,y1,x2,y2,step,a,kind,d0)=>{const n=Math.max(2,Math.round(Math.hypot(x2-x1,y2-y1)/step));for(let i=0;i<=n;i++){const u=i/n;add(x1+(x2-x1)*u+(r()-.5)*1.2,y1+(y2-y1)*u+(r()-.5)*1.2,a*(0.6+r()*0.4),kind,d0)}};
  const rect=(x,y,w,h,step,a,kind,d0)=>{line(x,y,x+w,y,step,a,kind,d0);line(x+w,y,x+w,y+h,step,a,kind,d0);line(x+w,y+h,x,y+h,step,a,kind,d0);line(x,y+h,x,y,step,a,kind,d0)};
  line(wide?W*0.44:0,gy,W,gy,3.2,0.35);
  rect(L,T,bw,bh,2.4,0.9);
  const nf=7,nc=4,fh=bh/nf;
  for(let i=1;i<nf;i++)line(L,T+fh*i,Rt,T+fh*i,3.4,0.45);
  rect(Rt-bw*0.32,T-bh*0.07,bw*0.18,bh*0.07,2.6,0.8);
  line(L+bw*0.1,T-bh*0.03,L+bw*0.1,T,2.6,0.7);
  const ww=bw/nc*0.5,wh=fh*0.55,win=[];
  for(let f=0;f<nf;f++)for(let k=0;k<nc;k++){
   const cx=L+bw/nc*(k+0.5),cy=T+fh*(f+0.5);
   if(f===nf-1&&k===1){rect(cx-ww*0.6,T+fh*f+fh*0.25,ww*1.2,fh*0.75,2.8,0.85);continue}
   rect(cx-ww/2,cy-wh/2,ww,wh,3.6,0.6);win.push({f,k,cx,cy});
  }
  const nfill=Math.round(bw*bh/650);
  for(let i=0;i<nfill;i++)add(L+r()*bw,T+r()*bh,0.18+r()*0.25);
  [[2,0],[3,1],[4,0]].forEach(([f,k],i)=>{const w=win.find(o=>o.f===f&&o.k===k);if(w)fires.push({x:w.cx,base:w.cy+wh/2-2,top:w.cy-wh/2,w:ww,phase:i*0.7})});
  // firefighters
  const fhh=wide?Math.max(60,bh*0.16):42;
  const spots=wide?[L-bw*0.12,L-bw*0.36]:[L-fhh*0.7,L-fhh*1.75];
  spots.forEach((x,i)=>{
   const d0=2000+i*250,s=fhh,hip=gy-s*0.45,sh=gy-s*0.8,before=pts.length;
   line(x,hip,x-s*0.13,gy,2,0.95,1,d0);line(x,hip,x+s*0.13,gy,2,0.95,1,d0);
   for(let j=-2;j<=2;j++)line(x+j*s*0.035,hip,x+j*s*0.03,sh,2,0.95,1,d0);
   const hx=x+s*0.02,hy=gy-s*0.92,hr=s*0.085;
   for(let a=0;a<Math.PI*2;a+=0.35)add(hx+Math.cos(a)*hr,hy+Math.sin(a)*hr,0.95,1,d0);
   for(let a=Math.PI;a<=Math.PI*2;a+=0.2)add(hx+Math.cos(a)*hr*1.35,hy-hr*0.2+Math.sin(a)*hr*1.1,1,2,d0);
   line(hx-hr*1.6,hy-hr*0.15,hx+hr*1.6,hy-hr*0.15,1.6,1,2,d0);
   const tgt=fires[i===0?1:0]||fires[0];
   const ang=Math.atan2(tgt.base-sh,tgt.x-x),reach=s*0.5;
   const nx=x+Math.cos(ang)*reach,ny=sh+s*0.06+Math.sin(ang)*reach;
   line(x,sh+s*0.06,nx,ny,1.8,0.95,1,d0);
   const hp=[[nx,ny],[x-s*0.05,hip+s*0.05],[x-s*0.35,gy-2],[x-s*1.4,gy-1]];
   for(let q=0;q<hp.length-1;q++)line(hp[q][0],hp[q][1],hp[q+1][0],hp[q+1][1],2.2,0.85,2,d0+200);
   for(let p=before;p<pts.length;p++){pts[p].delay=d0+(pts[p].delay-d0)*0.25;pts[p].sx=pts[p].tx+(r()-.5)*s;pts[p].sy=gy+10+r()*40}
   figs.push({nx,ny,tgt});
  });
 }
 // camera: zoom from the map into the destroyed block
 function cam(t){const z=inout((t-Z0)/(Z1-Z0)),s=1+(G.zoom-1)*z;return {z,f:(x,y)=>[dest.x+(x-dest.x)*s+(G.cx-dest.x)*z,dest.y+(y-dest.y)*s+(G.cy-dest.y)*z]}}
 function fireLevel(t,f){const ph=(f&&f.phase||0)*300;if(t<2800+ph)return 0;if(t<4000+ph)return (t-2800-ph)/1200;if(t<5000)return 1;return Math.max(0,1-(t-5000-ph)/3600)}
 function spraying(t){return t>4200&&t<8600}
 function step(dt,T){const t=T-OFF;if(t<0)return;
  for(const f of fires){const lv=fireLevel(t,f);let n=lv*0.22*dt;while(n>0){if(R()<n)parts.push({ty:0,x:f.x+(R()-.5)*f.w*0.9,y:f.base-R()*4,vx:(R()-.5)*0.02,vy:-(0.035+R()*0.06),life:0,max:450+R()*500,sz:1.4+R()*2.2});n-=1}
   if(t>5000&&lv<0.98&&t<9800){let m=(1-lv)*0.045*dt*(lv>0?1:0.5);while(m>0){if(R()<m)parts.push({ty:2,x:f.x+(R()-.5)*f.w,y:f.top,vx:0.006+R()*0.01,vy:-(0.018+R()*0.02),life:0,max:1600+R()*1200,sz:2+R()*2});m-=1}}}
  if(spraying(t))for(const g of figs){let n=0.3*dt;while(n>0){if(R()<n){const tx=g.tgt.x+(R()-.5)*g.tgt.w*0.8,ty=g.tgt.base-R()*(g.tgt.base-g.tgt.top);parts.push({ty:1,u:0,du:1/(600+R()*160),x0:g.nx,y0:g.ny,x1:tx,y1:ty,arc:Math.hypot(tx-g.nx,ty-g.ny)*0.22,j:(R()-.5)*6,life:0,max:1e9,sz:1+R()*1.2})}n-=1}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life+=dt;
   if(p.ty===1){p.u+=p.du*dt;if(p.u>=1){parts[i]={ty:3,x:p.x1,y:p.y1,vx:(R()-.5)*0.08,vy:-R()*0.06,life:0,max:220+R()*200,sz:1};continue}
    const u=p.u;p.x=p.x0+(p.x1-p.x0)*u+p.j*u;p.y=p.y0+(p.y1-p.y0)*u-Math.sin(Math.PI*u)*p.arc+p.j*u*0.5;continue}
   if(p.ty===3)p.vy+=0.0003*dt;
   if(p.ty===0)p.vx+=(R()-.5)*0.004*dt;
   p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.ty===2)p.sz+=0.002*dt;
   if(p.life>p.max)parts.splice(i,1);}
 }
 function drawMap(T){
  if(T>OFF+900)return;
  const C=cam(T),fadeMap=1-cl((T-Z0)/(Z1-Z0-200)),fadeRub=1-cl((T-OFF)/800);
  const sweep=reduce?1e9:cl(T/SWEEP)*W*1.08;
  for(const p of map){if(p.x>sweep)continue;const al=p.rub?fadeRub:fadeMap;if(al<=0.01)continue;
   const near=Math.max(0,1-(sweep-p.x)/90)*(T<SWEEP?1:0);const [x,y]=C.f(p.x,p.y);const sz=p.s*(1+C.z*(p.rub?2.6:0.6))*(p.rub?1.35:1)+near*1.2;
   ctx.fillStyle=p.rub?`rgba(226,112,92,${Math.min(1,p.a+0.25)*al})`:`rgba(239,230,218,${Math.min(1,p.a+near*.5)*al})`;ctx.fillRect(x,y,sz,sz)}
  if(T<SWEEP){ctx.fillStyle='rgba(246,239,231,.85)';ctx.fillRect(sweep,0,1.5,H);const g=ctx.createLinearGradient(sweep-120,0,sweep,0);g.addColorStop(0,'rgba(239,230,218,0)');g.addColorStop(1,'rgba(239,230,218,.16)');ctx.fillStyle=g;ctx.fillRect(sweep-120,0,120,H)}
  // route to the destroyed block
  const rt=cl((T-R0)/(R1-R0));
  if(rt>0&&fadeMap>0){let Ltot=0;for(let i=1;i<route.length;i++)Ltot+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);
   const Lk=Ltot*ease(rt);ctx.save();ctx.globalAlpha=fadeMap;ctx.strokeStyle='#e8a87c';ctx.lineWidth=2.5;ctx.setLineDash([9,6]);ctx.beginPath();
   let p0=C.f(route[0][0],route[0][1]);ctx.moveTo(p0[0],p0[1]);let acc=0,tip=p0;
   for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(acc+d>=Lk){const f=(Lk-acc)/d;tip=C.f(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);ctx.lineTo(tip[0],tip[1]);break}
    tip=C.f(b[0],b[1]);ctx.lineTo(tip[0],tip[1]);acc+=d}
   ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#e8a87c';ctx.beginPath();ctx.arc(tip[0],tip[1],3.5,0,6.283);ctx.fill();
   if(T>R1){const pu=cl((T-R1)/700),[dx,dy]=C.f(dest.x,dest.y);ctx.strokeStyle=`rgba(232,168,124,${(1-pu)*0.9})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(dx,dy,8+pu*dest.w*0.6,0,6.283);ctx.stroke()}
   ctx.restore()}
 }
 function drawScene(T){const t=T-OFF;if(t<0)return;
  ctx.globalCompositeOperation='lighter';
  for(const f of fires){const lv=fireLevel(t,f);if(lv<=0)continue;const g=ctx.createRadialGradient(f.x,f.base-6,0,f.x,f.base-6,f.w*2.4);g.addColorStop(0,`rgba(208,87,74,${0.38*lv})`);g.addColorStop(1,'rgba(208,87,74,0)');ctx.fillStyle=g;ctx.fillRect(f.x-f.w*2.5,f.base-f.w*2.6,f.w*5,f.w*5)}
  ctx.globalCompositeOperation='source-over';
  for(const p of pts){const e=ease((t-p.delay)/950);if(e<=0)continue;const x=p.sx+(p.tx-p.sx)*e,y=p.sy+(p.ty-p.sy)*e;
   if(p.k===2)ctx.fillStyle=`rgba(232,168,124,${p.a*e})`;else if(p.k===1)ctx.fillStyle=`rgba(246,239,231,${p.a*e})`;
   else{const rr=Math.round(208+(239-208)*e),gg=Math.round(87+(230-87)*e),bb=Math.round(74+(218-74)*e);ctx.fillStyle=`rgba(${rr},${gg},${bb},${p.a*(0.5+0.5*e)})`}
   ctx.fillRect(x,y,p.s,p.s)}
  for(const p of parts)if(p.ty===2){const f=1-p.life/p.max;ctx.fillStyle=`rgba(190,168,164,${0.16*f})`;ctx.beginPath();ctx.arc(p.x,p.y,p.sz,0,6.283);ctx.fill()}
  ctx.globalCompositeOperation='lighter';
  for(const p of parts){if(p.ty===0){const f=1-p.life/p.max;const col=f>0.66?'255,224,170':f>0.33?'232,168,124':'208,87,74';ctx.fillStyle=`rgba(${col},${0.85*f})`;ctx.fillRect(p.x,p.y,p.sz,p.sz)}
   else if(p.ty===1||p.ty===3){ctx.fillStyle=`rgba(188,214,230,${p.ty===1?0.7:0.5*(1-p.life/p.max)})`;ctx.fillRect(p.x,p.y,p.sz+0.6,p.sz+0.6)}}
  ctx.globalCompositeOperation='source-over';
 }
 function draw(T){
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
  drawMap(T);drawScene(T);
  const g2=G.wide?ctx.createRadialGradient(W*0.12,H*0.78,0,W*0.12,H*0.78,Math.max(W,H)*0.55):ctx.createLinearGradient(0,H,0,G.gy+12);
  g2.addColorStop(0,'rgba(42,10,18,.94)');g2.addColorStop(G.wide?.6:.7,'rgba(42,10,18,.72)');g2.addColorStop(1,'rgba(42,10,18,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
 }
 function simulateTo(T){parts=[];for(let s=0;s<=T;s+=16)step(16,s)}
 function loop(ts){if(start===null){start=ts;last=ts}const T=ts-start,dt=Math.min(40,ts-last);last=ts;step(dt,T);draw(T);
  if(T<END)requestAnimationFrame(loop);else{done=true;draw(END)}}
 layout();
 const STILL=OFF+6400;
 if(reduce){simulateTo(STILL);draw(STILL);done=true}else requestAnimationFrame(loop);
 let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{layout();if(done){if(reduce){simulateTo(STILL);draw(STILL)}else draw(END)}},150)});
})();
