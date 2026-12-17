(() => {
"use strict";
const $=id=>document.getElementById(id);
const state={projectId:null,graph:null,selectedId:null,connectMode:false,connectFrom:null,drag:null,orbitDrag:null,rotationX:-10,rotationY:16,dragFrame:0,pendingPoint:null,suppressClick:false,filter:"all",search:"",pulseTimer:null,standalone:false};
const TYPES={
 ingredient:{label:"INGREDIENT",className:"ingredient",hint:"A raw material, element or component."},
 technique:{label:"TECHNIQUE",className:"technique",hint:"A transformation or handling method."},
 process:{label:"PROCESS VARIABLE",className:"process",hint:"A controllable condition such as time, temperature or sequence."},
 sensory:{label:"SENSORY TARGET",className:"sensory",hint:"A desired or observed appearance, aroma, flavour or texture."},
 hypothesis:{label:"HYPOTHESIS",className:"hypothesis",hint:"A proposition to investigate—not a confirmed result."},
 trial:{label:"TRIAL / EVIDENCE",className:"trial",hint:"A measured result, trial note or observation."},
 reference:{label:"REFERENCE",className:"reference",hint:"A source, specification or external reference."},
 core:{label:"PROJECT",className:"core",hint:"The central development question."}
};
const id=()=>window.crypto&&window.crypto.randomUUID?window.crypto.randomUUID():"node-"+Date.now()+"-"+Math.floor(Math.random()*99999);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function ensureNodeDepths(graph){
 const depthByType={core:0,ingredient:-34,technique:34,process:24,sensory:-24,hypothesis:44,trial:-44};
 graph.nodes.forEach((node,index)=>{
  const value=Number(node.z);
  node.z=Number.isFinite(value)?Math.max(-70,Math.min(70,value)):(depthByType[node.type]??Math.round(Math.sin(index*2.399)*34));
 });
 return graph;
}
function applyOrbit(){
 const canvas=$("webCanvas");
 if(!canvas)return;
 canvas.style.transform="rotateX("+state.rotationX+"deg) rotateY("+state.rotationY+"deg)";
 const counterX=-state.rotationX,counterY=-state.rotationY;
 const nodes=$("webNodes"),labels=$("webEdgeLabels");
 if(nodes){nodes.style.setProperty("--counter-x",counterX+"deg");nodes.style.setProperty("--counter-y",counterY+"deg");}
 if(labels){labels.style.setProperty("--counter-x",counterX+"deg");labels.style.setProperty("--counter-y",counterY+"deg");}
 const readout=$("webOrbitReadout");
 if(readout)readout.textContent="ORBIT / X "+String(Math.round(state.rotationX)).padStart(3,"0")+"°  Y "+String(Math.round(state.rotationY)).padStart(3,"0")+"°";
}
function resetOrbit(){
 state.rotationX=-10;state.rotationY=16;
 applyOrbit();
 hint("3D VIEW RESET · DRAG THE EMPTY MAP TO ORBIT THROUGH 360°.");
}
function startOrbit(event){
 const viewport=$("webViewport");
 if(!viewport||!event.isPrimary||state.drag||state.connectMode)return;
 if(event.button!==undefined&&event.button!==0)return;
 if(event.target.closest(".web-node,.web-edge-label,button,input,select,textarea"))return;
 state.orbitDrag={pointerId:event.pointerId,lastX:event.clientX,lastY:event.clientY};
 viewport.classList.add("is-orbiting");
 try{viewport.setPointerCapture(event.pointerId);}catch(error){}
 event.preventDefault();
}
function starterGraph(name,brief){
 const nodes=[
  {id:"core",type:"core",title:name||"Development question",notes:brief||"The central dish, product or question being investigated.",x:500,y:330},
  {id:"ingredient",type:"ingredient",title:"Ingredient",notes:"Add a primary ingredient or component. Record identity, specification and any questions about its behaviour.",x:190,y:150},
  {id:"technique",type:"technique",title:"Technique",notes:"Add a transformation or handling method to investigate.",x:810,y:150},
  {id:"process",type:"process",title:"Process variable",notes:"Add a variable such as time, temperature, pH, sequence, equipment or shear.",x:160,y:485},
  {id:"sensory",type:"sensory",title:"Sensory target",notes:"Describe the intended appearance, aroma, flavour, texture or balance.",x:840,y:485},
  {id:"hypothesis",type:"hypothesis",title:"Working hypothesis",notes:"What do you think will happen, and what is the reasoning? Keep it open until tested.",x:500,y:80},
  {id:"trial",type:"trial",title:"Trial / evidence",notes:"Attach an actual test, observation, measurement or result when available.",x:500,y:585}
 ];
 const edges=[
  {id:id(),from:"core",to:"ingredient",label:"investigates"},
  {id:id(),from:"core",to:"technique",label:"transforms through"},
  {id:id(),from:"core",to:"process",label:"controlled by"},
  {id:id(),from:"core",to:"sensory",label:"aims for"},
  {id:id(),from:"core",to:"hypothesis",label:"asks"},
  {id:id(),from:"core",to:"trial",label:"examined by"}
 ];
 return ensureNodeDepths({nodes,edges});
}
function activeNode(){return state.graph&&state.graph.nodes.find(n=>n.id===state.selectedId)||null}
function save(){
 if(state.standalone){
  try{localStorage.setItem("akito-portfolio-wall-v1",JSON.stringify(state.graph));}
  catch(error){hint("LOCAL SAVE UNAVAILABLE · EXPORT OR KEEP THIS TAB OPEN.");}
 }else{
  const project=window.AkitoLab&&window.AkitoLab.getActiveProject?window.AkitoLab.getActiveProject():null;
  if(project&&project.id===state.projectId&&window.AkitoLab.setGraph)window.AkitoLab.setGraph(state.graph);
 }
 updateReadout();
}
function degree(nodeId){return state.graph.edges.filter(e=>e.from===nodeId||e.to===nodeId).length}
function nodeCenter(n){return{x:n.x,y:n.y}}
function edgeControl(a,b){
 const dx=b.x-a.x;
 const mx=(a.x+b.x)/2;
 const my=(a.y+b.y)/2;
 const curve=Math.max(-48,Math.min(48,dx*.055));
 return{x:mx-curve,y:my};
}
function render(){
 if(!state.graph)return;
 ensureNodeDepths(state.graph);
 applyOrbit();
 if(!Array.isArray(state.graph.removedEdges))state.graph.removedEdges=[];
 const canvas=$("webCanvas"),nodes=$("webNodes"),svg=$("webEdges"),labels=$("webEdgeLabels");
 canvas.classList.toggle("is-weaving",state.connectMode);
 svg.innerHTML=state.graph.edges.map(e=>{
  const a=state.graph.nodes.find(n=>n.id===e.from),b=state.graph.nodes.find(n=>n.id===e.to);
  if(!a||!b)return"";
  const control=edgeControl(a,b);
  const depth=((Number(a.z)||0)+(Number(b.z)||0))/2;
  return '<path class="web-edge-path" data-edge-id="'+esc(e.id)+'" style="transform:translateZ('+depth+'px)" d="M '+a.x+' '+a.y+' Q '+control.x+' '+control.y+' '+b.x+' '+b.y+'"></path>';
 }).join("");
 labels.innerHTML=state.graph.edges.map(e=>{
  const a=state.graph.nodes.find(n=>n.id===e.from),b=state.graph.nodes.find(n=>n.id===e.to);
  if(!a||!b)return"";
  const control=edgeControl(a,b),x=(a.x+2*control.x+b.x)/4,y=(a.y+2*control.y+b.y)/4;
  const depth=((Number(a.z)||0)+(Number(b.z)||0))/2;
  return '<button class="web-edge-label" type="button" data-remove-edge="'+esc(e.id)+'" style="left:'+(x/10)+'%;top:'+(y/6.6)+'%;--edge-depth:'+depth+'px" title="Remove this connection">'+esc(e.label)+'</button>';
 }).join("");
 nodes.innerHTML=state.graph.nodes.map(n=>{
  const type=TYPES[n.type]||TYPES.reference;
  const query=state.search&&(n.title+" "+n.notes).toLowerCase().includes(state.search);
  const typeVisible=state.filter==="all"||state.filter===n.type||n.type==="core";
  const matched=!state.search||query;
  const dim=!(typeVisible&&matched);
  const selected=n.id===state.selectedId;
  const source=n.id===state.connectFrom;
  return '<button type="button" class="web-node web-node--'+type.className+(selected?' is-selected':'')+(source?' is-source':'')+(dim?' is-dimmed':'')+'" data-node-id="'+esc(n.id)+'" style="left:'+(n.x/10)+'%;top:'+(n.y/6.6)+'%;--node-depth:'+n.z+'px" aria-pressed="'+(selected?'true':'false')+'">' +
   '<span class="web-node-pin"></span><span class="web-node-kicker">'+type.label+' <i>· '+String(degree(n.id)).padStart(2,"0")+'</i></span><strong>'+esc(n.title)+'</strong><small>'+esc((n.notes||type.hint).slice(0,86))+'</small></button>';
 }).join("");
 renderDisconnected();
 updateReadout();
}
function renderDisconnected(){
 const panel=$("webDisconnectedPanel"),list=$("webDisconnectedList");
 if(!panel||!list||!state.graph)return;
 const removed=Array.isArray(state.graph.removedEdges)?state.graph.removedEdges:[];
 panel.hidden=removed.length===0;
 list.innerHTML=removed.slice().reverse().map(edge=>{
  const from=state.graph.nodes.find(n=>n.id===edge.from),to=state.graph.nodes.find(n=>n.id===edge.to);
  const available=!!(from&&to);
  return '<div class="web-disconnected-item"><span class="web-disconnected-route">'+esc(from?from.title:"Missing node")+' <i>→</i> '+esc(to?to.title:"Missing node")+'</span><span class="web-disconnected-relation">'+esc(edge.label)+'</span><button type="button" data-reconnect-edge="'+esc(edge.id)+'" '+(available?"":"disabled")+'>'+ (available?"↻ RECONNECT STRING":"NODE UNAVAILABLE") +'</button></div>';
 }).join("");
}
function updateReadout(){
 if(!state.graph)return;
 const total=state.graph.nodes.length,links=state.graph.edges.length,isolated=state.graph.nodes.filter(n=>degree(n.id)===0).length;
 $("webNetworkReadout").textContent="NODES / "+String(total).padStart(2,"0")+"   LINKS / "+String(links).padStart(2,"0")+"   ISOLATED / "+String(isolated).padStart(2,"0");
}
function inspector(){
 const node=activeNode();
 $("webInspectorEmpty").hidden=!!node;$("webInspectorBody").hidden=!node;
 if(!node)return;
 $("webNodeIndex").textContent="NODE / "+String(state.graph.nodes.indexOf(node)+1).padStart(2,"0");
 $("webNodeTypeLabel").textContent=(TYPES[node.type]||TYPES.reference).label;
 $("webNodeTitle").value=node.title;$("webNodeType").value=node.type==="core"?"reference":node.type;
 $("webNodeType").disabled=node.type==="core";
 $("webNodeNotes").value=node.notes||"";
 $("webNodeStats").textContent=degree(node.id)+" DIRECT CONNECTION"+(degree(node.id)===1?"":"S");
 const connections=state.graph.edges.filter(e=>e.from===node.id||e.to===node.id).map(e=>{
  const other=state.graph.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from));
  return '<button type="button" data-inspector-edge="'+esc(e.id)+'"><span>'+esc(e.label)+'</span><b>'+esc(other?other.title:"Unknown node")+' ×</b></button>';
 }).join("");
 $("webNodeLinks").innerHTML=connections||'<small class="web-no-links">No direct links yet.</small>';
 $("webDeleteNode").disabled=node.type==="core";
}
function selectNode(nodeId){
 state.selectedId=nodeId;
 if(state.connectMode){
  if(!state.connectFrom){state.connectFrom=nodeId;hint("FIRST NODE PINNED · NOW SELECT THE NODE TO CONNECT IT TO.");}
  else if(state.connectFrom===nodeId){state.connectFrom=null;hint("SOURCE CLEARED · SELECT A FIRST NODE.");}
  else{
   const existing=state.graph.edges.find(e=>(e.from===state.connectFrom&&e.to===nodeId)||(e.from===nodeId&&e.to===state.connectFrom));
   if(existing){disconnectEdge(existing.id);hint("EXISTING STRING DISCONNECTED · USE THE RECONNECT TRAY TO RESTORE IT.");}
   else{state.graph.edges.push({id:id(),from:state.connectFrom,to:nodeId,label:$("webRelation").value});hint("CONNECTION WOVEN · KEEP FOLLOWING THE IDEA.");}
   state.connectFrom=null;save();
  }
  render();inspector();return;
 }
 render();inspector();
}
function hint(text){$("webModeHint").textContent=text}
function pointFromPointer(event,depth=0){
 const canvas=$("webCanvas"),viewport=$("webViewport"),rect=canvas.getBoundingClientRect();
 const width=canvas.clientWidth||rect.width,height=canvas.clientHeight||rect.height;
 const centerX=(rect.left+rect.right)/2,centerY=(rect.top+rect.bottom)/2;
 const perspectiveValue=parseFloat(getComputedStyle(viewport).perspective);
 const distance=Number.isFinite(perspectiveValue)&&perspectiveValue>0?perspectiveValue:1150;
 const px=event.clientX-centerX,py=event.clientY-centerY;
 const rx=state.rotationX*Math.PI/180,ry=state.rotationY*Math.PI/180;
 const sx=Math.sin(rx),cx=Math.cos(rx),sy=Math.sin(ry),cy=Math.cos(ry);
 const originX=-sy*cx*distance,originY=sx*distance,originZ=cy*cx*distance;
 const directionX=cy*px+sx*sy*py+cx*sy*distance;
 const directionY=cx*py-sx*distance;
 const directionZ=sy*px-sx*cy*py-cx*cy*distance;
 const denominator=Math.abs(directionZ)<.0001?(directionZ<0?-.0001:.0001):directionZ;
 const t=(depth-originZ)/denominator;
 const localX=originX+t*directionX+width/2;
 const localY=originY+t*directionY+height/2;
 return{x:Math.max(90,Math.min(910,localX/width*1000)),y:Math.max(55,Math.min(615,localY/height*660))};
}
function nodeClick(event){
 const button=event.target.closest("[data-node-id]");if(!button)return;
 if(state.suppressClick){state.suppressClick=false;return;}
 selectNode(button.dataset.nodeId);
}
function pointerDown(event){
 const button=event.target.closest("[data-node-id]");
 if(!button||state.connectMode||event.button!==0)return;
 const node=state.graph.nodes.find(n=>n.id===button.dataset.nodeId);if(!node)return;
 const point=pointFromPointer(event,Number(node.z)||0);
 state.drag={id:node.id,z:Number(node.z)||0,startX:event.clientX,startY:event.clientY,offsetX:node.x-point.x,offsetY:node.y-point.y,moved:false};
 try{button.setPointerCapture&&button.setPointerCapture(event.pointerId);}catch(error){}
}
function pointerMove(event){
 if(state.orbitDrag){
  if(event.pointerId!==state.orbitDrag.pointerId)return;
  const dx=event.clientX-state.orbitDrag.lastX,dy=event.clientY-state.orbitDrag.lastY;
  state.orbitDrag.lastX=event.clientX;state.orbitDrag.lastY=event.clientY;
  state.rotationY=((state.rotationY+dx*.52)%360+360)%360;
  state.rotationX=((state.rotationX-dy*.52)%360+360)%360;
  applyOrbit();return;
 }
 if(!state.drag)return;
 const dx=event.clientX-state.drag.startX,dy=event.clientY-state.drag.startY;
 if(Math.abs(dx)+Math.abs(dy)>4)state.drag.moved=true;
 if(!state.drag.moved)return;
 state.pendingPoint=pointFromPointer(event,state.drag.z);
 if(!state.dragFrame)state.dragFrame=requestAnimationFrame(flushDrag);
}
function flushDrag(){
 state.dragFrame=0;
 if(!state.drag||!state.pendingPoint)return;
 const node=state.graph.nodes.find(n=>n.id===state.drag.id);if(!node)return;
 const point=state.pendingPoint;state.pendingPoint=null;
 node.x=Math.max(90,Math.min(910,point.x+state.drag.offsetX));
 node.y=Math.max(55,Math.min(615,point.y+state.drag.offsetY));
 const button=$("webNodes").querySelector('[data-node-id="'+CSS.escape(node.id)+'"]');
 if(button){button.style.left=(node.x/10)+"%";button.style.top=(node.y/6.6)+"%";}
 updateEdgeGeometry();
}
function pointerUp(event){
 if(state.orbitDrag){
  if(event&&event.pointerId!==undefined&&event.pointerId!==state.orbitDrag.pointerId)return;
  state.orbitDrag=null;
  const viewport=$("webViewport");
  if(viewport)viewport.classList.remove("is-orbiting");
  return;
 }
 if(!state.drag)return;
 if(state.dragFrame){cancelAnimationFrame(state.dragFrame);state.dragFrame=0;}
 flushDrag();
 const moved=state.drag.moved;state.drag=null;state.pendingPoint=null;
 if(moved){state.suppressClick=true;save();setTimeout(()=>{state.suppressClick=false},100);}
}
function updateEdgeGeometry(){
 if(!state.graph)return;
 const svg=$("webEdges"),labels=$("webEdgeLabels");
 svg.querySelectorAll(".web-edge-path").forEach(path=>{
  const edge=state.graph.edges.find(e=>e.id===path.dataset.edgeId);
  if(!edge)return;
  const a=state.graph.nodes.find(n=>n.id===edge.from),b=state.graph.nodes.find(n=>n.id===edge.to);
  if(!a||!b)return;
  const control=edgeControl(a,b);
  path.setAttribute("d","M "+a.x+" "+a.y+" Q "+control.x+" "+control.y+" "+b.x+" "+b.y);
 });
 labels.querySelectorAll(".web-edge-label").forEach(label=>{
  const edge=state.graph.edges.find(e=>e.id===label.dataset.removeEdge);
  if(!edge)return;
  const a=state.graph.nodes.find(n=>n.id===edge.from),b=state.graph.nodes.find(n=>n.id===edge.to);
  if(!a||!b)return;
  const control=edgeControl(a,b);
  const midpoint={x:(a.x+2*control.x+b.x)/4,y:(a.y+2*control.y+b.y)/4};
  label.style.left=(midpoint.x/10)+"%";
  label.style.top=(midpoint.y/6.6)+"%";
 });
}
function addNode(event){
 event.preventDefault();
 const type=$("webNewNodeType").value,title=$("webNewNodeTitle").value.trim();if(!title)return;
 const notes=$("webNewNodeNotes").value.trim(),angle=(state.graph.nodes.length*2.399)% (Math.PI*2),radius=230;
 const node={id:id(),type,title,notes,x:Math.max(100,Math.min(900,500+Math.cos(angle)*radius)),y:Math.max(65,Math.min(605,330+Math.sin(angle)*radius)),z:Math.round(Math.sin(angle*1.7)*42)};
 state.graph.nodes.push(node);
 const core=state.graph.nodes.find(n=>n.type==="core");
 if(core)state.graph.edges.push({id:id(),from:core.id,to:node.id,label:"relates to"});
 state.selectedId=node.id;
 $("webNodeDialog").close();$("webNodeForm").reset();save();render();inspector();hint("NEW EVIDENCE PINNED · DRAG IT INTO POSITION.");
}
function removeNode(){const n=activeNode();if(!n||n.type==="core")return;state.graph.nodes=state.graph.nodes.filter(x=>x.id!==n.id);state.graph.edges=state.graph.edges.filter(e=>e.from!==n.id&&e.to!==n.id);if(Array.isArray(state.graph.removedEdges))state.graph.removedEdges=state.graph.removedEdges.filter(e=>e.from!==n.id&&e.to!==n.id);state.selectedId=null;save();render();inspector();hint("NODE REMOVED FROM THE WALL.");}
function disconnectEdge(edgeId){
 const edge=state.graph.edges.find(e=>e.id===edgeId);
 if(!edge)return false;
 if(!Array.isArray(state.graph.removedEdges))state.graph.removedEdges=[];
 state.graph.edges=state.graph.edges.filter(e=>e.id!==edgeId);
 state.graph.removedEdges.push({...edge,removedAt:new Date().toISOString()});
 return true;
}
function removeEdge(edgeId){
 if(!disconnectEdge(edgeId))return;
 save();render();inspector();hint("STRING DISCONNECTED · RESTORE IT FROM THE DISCONNECTED STRINGS TRAY.");
}
function reconnectEdge(edgeId){
 if(!Array.isArray(state.graph.removedEdges))state.graph.removedEdges=[];
 const edge=state.graph.removedEdges.find(e=>e.id===edgeId);
 if(!edge)return false;
 const fromExists=state.graph.nodes.some(n=>n.id===edge.from),toExists=state.graph.nodes.some(n=>n.id===edge.to);
 if(!fromExists||!toExists){hint("RECONNECT FAILED · ONE OF THE NODES NO LONGER EXISTS.");return false;}
 const duplicate=state.graph.edges.some(e=>(e.from===edge.from&&e.to===edge.to)||(e.from===edge.to&&e.to===edge.from));
 if(duplicate){hint("A STRING ALREADY CONNECTS THESE TWO NODES.");return false;}
 state.graph.removedEdges=state.graph.removedEdges.filter(e=>e.id!==edgeId);
 const restored={id:edge.id,from:edge.from,to:edge.to,label:edge.label};
 state.graph.edges.push(restored);save();render();inspector();hint("STRING RESTORED · THE ORIGINAL RELATIONSHIP IS BACK ON THE WALL.");
 return true;
}
function arrange(){
 const core=state.graph.nodes.find(n=>n.type==="core");if(!core)return;
 core.x=500;core.y=330;
 const others=state.graph.nodes.filter(n=>n.id!==core.id),radiusX=340,radiusY=245;
 others.forEach((n,i)=>{const a=(-Math.PI/2)+(Math.PI*2*i/Math.max(others.length,1));n.x=500+Math.cos(a)*radiusX;n.y=330+Math.sin(a)*radiusY;});
 save();render();hint("WALL RESET TO A RADIAL LAYOUT · DRAG NODES TO MAKE YOUR OWN CLUSTERS.");
}
function pulse(){
 const canvas=$("webCanvas");canvas.classList.remove("is-energized");void canvas.offsetWidth;canvas.classList.add("is-energized");
 if(state.pulseTimer)clearTimeout(state.pulseTimer);
 state.pulseTimer=setTimeout(()=>canvas.classList.remove("is-energized"),3600);
}
function initStandaloneWall(){
 const host=$("culinaryWeb");
 if(!host||host.dataset.standaloneWall!=="true")return;
 state.standalone=true;
 state.projectId="portfolio-wall";
 state.selectedId=null;
 let saved=null;
 try{
  const parsed=JSON.parse(localStorage.getItem("akito-portfolio-wall-v1")||"null");
  if(parsed&&Array.isArray(parsed.nodes)&&Array.isArray(parsed.edges))saved=parsed;
 }catch(error){}
 state.graph=saved||starterGraph("Culinary question","Connect ingredients, technique, process conditions and sensory outcomes. Build a working hypothesis, then attach evidence from your own trials.");
 if(!saved){
  const labels={
   core:["Culinary question","The central question or dish being investigated."],
   ingredient:["Primary ingredient","Specification, variety, quality and ingredient behaviour."],
   technique:["Transformation","The cooking, handling or processing method."],
   process:["Process variables","Time, temperature, pH, sequence or equipment."],
   sensory:["Sensory target","Appearance, aroma, flavour, texture and balance."],
   hypothesis:["Working hypothesis","A proposition to investigate, not a confirmed result."],
   trial:["Trial / evidence","Attach a measured outcome or observation after testing."]
  };
  state.graph.nodes.forEach(node=>{
   if(labels[node.id]){node.title=labels[node.id][0];node.notes=labels[node.id][1];}
  });
 }
 state.graph.nodes=state.graph.nodes.filter(node=>node&&node.id&&Number.isFinite(Number(node.x))&&Number.isFinite(Number(node.y))).map(node=>({...node,x:Math.max(90,Math.min(910,Number(node.x))),y:Math.max(55,Math.min(615,Number(node.y)))}));
 ensureNodeDepths(state.graph);
 const nodeIds=new Set(state.graph.nodes.map(node=>node.id));
 state.graph.edges=state.graph.edges.filter(edge=>edge&&nodeIds.has(edge.from)&&nodeIds.has(edge.to));
 if(!Array.isArray(state.graph.removedEdges))state.graph.removedEdges=[];
 host.hidden=false;
 $("webConnectMode").setAttribute("aria-pressed","false");
 $("webConnectMode").classList.remove("is-active");
 hint("DRAG EMPTY MAP TO ORBIT 360° · DRAG NODES TO REPOSITION · WEAVE MODE TO CONNECT IDEAS.");
 render();inspector();
}
function onProject(event){
 state.standalone=false;
 const detail=event.detail||{};state.projectId=detail.projectId||null;state.selectedId=null;state.connectMode=false;state.connectFrom=null;
 if(!state.projectId){state.graph=null;$("culinaryWeb").hidden=true;return;}
 $("culinaryWeb").hidden=false;
 state.graph=detail.graph&&Array.isArray(detail.graph.nodes)&&Array.isArray(detail.graph.edges)?detail.graph:starterGraph(detail.name,detail.brief);if(!Array.isArray(state.graph.removedEdges))state.graph.removedEdges=[];
 if(!detail.graph&&window.AkitoLab&&window.AkitoLab.setGraph)window.AkitoLab.setGraph(state.graph);
 $("webConnectMode").setAttribute("aria-pressed","false");$("webConnectMode").classList.remove("is-active");
 hint("DRAG EMPTY MAP TO ORBIT 360° · DRAG NODES TO REPOSITION · CLICK STRINGS TO DISCONNECT.");
 render();inspector();
}
$("webNodes").addEventListener("click",nodeClick);
$("webNodes").addEventListener("pointerdown",pointerDown);
$("webViewport").addEventListener("pointerdown",startOrbit);
$("webResetOrbit").addEventListener("click",resetOrbit);
document.addEventListener("pointermove",pointerMove);
document.addEventListener("pointerup",pointerUp);document.addEventListener("pointercancel",pointerUp);window.addEventListener("blur",pointerUp);
$("webAddNode").addEventListener("click",()=>{ $("webNodeForm").reset();if($("webNodeDialog").showModal)$("webNodeDialog").showModal();else $("webNodeDialog").setAttribute("open","");$("webNewNodeTitle").focus();});
function closeDialog(){if($("webNodeDialog").close)$("webNodeDialog").close();else $("webNodeDialog").removeAttribute("open")}
$("webCloseDialog").addEventListener("click",closeDialog);$("webCancelNode").addEventListener("click",closeDialog);$("webNodeForm").addEventListener("submit",addNode);
$("webConnectMode").addEventListener("click",()=>{state.connectMode=!state.connectMode;state.connectFrom=null;$("webConnectMode").classList.toggle("is-active",state.connectMode);$("webConnectMode").setAttribute("aria-pressed",state.connectMode?"true":"false");hint(state.connectMode?"WEAVE MODE · SELECT TWO NODES TO DRAW A RELATIONSHIP. SELECT AN EXISTING PAIR TO REMOVE ITS LINK.":"WEAVE MODE OFF · SELECT A NODE TO INSPECT IT.");render();});
$("webFilter").addEventListener("change",e=>{state.filter=e.target.value;render()});
$("webSearch").addEventListener("input",e=>{state.search=e.target.value.trim().toLowerCase();render()});
$("webPulse").addEventListener("click",pulse);$("webArrange").addEventListener("click",arrange);
function updateFullscreenButton(){const active=document.fullscreenElement===$("webLayout");$("webFullscreen").setAttribute("aria-pressed",active?"true":"false");$("webFullscreen").textContent=active?"⛶ EXIT EXPANDED VIEW":"⛶ EXPAND MAP";}
$("webFullscreen").addEventListener("click",async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();}else if($("webLayout").requestFullscreen){await $("webLayout").requestFullscreen();}else{hint("FULL-SCREEN VIEW IS NOT SUPPORTED IN THIS BROWSER.");}}catch(error){hint("FULL-SCREEN REQUEST WAS BLOCKED BY THE BROWSER.");}updateFullscreenButton();});
document.addEventListener("fullscreenchange",updateFullscreenButton);
$("webSaveNode").addEventListener("click",()=>{const n=activeNode();if(!n)return;n.title=$("webNodeTitle").value.trim()||n.title;if(n.type!=="core")n.type=$("webNodeType").value;n.notes=$("webNodeNotes").value.trim();save();render();inspector();hint(state.standalone?"NODE UPDATED · SAVED IN THIS BROWSER.":"NODE UPDATED · SAVED TO THIS PROJECT.");});
$("webDeleteNode").addEventListener("click",removeNode);
$("webCloseInspector").addEventListener("click",()=>{state.selectedId=null;render();inspector()});
$("webNodeLinks").addEventListener("click",e=>{const b=e.target.closest("[data-inspector-edge]");if(b)removeEdge(b.dataset.inspectorEdge)});
$("webEdgeLabels").addEventListener("click",e=>{const b=e.target.closest("[data-remove-edge]");if(b)removeEdge(b.dataset.removeEdge)});
$("webDisconnectedList").addEventListener("click",e=>{const b=e.target.closest("[data-reconnect-edge]");if(b&&!b.disabled)reconnectEdge(b.dataset.reconnectEdge)});
window.addEventListener("akito:project-active",onProject);
function initPortfolioLabScreen(){
 const openButton=$("culinaryLabOpen"),screen=$("culinaryLabScreen"),closeButton=$("culinaryLabClose");
 if(!openButton||!screen||!closeButton)return;
 function resetCardTilt(){
  openButton.style.setProperty("--card-tilt-x","0deg");
  openButton.style.setProperty("--card-tilt-y","0deg");
  openButton.style.setProperty("--card-light-x","50%");
  openButton.style.setProperty("--card-light-y","50%");
 }
 openButton.addEventListener("pointermove",event=>{
  if(event.pointerType==="touch")return;
  const rect=openButton.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const px=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  const py=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
  openButton.style.setProperty("--card-tilt-x",((.5-py)*8).toFixed(2)+"deg");
  openButton.style.setProperty("--card-tilt-y",((px-.5)*12).toFixed(2)+"deg");
  openButton.style.setProperty("--card-light-x",(px*100).toFixed(1)+"%");
  openButton.style.setProperty("--card-light-y",(py*100).toFixed(1)+"%");
 });
 openButton.addEventListener("pointerleave",resetCardTilt);
 openButton.addEventListener("blur",resetCardTilt);
 function openScreen(){
  resetCardTilt();
  screen.hidden=false;
  document.body.classList.add("culinary-lab-is-open");
  requestAnimationFrame(()=>{
   screen.classList.add("is-open");
   render();inspector();applyOrbit();
   closeButton.focus();
  });
 }
 function closeScreen(){
  screen.classList.remove("is-open");
  screen.hidden=true;
  document.body.classList.remove("culinary-lab-is-open");
  openButton.focus();
 }
 openButton.addEventListener("click",openScreen);
 closeButton.addEventListener("click",closeScreen);
 screen.addEventListener("click",event=>{if(event.target===screen)closeScreen();});
 document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||screen.hidden)return;
  const nodeDialog=$("webNodeDialog");
  if(nodeDialog&&nodeDialog.open)return;
  closeScreen();
 });
}
initPortfolioLabScreen();
initStandaloneWall();
})();