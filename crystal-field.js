(() => {
  "use strict";
  const stage=document.getElementById("crystalField");
  const canvas=document.getElementById("crystalFieldCanvas");
  if(!stage||!canvas)return;
  const ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx){stage.classList.add("crystal-field-fallback");return;}
  const themes={
    ember:{a:"#FF8A2A",b:"#FFD071",glow:"#FF9E43",count:330,speed:1.08,mode:"rise",shape:"streak",force:1.2,label:"RISING HEAT / FLICKERING UPDRAFT"},
    aurora:{a:"#5CFFC8",b:"#A8A0FF",glow:"#6CFFE0",count:230,speed:.58,mode:"curtain",shape:"soft",force:.72,label:"SOFT CURRENTS / FLOWING LIGHT"},
    plasma:{a:"#F25BD0",b:"#6BE9FF",glow:"#FF5BCF",count:290,speed:1.42,mode:"surge",shape:"square",force:1.8,label:"HIGH VOLTAGE / ELECTRIC BREAKS"},
    nebula:{a:"#9478FF",b:"#FF81C7",glow:"#B18EFF",count:370,speed:.43,mode:"spiral",shape:"dust",force:1.05,label:"DEEP SPACE / SPIRAL DRIFT"},
    frost:{a:"#BFE6FF",b:"#FFFFFF",glow:"#9ADFFF",count:205,speed:.46,mode:"fall",shape:"crystal",force:1.35,label:"CRYSTAL FORM / SLOW FALL"},
    solar:{a:"#FFD36E",b:"#FF7B27",glow:"#FFCF63",count:240,speed:.78,mode:"corona",shape:"flare",force:1.95,label:"CORONA / RADIAL EXPANSION"},
    eclipse:{a:"#EAECEF",b:"#77829B",glow:"#F7F8FF",count:155,speed:.3,mode:"infall",shape:"pin",force:1.5,label:"GRAVITY / INWARD ORBIT"},
    abyss:{a:"#3F7BFF",b:"#53E9DD",glow:"#55B6FF",count:265,speed:.68,mode:"current",shape:"bubble",force:1.3,label:"DEEP CURRENT / LATERAL FLOW"}
  };
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
  const buttons=[...stage.querySelectorAll("[data-crystal-preset]")];
  const modeLabel=document.getElementById("crystalFieldMode");
  const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const wrap=(v,n)=>((v%n)+n)%n;
  let name="ember",theme=themes[name],w=1,h=1,dpr=1,time=0,last=0,raf=0,visible=true;
  let particles=[],pulses=[],sparks=[],seed=18273;
  const pointer={x:0,y:0,tx:0,ty:0,vx:0,vy:0,inside:false};
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const rgb=hex=>{const n=parseInt(hex.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];};
  const rgba=(hex,a)=>{const c=rgb(hex);return"rgba("+c.join(",")+","+clamp(a,0,1)+")";};

  function seedField(){
    seed=18273+name.length*791;
    particles=Array.from({length:theme.count},()=>({
      angle:rand()*TAU,r:Math.sqrt(rand())*1.16,depth:rand(),
      speed:.04+rand()*.2,phase:rand()*TAU,drift:.25+rand()*.85,
      x:rand(),y:rand(),size:.55+rand()*1.5,spin:rand()>.5?1:-1
    }));
    pulses=[];sparks=[];
  }
  function setTheme(next){
    if(!themes[next])return;
    name=next;theme=themes[name];stage.dataset.preset=name;
    stage.style.setProperty("--field-accent",theme.a);
    stage.style.setProperty("--field-secondary",theme.b);
    stage.style.setProperty("--field-glow",theme.glow);
    if(modeLabel)modeLabel.textContent=name.toUpperCase()+" / "+theme.label;
    buttons.forEach(b=>{
      const active=b.dataset.crystalPreset===name;
      b.classList.toggle("is-active",active);
      b.setAttribute("aria-pressed",String(active));
      b.setAttribute("aria-label",b.dataset.crystalPreset.toUpperCase()+" — "+themes[b.dataset.crystalPreset].label.toLowerCase());
    });
    seedField();draw(performance.now());start();
  }

  function resize(){
    const r=stage.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);
    dpr=Math.min(devicePixelRatio||1,1.6,Math.sqrt(2200000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);draw(performance.now());
  }
  function glow(cx,cy,r){
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,rgba(theme.a,name==="eclipse"?.07:.15));
    g.addColorStop(.5,rgba(theme.b,.045));g.addColorStop(1,rgba(theme.a,0));
    ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);
  }
  function geometry(cx,cy,r,t){
    ctx.save();ctx.globalCompositeOperation="screen";ctx.lineCap="round";ctx.lineJoin="round";
    if(name==="aurora"){
      for(let band=0;band<6;band++){
        ctx.beginPath();const base=cy-r*.55+band*r*.22;
        for(let x=-20;x<=w+20;x+=5){
          const y=base+Math.sin(x*.008+t*.31+band*1.4)*r*.17+Math.sin(x*.017-t*.19+band)*r*.06;
          if(x===-20)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        const g=ctx.createLinearGradient(0,cy-r,0,cy+r);
        g.addColorStop(0,rgba(theme.b,0));g.addColorStop(.5,rgba(band%2?theme.a:theme.b,.14));g.addColorStop(1,rgba(theme.a,0));
        ctx.strokeStyle=g;ctx.lineWidth=r*(.075+band*.008);ctx.shadowColor=theme.glow;ctx.shadowBlur=23;ctx.stroke();
      }
    }else if(name==="plasma"){
      for(let bolt=0;bolt<8;bolt++){
        const a=bolt/8*TAU+t*.11*(bolt%2?1:-1);ctx.beginPath();
        for(let i=0;i<=13;i++){
          const f=i/13,jit=i===0||i===13?0:Math.sin(t*7+bolt*9+i*13)*r*.043;
          const rr=r*.72+(r*(1.2+.14*Math.sin(t*2.8+bolt))-r*.72)*f;
          const x=cx+Math.cos(a)*rr+Math.cos(a+Math.PI/2)*jit;
          const y=cy+Math.sin(a)*rr+Math.sin(a+Math.PI/2)*jit;
          if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.strokeStyle=rgba(bolt%2?theme.b:theme.a,.28);ctx.lineWidth=bolt%3===0?1.8:.85;ctx.shadowColor=theme.glow;ctx.shadowBlur=18;ctx.stroke();
      }
    }else if(name==="nebula"){
      for(let arm=0;arm<4;arm++){
        ctx.beginPath();
        for(let i=0;i<=220;i++){
          const f=i/220,a=f*TAU*1.65+t*.045*(arm%2?1:-1)+arm*TAU/4;
          const rr=r*(.12+f*1.18)+Math.sin(f*16+t*.22+arm)*r*.025;
          const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.78;
          if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.strokeStyle=rgba(arm%2?theme.b:theme.a,.22);ctx.lineWidth=arm===0?2:1;ctx.shadowColor=theme.glow;ctx.shadowBlur=17;ctx.stroke();
      }
    }else if(name==="ember"){
      for(let flame=0;flame<11;flame++){
        const baseX=cx+(flame-5)*r*.18;ctx.beginPath();
        for(let i=0;i<=24;i++){
          const f=i/24,y=cy+r*1.1-f*r*2.15;
          const x=baseX+Math.sin(t*1.8+flame*1.7+f*5)*r*(.025+.105*f)+Math.sin(f*TAU+flame+t*1.25)*r*.025;
          if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        const g=ctx.createLinearGradient(baseX,cy+r,baseX,cy-r);
        g.addColorStop(0,rgba(theme.b,0));g.addColorStop(.4,rgba(theme.a,.14));g.addColorStop(1,rgba(theme.b,0));
        ctx.strokeStyle=g;ctx.lineWidth=r*.035;ctx.shadowColor=theme.glow;ctx.shadowBlur=18;ctx.stroke();
      }
    }else if(name==="frost"){
      ctx.strokeStyle=rgba(theme.b,.24);ctx.lineWidth=.9;ctx.shadowColor=theme.glow;ctx.shadowBlur=9;
      for(let layer=0;layer<3;layer++){
        const rr=r*(.68+layer*.22);ctx.beginPath();
        for(let i=0;i<=6;i++){const a=i/6*TAU+t*.006*(layer%2?1:-1),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.stroke();
      }
      for(let ray=0;ray<12;ray++){
        const a=ray/12*TAU-t*.008;
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55);ctx.lineTo(cx+Math.cos(a)*r*1.2,cy+Math.sin(a)*r*1.2);ctx.stroke();
      }
    }else if(name==="solar"){
      for(let i=0;i<112;i++){
        const a=i/112*TAU+t*.018,p=.22+.78*Math.pow(Math.max(0,Math.sin(i*12.91+t*.66)),4);
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*1.01,cy+Math.sin(a)*r*1.01);
        ctx.lineTo(cx+Math.cos(a)*r*(1.08+p*.28),cy+Math.sin(a)*r*(1.08+p*.28));
        ctx.strokeStyle=rgba(i%3===0?theme.b:theme.a,.07+p*.13);ctx.lineWidth=i%7===0?1.8:.7;ctx.shadowColor=theme.glow;ctx.shadowBlur=13;ctx.stroke();
      }
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(cx,cy,r*(1.12+i*.12)+Math.sin(t*.9+i)*4,0,TAU);ctx.strokeStyle=rgba(theme.b,.12-i*.025);ctx.lineWidth=i===0?1.3:.7;ctx.stroke();}
    }else if(name==="eclipse"){
      ctx.beginPath();ctx.arc(cx,cy,r*.92,0,TAU);ctx.fillStyle="rgba(1,3,8,.97)";ctx.fill();
      const g=ctx.createRadialGradient(cx,cy,r*.86,cx,cy,r*1.15);
      g.addColorStop(0,rgba(theme.a,.33));g.addColorStop(.38,rgba(theme.b,.13));g.addColorStop(1,rgba(theme.a,0));
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*1.16,0,TAU);ctx.fill();
      for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(cx,cy,r*(1.27+i*.1),r*(.34+i*.07),t*.025*(i%2?1:-1),.15,Math.PI*1.9);ctx.strokeStyle=rgba(i===1?theme.b:theme.a,.2-i*.04);ctx.lineWidth=i===0?1.2:.7;ctx.stroke();}
    }else if(name==="abyss"){
      for(let band=0;band<8;band++){
        ctx.beginPath();const y0=cy-r*.78+band*r*.22;
        for(let x=-20;x<=w+20;x+=5){const y=y0+Math.sin(x*.012+t*.48+band*.8)*r*.07+Math.sin(x*.026-t*.23+band*1.3)*r*.025;if(x===-20)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.strokeStyle=rgba(band%2?theme.b:theme.a,.06+band*.006);ctx.lineWidth=band===3?2.2:.9;ctx.shadowColor=theme.glow;ctx.shadowBlur=11;ctx.stroke();
      }
    }
    ctx.restore();
  }
  function forceAt(x,y,cx,cy,r){
    if(!pointer.inside)return{x:0,y:0,p:0};
    const dx=x-pointer.x,dy=y-pointer.y,d=Math.hypot(dx,dy)||.001,p=Math.exp(-d*d/(r*r*.2));
    const nx=dx/d,ny=dy/d,tx=-ny,ty=nx,k=theme.force*p*(1+Math.min(1.4,Math.hypot(pointer.vx,pointer.vy)/850));
    let fx=0,fy=0;
    if(name==="plasma"){fx=nx*k*10+tx*k*16;fy=ny*k*10+ty*k*16;}
    else if(name==="aurora"){fx=tx*k*12;fy=ty*k*8-k*2;}
    else if(name==="nebula"){fx=-nx*k*10+tx*k*6;fy=-ny*k*10+ty*k*6;}
    else if(name==="ember"){fx=nx*k*5+tx*k*3;fy=-k*15+ny*k*2;}
    else if(name==="frost"){fx=nx*k*18;fy=ny*k*18;}
    else if(name==="solar"){fx=nx*k*23;fy=ny*k*23;}
    else if(name==="eclipse"){fx=-nx*k*19+tx*k*5;fy=-ny*k*19+ty*k*5;}
    else if(name==="abyss"){fx=tx*k*12+Math.sin(time+d*.018)*k*5;fy=ty*k*12+Math.cos(time+d*.018)*k*5;}
    return{x:fx,y:fy,p:p};
  }
  function position(p,cx,cy,r,t){
    let a=p.angle+t*p.speed*p.spin*theme.speed,rr=p.r*r,x,y;
    if(name==="aurora"){x=wrap(p.x*w+t*p.drift*11,w);y=cy+Math.sin(x*.009+t*.32+p.phase)*r*.48+(p.y-.5)*r*.8;}
    else if(name==="ember"){x=cx+(p.x-.5)*r*2.3+Math.sin(t*1.8+p.phase)*r*.045;y=h-wrap(p.y*h+t*p.drift*27,h+35);}
    else if(name==="frost"){x=wrap(p.x*w+Math.sin(t*.2+p.phase)*22,w);y=wrap(p.y*(h+30)+t*p.drift*13,h+30)-15;}
    else if(name==="abyss"){x=wrap(p.x*w+t*p.drift*18,w);y=cy+Math.sin(x*.011+t*.42+p.phase)*r*.38+(p.y-.5)*r*.48;}
    else if(name==="solar"){rr=wrap(p.r+t*p.speed*.08,1.22)*r;a+=t*.17*p.spin;x=cx+Math.cos(a)*rr;y=cy+Math.sin(a)*rr;}
    else if(name==="eclipse"){a-=t*.09*p.spin;rr=r*(.22+p.r*.8)*(1-.12*Math.sin(t*.16+p.phase));x=cx+Math.cos(a)*rr;y=cy+Math.sin(a)*rr*.72;}
    else if(name==="nebula"){a+=t*.07*p.spin;rr=r*(.12+p.r*.92)*(1+.08*Math.sin(t*.22+p.phase));x=cx+Math.cos(a)*rr;y=cy+Math.sin(a)*rr*.8;}
    else{a+=Math.sin(t*2.2+p.phase)*.08;rr*=1+.035*Math.sin(t*4.1+p.phase);x=cx+Math.cos(a)*rr;y=cy+Math.sin(a)*rr;}
    return{x:x,y:y};
  }
  function drawParticle(p,x,y,size,alpha,t){
    const tone=p.depth>.48?theme.b:theme.a;ctx.fillStyle=rgba(tone,alpha);
    if(name==="frost"||name==="solar"){
      ctx.save();ctx.translate(x,y);ctx.rotate(p.phase+(name==="solar"?t*.12:t*.035));ctx.beginPath();
      ctx.moveTo(0,-size*(name==="solar"?2:1.5));ctx.lineTo(size*.7,0);ctx.lineTo(0,size*(name==="solar"?2:1.5));ctx.lineTo(-size*.7,0);ctx.closePath();ctx.fill();ctx.restore();
    }else if(name==="ember"){ctx.save();ctx.translate(x,y);ctx.rotate(-Math.PI/2+Math.sin(t*2+p.phase)*.12);ctx.fillRect(-size*.28,-size*1.9,size*.56,size*3.8);ctx.restore();}
    else if(name==="plasma")ctx.fillRect(x-size*.65,y-size*.65,size*1.3,size*1.3);
    else if(name==="abyss"){ctx.beginPath();ctx.arc(x,y,size*.72,0,TAU);ctx.strokeStyle=rgba(tone,alpha);ctx.lineWidth=.8;ctx.stroke();ctx.beginPath();ctx.arc(x-size*.18,y-size*.2,size*.15,0,TAU);ctx.fillStyle="#fff";ctx.fill();}
    else if(name==="eclipse"){ctx.beginPath();ctx.arc(x,y,Math.max(.35,size*.35),0,TAU);ctx.fill();}
    else if(name==="aurora"){ctx.beginPath();ctx.ellipse(x,y,size*1.5,size*.6,p.phase,0,TAU);ctx.fill();}
    else{ctx.beginPath();ctx.arc(x,y,size*.6,0,TAU);ctx.fill();}
  }
  function drawParticles(cx,cy,r,t){
    for(const p of particles){
      const pos=position(p,cx,cy,r,t),f=forceAt(pos.x,pos.y,cx,cy,r);
      let shimmer=.6+.4*Math.sin(t*(1.3+p.drift)+p.phase);
      if(name==="plasma")shimmer=.3+.7*(.5+.5*Math.sin(t*8+p.phase*5));
      if(name==="frost")shimmer=.78+.22*Math.sin(t*.55+p.phase);
      if(name==="ember")shimmer*=.72+.28*Math.sin(t*5+p.phase);
      if(name==="eclipse")shimmer=.4+.35*Math.sin(t*.3+p.phase);
      drawParticle(p,pos.x+f.x,pos.y+f.y,p.size*(.55+.6*p.depth)*(1+f.p*.6),clamp((.12+.52*p.depth)*shimmer,0,.78),t);
    }
  }
  function drawEffects(cx,cy,r,now){
    pulses=pulses.filter(p=>now-p.born<p.duration);
    sparks=sparks.filter(s=>now-s.born<s.life);
    for(const p of pulses){
      const age=(now-p.born)/p.duration,rr=r*(.12+age*1.55),fade=1-age;
      ctx.save();ctx.globalCompositeOperation="screen";ctx.strokeStyle=rgba(theme.b,fade*.8);ctx.lineWidth=1.2;ctx.shadowColor=theme.glow;ctx.shadowBlur=13*fade;
      if(name==="frost"){
        ctx.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU,x=p.x+Math.cos(a)*rr*.72,y=p.y+Math.sin(a)*rr*.72;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
      }else if(name==="solar"){
        for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(p.x,p.y,rr*(.72+i*.18),0,TAU);ctx.stroke();}
      }else if(name==="eclipse"){ctx.beginPath();ctx.ellipse(p.x,p.y,rr*(1-age*.35),rr*.42,age*.3,0,TAU);ctx.stroke();}
      else if(name==="nebula"){
        for(let arm=0;arm<3;arm++){ctx.beginPath();for(let i=0;i<=40;i++){const f=i/40,a=f*TAU*1.2+arm*TAU/3+age*2,x=p.x+Math.cos(a)*rr*f,y=p.y+Math.sin(a)*rr*f;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}
      }else{ctx.beginPath();ctx.arc(p.x,p.y,rr,0,TAU);ctx.stroke();}
      ctx.restore();
    }
    for(const s of sparks){
      const fade=Math.sin(Math.PI*(now-s.born)/s.life);
      ctx.save();ctx.globalCompositeOperation="screen";ctx.strokeStyle=rgba(s.color,fade*.9);ctx.lineWidth=name==="plasma"?1.5:.9;ctx.shadowColor=theme.glow;ctx.shadowBlur=12*fade;
      ctx.beginPath();ctx.moveTo(s.x,s.y);
      for(let i=1;i<=5;i++){const f=i/5,jitter=i===5?0:Math.sin(s.seed+i*7+time*4)*s.length*.08;ctx.lineTo(s.x+Math.cos(s.angle)*s.length*f+Math.cos(s.angle+Math.PI/2)*jitter,s.y+Math.sin(s.angle)*s.length*f+Math.sin(s.angle+Math.PI/2)*jitter);}
      ctx.stroke();ctx.restore();
    }
  }
  function draw(now){
    ctx.clearRect(0,0,w,h);const cx=w*.5,cy=h*.435,r=Math.min(w*.31,h*.335,150);
    glow(cx,cy,r*2.1);geometry(cx,cy,r,time);
    if(name!=="aurora"&&name!=="abyss"&&name!=="eclipse"){
      const core=ctx.createRadialGradient(cx-r*.16,cy-r*.18,r*.04,cx,cy,r);
      core.addColorStop(0,"rgba(20,22,22,.82)");core.addColorStop(.72,"rgba(7,10,10,.78)");core.addColorStop(1,rgba(theme.a,.075));
      ctx.beginPath();ctx.arc(cx,cy,r*.9,0,TAU);ctx.fillStyle=core;ctx.fill();
    }
    drawParticles(cx,cy,r,time);drawEffects(cx,cy,r,now||performance.now());
  }
  function burst(x,y,now){
    const n=name==="plasma"?14:name==="solar"?12:8;
    for(let i=0;i<n;i++)sparks.push({x:x,y:y,angle:i/n*TAU+(rand()-.5)*.24,length:8+rand()*Math.min(w,h)*.13,born:now,life:360+rand()*360,seed:rand()*TAU,color:i%2?theme.b:theme.a});
    if(sparks.length>52)sparks=sparks.slice(-52);
    pulses.push({x:x,y:y,born:now,duration:name==="frost"?1150:850});
    if(pulses.length>5)pulses.shift();
  }
  function frame(now){
    raf=0;if(!visible||document.hidden)return;
    const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;time+=dt*theme.speed;
    const k=1-Math.exp(-dt/.11),ox=pointer.x,oy=pointer.y;
    pointer.x+=(pointer.tx-pointer.x)*k;pointer.y+=(pointer.ty-pointer.y)*k;
    const vk=1-Math.exp(-dt/.17);
    pointer.vx+=((pointer.x-ox)/Math.max(dt,.001)-pointer.vx)*vk;
    pointer.vy+=((pointer.y-oy)/Math.max(dt,.001)-pointer.vy)*vk;
    pointer.vx*=Math.exp(-dt/.42);pointer.vy*=Math.exp(-dt/.42);
    draw(now);raf=requestAnimationFrame(frame);
  }
  function start(){
    if(reduce.matches){draw(performance.now());return;}
    if(!raf&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}
  }
  buttons.forEach(b=>b.addEventListener("click",()=>setTheme(b.dataset.crystalPreset)));
  canvas.addEventListener("pointermove",e=>{
    const r=canvas.getBoundingClientRect();pointer.tx=e.clientX-r.left;pointer.ty=e.clientY-r.top;pointer.inside=true;
    start();if(reduce.matches){pointer.x=pointer.tx;pointer.y=pointer.ty;draw(performance.now());}
  });
  canvas.addEventListener("pointerleave",()=>{pointer.inside=false;pointer.tx=w*.5;pointer.ty=h*.435;});
  canvas.addEventListener("pointerdown",e=>{
    if(reduce.matches)return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    pointer.tx=x;pointer.ty=y;pointer.inside=true;burst(x,y,performance.now());start();
  });
  const ro=new ResizeObserver(resize);ro.observe(stage);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)start();else if(raf){cancelAnimationFrame(raf);raf=0;}},{threshold:.02});
  io.observe(stage);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)start();else if(raf){cancelAnimationFrame(raf);raf=0;}});
  window.addEventListener("pagehide",()=>{if(raf)cancelAnimationFrame(raf);ro.disconnect();io.disconnect();},{once:true});
  buttons.forEach(b=>b.setAttribute("aria-label",b.dataset.crystalPreset.toUpperCase()+" — "+themes[b.dataset.crystalPreset].label.toLowerCase()));
  stage.dataset.preset=name;stage.style.setProperty("--field-accent",theme.a);
  stage.style.setProperty("--field-secondary",theme.b);stage.style.setProperty("--field-glow",theme.glow);
  if(modeLabel)modeLabel.textContent="EMBER / "+theme.label;
  seedField();resize();start();
})();