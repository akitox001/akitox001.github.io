(() => {
"use strict";
const root=document.getElementById("cultivatedIntelligenceRoot");
if(!root)return;
const state={format:"fibrous",scaffold:"edible",fat:"integrated"};
const definitions={
format:{
fibrous:{label:"Fibrous cut",title:"Structured muscle with an integrated fat phase",question:"Can aligned tissue organisation be achieved?",lens:"Fibre direction, bite and water retention",risk:"Whether the matrix remains edible and structurally coherent"},
minced:{label:"Minced",title:"A distributed muscle-cell food matrix",question:"Can cell-derived material form a consistent particulate matrix?",lens:"Binding, juiciness, particle size and cooking loss",risk:"Whether cell composition and matrix binding deliver a consistent cooked product"},
hybrid:{label:"Hybrid",title:"A hybrid matrix combining cultivated and other food components",question:"How do cultivated cells contribute within a composite formulation?",lens:"Ingredient functionality, flavour balance and matrix stability",risk:"Whether component interfaces remain stable through processing and cooking"}
},
scaffold:{
edible:{label:"Edible scaffold",title:"A food-compatible structural support",text:"An edible scaffold is considered part of the final food architecture. Its material properties, degradation or persistence, sensory neutrality and food suitability need to be assessed.",risk:"Whether the matrix remains edible and structurally coherent"},
microcarrier:{label:"Microcarrier",title:"Cell expansion supported by microcarriers",text:"Microcarriers can provide surface area for adherent cell systems. Their downstream separation, retention, food suitability and contribution to final texture must be considered.",risk:"Whether carrier material is retained, removed or suitable in the final product"},
self:{label:"Self-organised",title:"Tissue organisation without an added scaffold",text:"A self-organised approach relies on cell-produced matrix and tissue assembly. The resulting thickness, alignment, transport limitations and mechanical integrity remain key questions.",risk:"Whether cell-produced matrix can support the intended tissue dimensions"}
},
fat:{
integrated:{label:"Integrated",title:"Muscle and adipose phases organised together",text:"An integrated adipose contribution aims to distribute fat within or between muscle regions. Spatial distribution, lipid composition and stability require direct characterisation.",risk:"Whether fat distribution resembles the intended product architecture"},
separate:{label:"Separate phase",title:"A distinct fat component in a composite product",text:"A separate fat phase can be formulated alongside the muscle-derived component. Emulsion or particle stability, flavour release, mouthfeel and cooking behaviour become central food-science questions.",risk:"Whether the fat phase remains stable and sensorially integrated"},
none:{label:"Not included",title:"A muscle-focused concept without an adipose phase",text:"A muscle-focused design simplifies the initial matrix but may not reproduce the flavour, juiciness or cooking behaviour associated with fat-containing products.",risk:"Whether the intended product can meet its sensory target without an adipose contribution"}
}
};
const $=id=>document.getElementById(id);
function update(){
const f=definitions.format[state.format],s=definitions.scaffold[state.scaffold],a=definitions.fat[state.fat];
const tag=[f.label,s.label,a.label].join(" / ").toUpperCase();
$("cultivatedConceptTag").textContent=tag;
$("cultivatedConceptTitle").textContent=state.format==="fibrous"&&state.scaffold==="edible"&&state.fat==="integrated"?f.title:
state.format==="minced"&&state.scaffold==="microcarrier"&&state.fat==="separate"?"A particulate cultivated component with a separate fat phase":
state.format==="hybrid"&&state.scaffold==="self"&&state.fat==="none"?"A scaffold-free hybrid concept without an added fat phase":f.title;
$("cultivatedConceptText").textContent=f.label+". "+s.text+" "+a.text;
$("cultivatedQuestion").textContent=f.question;
$("cultivatedLens").textContent=f.lens;
$("cultivatedRisk").textContent=[s.risk,a.risk].filter((v,i,x)=>x.indexOf(v)===i).join("; ");
root.querySelectorAll("[data-cult-format]").forEach(b=>{const active=b.dataset.cultFormat===state.format;b.classList.toggle("is-active",active);b.setAttribute("aria-pressed",String(active))});
root.querySelectorAll("[data-cult-scaffold]").forEach(b=>{const active=b.dataset.cultScaffold===state.scaffold;b.classList.toggle("is-active",active);b.setAttribute("aria-pressed",String(active))});
root.querySelectorAll("[data-cult-fat]").forEach(b=>{const active=b.dataset.cultFat===state.fat;b.classList.toggle("is-active",active);b.setAttribute("aria-pressed",String(active))});
}
root.addEventListener("click",event=>{
const b=event.target.closest("button[data-cult-format],button[data-cult-scaffold],button[data-cult-fat]");
if(!b)return;
if(b.dataset.cultFormat)state.format=b.dataset.cultFormat;
if(b.dataset.cultScaffold)state.scaffold=b.dataset.cultScaffold;
if(b.dataset.cultFat)state.fat=b.dataset.cultFat;
update();
});
update();
})();