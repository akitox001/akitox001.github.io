(()=> {
"use strict";
const $=id=>document.getElementById(id);
const KEY="nano-myo-sensory-records-v1";
const ATTR=["Appearance","Aroma","Flavour","Texture","Overall liking"];
const PREFIX={Appearance:"slAppearance",Aroma:"slAroma",Flavour:"slFlavour",Texture:"slTexture","Overall liking":"slOverall"};
let records=[];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const val=id=>$(id).value.trim();
function status(msg){$("slStatus").textContent=msg}
function readScores(side){const o={};ATTR.forEach(a=>o[a]=Number($(PREFIX[a]+side).value)||null);return o}
function load(){try{const x=JSON.parse(localStorage.getItem(KEY)||"[]");records=Array.isArray(x)?x.filter(r=>r&&r.a&&r.b&&r.id):[]}catch(e){records=[];status("LOCAL DATA UNAVAILABLE / STARTING EMPTY")}render()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(records));return true}catch(e){status("SAVE FAILED / EXPORT DATA");return false}}
function mean(list){const xs=list.filter(Number.isFinite);return xs.length?(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(2):"—"}
function render(){
 const codesA=records.map(r=>r.codeA),codesB=records.map(r=>r.codeB);
 const uniqueA=[...new Set(codesA)],uniqueB=[...new Set(codesB)];
 const sampleA=uniqueA[0],sampleB=uniqueB[0];
 const a=records.filter(r=>r.codeA===sampleA&&r.a["Overall liking"]!==null);
 const b=records.filter(r=>r.codeB===sampleB&&r.b["Overall liking"]!==null);
 $("slRecordCount").textContent=records.length+" RECORD"+(records.length===1?"":"S");
 $("slMeanA").textContent=mean(a.map(r=>r.a["Overall liking"]));
 $("slMeanB").textContent=mean(b.map(r=>r.b["Overall liking"]));
 $("slCountA").textContent=a.length+" scored record"+(a.length===1?"":"s")+(sampleA?" / "+sampleA:"");
 $("slCountB").textContent=b.length+" scored record"+(b.length===1?"":"s")+(sampleB?" / "+sampleB:"");
 const pref={A:0,B:0,"no-preference":0};records.forEach(r=>{if(pref[r.preference]!==undefined)pref[r.preference]++});
 $("slPreferenceSummary").textContent="A "+pref.A+" / B "+pref.B+" / NONE "+pref["no-preference"];
 const root=$("slRecords");
 if(!records.length){root.innerHTML="<p>No tasting records saved in this browser yet.</p>";return}
 root.innerHTML=records.slice().reverse().map(r=>'<article class="nm-sl-record"><div><b>'+esc(r.codeA)+' ('+esc(r.a["Overall liking"]??"—")+'/9) vs '+esc(r.codeB)+' ('+esc(r.b["Overall liking"]??"—")+'/9)</b><small>'+esc(r.session||"Untitled session")+' · '+esc(r.date)+' · Assessor '+esc(r.assessor||"not specified")+' · Preference: '+esc(r.preference)+'</small></div><button type="button" data-delete="'+esc(r.id)+'">DELETE</button></article>').join("");
}
function clearForm(){
 ["slAssessor","slNameA","slNameB","slNotes"].forEach(id=>$(id).value="");
 ATTR.forEach(a=>["A","B"].forEach(s=>$(PREFIX[a]+s).value=""));
 $("slPreference").value="no-response";
}
function record(){
 const codeA=val("slCodeA"),codeB=val("slCodeB"),a=readScores("A"),b=readScores("B");
 if(!codeA||!codeB||codeA===codeB){status("ENTER TWO DISTINCT SAMPLE CODES");return}
 if(!ATTR.some(k=>a[k]!==null)||!ATTR.some(k=>b[k]!==null)){status("SCORE AT LEAST ONE ATTRIBUTE FOR EACH SAMPLE");return}
 const r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),date:new Date().toISOString(),session:val("slSession"),mode:$("slMode").value,assessor:val("slAssessor"),codeA,codeB,nameA:val("slNameA"),nameB:val("slNameB"),a,b,preference:$("slPreference").value,notes:val("slNotes")};
 records.push(r);if(!save()){records.pop();return}render();status("RECORD SAVED LOCALLY");clearForm();
}
function csv(){
 const fields=["date","session","mode","assessor","codeA","nameA","codeB","nameB",...ATTR.flatMap(k=>["A "+k,"B "+k]),"preference","notes"];
 const quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const rows=[fields.map(quote).join(",")];
 records.forEach(r=>rows.push([r.date,r.session,r.mode,r.assessor,r.codeA,r.nameA,r.codeB,r.nameB,...ATTR.flatMap(k=>[r.a[k],r.b[k]]),r.preference,r.notes].map(quote).join(",")));
 const blob=new Blob(["\ufeff"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="nano-myo-sensory-records.csv";link.click();URL.revokeObjectURL(url);status("CSV EXPORT CREATED");
}
$("slCodeA").addEventListener("input",()=>{$("slHeadA").textContent=val("slCodeA")||"SAMPLE A"});
$("slCodeB").addEventListener("input",()=>{$("slHeadB").textContent=val("slCodeB")||"SAMPLE B"});
$("slSave").addEventListener("click",record);
$("slExport").addEventListener("click",csv);
$("slClear").addEventListener("click",()=>{clearForm();status("FORM CLEARED")});
$("slRecords").addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;records=records.filter(r=>r.id!==b.dataset.delete);save();render();status("RECORD DELETED")});
load();
})();