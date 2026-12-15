(() => {
  "use strict";
  const stage = document.getElementById("crystalField");
  const canvas = document.getElementById("crystalFieldCanvas");
  if (!stage || !canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    stage.classList.add("crystal-field-fallback");
    return;
  }

  const presets = {
    plasma:{color:"#F25BD0",strands:6,crackle:.85,flares:.65,glow:.9,sparks:.6,particleCount:430,motion:"rise",shape:"square",speed:1.0},
    aurora:{color:"#5CFFC8",strands:5,crackle:.6,flares:.5,glow:.8,sparks:.45,particleCount:440,motion:"rise",shape:"square",speed:.9},
    nebula:{color:"#9478FF",strands:6,crackle:1,flares:.5,glow:.9,sparks:.6,particleCount:480,motion:"rise",shape:"square",speed:1.05},
    ember:{color:"#FF8A2A",strands:5,crackle:.9,flares:.8,glow:1,sparks:.8,particleCount:390,motion:"rise",shape:"round",speed:1.15},
    frost:{color:"#BFE6FF",strands:3,crackle:.3,flares:.3,glow:.6,sparks:.2,particleCount:450,motion:"fall",shape:"round",speed:.7},
    solar:{color:"#FFD36E",strands:6,crackle:.7,flares:1,glow:1.1,sparks:.5,particleCount:430,motion:"orbit",shape:"square",speed:1},
    eclipse:{color:"#FFFFFF",strands:4,crackle:.5,flares:.4,glow:.7,sparks:.35,particleCount:410,motion:"drift",shape:"square",speed:.75},
    abyss:{color:"#3F7BFF",strands:5,crackle:.55,flares:.6,glow:.9,sparks:.4,particleCount:500,motion:"orbit",shape:"round",speed:.85}
  };
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const buttons = [...stage.querySelectorAll("[data-crystal-preset]")];
  const TAU = Math.PI * 2;
  let preset = presets.ember;
  let presetName = "ember";
  let width = 1, height = 1, dpr = 1;
  let raf = 0, alive = true, visible = true, last = 0, elapsed = 0;
  let particles = [], sparks = [];
  let pulse = 0, sparkClock = .16;
  const pointer = {x:0,y:0,targetX:0,targetY:0,vx:0,vy:0,inside:false};
  let seed = 18473;

  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rgb = hex => {
    const n = parseInt(hex.slice(1),16);
    return [(n>>16)&255,(n>>8)&255,n&255];
  };
  const rgba = (color,alpha) => {
    const [r,g,b] = rgb(color);
    return "rgba("+r+","+g+","+b+","+Math.max(0,Math.min(1,alpha))+")";
  };
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));

  const seedParticles = () => {
    seed = 18473 + presetName.length * 971;
    particles = Array.from({length:preset.particleCount},() => ({
      angle:random()*TAU,
      radius:Math.sqrt(random())*1.22,
      depth:random()*2-1,
      speed:(.045+random()*.17)*(random()>.5?1:-1),
      sway:random()*TAU,
      size:.45+random()*1.25,
      phase:random()*TAU,
      drift:.2+random()*.8
    }));
    sparks = [];
  };

  const resize = () => {
    const rect = stage.getBoundingClientRect();
    width = Math.max(1,rect.width);
    height = Math.max(1,rect.height);
    dpr = Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(2.2e6/(width*height)));
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  };

  const draw = () => {
    ctx.clearRect(0,0,width,height);
    const cx = width*.5, cy = height*.435;
    const radius = Math.min(width*.31,height*.335,150);
    const color = preset.color;
    const t = elapsed;
    const charge = pulse + (pointer.inside ? .5 : 0);
    const pointerSpeed = Math.hypot(pointer.vx,pointer.vy);
    const pointerAngle = pointer.inside ? Math.atan2(pointer.y-cy,pointer.x-cx) : -.8;
    const touchRange = pointer.inside ? Math.exp(-Math.pow((Math.hypot(pointer.x-cx,pointer.y-cy)/Math.max(radius,1)-.82)/.62,2)) : 0;
    const breath = Math.sin(t*.46)*radius*.012 + Math.sin(t*.19+1.4)*radius*.006;
    const glow = ctx.createRadialGradient(cx,cy,0,cx,cy,radius*1.85);
    glow.addColorStop(0,rgba(color,.16*preset.glow));
    glow.addColorStop(.48,rgba(color,.055*preset.glow));
    glow.addColorStop(1,rgba(color,0));
    ctx.fillStyle = glow;
    ctx.fillRect(cx-radius*1.9,cy-radius*1.9,radius*3.8,radius*3.8);

    const core = ctx.createRadialGradient(cx-radius*.18,cy-radius*.22,radius*.05,cx,cy,radius*1.05);
    core.addColorStop(0,"rgba(25,26,25,.94)");
    core.addColorStop(.62,"rgba(8,11,10,.91)");
    core.addColorStop(1,rgba(color,.08));
    ctx.beginPath();
    ctx.arc(cx,cy,radius*.985,0,TAU);
    ctx.fillStyle=core;
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.lineCap="round";
    ctx.lineJoin="round";
    for(let ring=0;ring<3;ring++){
      ctx.beginPath();
      for(let step=0;step<=180;step++){
        const a=step/180*TAU;
        const lowWave=Math.sin(a*3.1+t*.32+ring*.85)*.006;
        const highWave=Math.sin(a*6.7-t*.21-ring*.7)*.0035;
        const organic=radius*(lowWave+highWave);
        const r=radius*(1.025+ring*.065)+breath+organic;
        const x=cx+Math.cos(a)*r;
        const y=cy+Math.sin(a)*r*.965;
        if(step===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
      ctx.strokeStyle=rgba(color,.11-ring*.025);
      ctx.lineWidth=ring===0?1.2:.65;
      ctx.shadowColor=color;ctx.shadowBlur=12*preset.glow;
      ctx.stroke();
    }

    for(let strand=0;strand<preset.strands;strand++){
      ctx.beginPath();
      const phase=strand*1.21;
      for(let i=0;i<=280;i++){
        const a=(i/280)*TAU;
        const h1=Math.sin(a*(4+strand%3)+t*(.55+strand*.07)+phase);
        const h2=Math.sin(a*(9+strand%4)-t*(.82+strand*.035)+phase*1.7);
        const h3=Math.sin(a*(19+strand%5)+t*(1.05+strand*.04)-phase);
        const ripple=(h1*.43+h2*.32+h3*.25)*radius*(.016+.025*preset.crackle);
        const delta=Math.atan2(Math.sin(a-pointerAngle),Math.cos(a-pointerAngle));
        const hot=Math.exp(-(delta*delta)/.34)*touchRange;
        const drag=(pointer.vx*Math.cos(a)+pointer.vy*Math.sin(a))/Math.max(width,height,1);
        const fluid=hot*radius*(.016+.018*Math.sin(a*2.1+t*.72+phase))+drag*radius*.045;
        const breathing=breath*(.72+.18*Math.sin(a*2.3+phase));
        const flare=Math.pow(Math.max(0,Math.sin(a*(5.6+strand%2)+t*1.15+phase)),7)*radius*.048*preset.flares;
        const r=radius+ripple+flare+fluid+breathing+hot*radius*.012;
        const x=cx+Math.cos(a)*r;
        const y=cy+Math.sin(a)*r;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
      ctx.strokeStyle=rgba(color,.32+.22*(strand%3===0));
      ctx.lineWidth=1.05+(strand===0?.5:0);
      ctx.shadowColor=color;
      ctx.shadowBlur=(8+10*preset.glow+charge*16);
      ctx.stroke();
    }
    ctx.shadowBlur=0;

    for(const p of particles){
      let a=p.angle+t*p.speed*(preset.motion==="orbit"?1.75:1)+Math.sin(t*.29+p.sway)*.055;
      let travel=0;
      if(preset.motion==="rise")travel=-((t*p.drift*13+p.phase*18)%(radius*2.25));
      else if(preset.motion==="fall")travel=(t*p.drift*11+p.phase*18)%(radius*2.25);
      else if(preset.motion==="drift")travel=Math.sin(t*.42+p.phase)*radius*.09;
      else travel=Math.sin(t*.7+p.phase)*radius*.035;
      const radial=p.radius*radius+Math.sin(t*.38+p.phase)*radius*.012+Math.sin(t*.17+p.sway)*radius*.018;
      let x=cx+Math.cos(a)*radial;
      let y=cy+Math.sin(a)*radial*.92+travel;
      if(pointer.inside){
        const dx=x-pointer.x,dy=y-pointer.y,dist=Math.hypot(dx,dy);
        const influence=Math.exp(-(dist*dist)/(radius*radius*.19));
        if(dist>0.1){
          const force=influence*(3+pointerSpeed*.016);
          const swirl=influence*(3+pointerSpeed*.025);
          x+=(dx/dist)*force*.3-(dy/dist)*swirl*.34+(pointer.vx/Math.max(width,1))*influence*2.6;
          y+=(dy/dist)*force*.3+(dx/dist)*swirl*.34+(pointer.vy/Math.max(height,1))*influence*2.6;
        }
      }
      const front=.42+.58*(1+p.depth)/2;
      const shimmer=.62+.38*Math.sin(t*(1.4+p.drift*2)+p.phase);
      const alpha=clamp((.18+.48*front)*shimmer,0,.72);
      const size=p.size*(.58+.55*front);
      ctx.fillStyle=rgba(color,alpha);
      if(preset.shape==="square")ctx.fillRect(x-size*.55,y-size*.55,size*1.1,size*1.1);
      else{ctx.beginPath();ctx.arc(x,y,size*.55,0,TAU);ctx.fill();}
    }

    if(sparks.length){
      for(let i=sparks.length-1;i>=0;i--){
        const s=sparks[i];
        const fade=Math.max(0,1-s.life/s.duration);
        if(fade<=0)continue;
        ctx.beginPath();
        const steps=12;
        for(let j=0;j<=steps;j++){
          const f=j/steps;
          const a=s.angle+s.span*f;
          const bend=Math.sin(f*Math.PI)*s.curl*radius;
          const jitter=(j===0||j===steps)?0:(s.noise[j]||0)*radius*.012;
          const r=radius*(1.015+f*.035)+bend+jitter;
          const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
          if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.strokeStyle=rgba("#FFFFFF",fade*.9);
        ctx.lineWidth=1.2*fade;
        ctx.shadowColor=color;ctx.shadowBlur=15*fade;
        ctx.stroke();
      }
      ctx.shadowBlur=0;
    }

    if(pulse>.01){
      ctx.beginPath();ctx.arc(cx,cy,radius*(1.02+(1-pulse)*.38),0,TAU);
      ctx.strokeStyle=rgba(color,pulse*.55);ctx.lineWidth=1.5*pulse;ctx.shadowColor=color;ctx.shadowBlur=18*pulse;ctx.stroke();ctx.shadowBlur=0;
    }
    ctx.restore();

    const centerGlow=ctx.createRadialGradient(cx,cy,0,cx,cy,radius*.42);
    centerGlow.addColorStop(0,rgba(color,.075));
    centerGlow.addColorStop(1,rgba(color,0));
    ctx.fillStyle=centerGlow;ctx.fillRect(cx-radius*.45,cy-radius*.45,radius*.9,radius*.9);
  };

  const frame = now => {
    raf=0;
    if(!alive||!visible||document.hidden)return;
    const dt=last?Math.min(.05,(now-last)/1000):.016;
    last=now;elapsed+=dt*preset.speed;
    pulse=Math.max(0,pulse-dt*1.05);
    const follow=1-Math.exp(-dt/.105);
    const oldX=pointer.x,oldY=pointer.y;
    pointer.x+=(pointer.targetX-pointer.x)*follow;
    pointer.y+=(pointer.targetY-pointer.y)*follow;
    const velocityFollow=1-Math.exp(-dt/.17);
    pointer.vx+=((pointer.x-oldX)/Math.max(dt,.001)-pointer.vx)*velocityFollow;
    pointer.vy+=((pointer.y-oldY)/Math.max(dt,.001)-pointer.vy)*velocityFollow;
    pointer.vx*=Math.exp(-dt/.42);pointer.vy*=Math.exp(-dt/.42);
    sparks.forEach(s=>{s.life+=dt*preset.speed;});
    sparks=sparks.filter(s=>s.life<s.duration);
    sparkClock-=dt;
    if(sparkClock<=0&&preset.sparks>.01){
      const count=random()<preset.sparks*.25?2:1;
      for(let i=0;i<count&&sparks.length<5;i++)sparks.push({
        angle:random()*TAU,span:(.045+random()*.11)*(random()>.5?1:-1),
        curl:.018+random()*.06,life:0,duration:.3+random()*.26,noise:Array.from({length:13},()=>random()-.5)
      });
      sparkClock=.2+random()*(.7/preset.sparks);
    }
    draw();
    raf=requestAnimationFrame(frame);
  };
  const start=()=>{
    if(reducedMotion){draw();return;}
    if(!raf&&alive&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}
  };
  const setPreset = name => {
    if(!presets[name])return;
    presetName=name;preset=presets[name];seedParticles();
    buttons.forEach(button=>{
      const active=button.dataset.crystalPreset===name;
      button.classList.toggle("is-active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    draw();start();
  };

  buttons.forEach(button=>button.addEventListener("click",()=>setPreset(button.dataset.crystalPreset)));
  canvas.addEventListener("pointermove",event=>{
    const r=canvas.getBoundingClientRect();
    pointer.targetX=event.clientX-r.left;pointer.targetY=event.clientY-r.top;pointer.inside=true;
    if(!reducedMotion)start();else{pointer.x=pointer.targetX;pointer.y=pointer.targetY;draw();}
  });
  canvas.addEventListener("pointerleave",()=>{pointer.inside=false;pointer.targetX=width*.5;pointer.targetY=height*.435;if(reducedMotion){pointer.x=pointer.targetX;pointer.y=pointer.targetY;draw();}});
  canvas.addEventListener("pointerdown",event=>{
    if(reducedMotion)return;
    const r=canvas.getBoundingClientRect();
    pointer.targetX=event.clientX-r.left;pointer.targetY=event.clientY-r.top;pointer.inside=true;
    pulse=1;
    for(let i=0;i<4;i++)sparks.push({angle:Math.atan2(pointer.targetY-height*.435,pointer.targetX-width*.5)+(random()-.5)*.55,span:(.07+random()*.1)*(random()>.5?1:-1),curl:.04+random()*.06,life:0,duration:.32+random()*.2,noise:Array.from({length:13},()=>random()-.5)});
    start();
  });

  if(typeof ResizeObserver!=="undefined"){
    const observer=new ResizeObserver(resize);observer.observe(stage);
  }else window.addEventListener("resize",resize);
  if(typeof IntersectionObserver!=="undefined"){
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)start();else if(raf){cancelAnimationFrame(raf);raf=0;}
    },{threshold:.05});
    observer.observe(stage);
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)start();else if(raf){cancelAnimationFrame(raf);raf=0;}});
  seedParticles();resize();start();
})();