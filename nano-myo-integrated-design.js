(()=> {
"use strict";
const KEY="nano-myo-integrated-design-v1";
const STUDY_KEY="akito-nano-myo-lab-v1";
const $=id=>document.getElementById(id);
const FIELDS=["comparison","control","variable","endpoint","evidence","limit"];
let record={version:1,study:{},matrix:[],sourceSnapshot:{},updatedAt:null};
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch(e){return fallback}};
const text=id=>$(id)?.textContent?.trim()||"";
const val=id=>$(id)?.value?.trim()||"";
function sourceSnapshot(){
 const seq=val("rnaSequence").replace(/\s+/g,"").toUpperCase();
 const gc=seq?((seq.match(/[GC]/g)||[]).length/seq.length*100):null;
 const lnp=["readIon","readHelper","readChol","readPeg","readOmega"].map(id=>text(id));
 const active=(attr)=>{const el=document.querySelector('[data-cult-'+attr+'].is-active');return el?el.textContent.trim():"Not selected"};
 return {
  capturedAt:new Date().toISOString(),
  rna:{loaded:!!seq,length:seq.length,gcPercent:gc===null?null:Number(gc.toFixed(2)),analysisLength:text("rnaIntelLength"),analysisGc:text("rnaIntelGc"),sequenceStored:false},
  lnp:{displayedComposition:lnp,particleUnits:text("readUnits"),interpretation:"Displayed workbench composition only; not a validated formulation."},
  cultivated:{format:active("format"),scaffold:active("scaffold"),adipose:active("fat")},
  cell:{model:val("cellModel"),markerPanel:val("idMarkers")}
 };
}
function renderSources(){
 const s=sourceSnapshot();
 $("idRnaSummary").textContent=s.rna.loaded?s.rna.length+" nt / "+(s.rna.gcPercent??"—")+"% GC":"No sequence loaded";
 $("idRnaDetail").textContent=s.rna.loaded?"Sequence metrics only; raw sequence is not copied into this design.":"Sequence statistics are read from the RNA workbench.";
 $("idLnpSummary").textContent=s.lnp.displayedComposition.some(x=>x!=="")?s.lnp.displayedComposition.join(" / "):"No composition readout";
 $("idLnpDetail").textContent="Ionizable / helper / sterol / PEG / omega-3 displayed values. Not a validated formulation.";
 $("idCellSummary").textContent=val("idMarkers")||"Marker panel not specified";
 $("idCellDetail").textContent=val("cellModel")||"Cell model to be specified in the study form.";
 $("idFoodSummary").textContent=[s.cultivated.format,s.cultivated.scaffold,s.cultivated.adipose].join(" / ");
 $("idFoodDetail").textContent="Current concept selectors; qualitative design context only.";
 return s;
}
function collectStudy(){return {
 title:val("idTitle"),code:val("idCode"),question:val("idQuestion"),hypothesis:val("idHypothesis"),
 cargo:val("idCargo"),lipids:val("idLipids"),cellModel:val("idCellModel"),markers:val("idMarkers"),
 foodTarget:val("idFoodTarget"),confounders:val("idConfounders")
}}
function matrixMarkup(row={},index){
 const placeholders=["Comparison / question","Control / comparator","Variable / factor","Primary endpoint","Evidence / assay level","Interpretation limit"];
 return '<div class="nm-id-matrix-row" data-matrix-row="'+index+'">'+FIELDS.map((f,i)=>'<label class="nm-id-matrix-cell"><span>'+placeholders[i]+'</span><textarea data-field="'+f+'" rows="2" maxlength="700" placeholder="'+placeholders[i]+'">'+esc(row[f]||"")+'</textarea></label>').join("")+'<button type="button" class="nm-id-remove" data-remove-row="'+index+'" aria-label="Remove comparison row">×</button></div>';
}
function renderMatrix(){const root=$("idMatrixRows");root.innerHTML=record.matrix.length?record.matrix.map(matrixMarkup).join(""):matrixMarkup({},0)}
function collectMatrix(){return Array.from($("idMatrixRows").querySelectorAll(".nm-id-matrix-row")).map(row=>{const o={};FIELDS.forEach(f=>o[f]=row.querySelector('[data-field="'+f+'"]').value.trim());return o}).filter(o=>FIELDS.some(f=>o[f]))}
function status(msg){$("idStatus").textContent=msg}
function save(){
 record.study=collectStudy();record.matrix=collectMatrix();record.sourceSnapshot=renderSources();record.updatedAt=new Date().toISOString();
 try{localStorage.setItem(KEY,JSON.stringify(record));status("SAVED LOCALLY / "+new Date(record.updatedAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));window.dispatchEvent(new Event("nano-myo-data-updated"));return true}
 catch(e){status("SAVE FAILED / EXPORT OR FREE STORAGE");return false}
}
function load(){
 const saved=read(KEY,null);
 if(saved&&saved.version===1){record={...record,...saved,study:saved.study||{},matrix:Array.isArray(saved.matrix)?saved.matrix:[]};}
 const study=read(STUDY_KEY,{});
 const d=study.design||{};
 const defaults={title:d.title||"NANO-MYO / Integrated avian myogenic study",code:d.code||"NMY-001",question:d.objective||"",hypothesis:d.hypothesis||"",cargo:"MYOD1 mRNA candidate / construct identity to be confirmed",lipids:"To be specified; reference components are not a selected formulation",cellModel:d.cellModel||"",markers:"MYOD1, MYF5, MYOG, MYH isoform, DES / assay validation required",foodTarget:"Product format, scaffold and adipose concept to be selected; food functionality requires direct measurement.",confounders:d.confounders||""};
 const data={...defaults,...record.study};
 const map={idTitle:"title",idCode:"code",idQuestion:"question",idHypothesis:"hypothesis",idCargo:"cargo",idLipids:"lipids",idCellModel:"cellModel",idMarkers:"markers",idFoodTarget:"foodTarget",idConfounders:"confounders"};
 Object.entries(map).forEach(([id,key])=>$(id).value=data[key]||"");
 if(!record.matrix.length)record.matrix=[{comparison:"MYOD1 cargo-associated response",control:"Matched baseline and delivery controls",variable:"Cargo identity / target engagement",endpoint:"Validated MYOD1 and downstream myogenic marker evidence; viability",evidence:"Transcript + protein + morphology, where qualified",limit:"Target engagement does not establish mature muscle differentiation."}];
 renderMatrix();renderSources();
 if(record.updatedAt)status("LOADED / "+new Date(record.updatedAt).toLocaleString());
}
$("integratedDesignForm").addEventListener("submit",e=>{e.preventDefault();save()});
$("idAddRow").addEventListener("click",()=>{$("idMatrixRows").insertAdjacentHTML("beforeend",matrixMarkup({},$("idMatrixRows").children.length))});
$("idMatrixRows").addEventListener("click",e=>{const b=e.target.closest("[data-remove-row]");if(!b)return;b.closest(".nm-id-matrix-row").remove();Array.from($("idMatrixRows").children).forEach((row,i)=>row.dataset.matrixRow=i)});
$("idSaveMatrix").addEventListener("click",()=>{if(save())status("MATRIX SAVED / "+record.matrix.length+" COMPARISON(S)")});
$("idExport").addEventListener("click",()=>{
 record.study=collectStudy();record.matrix=collectMatrix();record.sourceSnapshot=renderSources();record.updatedAt=record.updatedAt||new Date().toISOString();
 const payload={format:"NANO-MYO integrated experimental design",version:1,exportedAt:new Date().toISOString(),...record};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=(record.study.code||"NANO-MYO")+"_integrated-design.json";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);status("JSON EXPORT CREATED");
});
["rnaSequence","rnaIntelLength","rnaIntelGc","readIon","readHelper","readChol","readPeg","readOmega","cellModel","idMarkers"].forEach(id=>{const el=$(id);if(el)el.addEventListener("input",renderSources)});
document.querySelectorAll("[data-cult-format],[data-cult-scaffold],[data-cult-fat]").forEach(el=>el.addEventListener("click",()=>setTimeout(renderSources,0)));
window.addEventListener("focus",renderSources);window.addEventListener("nano-myo-data-updated",renderSources);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)renderSources()});
load();
})();