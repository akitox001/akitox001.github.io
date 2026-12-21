(() => {
"use strict";
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const profiles={
 fish:[
  {id:"salmon",name:"Atlantic salmon",latin:"Salmo salar",note:"Segmented myotomal musculature with pale connective partitions; fibre dimensions and lipid distribution vary by muscle region and production history.",fiber:0.72,angle:0.08,collagen:0.38,fat:0.48,pigment:0.72,segmented:true,color:0xb96d61},
  {id:"tuna",name:"Yellowfin tuna",latin:"Thunnus albacares",note:"A strongly swimming pelagic fish with substantial red and white muscle specialisation; this simplified preset represents white axial muscle.",fiber:0.82,angle:0.06,collagen:0.42,fat:0.2,pigment:0.86,segmented:true,color:0x9e514b},
  {id:"cod",name:"Atlantic cod",latin:"Gadus morhua",note:"White muscle is organised into myotomes separated by connective tissue sheets; the drawing is a generic axial-muscle abstraction.",fiber:0.66,angle:0.12,collagen:0.3,fat:0.12,pigment:0.24,segmented:true,color:0xc18a80}
 ],
 poultry:[
  {id:"chicken",name:"Chicken",latin:"Gallus gallus domesticus",note:"Skeletal muscle with fascicles and fibres; breast and leg muscles differ in fibre-type composition and myoglobin content.",fiber:0.62,angle:0.13,collagen:0.28,fat:0.2,pigment:0.28,segmented:false,color:0xc18b7b},
  {id:"turkey",name:"Turkey",latin:"Meleagris gallopavo",note:"Skeletal muscle organisation varies between breast and leg; this profile represents a generic breast-muscle view.",fiber:0.7,angle:0.1,collagen:0.3,fat:0.18,pigment:0.25,segmented:false,color:0xc18b7b},
  {id:"duck",name:"Duck",latin:"Anas platyrhynchos domesticus",note:"Locomotor muscle often has greater oxidative character than poultry breast muscle; intramuscular lipid varies by muscle and husbandry.",fiber:0.7,angle:0.15,collagen:0.36,fat:0.38,pigment:0.56,segmented:false,color:0xa85c50}
 ],
 red:[
  {id:"beef",name:"Beef / cattle",latin:"Bos taurus",note:"Skeletal muscle fascicles embedded in endomysial and perimysial connective tissue; fibre type and collagen crosslinking vary with muscle and age.",fiber:0.82,angle:0.18,collagen:0.52,fat:0.55,pigment:0.72,segmented:false,color:0x9c5148},
  {id:"lamb",name:"Lamb / sheep",latin:"Ovis aries",note:"Fascicular skeletal muscle with muscle-specific fibre and connective-tissue variation; intramuscular fat is not uniform across cuts.",fiber:0.76,angle:0.16,collagen:0.48,fat:0.42,pigment:0.66,segmented:false,color:0xa85c50},
  {id:"pork",name:"Pork / domestic pig",latin:"Sus scrofa domesticus",note:"Porcine skeletal muscle has mixed fibre populations; colour and lipid distribution depend strongly on muscle and production conditions.",fiber:0.74,angle:0.14,collagen:0.4,fat:0.48,pigment:0.48,segmented:false,color:0xb66d62}
 ],
 game:[
  {id:"venison",name:"Venison / deer",latin:"Cervidae (representative)",note:"Wild and farmed deer muscles vary by species, locomotor use and age; this is a generalised skeletal-muscle layout, not a species-specific histology.",fiber:0.78,angle:0.22,collagen:0.46,fat:0.22,pigment:0.78,segmented:false,color:0x88453e},
  {id:"wildboar",name:"Wild boar",latin:"Sus scrofa",note:"Wild boar skeletal muscle is represented as a generalised suid fascicular architecture; activity and age influence fibre and connective-tissue traits.",fiber:0.78,angle:0.2,collagen:0.5,fat:0.24,pigment:0.68,segmented:false,color:0x985047},
  {id:"rabbit",name:"Rabbit",latin:"Oryctolagus cuniculus",note:"Rabbit muscles show muscle-dependent fibre-type differences; this profile is a teaching reference for mammalian fascicular organisation.",fiber:0.58,angle:0.14,collagen:0.34,fat:0.14,pigment:0.34,segmented:false,color:0xb87970}
 ],
 reptile:[
  {id:"crocodile",name:"Saltwater crocodile",latin:"Crocodylus porosus",note:"Reptilian skeletal muscle organisation is not identical to mammalian meat muscle; this is a generic fibre-bundle visual, not a crocodilian histology reconstruction.",fiber:0.9,angle:0.24,collagen:0.46,fat:0.18,pigment:0.34,segmented:false,color:0x9b7660},
  {id:"iguana",name:"Green iguana",latin:"Iguana iguana",note:"A reptilian reference profile. Muscle architecture, fibre composition and thermal physiology differ from endothermic livestock.",fiber:0.72,angle:0.2,collagen:0.4,fat:0.12,pigment:0.3,segmented:false,color:0x8b986b},
  {id:"python",name:"Python",latin:"Pythonidae (representative)",note:"A representative reptile profile only. Axial locomotor muscle is arranged for trunk movement; the model does not resolve snake-specific myomere geometry.",fiber:0.68,angle:0.3,collagen:0.42,fat:0.1,pigment:0.26,segmented:true,color:0x9a9162}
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
let profile=profiles.poultry[0], abundance=50, scale=100, molecule="myofibril", cutaway=false;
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
function clearRoot(){while(root.children.length){const o=root.children[0];root.remove(o);o.traverse?.(x=>{if(x.geometry)x.geometry.dispose();if(x.material){(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m.dispose())}})}}
function mat(color,rough=.72,transparent=false,opacity=1){return new THREE.MeshStandardMaterial({color,roughness:rough,transparent,opacity,side:THREE.DoubleSide})}
function cylinderBetween(group,a,b,r,color,material){const d=new THREE.Vector3().subVectors(b,a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),7,1),material||mat(color));mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());group.add(mesh);return mesh}
function rebuild(){
 if(!renderer||!root)return;clearRoot();
 const p=profile,ab=abundance/100;
 const molScale=scale/100;
 const fiberRadius=(.105+p.fiber*.032)*(molecule==="myofibril"?( .82+ab*.38)*molScale:1);
 const matrix=p.collagen*(molecule==="collagen"?.35+ab*1.3:1);
 const fat=p.fat*(molecule==="lipid"?.15+ab*1.8:1);
 const pigment=p.pigment*(molecule==="myoglobin"?( .2+ab*1.5)*molScale:1);
 const fiberColor=new THREE.Color(p.color).lerp(new THREE.Color(0x5e272c),clamp(pigment*.42,0,.48));
 const membrane=molecule==="membrane"?( .018+ab*.025)*molScale:.018;
 const sarco=molecule==="calcium"?( .84+ab*.34)*molScale:1;
 const xLength=4.5;
 // Four-by-four fascicle field; each fascicle contains one central and six peripheral muscle fibres.
 const rows=4,cols=4;
 const fibers=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const bundle=new THREE.Group(),cx=(col-(cols-1)/2)*.88,cz=(row-(rows-1)/2)*.88;
  const bundleRadius=.39*(1+matrix*.12)*(molecule==="collagen"?molScale:1);
  const sheath=new THREE.Mesh(new THREE.CylinderGeometry(bundleRadius,bundleRadius,xLength+0.08,10,1,true),mat(0xd4b995,.8,true,cutaway?.22:.5));
  sheath.rotation.z=Math.PI/2;sheath.position.set(cx,0,cz);bundle.add(sheath);
  for(let fi=0;fi<7;fi++){
   const ang=(fi-1)*Math.PI*2/6,off=fi===0?0:.165;
   const fy=fi===0?0:Math.cos(ang)*off,fz=fi===0?0:Math.sin(ang)*off;
   const radiusF=fiberRadius*(.82+((fi+col+row)%3)*.07);
   const fiber=new THREE.Mesh(new THREE.CylinderGeometry(radiusF,radiusF,xLength*(p.segmented?.72:1),9,1),mat(fiberColor));
   fiber.rotation.z=Math.PI/2;fiber.position.set(cx,fy+Math.sin(col*.6)*.07,cz+fz);bundle.add(fiber);
   const boundary=new THREE.Mesh(new THREE.CylinderGeometry(radiusF+membrane,radiusF+membrane,xLength*(p.segmented?.72:1)+.015,8,1,true),mat(0xd5b68b,.8,true,cutaway?.1:.25));boundary.rotation.z=Math.PI/2;boundary.position.copy(fiber.position);bundle.add(boundary);
   const bands=molecule==="myofibril"?Math.max(2,Math.round(3+ab*6)):3;
   for(let k=0;k<bands;k++){const xx=-xLength*.42+(k/(Math.max(1,bands-1)))*xLength*.84;const band=new THREE.Mesh(new THREE.CylinderGeometry(radiusF*1.015,radiusF*1.015,.025*sarco,8),mat(0xf0b29a,.65,true,.48));band.rotation.z=Math.PI/2;band.position.set(cx+xx,fy+Math.sin(col*.6)*.07,cz+fz);bundle.add(band)}
   fibers.push({x:cx,y:fy,z:cz+fz,r:radiusF});
  }
  root.add(bundle);
 }
 // Connective partitions between fascicles: stylised endomysial / perimysial sheets.
 const connectiveMat=mat(0xd6c09a,.85,true,clamp(.12+matrix*.35,.12,.72));
 for(let i=0;i<5;i++){const z=(i-2)*.72;const sheet=new THREE.Mesh(new THREE.BoxGeometry(xLength+.15,.018+matrix*.07, .025+matrix*.05),connectiveMat);sheet.position.set(0,.34,z);root.add(sheet)}
 // Lipid domains sit between bundles; they are not attached to contractile filaments.
 const lipidCount=Math.round(4+fat*38);
 for(let i=0;i<lipidCount;i++){const x=((i*37)%100)/100*3.3-1.65,y=((i*19)%100)/100*.85-.42,z=((i*53)%100)/100*2.3-1.15;const r=(.035+fat*.07+((i%4)*.008))*(molecule==="lipid"?molScale:1);const droplet=new THREE.Mesh(new THREE.SphereGeometry(r,7,5),mat(0xe0b96b,.38));droplet.position.set(x,y,z);root.add(droplet)}
 // Species-dependent myotome segmentation shown as faint transverse partitions.
 if(p.segmented){for(let i=-2;i<=2;i++){const plate=new THREE.Mesh(new THREE.BoxGeometry(.025,1.35,2.7),mat(0xcbb89a,.9,true,.22));plate.position.x=i*.78;root.add(plate)}}
 // A neutral base plate anchors the tissue volume.
 const base=new THREE.Mesh(new THREE.BoxGeometry(5.15,.035,4.15),mat(0x233435));base.position.y=-.66;root.add(base);
 if(cutaway){root.children.forEach((o,i)=>{if(i%2===0&&o.material){o.material.transparent=true;o.material.opacity=.3}})}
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
$("maCutaway").addEventListener("click",()=>{cutaway=!cutaway;$("maCutaway").setAttribute("aria-pressed",String(cutaway));$("maCutaway").textContent=cutaway?"RESTORE FULL VIEW":"TOGGLE CUTAWAY";rebuild()});
loadGroup();setText();
if(window.THREE){init()}
else{
 viewport.innerHTML='<div class="nm-3d-loading">LOADING 3D ENGINE / FALLBACK…</div>';
 window.addEventListener("nano-myo-three-ready",()=>{if(window.THREE&&!renderer)init()},{once:true});
 window.addEventListener("nano-myo-three-failed",()=>{viewport.innerHTML='<div class="nm-3d-loading">3D ENGINE COULD NOT LOAD. CHECK NETWORK ACCESS AND WEBGL SUPPORT.</div>'},{once:true});
}
})();
