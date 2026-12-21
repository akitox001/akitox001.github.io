(() => {
"use strict";
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const profiles={
 fish:[
  {id:"salmon",name:"Atlantic salmon",latin:"Salmo salar",note:"Segmented myotomal musculature with pale connective partitions; fibre dimensions and lipid distribution vary by muscle region and production history.",fiber:0.72,angle:0.08,collagen:0.38,fat:0.48,pigment:0.72,segmented:true,color:0xb96d61,shape:{kind:"fish",length:4.85,height:0.78,width:1.22,taper:0.82,fullness:1,curve:0.03}},
  {id:"tuna",name:"Yellowfin tuna",latin:"Thunnus albacares",note:"A strongly swimming pelagic fish with substantial red and white muscle specialisation; this simplified preset represents white axial muscle.",fiber:0.82,angle:0.06,collagen:0.42,fat:0.2,pigment:0.86,segmented:true,color:0x9e514b,shape:{kind:"fish",length:5.05,height:0.72,width:1.15,taper:0.88,fullness:0.96,curve:0.02}},
  {id:"cod",name:"Atlantic cod",latin:"Gadus morhua",note:"White muscle is organised into myotomes separated by connective tissue sheets; the drawing is a generic axial-muscle abstraction.",fiber:0.66,angle:0.12,collagen:0.3,fat:0.12,pigment:0.24,segmented:true,color:0xc18a80,shape:{kind:"fish",length:4.55,height:0.76,width:1.25,taper:0.78,fullness:1.02,curve:0.03}}
 ],
 poultry:[
  {id:"chicken",name:"Chicken",latin:"Gallus gallus domesticus",note:"Skeletal muscle with fascicles and fibres; breast and leg muscles differ in fibre-type composition and myoglobin content.",fiber:0.62,angle:0.13,collagen:0.28,fat:0.2,pigment:0.28,segmented:false,color:0xc18b7b,shape:{kind:"breast",length:3.85,height:0.88,width:1.12,taper:0.72,fullness:0.96,curve:0.1}},
  {id:"turkey",name:"Turkey",latin:"Meleagris gallopavo",note:"Skeletal muscle organisation varies between breast and leg; this profile represents a generic breast-muscle view.",fiber:0.7,angle:0.1,collagen:0.3,fat:0.18,pigment:0.25,segmented:false,color:0xc18b7b,shape:{kind:"breast",length:4.15,height:0.94,width:1.22,taper:0.74,fullness:0.98,curve:0.08}},
  {id:"duck",name:"Duck",latin:"Anas platyrhynchos domesticus",note:"Locomotor muscle often has greater oxidative character than poultry breast muscle; intramuscular lipid varies by muscle and husbandry.",fiber:0.7,angle:0.15,collagen:0.36,fat:0.38,pigment:0.56,segmented:false,color:0xa85c50,shape:{kind:"oval",length:3.9,height:0.98,width:1.28,taper:0.68,fullness:1.02,curve:0.06}}
 ],
 red:[
  {id:"beef",name:"Beef / cattle",latin:"Bos taurus",note:"Skeletal muscle fascicles embedded in endomysial and perimysial connective tissue; fibre type and collagen crosslinking vary with muscle and age.",fiber:0.82,angle:0.18,collagen:0.52,fat:0.55,pigment:0.72,segmented:false,color:0x9c5148,shape:{kind:"cylindrical",length:4.35,height:1.08,width:1.36,taper:0.52,fullness:1.04,curve:0.025}},
  {id:"lamb",name:"Lamb / sheep",latin:"Ovis aries",note:"Fascicular skeletal muscle with muscle-specific fibre and connective-tissue variation; intramuscular fat is not uniform across cuts.",fiber:0.76,angle:0.16,collagen:0.48,fat:0.42,pigment:0.66,segmented:false,color:0xa85c50,shape:{kind:"oval",length:3.95,height:0.96,width:1.2,taper:0.62,fullness:1,curve:0.05}},
  {id:"pork",name:"Pork / domestic pig",latin:"Sus scrofa domesticus",note:"Porcine skeletal muscle has mixed fibre populations; colour and lipid distribution depend strongly on muscle and production conditions.",fiber:0.74,angle:0.14,collagen:0.4,fat:0.48,pigment:0.48,segmented:false,color:0xb66d62,shape:{kind:"oval",length:4.12,height:0.98,width:1.27,taper:0.58,fullness:1.02,curve:0.04}}
 ],
 game:[
  {id:"venison",name:"Venison / deer",latin:"Cervidae (representative)",note:"Wild and farmed deer muscles vary by species, locomotor use and age; this is a generalised skeletal-muscle layout, not a species-specific histology.",fiber:0.78,angle:0.22,collagen:0.46,fat:0.22,pigment:0.78,segmented:false,color:0x88453e,shape:{kind:"lean",length:4.55,height:0.84,width:1.12,taper:0.78,fullness:0.94,curve:0.035}},
  {id:"wildboar",name:"Wild boar",latin:"Sus scrofa",note:"Wild boar skeletal muscle is represented as a generalised suid fascicular architecture; activity and age influence fibre and connective-tissue traits.",fiber:0.78,angle:0.2,collagen:0.5,fat:0.24,pigment:0.68,segmented:false,color:0x985047,shape:{kind:"lean",length:4.2,height:0.92,width:1.18,taper:0.68,fullness:0.98,curve:0.04}},
  {id:"rabbit",name:"Rabbit",latin:"Oryctolagus cuniculus",note:"Rabbit muscles show muscle-dependent fibre-type differences; this profile is a teaching reference for mammalian fascicular organisation.",fiber:0.58,angle:0.14,collagen:0.34,fat:0.14,pigment:0.34,segmented:false,color:0xb87970,shape:{kind:"lean",length:3.55,height:0.7,width:0.94,taper:0.78,fullness:0.9,curve:0.045}}
 ],
 reptile:[
  {id:"crocodile",name:"Saltwater crocodile",latin:"Crocodylus porosus",note:"Reptilian skeletal muscle organisation is not identical to mammalian meat muscle; this is a generic fibre-bundle visual, not a crocodilian histology reconstruction.",fiber:0.9,angle:0.24,collagen:0.46,fat:0.18,pigment:0.34,segmented:false,color:0x9b7660,shape:{kind:"elongated",length:4.9,height:0.78,width:1.06,taper:0.86,fullness:0.94,curve:0.025}},
  {id:"iguana",name:"Green iguana",latin:"Iguana iguana",note:"A reptilian reference profile. Muscle architecture, fibre composition and thermal physiology differ from endothermic livestock.",fiber:0.72,angle:0.2,collagen:0.4,fat:0.12,pigment:0.3,segmented:false,color:0x8b986b,shape:{kind:"elongated",length:4.05,height:0.72,width:0.98,taper:0.78,fullness:0.9,curve:0.035}},
  {id:"python",name:"Python",latin:"Pythonidae (representative)",note:"A representative reptile profile only. Axial locomotor muscle is arranged for trunk movement; the model does not resolve snake-specific myomere geometry.",fiber:0.68,angle:0.3,collagen:0.42,fat:0.1,pigment:0.26,segmented:true,color:0x9a9162,shape:{kind:"elongated",length:5.2,height:0.62,width:0.76,taper:0.9,fullness:0.88,curve:0.02}}
 ]
};
const molecules={
 myofibril:{class:"CONTRACTILE PROTEINS",title:"Actin + myosin",desc:"Thin and thick filaments organise into sarcomeres within myofibrils. Their arrangement underpins contraction and contributes to the repeating striation pattern.",effect:"VISUAL EFFECT / FIBRIL PACKING + STRIATION"},
 collagen:{class:"EXTRACELLULAR MATRIX",title:"Collagen I / III",desc:"Collagen-rich connective tissue contributes to endomysial and perimysial organisation. The model changes connective partitions, not real collagen crosslink chemistry.",effect:"VISUAL EFFECT / CONNECTIVE SHEATH + NETWORK"},
 myoglobin:{class:"OXYGEN-BINDING PROTEIN",title:"Myoglobin",desc:"Myoglobin contributes to muscle colour and oxygen handling. Its visual control changes pigment intensity only; it does not remodel fibre geometry.",effect:"VISUAL EFFECT / MUSCLE PIGMENT"},
 lipid:{class:"ENERGY STORAGE",title:"Intramuscular triglyceride",desc:"Lipid droplets and adipocytes can occur between fibres and fascicles. This control changes illustrative lipid-domain number and size, not a measured marbling score.",effect:"VISUAL EFFECT / LIPID DOMAIN DISTRIBUTION"},
 membrane:{class:"CELLULAR BOUNDARY",title:"Phospholipid membrane",desc:"The sarcolemma is a lipid-bilayer membrane around each muscle fibre. The control emphasises the fibre boundary; it is not an atomistic bilayer model.",effect:"VISUAL EFFECT / FIBRE BOUNDARY"},
 calcium:{class:"CONTRACTION REGULATION",title:"Calcium ions",desc:"Calcium regulates actin–myosin interaction through excitation–contraction coupling. The control changes a conceptual sarcomere-spacing display, not a force prediction.",effect:"VISUAL EFFECT / SARCOMERE SPACING"}
};
let profile=profiles.poultry[0], abundance=50, scale=100, molecule="myofibril", cutaway=false, sectionOrientation="whole", tissueLayer="all", showGrain=true;
let scene,camera,renderer,root,theta=.72,phi=1.16,radius=6.4,drag=false,autoRotate=true,lastX=0,lastY=0,downX=0,downY=0;
const viewport=$("maViewport");
function setText(){const p=profile,m=molecules[molecule];$("maSpeciesLatin").textContent=p.latin.toUpperCase();$("maSpeciesDesc").textContent=p.note;$("maViewTitle").textContent=p.name+" / skeletal muscle";$("maMolClass").textContent=m.class;$("maMolTitle").textContent=m.title;$("maMolDesc").textContent=m.desc;$("maMolEffect").textContent=m.effect;$("maAbundanceValue").textContent=abundance+" / 100";$("maScaleValue").textContent=scale+"%";$("maFibreReadout").textContent=Math.round(p.fiber*100)+" / 100";$("maMatrixReadout").textContent=Math.round(p.collagen*100)+" / 100";$("maLipidReadout").textContent=Math.round(p.fat*100)+" / 100";
const effects={myofibril:"Increasing the illustrative myofibril setting makes fibres appear more densely striated. This is a visual cue for contractile organisation, not a measurement of actin or myosin concentration.",collagen:"Increasing the collagen setting thickens and multiplies connective partitions around fascicles. Real connective-tissue mechanics depend on collagen type, crosslinks, orientation and post-mortem changes.",myoglobin:"The model changes muscle pigment intensity. Myoglobin concentration influences colour, but does not directly determine muscle-fibre diameter or fascicle shape.",lipid:"The model adds or enlarges lipid-domain droplets between bundles. This is not a validated prediction of marbling, adipocyte biology or intramuscular fat percentage.",membrane:"The model changes the visible boundary around fibres. It does not depict phospholipid headgroups, tails, membrane proteins or molecular packing.",calcium:"The model adjusts the displayed sarcomere spacing as a teaching metaphor for contraction state. It does not simulate calcium binding, cross-bridge cycling or muscle force."};
$("maInterpretation").textContent=effects[molecule]}
function init(){
 if(!window.THREE){viewport.innerHTML='<div class="nm-3d-loading">LOADING 3D ENGINE…</div>';return}
 try{
  scene=new THREE.Scene();scene.background=new THREE.Color(0x071012);scene.fog=new THREE.Fog(0x071012,12,24);
  camera=new THREE.PerspectiveCamera(38,1,.1,80);
  renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  renderer.localClippingEnabled=true;
  viewport.innerHTML="";viewport.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc6d6cf,0x30201c,1.5));
  const key=new THREE.DirectionalLight(0xffdfc2,2.1);key.position.set(4,7,8);scene.add(key);
  const rim=new THREE.DirectionalLight(0x6eaaa5,1.3);rim.position.set(-6,2,-5);scene.add(rim);
  root=new THREE.Group();scene.add(root);
  renderer.domElement.addEventListener("pointerdown",e=>{drag=true;lastX=downX=e.clientX;lastY=downY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
  renderer.domElement.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;theta-=dx*.008;phi=clamp(phi+dy*.008,.18,Math.PI-.18);lastX=e.clientX;lastY=e.clientY;cameraUpdate()});
  renderer.domElement.addEventListener("pointerup",()=>drag=false);renderer.domElement.addEventListener("pointercancel",()=>drag=false);
  renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();radius=clamp(radius+e.deltaY*.006,3.6,11);cameraUpdate()},{passive:false});
  const resize=()=>{if(!renderer)return;const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
  if(window.ResizeObserver){const ro=new ResizeObserver(resize);ro.observe(viewport)}
  window.addEventListener("resize",resize);resize();
  cameraUpdate();rebuild();
  (function loop(){if(!renderer)return;if(autoRotate&&!drag){theta+=.0014;cameraUpdate()}renderer.render(scene,camera);requestAnimationFrame(loop)})();
 }catch(error){
  console.error("NANO-MYO muscle 3D initialisation failed:",error);
  if(renderer){renderer.dispose();renderer=null}
  viewport.innerHTML="";
  const message=document.createElement("div");message.className="nm-3d-loading";
  message.textContent="3D MODEL COULD NOT START — "+(error&&error.message?error.message:"WEBGL INITIALISATION ERROR");
  viewport.appendChild(message);
 }
}
function cameraUpdate(){if(!camera)return;camera.position.set(radius*Math.sin(phi)*Math.sin(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.cos(theta));camera.lookAt(0,0,0)}
function applyExplorerView(){
 if(!root)return;
 const planes=sectionOrientation==="transverse"?[new THREE.Plane(new THREE.Vector3(1,0,0),0)]:sectionOrientation==="longitudinal"?[new THREE.Plane(new THREE.Vector3(0,0,1),0)]:sectionOrientation==="oblique"?[new THREE.Plane(new THREE.Vector3(.707,0,.707).normalize(),0)]:[];
 root.traverse(obj=>{
  if(obj.material){
   const mats=Array.isArray(obj.material)?obj.material:[obj.material];
   mats.forEach(m=>{m.clippingPlanes=planes;m.clipShadows=true;m.needsUpdate=true});
  }
  const t=obj.userData&&obj.userData.tissue;
  if(t==="grain"){obj.visible=showGrain;return}
  if(!t)return;
  if(t==="muscle-envelope"){obj.visible=tissueLayer==="all";return}
  obj.visible=tissueLayer==="all"||t===tissueLayer;
 });
 const readout=document.getElementById("maGrainDirection");
 if(readout)readout.textContent=sectionOrientation==="transverse"?"FIBRES / PERPENDICULAR TO CUT":sectionOrientation==="oblique"?"OBLIQUE SECTION / ~45°":"LONGITUDINAL / 0°";
 const desc=document.getElementById("maSectionDescription");
 if(desc){
  const sectionText=sectionOrientation==="whole"?"Whole specimen view.":sectionOrientation==="transverse"?"Transverse plane clips the specimen across its long axis, exposing a fibre cross-section.":sectionOrientation==="oblique"?"Oblique plane intersects the muscle at an angle, so fibre profiles appear diagonally sectioned.":"Longitudinal plane follows the specimen length and reveals the direction of the muscle fibres.";
  const layerText=tissueLayer==="all"?"All displayed tissue layers are available.":tissueLayer==="muscle"?"Showing contractile muscle fibres and their illustrative striation bands.":tissueLayer==="connective"?"Showing connective partitions and perimysial / outer connective cues.":tissueLayer==="fat"?"Showing illustrative adipose and intramuscular lipid domains only.":"Showing fibre boundary membranes only.";
  desc.textContent=sectionText+" "+layerText;
 }
 const cutButton=document.getElementById("maCutaway");
 if(cutButton){cutButton.setAttribute("aria-pressed",String(cutaway));cutButton.textContent=cutaway?"RESTORE FULL VIEW":"TOGGLE CUTAWAY"}
}

function clearRoot(){while(root.children.length){const o=root.children[0];root.remove(o);o.traverse?.(x=>{if(x.geometry)x.geometry.dispose();if(x.material){(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m.dispose())}})}}
function mat(color,rough=.72,transparent=false,opacity=1){return new THREE.MeshStandardMaterial({color,roughness:rough,transparent,opacity,side:THREE.DoubleSide})}
function cylinderBetween(group,a,b,r,color,material){const d=new THREE.Vector3().subVectors(b,a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),7,1),material||mat(color));mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());group.add(mesh);return mesh}
function rebuild(){
 if(!renderer||!root)return;clearRoot();
 const p=profile,ab=abundance/100,molScale=scale/100;
 const shape=p.shape||{kind:"oval",length:4.2,height:1,width:1.2,taper:.72,fullness:1,curve:.04};
 const xLength=shape.length;
 const crossScale=Math.min(shape.height/1.08,shape.width/1.58);
 const fiberRadius=(.075+p.fiber*.018)*crossScale*(molecule==="myofibril"?( .88+ab*.24)*molScale:1);
 const matrix=p.collagen*(molecule==="collagen"?.35+ab*1.3:1);
 const fat=p.fat*(molecule==="lipid"?.15+ab*1.8:1);
 const pigment=p.pigment*(molecule==="myoglobin"?( .2+ab*1.5)*molScale:1);
 const fiberColor=new THREE.Color(p.color).lerp(new THREE.Color(0x5e272c),clamp(pigment*.42,0,.48));
 const membrane=molecule==="membrane"?( .012+ab*.018)*molScale:.009;
 const sarco=molecule==="calcium"?( .84+ab*.34)*molScale:1;
 // The specimen is an irregular, tapered muscle section rather than a rectangular bundle tray.
 // Build an organic breast-shaped envelope around densely packed fascicles.
 const envelopeGeo=new THREE.BufferGeometry(),verts=[],indices=[];
 const rings=36,sides=56;
 for(let i=0;i<=rings;i++){
  const t=i/rings,phase=Math.PI*t;
  const endTaper=Math.pow(Math.sin(phase),shape.taper);
  const shoulder=1+shape.curve*Math.sin(phase*2);
  const fullness=shape.fullness*(.94+.06*Math.sin(phase*2));
  const ry=shape.height*endTaper*shoulder*fullness;
  const rz=shape.width*endTaper*(.96+.04*Math.cos(phase*2))*fullness;
  const x=(t-.5)*xLength;
  const breastBias=shape.kind==="breast"?.12*Math.sin(phase*1.2):0;
  const centerY=breastBias+shape.curve*Math.sin(phase*2);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2;
   const organic=1+.012*Math.sin(a*4+phase*3)+.009*Math.cos(a*3-phase*4);
   const crossSection=shape.kind==="breast"?1-.12*Math.max(0,Math.cos(a)):shape.kind==="fish"?.96+.04*Math.cos(a):1;
   verts.push(x,centerY+Math.cos(a)*ry*organic*crossSection,Math.sin(a)*rz*organic);
  }
 }
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
  const a=i*(sides+1)+j,b=a+sides+1;
  indices.push(a,b,a+1,b,b+1,a+1);
 }
 envelopeGeo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));
 envelopeGeo.setIndex(indices);envelopeGeo.computeVertexNormals();
 const envelopeMat=new THREE.MeshStandardMaterial({color:new THREE.Color(p.color).lerp(new THREE.Color(0xe0b9a5),.34),roughness:.96,metalness:0,transparent:cutaway,opacity:cutaway?.10:1,side:THREE.DoubleSide,depthWrite:!cutaway});
 const envelope=new THREE.Mesh(envelopeGeo,envelopeMat);envelope.userData.tissue="muscle-envelope";root.add(envelope);
 // A fine outer connective-tissue rim gives the specimen a recognisable cut-meat silhouette.
 const rimMat=mat(0xe0c9ad,.9,true,cutaway?.12:.34);
 const rimGeo=new THREE.BufferGeometry(),rimPts=[];
 for(let j=0;j<=64;j++){const a=j/64*Math.PI*2;rimPts.push(new THREE.Vector3(0,.98*Math.cos(a),1.43*Math.sin(a)))}
 const rimLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts),new THREE.LineBasicMaterial({color:0xd8c4a7,transparent:true,opacity:cutaway?.18:.48}));
 rimLine.position.x=-xLength*.47;rimLine.userData.tissue="connective";root.add(rimLine);
 // Keep the default specimen as one continuous piece of muscle. Internal fascicles,
 // fibre cylinders and lipid domains are only rendered in the deliberate cutaway view.
 if(cutaway){
  // Fascicles are packed in a rounded cross-section, with ten separately visible fibres per fascicle.
  const centers=[];
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
   const y=(row*.405+(Math.abs(col)%2)*.10)*(shape.height/1.08),z=col*.59*(shape.width/1.58);
   if((y/1.03)**2+(z/1.48)**2<.94)centers.push({y,z});
  }
  const fibreMat=mat(fiberColor,.78),sheathMat=mat(0xe0c9a6,.85,true,cutaway?.16:.30);
  centers.forEach((c,bi)=>{
   const bundle=new THREE.Group();
   const bundleR=.285*crossScale*(1+matrix*.10)*(molecule==="collagen"?molScale:1);
   const bundleLen=xLength*(.86+((bi*7)%5)*.025);
   const sheath=new THREE.Mesh(new THREE.CylinderGeometry(bundleR*.98,bundleR,bundleLen,12,1,true),sheathMat);
   sheath.rotation.z=Math.PI/2;sheath.position.set(0,c.y,c.z);sheath.userData.tissue="connective";bundle.add(sheath);
   for(let fi=0;fi<10;fi++){
    const angle=fi*Math.PI*2/9,off=fi===0?0:.155;
    const fy=c.y+(fi===0?0:Math.cos(angle)*off);
    const fz=c.z+(fi===0?0:Math.sin(angle)*off);
    const r=fiberRadius*(.88+((fi+bi)%4)*.045);
    const len=bundleLen*(.91+((fi*3+bi)%5)*.018);
    const leanY=Math.sin(bi*.8+fi)*.035,leanZ=Math.cos(bi*.65+fi)*.035;
    const fibre=new THREE.Mesh(new THREE.CylinderGeometry(r*.94,r,len,8,1),fibreMat);
    fibre.position.set(leanY*.5,fy,fz+leanZ*.5);
    fibre.rotation.z=Math.PI/2+leanY*.10;fibre.rotation.y=leanZ*.10;fibre.userData.tissue="muscle";bundle.add(fibre);
    const boundary=new THREE.Mesh(new THREE.CylinderGeometry(r+membrane,r+membrane,len+.012,7,1,true),mat(0xe3c9a5,.85,true,cutaway?.07:.16));
    boundary.position.copy(fibre.position);boundary.rotation.copy(fibre.rotation);boundary.userData.tissue="membrane";bundle.add(boundary);
    const bands=molecule==="myofibril"?Math.max(2,Math.round(3+ab*5)):2;
    for(let k=0;k<bands;k++){
     const xx=-len*.42+(k/Math.max(1,bands-1))*len*.84;
     const band=new THREE.Mesh(new THREE.CylinderGeometry(r*1.015,r*1.015,.018*sarco,7),mat(0xf1c0a5,.7,true,.38));
     band.rotation.z=Math.PI/2+leanY*.10;band.rotation.y=leanZ*.10;band.position.set(fibre.position.x+xx,fy,fz+leanZ*.5);band.userData.tissue="muscle";bundle.add(band);
    }
   }
   root.add(bundle);
  });
  // Perimysial connective seams run between fascicles; these are intentionally subtle.
  const seamMat=mat(0xe3d0b2,.9,true,clamp(.10+matrix*.22,.10,.42));
  for(let i=0;i<centers.length;i++){
   const c=centers[i];
   const strand=new THREE.Mesh(new THREE.CylinderGeometry(.012+matrix*.012,.018+matrix*.014,xLength*.78,5,1),seamMat);
   strand.rotation.z=Math.PI/2;strand.position.set(0,c.y+.25,c.z+.25);strand.userData.tissue="connective";root.add(strand);
  }
  // Intramuscular lipid domains sit in the connective spaces between fascicles.
  const lipidCount=Math.round(10+fat*54);
  for(let i=0;i<lipidCount;i++){
   const x=((i*37)%101)/101*3.5-1.75,y=((i*19)%97)/97*1.75-.875,z=((i*53)%103)/103*2.6-1.3;
   if((y/1.02)**2+(z/1.48)**2>1)continue;
   const r=(.025+fat*.045+((i%4)*.006))*(molecule==="lipid"?molScale:1);
   const droplet=new THREE.Mesh(new THREE.SphereGeometry(r,7,5),mat(0xe0b96b,.42));
   droplet.position.set(x,y,z);droplet.userData.tissue="fat";root.add(droplet);
  }
  // Fish and snake presets retain a subtle myotomal partition cue.
  if(p.segmented){for(let i=-2;i<=2;i++){
   const plate=new THREE.Mesh(new THREE.BoxGeometry(.018,1.35,2.35),mat(0xcbb89a,.9,true,.12));
   plate.position.x=i*.78;plate.userData.tissue="connective";root.add(plate);
  }}
 
 }
 // Grain axis is a directional reference, not an anatomical fibre count.
 if(showGrain){
  const axis=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,shape.height*1.22,0),xLength*.42,0xe0b96b,.18,.10);
  axis.userData.tissue="grain";root.add(axis);
 }
 // No display plinth: the specimen floats as a cut of muscle tissue.
 applyExplorerView();
 renderer.render(scene,camera);
}
function loadGroup(){const group=$("maGroup").value;const list=profiles[group];$("maSpecies").innerHTML=list.map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join("");profile=list[0];setText();rebuild()}
$("maGroup").addEventListener("change",loadGroup);
$("maSpecies").addEventListener("change",()=>{profile=profiles[$("maGroup").value].find(p=>p.id===$("maSpecies").value)||profiles.poultry[0];setText();rebuild()});
$("maMolecule").addEventListener("change",()=>{molecule=$("maMolecule").value;setText();rebuild()});
$("maAbundance").addEventListener("input",()=>{abundance=Number($("maAbundance").value);setText();rebuild()});
$("maScale").addEventListener("input",()=>{scale=Number($("maScale").value);setText();rebuild()});
$("maReset").addEventListener("click",()=>{theta=.72;phi=1.16;radius=6.4;cameraUpdate()});
$("maAutoRotate").addEventListener("click",()=>{autoRotate=!autoRotate;$("maAutoRotate").setAttribute("aria-pressed",String(autoRotate));$("maAutoRotate").textContent="AUTO ROTATE: "+(autoRotate?"ON":"OFF")});
$("maCutaway").addEventListener("click",()=>{cutaway=!cutaway;if(!cutaway&&tissueLayer!=="all"){tissueLayer="all";$("maTissueLayer").value="all"}sectionOrientation=cutaway?"longitudinal":"whole";$("maCutOrientation").value=sectionOrientation;rebuild()});
$("maCutOrientation").addEventListener("change",()=>{sectionOrientation=$("maCutOrientation").value;cutaway=sectionOrientation!=="whole"||tissueLayer!=="all";rebuild()});
$("maTissueLayer").addEventListener("change",()=>{tissueLayer=$("maTissueLayer").value;cutaway=sectionOrientation!=="whole"||tissueLayer!=="all";if(tissueLayer!=="all"&&sectionOrientation==="whole"){sectionOrientation="longitudinal";$("maCutOrientation").value=sectionOrientation}rebuild()});
$("maShowGrain").addEventListener("change",()=>{showGrain=$("maShowGrain").checked;rebuild()});
loadGroup();setText();
if(window.THREE){init()}
else{
 viewport.innerHTML='<div class="nm-3d-loading">LOADING 3D ENGINE / FALLBACK…</div>';
 window.addEventListener("nano-myo-three-ready",()=>{if(window.THREE&&!renderer)init()},{once:true});
 window.addEventListener("nano-myo-three-failed",()=>{viewport.innerHTML='<div class="nm-3d-loading">3D ENGINE COULD NOT LOAD. CHECK NETWORK ACCESS AND WEBGL SUPPORT.</div>'},{once:true});
}
})();
