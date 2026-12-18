(() => {
"use strict";
const KEY="akito-nano-myo-lab-v1";
const $=(id)=>document.getElementById(id);
const assays={
  particle_size:{label:"LNP particle diameter",unit:"nm"},
  pdi:{label:"LNP polydispersity index (PDI)",unit:"unitless"},
  zeta:{label:"LNP zeta potential",unit:"mV"},
  encapsulation:{label:"mRNA encapsulation efficiency",unit:"%"},
  rna_integrity:{label:"mRNA integrity",unit:"%"},
  viability:{label:"Cell viability",unit:"%"},
  uptake:{label:"Reporter-positive cells / delivery readout",unit:"%"},
  mfi:{label:"Reporter mean fluorescence intensity",unit:"instrument units"},
  myod1:{label:"MYOD1 transcript / expression",unit:"fold vs reference"},
  myf5:{label:"MYF5 transcript / expression",unit:"fold vs reference"},
  myog:{label:"MYOG transcript / expression",unit:"fold vs reference"},
  myh6:{label:"MYH6 transcript / expression",unit:"fold vs reference"},
  myhc:{label:"MYHC protein / expression",unit:"fold vs reference"},
  mck:{label:"MCK transcript / expression",unit:"fold vs reference"},
  desmin:{label:"DESMIN protein / expression",unit:"fold vs reference"},
  six1:{label:"SIX1 transcript / expression",unit:"fold vs reference"},
  thy1:{label:"THY-1 fibroblast-associated marker",unit:"fold vs reference"},
  col1a1:{label:"COL1A1 / collagen-associated expression",unit:"fold vs reference"},
  fusion:{label:"Myogenic fusion index",unit:"%"},
  expansion:{label:"Cell expansion relative to baseline",unit:"fold"},
  cell_count:{label:"Total viable cell count",unit:"cells"},
  scaffold_porosity:{label:"Scaffold porosity",unit:"%"}
};
const groups=[
  {id:"untreated",code:"G01",name:"Untreated fibroblast baseline",role:"Baseline cell state; defines starting expression and morphology."},
  {id:"empty_lnp",code:"G02",name:"Empty LNP control",role:"Separates carrier-associated effects from cargo-associated effects."},
  {id:"reporter_lnp",code:"G03",name:"Reporter mRNA-LNP control",role:"Assesses delivery-associated expression without the MYOD1 hypothesis."},
  {id:"myod1_lnp",code:"G04",name:"MYOD1 mRNA-LNP test group",role:"Primary experimental group for the myogenic hypothesis."},
  {id:"myod1_non_lnp",code:"G05",name:"MYOD1 mRNA / non-LNP benchmark",role:"Optional delivery-method comparator; design with the partner laboratory."},
  {id:"myoblast_ref",code:"G06",name:"Chicken myoblast reference",role:"Myogenic positive reference for assay and phenotype interpretation."}
];
const phases=[
  "Authenticate cell model, provenance and mycoplasma / contamination status.",
  "Approve the study plan, biosafety review, sample coding and data-management rules.",
  "Predefine controls, biological replicates, endpoints and exclusion criteria.",
  "Qualify the delivery platform and assay methods with the laboratory.",
  "Pre-register analysis decisions and acceptance criteria before outcome review."
];
const fresh=()=>({version:1,design:{title:"NANO-MYO / Avian myogenic reprogramming",code:"NMY-001",cellModel:"Chicken embryonic fibroblasts — authenticated model",stage:"Concept / planning",objective:"Evaluate whether transient LNP-mediated MYOD1 mRNA delivery can induce a validated myogenic phenotype in avian fibroblasts.",hypothesis:"Compared with matched controls, the MYOD1 mRNA-LNP group may show increased myogenic marker expression and myogenic morphology while maintaining acceptable cell viability.",primaryEndpoint:"Pre-specified myogenic phenotype composite supported by MYOG / MYHC protein or transcript evidence, morphology and cell viability.",confounders:""},enabledGroups:["untreated","empty_lnp","reporter_lnp","myod1_lnp","myoblast_ref"],phases:[],measurements:[],notes:[]});
let state=fresh();
const esc=(v)=>String(v==null?"":v).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function status(message){$("saveState").textContent=message}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));status("SAVED LOCALLY / "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));renderStatus();return true}catch(e){status("SAVE FAILED / EXPORT BACKUP");return false}}
function load(){try{const raw=JSON.parse(localStorage.getItem(KEY)||"null");if(!raw)return;const base=fresh();state={...base,...raw,design:{...base.design,...(raw.design||{})},enabledGroups:Array.isArray(raw.enabledGroups)?raw.enabledGroups:base.enabledGroups,phases:Array.isArray(raw.phases)?raw.phases:[],measurements:Array.isArray(raw.measurements)?raw.measurements:[],notes:Array.isArray(raw.notes)?raw.notes:[]}}catch(e){state=fresh();status("LOCAL DATA COULD NOT BE READ")}}
function renderStatus(){$("measurementCount").textContent=String(state.measurements.length).padStart(2,"0");$("noteCount").textContent=String(state.notes.length).padStart(2,"0");$("phaseCount").textContent=state.phases.length+" / "+phases.length;$("statusLabel").textContent=state.design.stage.toUpperCase()}
function renderDesign(){const d=state.design;Object.keys({studyTitle:1,studyCode:1,cellModel:1,studyStage:1,studyObjective:1,studyHypothesis:1,primaryEndpoint:1,confounders:1}).forEach((id)=>{$(id).value=d[({studyTitle:"title",studyCode:"code",cellModel:"cellModel",studyStage:"stage",studyObjective:"objective",studyHypothesis:"hypothesis",primaryEndpoint:"primaryEndpoint",confounders:"confounders"})[id]]||""});$("groupList").innerHTML=groups.map(g=>'<label class="nm-group"><input type="checkbox" data-group="'+g.id+'" '+(state.enabledGroups.includes(g.id)?"checked":"")+'><span><small class="nm-group-code">'+g.code+'</small><strong>'+g.name+'</strong><small>'+g.role+'</small></span></label>').join("");$("phaseList").innerHTML=phases.map((p,i)=>'<label class="nm-check '+(state.phases.includes(i)?"is-done":"")+'"><input type="checkbox" data-phase="'+i+'" '+(state.phases.includes(i)?"checked":"")+'> <span>'+esc(p)+'</span></label>').join("");renderGroupSelect()}
function collectDesign(){return{title:$("studyTitle").value.trim(),code:$("studyCode").value.trim(),cellModel:$("cellModel").value,stage:$("studyStage").value,objective:$("studyObjective").value.trim(),hypothesis:$("studyHypothesis").value.trim(),primaryEndpoint:$("primaryEndpoint").value.trim(),confounders:$("confounders").value.trim()}}
function renderGroupSelect(){const sel=$("measureGroup"),current=sel.value,available=groups.filter(g=>state.enabledGroups.includes(g.id));sel.innerHTML=available.map(g=>'<option value="'+g.id+'">'+g.code+' / '+g.name+'</option>').join("");if(!available.length)sel.innerHTML='<option value="">Enable at least one group in Study Design</option>';else if(available.some(g=>g.id===current))sel.value=current}
function renderAssays(){const html=Object.keys(assays).map(k=>'<option value="'+k+'">'+assays[k].label+'</option>').join("");$("measureAssay").innerHTML=html;$("chartAssay").innerHTML=html;updateUnit()}
function updateUnit(){const a=assays[$("measureAssay").value];$("measureUnit").textContent=a?a.unit:"Select an assay";if($("chartAssay")&&$("measureAssay"))$("chartAssay").value=$("chartAssay").value||$("measureAssay").value}
function addMeasure(e){e.preventDefault();if(!state.enabledGroups.includes($("measureGroup").value)){status("ENABLE AN EXPERIMENTAL GROUP FIRST");return}const assay=$("measureAssay").value,value=Number($("measureValue").value);if(!assays[assay]||!Number.isFinite(value)){status("CHECK ASSAY AND VALUE");return}state.measurements.push({id:"m-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),date:$("measureDate").value||today(),group:$("measureGroup").value,assay:assay,sample:$("sampleId").value.trim(),value:value,unit:assays[assay].unit,method:$("measureMethod").value.trim(),notes:$("measureNotes").value.trim(),loggedAt:new Date().toISOString()});$("measurementForm").reset();$("measureDate").value=today();updateUnit();renderData();save()}
function renderData(){const body=$("measurementRows");if(!state.measurements.length){body.innerHTML='<tr><td colspan="7" class="nm-empty-row">No measurements logged. The register intentionally starts empty.</td></tr>'}else{body.innerHTML=state.measurements.slice().reverse().map(m=>{const g=groups.find(x=>x.id===m.group);return '<tr><td>'+esc(m.date)+'</td><td>'+esc(g?g.code+" / "+g.name:m.group)+'</td><td>'+esc(assays[m.assay]?assays[m.assay].label:m.assay)+'</td><td>'+esc(m.sample)+'</td><td>'+esc(m.value)+' '+esc(m.unit)+'</td><td>'+esc([m.method,m.notes].filter(Boolean).join(" / ")||"—")+'</td><td><button class="nm-delete" type="button" data-delete-measure="'+esc(m.id)+'" aria-label="Delete measurement">×</button></td></tr>'}).join("")}renderChart();renderStatus()}
function drawChart(){
const canvas=$("measurementChart"),ctx=canvas.getContext("2d"),width=canvas.clientWidth||700,height=260,dpr=window.devicePixelRatio||1;
canvas.width=width*dpr;canvas.height=height*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,width,height);
const assay=$("chartAssay").value,subset=state.measurements.filter(m=>m.assay===assay);
const palette=["#087f8c","#3685b5","#e47759","#5d6bb1","#76a98f","#c18b42"];
if(!subset.length){$("chartEmpty").hidden=false;$("chartSummary").textContent="NO DATA TO SUMMARISE";return}
const means=groups.filter(g=>state.enabledGroups.includes(g.id)).map(g=>({group:g,values:subset.filter(m=>m.group===g.id).map(m=>m.value)})).filter(x=>x.values.length).map(x=>({...x,mean:x.values.reduce((a,b)=>a+b,0)/x.values.length}));
if(!means.length){$("chartEmpty").hidden=false;$("chartSummary").textContent="NO ENABLED GROUPS HAVE DATA";return}
$("chartEmpty").hidden=true;
const left=58,right=width-18,top=18,bottom=height-48,plotH=bottom-top;
const minVal=Math.min(0,...means.map(x=>x.mean)),maxVal=Math.max(0,...means.map(x=>x.mean)),range=(maxVal-minVal)||1;
const yFor=v=>top+(maxVal-v)/range*plotH,zeroY=yFor(0);
ctx.strokeStyle="rgba(16,42,67,.14)";ctx.lineWidth=1;ctx.font="10px monospace";ctx.fillStyle="#60788a";
for(let i=0;i<=4;i++){const v=maxVal-(range*i/4),y=yFor(v);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.textAlign="right";ctx.fillText(Number(v.toPrecision(3)).toString(),left-9,y+3)}
const slot=(right-left)/means.length;
means.forEach((item,i)=>{const y=yFor(item.mean),barTop=Math.min(y,zeroY),barH=Math.max(1,Math.abs(zeroY-y)),x=left+i*slot+slot*.2,w=slot*.58;ctx.fillStyle=palette[i%palette.length];ctx.fillRect(x,barTop,w,barH);ctx.fillStyle="#102a43";ctx.textAlign="center";ctx.font="9px monospace";ctx.fillText(Number(item.mean.toPrecision(3)).toString(),x+w/2,Math.max(12,barTop-7));ctx.fillStyle="#60788a";ctx.fillText(item.group.code,x+w/2,bottom+17);ctx.fillText("n="+item.values.length,x+w/2,bottom+31)});
ctx.textAlign="left";
$("chartSummary").textContent=means.map(x=>x.group.code+" MEAN "+x.mean.toPrecision(4)+" ("+x.values.length+" ENTRIES)").join("  /  ");
}
let chartTimer;
function renderChart(){clearTimeout(chartTimer);chartTimer=setTimeout(drawChart,40)}
function renderNotes(){const host=$("noteList");if(!state.notes.length){host.innerHTML='<p class="nm-muted">No notes recorded yet.</p>';return}host.innerHTML=state.notes.slice().reverse().map(n=>'<article class="nm-note"><div class="nm-note-meta"><span>'+esc(n.type.toUpperCase())+'</span><span>'+esc(n.date)+'</span></div><h4>'+esc(n.title)+'</h4><p>'+esc(n.body)+'</p></article>').join("");renderStatus()}
function download(name,content,type){const blob=new Blob([content],{type:type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}
function backup(){download("NANO-MYO-research-backup.json",JSON.stringify(state,null,2),"application/json")}
function csv(){const rows=[["date","group_id","group_name","assay_id","assay_name","sample_id","value","unit","method","notes"]];state.measurements.forEach(m=>{const g=groups.find(x=>x.id===m.group);rows.push([m.date,m.group,g?g.name:m.group,m.assay,assays[m.assay]?assays[m.assay].label:m.assay,m.sample,m.value,m.unit,m.method,m.notes])});const out=rows.map(r=>r.map(v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"').join(",")).join("\r\n");download("NANO-MYO-measurements.csv",out,"text/csv;charset=utf-8")}
function importBackup(file){const reader=new FileReader();reader.onload=()=>{try{const incoming=JSON.parse(reader.result);if(!incoming||!incoming.design||!Array.isArray(incoming.measurements)||!Array.isArray(incoming.notes))throw new Error("This file is not a NANO-MYO backup.");const base=fresh();state={...base,...incoming,design:{...base.design,...incoming.design},enabledGroups:Array.isArray(incoming.enabledGroups)?incoming.enabledGroups:base.enabledGroups,phases:Array.isArray(incoming.phases)?incoming.phases:[],measurements:incoming.measurements.filter(m=>m&&assays[m.assay]&&groups.some(g=>g.id===m.group)&&Number.isFinite(Number(m.value))),notes:incoming.notes};save();renderDesign();renderData();renderNotes();status("BACKUP IMPORTED / REVIEW THE RECORD")}catch(err){alert("Import failed: "+err.message)}};reader.onerror=()=>alert("The selected file could not be read.");reader.readAsText(file)}
$("designForm").addEventListener("submit",e=>{e.preventDefault();state.design=collectDesign();save()});
$("groupList").addEventListener("change",e=>{const id=e.target.dataset.group;if(!id)return;state.enabledGroups=groups.filter(g=>{const box=document.querySelector('[data-group="'+g.id+'"]');return box&&box.checked}).map(g=>g.id);renderGroupSelect();save()});
$("phaseList").addEventListener("change",e=>{const i=Number(e.target.dataset.phase);if(!Number.isInteger(i))return;state.phases=phases.map((_,n)=>n).filter(n=>{const box=document.querySelector('[data-phase="'+n+'"]');return box&&box.checked});e.target.closest(".nm-check").classList.toggle("is-done",e.target.checked);save()});
$("measurementForm").addEventListener("submit",addMeasure);
$("measureAssay").addEventListener("change",updateUnit);
$("chartAssay").addEventListener("change",renderChart);
$("measurementRows").addEventListener("click",e=>{const id=e.target.dataset.deleteMeasure;if(!id)return;state.measurements=state.measurements.filter(m=>m.id!==id);renderData();save()});
$("noteForm").addEventListener("submit",e=>{e.preventDefault();state.notes.push({type:$("noteType").value,title:$("noteTitle").value.trim(),body:$("noteBody").value.trim(),date:today()});$("noteForm").reset();renderNotes();save()});
$("exportCsv").addEventListener("click",csv);$("exportJson").addEventListener("click",backup);$("backupButton").addEventListener("click",backup);
$("importBackup").addEventListener("change",e=>{if(e.target.files&&e.target.files[0])importBackup(e.target.files[0]);e.target.value=""});
window.addEventListener("resize",renderChart);
document.querySelectorAll(".nm-nav a").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nm-nav a").forEach(x=>x.classList.remove("is-active"));a.classList.add("is-active")}));
function updateScenario(){
 const count=Math.max(0,Number($("scenarioCells").value)||0);
 const choice=$("scenarioRate").value;
 $("customRateWrap").hidden=choice!=="custom";
 const rate=choice==="custom"?Math.min(100,Math.max(0,Number($("customRate").value)||0)):Number(choice);
 const estimate=Math.floor(count*rate/100);
 $("scenarioOutput").textContent=estimate.toLocaleString("en-IN");
 $("scenarioMyoEarly").textContent=Math.floor(count*.60).toLocaleString("en-IN")+"–"+Math.floor(count*.70).toLocaleString("en-IN");
 $("scenarioMyoLate").textContent="≈"+Math.floor(count*.20).toLocaleString("en-IN");
 $("scenarioTrack").style.width=rate+"%";
 const label=choice==="90"?"90% lower-bound illustration":choice==="55"?"approximately 55% published reporter reference":"user-entered assumption";
 $("scenarioCaption").textContent=label+" applied to "+count.toLocaleString("en-IN")+" starting cells. This count refers to reporter-positive cells only.";
}
$("scenarioCells").addEventListener("input",updateScenario);
$("scenarioRate").addEventListener("change",updateScenario);
$("customRate").addEventListener("input",updateScenario);
load();renderDesign();renderAssays();$("measureDate").value=today();$("chartAssay").value="viability";renderData();renderNotes();renderStatus();
updateScenario();
})();