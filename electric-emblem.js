(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const emblems = [...document.querySelectorAll("[data-electric-emblem]")];
  if (!emblems.length) return;

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  emblems.forEach((root, index) => {
    const image = root.querySelector(".electric-emblem__source");
    const canvas = root.querySelector(".electric-emblem__canvas");
    if (!image || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha:true });
    if (!ctx) {
      root.classList.add("is-fallback");
      return;
    }

    const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
    const state = {
      width:1, height:1, ratio:1, points:[], sparks:[],
      pointer:{x:0,y:0,active:false},
      lastSpawn:0, lastTime:0, raf:0, visible:true, loaded:false
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      state.width = Math.max(1, rect.width);
      state.height = Math.max(1, rect.height);
      state.ratio = dpr();
      canvas.width = Math.round(state.width * state.ratio);
      canvas.height = Math.round(state.height * state.ratio);
      ctx.setTransform(state.ratio,0,0,state.ratio,0,0);
      if (state.loaded) traceEdges();
      drawStill();
    };

    const traceEdges = () => {
      const off = document.createElement("canvas");
      const scale = Math.min(3, 420 / Math.max(state.width,state.height));
      const w = Math.max(24,Math.round(state.width*scale));
      const h = Math.max(24,Math.round(state.height*scale));
      off.width=w; off.height=h;
      const offCtx=off.getContext("2d",{willReadFrequently:true});
      if (!offCtx) return;
      offCtx.clearRect(0,0,w,h);
      offCtx.drawImage(image,0,0,w,h);
      let data;
      try { data=offCtx.getImageData(0,0,w,h).data; }
      catch { root.classList.add("is-fallback"); return; }

      const points=[];
      const alphaAt=(x,y)=>x<0||y<0||x>=w||y>=h?0:data[(y*w+x)*4+3];
      const step=Math.max(1,Math.floor(Math.max(w,h)/180));
      for(let y=1;y<h-1;y+=step){
        for(let x=1;x<w-1;x+=step){
          if(alphaAt(x,y)<100) continue;
          const edge=alphaAt(x-1,y)<100||alphaAt(x+1,y)<100||
            alphaAt(x,y-1)<100||alphaAt(x,y+1)<100;
          if(edge) points.push({x:x/w*state.width,y:y/h*state.height});
        }
      }
      state.points=points;
      if(!points.length) root.classList.add("is-fallback");
    };

    const drawImageGlow=(time=0)=>{
      const pad=2;
      ctx.save();
      ctx.globalCompositeOperation="source-over";
      ctx.shadowColor="rgba(205,145,96,.55)";
      ctx.shadowBlur=4.5+Math.sin(time*.0012+index)*1.3;
      ctx.drawImage(image,0,0,state.width,state.height);
      ctx.shadowBlur=11;
      ctx.globalAlpha=.32;
      ctx.drawImage(image,0,0,state.width,state.height);
      ctx.restore();
    };

    const drawStill=()=>{
      if(!state.loaded) return;
      ctx.clearRect(0,0,state.width,state.height);
      drawImageGlow(0);
    };

    const spawnSpark=(time,nearPointer=false)=>{
      if(state.points.length<2) return;
      let a=null;
      if(nearPointer&&state.pointer.active){
        const radius=Math.max(state.width,state.height)*.55;
        const nearby=state.points.filter(p=>Math.hypot(p.x-state.pointer.x,p.y-state.pointer.y)<radius);
        if(nearby.length) a=nearby[Math.floor(Math.random()*nearby.length)];
      }
      if(!a) a=state.points[Math.floor(Math.random()*state.points.length)];
      let b=null, best=Infinity;
      const desired=Math.max(6,Math.min(state.width,state.height)*(.12+Math.random()*.3));
      for(let tries=0;tries<28;tries++){
        const p=state.points[Math.floor(Math.random()*state.points.length)];
        const d=Math.hypot(p.x-a.x,p.y-a.y);
        if(d>desired*.45&&d<desired*1.8){
          b=p; best=d; break;
        }
      }
      if(!b) return;
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const normal={x:-dy/len,y:dx/len};
      const outward=(Math.random()>.5?1:-1);
      const bend=(.12+Math.random()*.34)*best*outward;
      const segments=3+Math.floor(Math.random()*3);
      const pts=[{x:a.x,y:a.y}];
      for(let i=1;i<segments;i++){
        const t=i/segments;
        const jitter=(Math.random()-.5)*best*.13;
        pts.push({
          x:a.x+dx*t+normal.x*(Math.sin(t*Math.PI)*bend+jitter),
          y:a.y+dy*t+normal.y*(Math.sin(t*Math.PI)*bend+jitter)
        });
      }
      pts.push({x:b.x,y:b.y});
      state.sparks.push({pts,born:time,life:260+Math.random()*340,seed:Math.random()});
      if(state.sparks.length>5) state.sparks.shift();
    };

    const drawSpark=(spark,time)=>{
      const age=(time-spark.born)/spark.life;
      const fade=Math.sin(Math.PI*clamp(age,0,1));
      if(fade<=0) return;
      const pts=spark.pts;
      ctx.save();
      ctx.globalAlpha=fade*.86;
      ctx.lineCap="round";
      ctx.lineJoin="round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x,pts[0].y);
      for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i].x,pts[i].y);
      ctx.strokeStyle="#c58a5c";
      ctx.lineWidth=2.2;
      ctx.shadowColor="#dca979";
      ctx.shadowBlur=10;
      ctx.stroke();
      ctx.shadowBlur=3;
      ctx.strokeStyle="#fff4e7";
      ctx.lineWidth=.7;
      ctx.stroke();
      const end=pts[pts.length-1];
      ctx.beginPath();
      ctx.arc(end.x,end.y,1.15+fade*.8,0,Math.PI*2);
      ctx.fillStyle="#fff2dc";
      ctx.shadowBlur=8;
      ctx.fill();
      ctx.restore();
    };

    const frame=(time)=>{
      state.raf=0;
      if(!state.visible||!state.loaded) return;
      if(reduceMotion.matches){
        drawStill();
        return;
      }
      const delta=state.lastTime?Math.min(50,time-state.lastTime):16;
      state.lastTime=time;
      ctx.clearRect(0,0,state.width,state.height);
      drawImageGlow(time);

      state.sparks=state.sparks.filter(s=>time-s.born<s.life);
      const interval=state.pointer.active?115:245;
      if(time-state.lastSpawn>interval && Math.random()<delta/Math.max(1,interval)*1.25){
        spawnSpark(time,state.pointer.active);
        state.lastSpawn=time;
      }
      state.sparks.forEach(s=>drawSpark(s,time));
      state.raf=requestAnimationFrame(frame);
    };

    const start=()=>{
      if(state.raf||!state.visible||!state.loaded) return;
      state.lastTime=0;
      if(reduceMotion.matches) drawStill();
      else state.raf=requestAnimationFrame(frame);
    };

    const onPointer=(event)=>{
      const rect=canvas.getBoundingClientRect();
      state.pointer.x=event.clientX-rect.left;
      state.pointer.y=event.clientY-rect.top;
      state.pointer.active=true;
    };
    const onLeave=()=>{state.pointer.active=false;};

    image.addEventListener("load",()=>{
      state.loaded=true;
      root.classList.add("is-ready");
      resize();
      start();
    },{once:true});
    image.addEventListener("error",()=>root.classList.add("is-fallback"),{once:true});

    const resizeObserver=new ResizeObserver(resize);
    resizeObserver.observe(root);
    const intersectionObserver=new IntersectionObserver(([entry])=>{
      state.visible=entry.isIntersecting;
      if(state.visible) start();
      else if(state.raf){cancelAnimationFrame(state.raf);state.raf=0;}
    },{threshold:.01});
    intersectionObserver.observe(root);

    if(!reduceMotion.matches){
      canvas.addEventListener("pointermove",onPointer,{passive:true});
      canvas.addEventListener("pointerleave",onLeave,{passive:true});
      canvas.addEventListener("pointercancel",onLeave,{passive:true});
    }
    if(image.complete&&image.naturalWidth){
      state.loaded=true;root.classList.add("is-ready");resize();start();
    }
    window.addEventListener("pagehide",()=>{
      if(state.raf) cancelAnimationFrame(state.raf);
      resizeObserver.disconnect();intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove",onPointer);
      canvas.removeEventListener("pointerleave",onLeave);
      canvas.removeEventListener("pointercancel",onLeave);
    },{once:true});
  });
})();
