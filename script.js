(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('atmosphere');
  if (canvas && !reduced) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, frame = 0;
    let pointer = {x: .5, y: .5};
    const dots = [];
    const count = innerWidth < 700 ? 40 : 76;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots.length = 0;
      for (let i = 0; i < count; i++) dots.push({x: Math.random()*w, y: Math.random()*h, r: .4+Math.random()*1.2, a: .08+Math.random()*.22, s: .08+Math.random()*.2, p: Math.random()*6.28});
    }
    function draw() {
      ctx.clearRect(0,0,w,h);
      const x=w*(.5+(pointer.x-.5)*.035), y=h*(.48+(pointer.y-.5)*.035);
      const g=ctx.createRadialGradient(x,y,0,x,y,Math.min(w,h)*.44);
      g.addColorStop(0,'rgba(216,255,90,.04)'); g.addColorStop(1,'rgba(216,255,90,0)');
      ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
      for (const p of dots) {
        p.y-=p.s; p.x+=Math.sin(frame*.004+p.p)*.1;
        if(p.y < -4){p.y=h+4;p.x=Math.random()*w}
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle='rgba(220,232,170,'+p.a+')';ctx.fill();
      }
      frame++; requestAnimationFrame(draw);
    }
    resize(); draw();
    addEventListener('resize',resize,{passive:true});
    addEventListener('pointermove',e=>{pointer.x=e.clientX/w;pointer.y=e.clientY/h},{passive:true});
  }
  const panel=document.getElementById('indexPanel'), scrim=document.getElementById('panelScrim');
  const openButton=document.getElementById('indexOpen'), closeButton=document.getElementById('indexClose');
  function setIndex(open){
    panel.classList.toggle('open',open); scrim.classList.toggle('visible',open);
    panel.setAttribute('aria-hidden',String(!open)); openButton.setAttribute('aria-expanded',String(open));
  }
  openButton.addEventListener('click',()=>setIndex(!panel.classList.contains('open')));
  closeButton.addEventListener('click',()=>setIndex(false));
  scrim.addEventListener('click',()=>setIndex(false));
  panel.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setIndex(false)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setIndex(false)});
  const revealItems=document.querySelectorAll('.section-meta,.manifesto-content,.archive-feature,.archive-pair article,.grain-stage,.grain-copy,.alchemy-art,.alchemy-copy,.practice-heading,.principles article,.contact-center');
  if ('IntersectionObserver' in window && !reduced) {
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('shown');observer.unobserve(entry.target)}});
    },{threshold:.12});
    revealItems.forEach((el,i)=>{el.classList.add('reveal');if(i%2)el.classList.add('reveal-delay');observer.observe(el)});
  } else revealItems.forEach(el=>el.classList.add('shown'));
  const aura=document.querySelector('.pointer-aura');
  if(aura && matchMedia('(pointer:fine)').matches){
    addEventListener('pointermove',e=>{aura.style.left=e.clientX+'px';aura.style.top=e.clientY+'px';aura.style.opacity='.9'},{passive:true});
    document.addEventListener('pointerleave',()=>aura.style.opacity='0');
  }
  let audio=null, master=null, enabled=false;
  const sound=document.getElementById('soundControl'), label=document.getElementById('soundText');
  function startSound(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){label.textContent='AUDIO UNAVAILABLE';return false}
    audio=audio||new AC(); if(audio.state==='suspended')audio.resume();
    if(!master){
      master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
      [55,82.41,110,164.81].forEach((hz,i)=>{
        const osc=audio.createOscillator(), gain=audio.createGain(), filter=audio.createBiquadFilter();
        osc.type=i===2?'triangle':'sine';osc.frequency.value=hz;
        filter.type='lowpass';filter.frequency.value=210+i*25;
        gain.gain.value=[.17,.055,.035,.018][i];
        osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start();
      });
    }
    master.gain.setTargetAtTime(.18,audio.currentTime,1.7);return true;
  }
  function stopSound(){if(master&&audio)master.gain.setTargetAtTime(0,audio.currentTime,.4)}
  sound.addEventListener('click',()=>{
    enabled=!enabled;
    if(enabled&&!startSound())enabled=false;
    if(!enabled)stopSound();
    sound.setAttribute('aria-pressed',String(enabled));label.textContent=enabled?'SOUND ON':'SOUND OFF';
  });
  document.getElementById('year').textContent=new Date().getFullYear();
})();