(() => {
"use strict";
const $=id=>document.getElementById(id);
const KEYS={study:"akito-nano-myo-lab-v1",research:"nano-myo-research-records-v1",sensory:"nano-myo-sensory-records-v1",integrated:"nano-myo-integrated-design-v1"};
const CHECKS=[
 "Authenticate cell model, provenance and contamination status.",
 "Approve study plan, biosafety review and data-management rules.",
 "Predefine controls, biological replicates and endpoints.",
 "Qualify delivery platform and assay methods.",
 "Predefine analysis decisions and acceptance criteria."
];
const EVIDENCE=[
 ["published","Published evidence"],["observation","Experimental observation"],["hypothesis","Hypothesis"],
 ["prediction","Computational prediction"],["unverified","Unverified / pending validation"]
];
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const read=(key,fallback)=>{try{const x=JSON.parse(localStorage.getItem(key)||"null");return x??fallback}catch(e){return fallback}};
const dateOf=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?"":d.toISOString().slice(0,10)};
const fmtDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?String(v||"DATE N/A"):d.toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"2-digit"})};
const empty=(message)=>'<div class="nm-cc-empty">'+esc(message)+'</div>';
function gather(){
 const study=read(KEYS.study,{});
 const research=read(KEYS.research,{records:[]});
 const sensory=read(KEYS.sensory,[]);
 const integrated=read(KEYS.integrated,null);
 const design=study.design||{};
 const measurements=Array.isArray(study.measurements)?study.measurements:[];
 const notes=Array.isArray(study.notes)?study.notes:[];
 const records=Array.isArray(research.records)?research.records:[];
 const sessions=Array.isArray(sensory)?sensory:[];
 const phases=Array.isArray(study.phases)?study.phases:[];
 const evidence=Object.fromEntries(EVIDENCE.map(([key])=>[key,records.filter(r=>r&&r.evidence===key).length]));
 const groupCount=new Set(measurements.map(m=>m.group).filter(Boolean)).size;
 const completed=CHECKS.map((label,i)=>({label,done:phases.includes(i)}));
 const activity=[];
 records.forEach(r=>activity.push({date:r.updatedAt||r.createdAt||r.date,title:r.title||"Research record",detail:(r.module||"research")+" / "+(r.evidence||"unclassified"),type:"NOTEBOOK"}));
 measurements.forEach(m=>activity.push({date:m.loggedAt||m.date,title:m.assay||"Measurement logged",detail:[m.group,m.value==null?"":m.value+" "+(m.unit||"")].filter(Boolean).join(" / "),type:"MEASUREMENT"}));
 notes.forEach(n=>activity.push({date:n.date,title:n.title||"Research note",detail:n.type||"Notebook note",type:"NOTE"}));
 sessions.forEach(s=>activity.push({date:s.date||s.timestamp,title:"Sensory comparison: "+(s.codeA||"A")+" vs "+(s.codeB||"B"),detail:s.session||"Sensory session",type:"SENSORY"}));
 activity.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
 return {design,measurements,notes,records,sessions,integrated,evidence,groupCount,completed,activity,phases};
}
function render(){
 const d=gather();
 $("ccStudyStage").textContent=(d.design.stage||"CONCEPT / PLANNING").toUpperCase();
 $("ccStudyTitle").textContent=d.design.title||"Study metadata unavailable";
 $("ccMeasurements").textContent=String(d.measurements.length);
 $("ccMeasurementGroups").textContent=d.measurements.length?d.groupCount+" group(s) represented":"No observations logged";
 $("ccRecords").textContent=String(d.records.length);
 $("ccEvidenceMix").textContent=d.records.length?d.records.filter(r=>r.evidence==="published").length+" published / "+d.records.filter(r=>r.evidence==="observation").length+" observed":"No evidence entries";
 $("ccSensory").textContent=String(d.sessions.length);
 const latest=d.sessions[d.sessions.length-1];
 $("ccSensoryPair").textContent=latest?latest.codeA+" vs "+latest.codeB:"No sessions recorded";
 $("ccIntegrated").textContent=d.integrated&&d.integrated.study&&d.integrated.study.title?"SAVED":"NOT SAVED";
 $("ccIntegratedDetail").textContent=d.integrated&&d.integrated.study?((d.integrated.matrix||[]).length+" comparison(s) / "+(d.integrated.study.code||"no study code")):"Stage 10 study plan not yet saved";
 const done=d.completed.filter(x=>x.done).length;
 $("ccReadinessCount").textContent=done+" / "+CHECKS.length+" COMPLETE";
 $("ccProgressBar").style.width=(done/CHECKS.length*100)+"%";
 $("ccCheckpointList").innerHTML=d.completed.map(x=>'<div class="nm-cc-checkpoint"><i class="nm-cc-state-dot '+(x.done?"is-done":"")+'"></i><span>'+esc(x.label)+'</span></div>').join("");
 $("ccEvidenceList").innerHTML=EVIDENCE.map(([key,label])=>'<div class="nm-cc-evidence-row"><b>'+esc(label)+'</b><span>'+d.evidence[key]+' record(s)</span></div>').join("");
 const recent=d.activity.slice(0,5);
 $("ccActivity").innerHTML=recent.length?recent.map(x=>'<div class="nm-cc-activity-item"><time class="nm-cc-activity-date">'+esc(fmtDate(x.date))+'</time><div class="nm-cc-activity-copy"><b>'+esc(x.title)+'</b><small>'+esc(x.type+" / "+x.detail)+'</small></div></div>').join(""):empty("No activity recorded yet. New notebook entries, measurements and sensory sessions will appear here.");
 const alerts=[];
 if(done<CHECKS.length)alerts.push({title:"Study readiness incomplete",detail:(CHECKS.length-done)+" design checkpoint(s) remain unchecked.",href:"#design"});
 if(!d.integrated||!d.integrated.study||!d.integrated.study.title)alerts.push({title:"Integrated study plan not saved",detail:"Connect the molecular, cellular and food-system questions in Stage 10.",href:"#integrated-design"});
 if(!d.measurements.length)alerts.push({title:"No measurements logged",detail:"The measurement register is empty; no outcome can be assessed.",href:"#data"});
 if(!d.records.length)alerts.push({title:"Research evidence trail is empty",detail:"Add a question, literature finding or documented observation.",href:"#research-notebook"});
 if(d.records.some(r=>r.evidence==="hypothesis"))alerts.push({title:"Hypotheses remain untested",detail:d.evidence.hypothesis+" record(s) are classified as hypotheses.",href:"#research-notebook"});
 if(d.records.some(r=>r.evidence==="unverified"))alerts.push({title:"Validation is pending",detail:d.evidence.unverified+" record(s) are marked unverified / pending.",href:"#research-notebook"});
 if(!d.design.cellModel||!d.design.objective||!d.design.primaryEndpoint)alerts.push({title:"Study specification has gaps",detail:"Confirm the cell model, objective and primary endpoint.",href:"#design"});
 $("ccAlertCount").textContent=alerts.length+" ITEM"+(alerts.length===1?"":"S");
 $("ccAlerts").innerHTML=alerts.length?alerts.map(a=>'<a class="nm-cc-alert" href="'+a.href+'" style="text-decoration:none"><i class="nm-cc-alert-mark">!</i><span><b>'+esc(a.title)+'</b>'+esc(a.detail)+'</span></a>').join(""):empty("No rule-based alerts detected. This is not a scientific or quality approval.");
 const timeline=d.activity.slice(0,8);
 $("ccTimeline").innerHTML=timeline.length?timeline.map(x=>'<article class="nm-cc-timeline-item"><time>'+esc(fmtDate(x.date))+' / '+esc(x.type)+'</time><b>'+esc(x.title)+'</b><span>'+esc(x.detail)+'</span></article>').join(""):empty("The timeline will populate when a research record, measurement, note or sensory session is saved.");
 $("ccUpdated").textContent="LOCAL DATA / UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
}
function refresh(){render()}
const originalSet=Storage.prototype.setItem;
if(!Storage.prototype.__nanoMyoDashboardHook){
 Storage.prototype.setItem=function(key,value){
  const result=originalSet.call(this,key,value);
  if(Object.values(KEYS).includes(String(key)))window.dispatchEvent(new Event("nano-myo-data-updated"));
  return result;
 };
 Storage.prototype.__nanoMyoDashboardHook=true;
}
window.addEventListener("nano-myo-data-updated",refresh);
window.addEventListener("storage",e=>{if(!e.key||Object.values(KEYS).includes(e.key))refresh()});
window.addEventListener("focus",refresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
$("ccRefresh").addEventListener("click",refresh);
render();
})();