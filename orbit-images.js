(() => {
  "use strict";

  // Static-site adaptation of the supplied OrbitImages interaction by Dominik Koch.
  const roots=[...document.querySelectorAll("[data-orbit-gallery]")];
  if(!roots.length)return;
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const wrapSigned=v=>v-Math.round(v);
  const easeOutQuint=t=>1-Math.pow(1-t,5);
  const TAU=Math.PI*2;
  const cubicInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

  roots.forEach(root=>{
    const items=[...root.querySelectorAll("[data-orbit-item]")];
    if(items.length<2)return;
    const grainSection=root.closest(".grain-lab");
    root.classList.add("is-ready");
    if(grainSection)grainSection.classList.add("has-orbit");
    if(reduceMotion.matches)root.classList.add("orbit-reduced");

    const state={
      width:1,height:1,cardW:94,cardH:118,rx:100,ry:60,
      phase:0,manual:0,glide:0,hovered:false,hoverSpeed:.28,
      drag:null,seek:null,suppressUntil:0,introStart:typeof IntersectionObserver==="undefined"?performance.now():-1,
      introDone:false,raf:0,last:0,visible:typeof IntersectionObserver==="undefined",destroyed:false,
      reduced:reduceMotion.matches
    };
    const duration=Math.max(12,Number(root.dataset.orbitDuration)||52);

    const layout=()=>{
      state.width=Math.max(1,root.clientWidth);
      state.height=Math.max(1,root.clientHeight);
      const base=Number(root.dataset.orbitSize)||94;
      const mobile=window.matchMedia("(max-width: 680px)").matches;
      state.cardW=clamp(base*(mobile?.82:1),58,124);
      state.cardH=state.cardW*1.25;
      state.rx=Math.max(26,state.width/2-state.cardW*.56-6);
      state.ry=Math.max(24,state.height/2-state.cardH*.56-5);
      items.forEach(item=>{
        item.style.width=state.cardW+"px";
        item.style.height=state.cardH+"px";
      });
      render(performance.now(),true);
    };

    const render=(now,forceStatic=false)=>{
      const count=items.length;
      const front=.25;
      const introElapsed=state.introStart<0?0:(now-state.introStart)/1000;
      const intro=state.introDone?1:(state.introStart<0?0:easeOutQuint(clamp(introElapsed/1.3,0,1)));
      if(state.introStart>=0&&intro>=1)state.introDone=true;
      items.forEach((item,index)=>{
        let u=state.phase+index/count+state.manual;
        if(!state.introDone)u=front+wrapSigned(u-front)*intro;
        const angle=u*TAU;
        const depth=Math.sin(angle);
        const frontWeight=(depth+1)/2;
        const scale=1+.3*frontWeight-.45*(1-frontWeight);
        const opacity=1-.55*(1-frontWeight);
        const x=state.width/2+Math.cos(angle)*state.rx;
        const y=state.height/2+Math.sin(angle)*state.ry;
        const z=10+Math.round((depth+1)*90);
        item.style.transform="translate3d("+(x-state.cardW/2).toFixed(2)+"px,"+(y-state.cardH/2).toFixed(2)+"px,0) scale("+scale.toFixed(3)+")";
        item.style.opacity=opacity.toFixed(3);
        item.style.zIndex=String(z+(item===document.activeElement?200:0));
        item.setAttribute("aria-current",frontWeight>.94?"true":"false");
      });
    };

    const wake=()=>{
      if(state.raf||state.destroyed||!state.visible||state.reduced)return;
      state.last=0;
      state.raf=requestAnimationFrame(frame);
    };

    const bringToFront=index=>{
      if(index<0||state.reduced)return;
      const current=state.phase+index/items.length+state.manual;
      const delta=wrapSigned(.25-current);
      state.glide=0;
      state.seek={from:state.manual,delta,t:0,duration:.48+Math.abs(delta)*1.6};
      wake();
    };

    const frame=now=>{
      state.raf=0;
      if(state.destroyed||!state.visible||document.hidden)return;
      if(state.introStart<0)state.introStart=now;
      const dt=state.last?clamp((now-state.last)/1000,0,.1):0;
      state.last=now;
      let busy=false;
      const desired=state.hovered?state.hoverSpeed:1;
      state.phase+=dt*(desired/duration);
      if(state.drag?.active){
        busy=true;
      }else if(state.seek){
        state.seek.t=Math.min(1,state.seek.t+dt/state.seek.duration);
        state.manual=state.seek.from+state.seek.delta*cubicInOut(state.seek.t);
        if(state.seek.t>=1)state.seek=null;else busy=true;
      }else if(state.glide){
        state.manual+=state.glide*dt;
        state.glide*=Math.exp(-dt/.72);
        if(Math.abs(state.glide)<.00035)state.glide=0;else busy=true;
      }
      if(!state.introDone)busy=true;
      render(now);
      state.phase-=Math.floor(state.phase);
      if(!state.drag&&!state.seek)state.manual-=Math.floor(state.manual);
      if(!state.reduced)state.raf=requestAnimationFrame(frame);
    };

    const local=e=>{
      const rect=root.getBoundingClientRect();
      return [e.clientX-rect.left,e.clientY-rect.top];
    };

    const onEnter=()=>{state.hovered=true;wake();};
    const onLeave=()=>{state.hovered=false;state.drag=null;root.removeAttribute("data-dragging");wake();};

    const onDown=e=>{
      if(e.pointerType==="mouse"&&e.button!==0)return;
      const [x,y]=local(e);
      state.drag={id:e.pointerId,x,y,lastX:x,active:false,samples:[],manual:state.manual};
    };
    const onMove=e=>{
      const d=state.drag;
      if(!d||e.pointerId!==d.id)return;
      const [x,y]=local(e);
      const dx=x-d.x,dy=y-d.y;
      if(!d.active){
        if(Math.abs(dx)<5)return;
        if(Math.abs(dy)>Math.abs(dx)) {state.drag=null;return;}
        d.active=true;d.manual=state.manual;d.anchor=dx;
        state.seek=null;state.glide=0;
        try{root.setPointerCapture(e.pointerId);}catch{}
        root.setAttribute("data-dragging","");
      }
      state.manual=d.manual-dx/Math.max(1,TAU*state.rx)*1.7;
      const now=performance.now();
      d.samples.push([now,dx]);
      while(d.samples.length>2&&now-d.samples[0][0]>110)d.samples.shift();
      render(now);
      wake();
    };
    const endDrag=(e,cancelled)=>{
      const d=state.drag;
      if(!d||e.pointerId!==d.id)return;
      state.drag=null;
      if(!d.active)return;
      root.removeAttribute("data-dragging");
      try{root.releasePointerCapture(e.pointerId);}catch{}
      state.suppressUntil=performance.now()+380;
      const samples=d.samples;
      if(!cancelled&&samples.length>1){
        const [t0,x0]=samples[0], [t1,x1]=samples[samples.length-1];
        if(t1>t0&&performance.now()-t1<90){
          state.glide=clamp(-((x1-x0)/(t1-t0))*1.7/(TAU*state.rx)*1000,-.65,.65);
        }
      }
      wake();
    };

    const onClick=e=>{
      if(performance.now()<state.suppressUntil){
        e.preventDefault();e.stopPropagation();state.suppressUntil=0;return;
      }
      const item=e.target instanceof Element?e.target.closest("[data-orbit-item]"):null;
      if(!item)return;
      bringToFront(items.indexOf(item));
    };
    const onKey=e=>{
      if(e.key!=="Enter"&&e.key!==" ")return;
      const item=e.target instanceof Element?e.target.closest("[data-orbit-item]"):null;
      if(!item)return;
      e.preventDefault();bringToFront(items.indexOf(item));
    };
    const onMotion=()=>{
      state.reduced=reduceMotion.matches;
      root.classList.toggle("orbit-reduced",state.reduced);
      if(state.raf){cancelAnimationFrame(state.raf);state.raf=0;}
      state.introDone=true;
      render(performance.now(),true);
      if(!state.reduced)wake();
    };

    root.addEventListener("pointerenter",onEnter);
    root.addEventListener("pointerleave",onLeave);
    root.addEventListener("pointerdown",onDown);
    root.addEventListener("pointermove",onMove);
    root.addEventListener("pointerup",e=>endDrag(e,false));
    root.addEventListener("pointercancel",e=>endDrag(e,true));
    root.addEventListener("lostpointercapture",e=>endDrag(e,true));
    root.addEventListener("click",onClick);
    root.addEventListener("keydown",onKey);
    reduceMotion.addEventListener?.("change",onMotion);

    const ro=new ResizeObserver(layout);
    ro.observe(root);
    const io=new IntersectionObserver(entries=>{
      state.visible=entries[entries.length-1].isIntersecting;
      if(state.visible){
        if(state.introStart<0)state.introStart=performance.now();
        wake();
      }else if(state.raf){cancelAnimationFrame(state.raf);state.raf=0;}
    },{threshold:.04});
    io.observe(root);
    const onVisibility=()=>{if(!document.hidden)wake();else if(state.raf){cancelAnimationFrame(state.raf);state.raf=0;}};
    document.addEventListener("visibilitychange",onVisibility);
    const destroy=()=>{
      state.destroyed=true;
      if(state.raf)cancelAnimationFrame(state.raf);
      ro.disconnect();io.disconnect();
      root.removeEventListener("pointerenter",onEnter);
      root.removeEventListener("pointerleave",onLeave);
      root.removeEventListener("pointerdown",onDown);
      root.removeEventListener("pointermove",onMove);
      root.removeEventListener("click",onClick);
      root.removeEventListener("keydown",onKey);
      reduceMotion.removeEventListener?.("change",onMotion);
      document.removeEventListener("visibilitychange",onVisibility);
    };
    window.addEventListener("pagehide",destroy,{once:true});
    layout();
    if(!state.reduced)wake();
  });
})();
