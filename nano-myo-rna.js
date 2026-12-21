(() => {
"use strict";
const $ = id => document.getElementById(id);
const CODONS = {
 UUU:"F",UUC:"F",UUA:"L",UUG:"L",UCU:"S",UCC:"S",UCA:"S",UCG:"S",UAU:"Y",UAC:"Y",UAA:"*",UAG:"*",UGU:"C",UGC:"C",UGA:"*",UGG:"W",
 CUU:"L",CUC:"L",CUA:"L",CUG:"L",CCU:"P",CCC:"P",CCA:"P",CCG:"P",CAU:"H",CAC:"H",CAA:"Q",CAG:"Q",CGU:"R",CGC:"R",CGA:"R",CGG:"R",
 AUU:"I",AUC:"I",AUA:"I",AUG:"M",ACU:"T",ACC:"T",ACA:"T",ACG:"T",AAU:"N",AAC:"N",AAA:"K",AAG:"K",AGU:"S",AGC:"S",AGA:"R",AGG:"R",
 GUU:"V",GUC:"V",GUA:"V",GUG:"V",GCU:"A",GCC:"A",GCA:"A",GCG:"A",GAU:"D",GAC:"D",GAA:"E",GAG:"E",GGU:"G",GGC:"G",GGA:"G",GGG:"G"
};
const clean = s => String(s || "").toUpperCase().replace(/T/g,"U").replace(/[^AUGC]/g,"");
function getSequence() {
 const field = $("mrnaSequence");
 return field ? field.value.toUpperCase().replace(/\s+/g,"").replace(/T/g,"U") : "";
}
function translate(codons) { return codons.map(c => CODONS[c] || "X").join(""); }
function findOrfs(seq) {
 const results = [];
 for (let frame=0; frame<3; frame++) {
   for (let i=frame; i<=seq.length-3; i+=3) {
     if (seq.slice(i,i+3)!=="AUG") continue;
     for (let j=i+3; j<=seq.length-3; j+=3) {
       const codon=seq.slice(j,j+3);
       if (codon==="UAA" || codon==="UAG" || codon==="UGA") {
         const codons=[];
         for(let k=i;k<=j;k+=3) codons.push(seq.slice(k,k+3));
         const peptide=translate(codons.slice(0,-1));
         results.push({frame:frame+1,start:i+1,stop:j+3,length:peptide.length,peptide,stopCodon:codon});
         break;
       }
     }
   }
 }
 return results.sort((a,b)=>b.length-a.length || a.start-b.start).slice(0,8);
}
function longestRun(seq) {
 let best={base:"—",count:0}, current="", count=0;
 for(const base of seq) {
   if(base===current) count++; else {current=base;count=1;}
   if(count>best.count) best={base,count};
 }
 return best;
}
function compositionMarkup(counts,total) {
 const colors={A:"#e5a04e",U:"#4a9bd3",G:"#65a984",C:"#a28bd2"};
 return ["A","U","G","C"].map(base=>{
   const n=counts[base],pct=total?n/total*100:0;
   return '<div class="nm-base-row"><span><i style="background:'+colors[base]+'"></i>'+base+'</span><strong>'+n+'</strong><div><i style="width:'+pct.toFixed(2)+'%;background:'+colors[base]+'"></i></div><small>'+pct.toFixed(1)+'%</small></div>';
 }).join("");
}
function render() {
 const raw=getSequence();
 const valid=/^[AUGC]+$/.test(raw);
 const seq=clean(raw);
 const status=$("rnaIntelStatus");
 if(!raw || !valid || seq.length!==raw.length) {
   status.textContent="INVALID / CHECK INPUT";
   ["rnaIntelLength","rnaIntelGc","rnaIntelAu","rnaIntelCpg","rnaIntelRun"].forEach(id=>$(id).textContent="—");
   $("rnaBaseComposition").innerHTML='<p>Use only A, U, G and C. Remove FASTA headers or other characters before analysis.</p>';
   $("rnaOrfResults").innerHTML='<p>Analysis paused until the sequence contains valid RNA bases.</p>';
   $("rnaRegionAnnotation").textContent="No region annotation available. Validate the input sequence first.";
   return;
 }
 const counts={A:0,U:0,G:0,C:0};
 for(const b of seq) counts[b]++;
 const gc=counts.G+counts.C, au=counts.A+counts.U;
 let cpg=0; for(let i=0;i<seq.length-1;i++) if(seq.slice(i,i+2)==="CG") cpg++;
 const run=longestRun(seq);
 const orfs=findOrfs(seq);
 $("rnaIntelLength").textContent=seq.length+" nt";
 $("rnaIntelGc").textContent=(gc/seq.length*100).toFixed(1)+"%";
 $("rnaIntelAu").textContent=(au/seq.length*100).toFixed(1)+"%";
 $("rnaIntelCpg").textContent=String(cpg);
 $("rnaIntelRun").textContent=run.count+" × "+run.base;
 status.textContent="SEQUENCE VALID / LOCAL ANALYSIS";
 $("rnaBaseComposition").innerHTML=compositionMarkup(counts,seq.length);
 if(!orfs.length) {
   $("rnaOrfResults").innerHTML='<p>No complete AUG-to-stop ORF detected in the three forward reading frames. This does not establish that the sequence is non-coding; the sequence may be partial, non-canonical or intentionally non-translating.</p>';
   $("rnaRegionAnnotation").textContent="No complete candidate ORF was found. UTR/CDS boundaries cannot be assigned from this scan.";
 } else {
   $("rnaOrfResults").innerHTML=orfs.map((o,i)=>'<article class="nm-orf-item"><div><b>ORF '+(i+1)+' / FRAME '+o.frame+'</b><span>nt '+o.start+'–'+o.stop+' · '+o.length+' aa · '+o.stopCodon+'</span></div><code>'+o.peptide.slice(0,64)+(o.peptide.length>64?"…":"")+'</code></article>').join("");
   const top=orfs[0];
   $("rnaRegionAnnotation").textContent="Longest detected candidate ORF: nucleotides "+top.start+"–"+top.stop+" ("+top.length+" amino acids, frame "+top.frame+"). If this is the intended coding sequence, positions before nt "+top.start+" are a candidate 5′ untranslated region and positions after nt "+top.stop+" a candidate 3′ untranslated region. Confirm transcript design and annotation independently.";
 }
}
function copyText(text) {
 if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
 const area=document.createElement("textarea"); area.value=text; area.style.position="fixed"; area.style.opacity="0"; document.body.appendChild(area); area.select();
 try { document.execCommand("copy"); } finally { area.remove(); }
 return Promise.resolve();
}
$("runRnaAnalysis").addEventListener("click",render);
$("mrnaSequence").addEventListener("input",()=>{ $("rnaIntelStatus").textContent="SEQUENCE CHANGED / RE-RUN ANALYSIS"; if(importedFold) clearFoldResult(); });
$("copyRnaFasta").addEventListener("click",async()=>{
 const seq=getSequence(); if(!/^[AUGC]+$/.test(seq)){ $("rnaIntelStatus").textContent="INVALID SEQUENCE / COPY CANCELLED"; return; }
 try { await copyText(">NANO-MYO_sequence\n"+seq); $("rnaIntelStatus").textContent="FASTA COPIED TO CLIPBOARD"; }
 catch(e){ $("rnaIntelStatus").textContent="COPY BLOCKED / SELECT SEQUENCE MANUALLY"; }
});

function parseDotBracket(structure) {
 const s=String(structure||"").replace(/\s+/g,"");
 if(!s || !/^[().]+$/.test(s)) throw new Error("Use standard dot-bracket notation containing only ., ( and ).");
 const stack=[], pairs=[], paired=new Set();
 for(let i=0;i<s.length;i++) {
  if(s[i]==="(") stack.push(i+1);
  else if(s[i]===")") {
   if(!stack.length) throw new Error("Closing bracket at position "+(i+1)+" has no matching opening bracket.");
   const left=stack.pop(), right=i+1;
   pairs.push([left,right]); paired.add(left); paired.add(right);
  }
 }
 if(stack.length) throw new Error("There are "+stack.length+" unmatched opening bracket(s).");
 return {structure:s,pairs:pairs.sort((a,b)=>a[0]-b[0]),paired};
}
function renderFoldArc(parsed) {
 const svg=$("rnaFoldArc"), n=parsed.structure.length, width=900, baseline=188, left=24, right=876, step=n>1?(right-left)/(n-1):0;
 const x=i=>left+(i-1)*step;
 const paired=parsed.paired;
 let out='<line class="fold-backbone" x1="'+left+'" y1="'+baseline+'" x2="'+right+'" y2="'+baseline+'"/>';
 const maxArc=Math.max(24,Math.min(130,baseline-45));
 parsed.pairs.forEach(([a,b])=>{
  const span=b-a, height=Math.min(maxArc,18+span*1.4);
  const mid=(x(a)+x(b))/2;
  out+='<path class="fold-pair" d="M '+x(a)+' '+baseline+' Q '+mid+' '+(baseline-height*2)+' '+x(b)+' '+baseline+'"/>';
 });
 const stride=Math.max(1,Math.ceil(n/80));
 for(let i=1;i<=n;i+=stride) {
  out+='<circle class="'+(paired.has(i)?"fold-base-paired":"fold-base")+'" cx="'+x(i)+'" cy="'+baseline+'" r="2.6"/>';
  if(i===1 || i===n || i%Math.max(10,stride*10)===0) out+='<text class="fold-label" x="'+x(i)+'" y="211" text-anchor="middle">'+i+'</text>';
 }
 svg.innerHTML=out;
}
let importedFold=null;
function importFoldResult() {
 const seq=getSequence(), dot=$("rnaDotBracket").value;
 if(seq.length<12 || seq.length>300) { $("rnaFoldImportStatus").textContent="Active sequence must contain 12–300 nucleotides. Rebuild the strand after editing."; return; }
 if(!/^[AUGC]+$/.test(seq)) { $("rnaFoldImportStatus").textContent="Active transcript is not a valid A/U/G/C sequence."; return; }
 try {
  const parsed=parseDotBracket(dot);
  if(parsed.structure.length!==seq.length) throw new Error("Structure length ("+parsed.structure.length+") must equal active sequence length ("+seq.length+").");
  const mfe=Number($("rnaMfeInput").value);
  if($("rnaMfeInput").value.trim()==="" || !Number.isFinite(mfe)) throw new Error("Enter the MFE value reported by RNAfold, in kcal/mol.");
  importedFold={sequence:seq,structure:parsed.structure,pairs:parsed.pairs,mfe};
  $("rnaFoldResult").hidden=false;
  $("rnaFoldMfe").textContent=mfe.toFixed(2)+" kcal·mol⁻¹";
  $("rnaFoldPairCount").textContent=parsed.pairs.length+" base pairs";
  $("rnaFoldUnpaired").textContent=(seq.length-parsed.paired.size)+" unpaired nt";
  $("rnaFoldLength").textContent=seq.length+" nt";
  renderFoldArc(parsed);
  if(window.NanoMyoRNA) window.NanoMyoRNA.applyFoldingPairs(parsed.pairs, seq);
  $("rnaFoldImportStatus").textContent="Imported structure validated against the current sequence. Source: user-pasted ViennaRNA RNAfold output. Confirm the copied sequence and selected folding settings at source.";
 } catch(e) {
  $("rnaFoldImportStatus").textContent="IMPORT REJECTED: "+e.message;
 }
}
function clearFoldResult() {
 importedFold=null;
 $("rnaFoldResult").hidden=true;
 $("rnaFoldImportStatus").textContent="Imported fold cleared. No folding result is currently displayed.";
 if(window.NanoMyoRNA) window.NanoMyoRNA.clearFoldingPairs();
}
$("importRnaFold").addEventListener("click",importFoldResult);
$("clearRnaFold").addEventListener("click",clearFoldResult);

$("openViennaRnafold").addEventListener("click",async()=>{
 const seq=getSequence(); if(!/^[AUGC]+$/.test(seq)){ $("rnaIntelStatus").textContent="INVALID SEQUENCE / OPEN CANCELLED"; return; }
 const popup=window.open("https://rna.tbi.univie.ac.at/cgi-bin/RNAWebSuite/RNAfold.cgi","_blank"); if(popup) popup.opener=null;
 try { await copyText(seq); $("rnaIntelStatus").textContent="SEQUENCE COPIED / PASTE INTO RNAFOLD"; }
 catch(e){ $("rnaIntelStatus").textContent="RNAFOLD OPENED / COPY SEQUENCE MANUALLY"; }

});
render();
})();