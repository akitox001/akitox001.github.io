(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  if (reducedMotion.matches || !finePointer.matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "glow-cursor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("role", "presentation");
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha:true, desynchronized:true });
  if (!ctx) {
    canvas.remove();
    return;
  }

  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const hexToRgb = hex => {
    const clean = String(hex || "#c58a5c").replace("#","");
    const value = parseInt(clean.length === 3 ? clean.split("").map(c=>c+c).join("") : clean,16);
    return Number.isFinite(value) ? [(value>>16)&255,(value>>8)&255,value&255] : [197,138,92];
  };
  const rgba = (hex,alpha) => {
    const c=hexToRgb(hex);
    return "rgba("+c[0]+","+c[1]+","+c[2]+","+clamp(alpha,0,1)+")";
  };

  const palettes = {
    ember:["#ff8a2a","#ffd071"],
    aurora:["#5cffc8","#a8a0ff"],
    plasma:["#f25bd0","#6be9ff"],
    nebula:["#9478ff","#ff81c7"],
    frost:["#bfe6ff","#ffffff"],
    solar:["#ffd36e","#ff7b27"],
    eclipse:["#eaecef","#77829b"],
    abyss:["#3f7bff","#53e9dd"],
    default:["#c58a5c","#f4d7ad"],
    paper:["#b8753e","#e6ad72"],
    blue:["#8fe8ee","#e4edff"],
    red:["#ffb16d","#fff0d7"],
    gold:["#a95f2f","#e2a36c"]
  };

  let width=1,height=1,ratio=1,raf=0,last=0,visible=true;
  let lastPointer=null;
  let currentPalette=palettes.default;
  const trail=[];
  const particles=[];
  const rings=[];

  const resize=()=>{
    width=Math.max(1,window.innerWidth||document.documentElement.clientWidth);
    height=Math.max(1,window.innerHeight||document.documentElement.clientHeight);
    ratio=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2200000/(width*height)));
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
  };

  const paletteAt=(x,y)=>{
    const hit=document.elementFromPoint(x,y);
    const field=hit&&hit.closest&&hit.closest("#crystalField");
    if(field) {
      const name=field.dataset.preset||"ember";
      canvas.classList.remove("is-ink");
      return palettes[name]||palettes.ember;
    }
    const grain=hit&&hit.closest&&hit.closest(".grain");
    if(grain) {
      canvas.classList.remove("is-ink");
      return palettes.blue;
    }
    const red=hit&&hit.closest&&hit.closest(".method");
    if(red) {
      canvas.classList.remove("is-ink");
      return palettes.red;
    }
    const light=hit&&hit.closest&&hit.closest(".work,.about,.contact,.grain-lab,.research,.header");
    if(light) {
      canvas.classList.add("is-ink");
      return palettes.paper;
    }
    canvas.classList.remove("is-ink");
    return palettes.default;
  };

  const wake=()=>{
    if(!raf&&visible&&!document.hidden) {
      last=0;
      raf=requestAnimationFrame(frame);
    }
  };

  const addTrailPoint=(x,y,speed)=>{
    trail.push({
      x,y,
      age:0,
      life:.72,
      width:clamp(5+speed*.035,5,17),
      color:currentPalette[0],
      secondary:currentPalette[1]
    });
    if(trail.length>30) trail.splice(0,trail.length-30);
  };

  const addParticle=(x,y,vx,vy,size,life,color)=>{
    particles.push({x,y,vx,vy,size,life,age:0,color});
    if(particles.length>96) particles.splice(0,particles.length-96);
  };

  const onMove=event=>{
    if(event.pointerType==="touch") return;
    const x=event.clientX,y=event.clientY;
    currentPalette=paletteAt(x,y);
    if(!lastPointer) {
      lastPointer={x,y};
      addTrailPoint(x,y,0);
      wake();
      return;
    }
    const dx=x-lastPointer.x,dy=y-lastPointer.y;
    const distance=Math.hypot(dx,dy);
    if(distance<1.4) return;
    const count=clamp(Math.ceil(distance/9),1,9);
    const speed=distance;
    for(let i=1;i<=count;i++) {
      const t=i/count;
      const px=lastPointer.x+dx*t;
      const py=lastPointer.y+dy*t;
      addTrailPoint(px,py,speed);
      if(i%2===0) {
        const angle=Math.atan2(dy,dx)+Math.PI+(Math.random()-.5)*1.35;
        const force=.18+Math.random()*.78;
        addParticle(px,py,Math.cos(angle)*force,Math.sin(angle)*force,.8+Math.random()*2.2,.35+Math.random()*.42,currentPalette[0]);
      }
    }
    lastPointer={x,y};
    wake();
  };

  const onDown=event=>{
    const x=event.clientX,y=event.clientY;
    currentPalette=paletteAt(x,y);
    rings.push({x,y,age:0,life:.48,color:currentPalette[1]});
    const amount=event.pointerType==="touch"?10:17;
    for(let i=0;i<amount;i++) {
      const angle=(i/amount)*Math.PI*2+(Math.random()-.5)*.25;
      const force=1.2+Math.random()*3.4;
      addParticle(x,y,Math.cos(angle)*force,Math.sin(angle)*force,1+Math.random()*2.4,.42+Math.random()*.42,i%3===0?currentPalette[1]:currentPalette[0]);
    }
    wake();
  };

  const drawTrail=()=>{
    if(trail.length<2) return;
    ctx.lineCap="round";
    ctx.lineJoin="round";
    for(let i=1;i<trail.length;i++) {
      const a=trail[i-1],b=trail[i];
      const t=clamp(1-Math.max(a.age/a.life,b.age/b.life),0,1);
      if(t<=0) continue;
      const midX=(a.x+b.x)*.5,midY=(a.y+b.y)*.5;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.quadraticCurveTo(a.x,a.y,midX,midY);
      ctx.quadraticCurveTo(b.x,b.y,b.x,b.y);
      ctx.strokeStyle=rgba(b.color,.15*t);
      ctx.lineWidth=b.width*(.7+t*.45);
      ctx.shadowColor=rgba(b.color,.72*t);
      ctx.shadowBlur=23*t;
      ctx.stroke();
      ctx.shadowBlur=6*t;
      ctx.strokeStyle=rgba(b.secondary,.4*t);
      ctx.lineWidth=Math.max(.8,b.width*.18);
      ctx.stroke();
    }
    ctx.shadowBlur=0;
  };

  const drawParticles=dt=>{
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      p.age+=dt;
      if(p.age>=p.life) {
        particles.splice(i,1);
        continue;
      }
      const fade=1-p.age/p.life;
      p.x+=p.vx*dt*60;
      p.y+=p.vy*dt*60;
      p.vx*=Math.pow(.965,dt*60);
      p.vy*=Math.pow(.965,dt*60);
      const radius=p.size*(.45+fade*.75);
      ctx.beginPath();
      ctx.arc(p.x,p.y,radius,0,Math.PI*2);
      ctx.fillStyle=rgba(p.color,.74*fade);
      ctx.shadowColor=rgba(p.color,.95*fade);
      ctx.shadowBlur=13*fade;
      ctx.fill();
    }
    ctx.shadowBlur=0;
  };

  const drawRings=dt=>{
    for(let i=rings.length-1;i>=0;i--) {
      const ring=rings[i];
      ring.age+=dt;
      const progress=clamp(ring.age/ring.life,0,1);
      if(progress>=1) {
        rings.splice(i,1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(ring.x,ring.y,7+progress*43,0,Math.PI*2);
      ctx.strokeStyle=rgba(ring.color,(1-progress)*.55);
      ctx.lineWidth=1.25*(1-progress)+.25;
      ctx.shadowColor=rgba(ring.color,.65*(1-progress));
      ctx.shadowBlur=12*(1-progress);
      ctx.stroke();
    }
    ctx.shadowBlur=0;
  };

  const drawPointerHalo=()=>{
    if(!lastPointer||!trail.length) return;
    const p=trail[trail.length-1];
    const fade=clamp(1-p.age/p.life,0,1);
    if(fade<=0) return;
    const gradient=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,34);
    gradient.addColorStop(0,rgba(p.secondary,.12*fade));
    gradient.addColorStop(.36,rgba(p.color,.08*fade));
    gradient.addColorStop(1,rgba(p.color,0));
    ctx.fillStyle=gradient;
    ctx.fillRect(p.x-36,p.y-36,72,72);
  };

  function frame(now) {
    raf=0;
    if(!visible||document.hidden) return;
    const dt=last?Math.min(.04,(now-last)/1000):1/60;
    last=now;
    ctx.clearRect(0,0,width,height);
    for(let i=trail.length-1;i>=0;i--) {
      trail[i].age+=dt;
      if(trail[i].age>=trail[i].life) trail.splice(i,1);
    }
    ctx.globalCompositeOperation="lighter";
    drawTrail();
    drawPointerHalo();
    drawParticles(dt);
    drawRings(dt);
    ctx.globalCompositeOperation="source-over";
    if(trail.length||particles.length||rings.length) wake();
    else lastPointer=null;
  }

  window.addEventListener("pointermove",onMove,{passive:true});
  window.addEventListener("pointerdown",onDown,{passive:true});
  window.addEventListener("blur",()=>{lastPointer=null;trail.length=0;particles.length=0;rings.length=0;wake();});
  document.addEventListener("visibilitychange",()=>{
    visible=!document.hidden;
    if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}
    if(visible)wake();
  });
  window.addEventListener("resize",resize,{passive:true});
  reducedMotion.addEventListener?.("change",event=>{
    if(event.matches) {
      if(raf) cancelAnimationFrame(raf);
      raf=0;
      canvas.remove();
    }
  });

  resize();
})();
