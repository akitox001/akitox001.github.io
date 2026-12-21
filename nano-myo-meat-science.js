(function(){
"use strict";
const $=id=>document.getElementById(id);
const cuts={
 lean:{label:"Lean / low connective tissue",basis:"LOWER CONNECTIVE LOAD",collagenNote:"Long moist cooking is not automatically advantageous for a lean, low-connective cut; prolonged heating can still increase moisture loss.",fatNote:"Perceived juiciness depends strongly on water retention, doneness and serving geometry; low marbling does not alone determine eating quality."},
 collagen:{label:"Collagen-rich / working muscle",basis:"CONNECTIVE-TISSUE DOMINANT",collagenNote:"Collagen solubilisation is time–temperature dependent. Crosslink maturity, collagen type and muscle identity alter the response.",fatNote:"Connective tissue and myofibrillar changes remain important even where intramuscular fat is present."},
 fatty:{label:"Higher intramuscular fat",basis:"LIPID CONTRIBUTION",collagenNote:"Marbling does not remove connective tissue. Collagen content and crosslinking must be considered independently.",fatNote:"Intramuscular lipid can influence flavour and perceived juiciness, but cannot guarantee tenderness or prevent overcooking."},
 mixed:{label:"Mixed structure / uncertain",basis:"INSUFFICIENT CUT DETAIL",collagenNote:"A named muscle, connective-tissue distribution and ageing history are needed for a stronger interpretation.",fatNote:"Visible fat is not a direct measurement of intramuscular lipid distribution or eating quality."}
};
const methods={
 braise:{label:"Braise / moist heat",tag:"TIME-DEPENDENT",summary:"Moist heat over sufficient time can promote collagen solubilisation, while myofibrillar proteins also denature. The balance between connective-tissue softening and moisture loss is central.",collagen:"Time-dependent solubilisation",protein:"Denaturation / shrinkage",fat:"Fat may render into the cooking medium",matrix:"Often useful for collagen-rich cuts when adequate time is available."},
 grill:{label:"Grill / direct high heat",tag:"SURFACE-INTENSE",summary:"Direct heat drives rapid surface browning and steep temperature gradients. Lean cuts can lose moisture quickly; collagen-rich cuts are not made tender simply by intense surface heat.",collagen:"Limited time for conversion",protein:"Rapid surface and internal heating",fat:"Surface and intramuscular fat may render or drip",matrix:"Rapid browning; lean cuts can dry if overexposed."},
 roast:{label:"Roast / dry heat",tag:"GRADIENT-DRIVEN",summary:"Hot surrounding air heats the surface and progresses inward. Cut dimensions, shape, airflow and resting conditions influence the temperature gradient and moisture redistribution.",collagen:"Depends on time–temperature history",protein:"Progressive denaturation and shrinkage",fat:"Rendering varies with cut and thermal exposure",matrix:"Heating rate and geometry shape surface-to-centre gradients."},
 sousvide:{label:"Sous vide / controlled bath",tag:"CONTROLLED / EXTENDED",summary:"A controlled bath can reduce temperature variability, but it does not remove the need to select a suitable time–temperature schedule. Long processing may alter connective tissue and myofibrillar texture differently.",collagen:"Can be time-dependent at chosen conditions",protein:"Controlled denaturation; time remains critical",fat:"Rendering and texture remain cut- and schedule-dependent",matrix:"Precise bath control; texture still depends on time, temperature and cut."}
};
function render(){
 const cut=cuts[$("msCut").value],method=methods[$("msMethod").value];
 $("msBasis").textContent=cut.basis;
 $("msResultTitle").textContent=cut.label+" × "+method.label.toLowerCase();
 $("msResultTag").textContent=method.tag;
 $("msResultSummary").textContent=method.summary;
 $("msCollagen").textContent=method.collagen;
 $("msCollagenNote").textContent=cut.collagenNote;
 $("msProtein").textContent=method.protein;
 $("msProteinNote").textContent="Heating changes protein structure and water-holding capacity. The response depends on the full time–temperature path, not one universal threshold.";
 $("msFat").textContent=method.fat;
 $("msFatNote").textContent=cut.fatNote;
 [...$("msMethodGrid").children].forEach((card,i)=>{const key=["braise","grill","roast","sousvide"][i];card.classList.toggle("is-active",key===$("msMethod").value);card.setAttribute("aria-current",key===$("msMethod").value?"true":"false");card.querySelector("p").textContent=methods[key].matrix});
}
$("msCut").addEventListener("change",render);
$("msMethod").addEventListener("change",render);
render();
})();