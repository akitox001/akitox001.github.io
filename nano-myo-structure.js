(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const KEY = "nmy-molecular-workbench-v1";
const DEFAULT_RNA = "GGGAAUUGUACUAAGGAGGUACCAUGGCUACUGAUGGCUACUACUGGACCUAACGUGGAGCUAAGCUUACCGUGACCAUCGUGGCUAAGGACCUAUGCUAACAAAAAAAAAAAA";
const BASES = { A: 0x00d7ef, U: 0xff8d6b, G: 0xa99aff, C: 0xb7f36b };
const ELEMENTS = { C: 0xd4dde2, O: 0xff625f, N: 0x5b9dff, P: 0xffc857 };
let sequence = DEFAULT_RNA;
let selectedIndex = 0;
let mrnaView = null;
let lnpView = null;
let currentComposition = null;
let activeFoldingPairs = [];

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function cleanSequence(v) { return String(v || "").toUpperCase().replace(/T/g, "U").replace(/[^ACGU]/g, ""); }
function elementMaterial(color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.04 }); }

function createViewer(viewportId, initialRadius, onPick) {
  const viewport = $(viewportId);
  if (!viewport || !window.THREE) {
    if (viewport) viewport.innerHTML = '<div class="nm-3d-loading">3D RENDERER UNAVAILABLE — ENABLE WEBGL / NETWORK ACCESS</div>';
    return null;
  }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07100d);
  scene.fog = new THREE.Fog(0x07100d, 19, 42);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" }); }
  catch (error) { viewport.innerHTML = '<div class="nm-3d-loading">WEBGL IS UNAVAILABLE IN THIS BROWSER / DEVICE</div>'; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setClearColor(0x07100d, 1);
  viewport.innerHTML = "";
  viewport.appendChild(renderer.domElement);
  const ambient = new THREE.AmbientLight(0xb5cfc2, 0.95);
  const key = new THREE.DirectionalLight(0xe4f5e9, 2.0);
  key.position.set(5, 7, 9);
  const fill = new THREE.PointLight(0x48d9bd, 1.0, 34);
  fill.position.set(-7, -3, -5);
  const rim = new THREE.PointLight(0x9b8cff, 0.85, 28);
  rim.position.set(3, 2, -8);
  scene.add(ambient, key, fill, rim);
  let currentGroup = new THREE.Group();
  scene.add(currentGroup);
  let theta = 0.5, phi = 1.28, radius = initialRadius;
  let dragging = false, downX = 0, downY = 0, lastX = 0, lastY = 0, moved = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const materialCache = new Map();
  const layerVisibility = Object.create(null);
  let renderQueued = false;
  function requestRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      renderer.render(scene, camera);
    });
  }
  function layerFor(info) {
    if (!info) return null;
    if (info.kind === "basePair") return "rna-pairs";
    if (Number.isInteger(info.ntIndex)) return info.part === "base" ? "rna-bases" : "rna-backbone";
    if (info.kind === "cap" || info.kind === "polyA") return "rna-ends";
    if (info.kind === "rnaCore") return "particle-boundary";
    if (info.kind === "omegaCargo" || info.kind === "omegaCargoBond") return "cargo";
    if (info.lipidType) return "lipid-" + info.lipidType;
    return null;
  }
  function applyLayerVisibility() {
    currentGroup.traverse(obj => {
      const layer = obj.userData && obj.userData.layer;
      obj.visible = !layer || layerVisibility[layer] !== false;
    });
  }
  const geometry = new THREE.SphereGeometry(1, 16, 12);
  const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false);
  const getMaterial = (color) => {
    if (!materialCache.has(color)) materialCache.set(color, elementMaterial(color));
    return materialCache.get(color);
  };
  function resize() {
    const w = Math.max(1, viewport.clientWidth);
    const h = Math.max(1, viewport.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }
  function updateCamera() {
    camera.position.set(
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(0, 0, 0);
    requestRender();
  }
  function setGroup(group) {
    scene.remove(currentGroup);
    currentGroup.traverse((obj) => {
      if (obj.geometry && obj.geometry !== geometry && obj.geometry !== cylinderGeometry) obj.geometry.dispose();
    });
    currentGroup = group;
    scene.add(currentGroup);
    applyLayerVisibility();
    requestRender();
  }
  function addAtom(group, pos, element, size, info = {}) {
    const mesh = new THREE.Mesh(geometry, getMaterial(ELEMENTS[element] || 0xffffff));
    mesh.position.copy(pos);
    mesh.scale.setScalar(size);
    mesh.userData = { selectable: true, ...info, element, layer: layerFor(info) };
    group.add(mesh);
    return mesh;
  }
  function addBond(group, a, b, color = 0x647b91, thickness = 0.025, info = {}) {
    const delta = new THREE.Vector3().subVectors(b, a);
    const length = delta.length();
    if (length < 0.001) return null;
    const mesh = new THREE.Mesh(cylinderGeometry, getMaterial(color));
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(thickness, length, thickness);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.userData = { selectable: false, ...info, kind: info.kind || "bond", layer: layerFor(info) };
    group.add(mesh);
    return mesh;
  }
  function handlePointerDown(e) {
    dragging = true; moved = false;
    downX = lastX = e.clientX; downY = lastY = e.clientY;
    if (renderer.domElement.setPointerCapture) renderer.domElement.setPointerCapture(e.pointerId);
  }
  function handlePointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 4) moved = true;
    theta -= dx * 0.008;
    phi = clamp(phi + dy * 0.008, 0.12, Math.PI - 0.12);
    lastX = e.clientX; lastY = e.clientY;
    updateCamera();
    requestRender();
  }
  function handlePointerUp(e) {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(currentGroup.children, true);
      const hit = hits.find(x => x.object.userData && x.object.userData.selectable) || hits.find(x => x.object.userData && x.object.userData.kind && x.object.userData.kind !== "bond");
      if (hit && onPick) onPick(hit.object.userData, hit.object);
    }
  }
  renderer.domElement.addEventListener("pointerdown", handlePointerDown);
  renderer.domElement.addEventListener("pointermove", handlePointerMove);
  renderer.domElement.addEventListener("pointerup", handlePointerUp);
  renderer.domElement.addEventListener("pointercancel", handlePointerUp);
  renderer.domElement.addEventListener("wheel", e => {
    e.preventDefault();
    radius = clamp(radius * (e.deltaY > 0 ? 1.09 : 0.92), 4.5, 25);
    updateCamera();
    requestRender();
  }, { passive: false });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener("resize", resize);
  resize(); updateCamera(); requestRender();
  return {
    scene,
    get group() { return currentGroup; },
    setGroup,
    addAtom,
    addBond,
    setLayerVisibility(layer, visible) { layerVisibility[layer] = !!visible; applyLayerVisibility(); requestRender(); },
    reset() { theta = 0.5; phi = 1.28; radius = initialRadius; updateCamera(); requestRender(); },
    fullscreen() { if (viewport.requestFullscreen) viewport.requestFullscreen(); },
    addMaterial: getMaterial
  };
}

function nucleotideRegion(i, seq) {
  const n = seq.length;
  const tailLength = Math.min(12, Math.floor(n * 0.12));
  if (i < Math.min(18, Math.floor(n * 0.18))) return "5′ UTR / illustrative";
  if (i < Math.floor(n * 0.72)) return "Coding region / illustrative";
  if (i >= n - tailLength) {
    return /^A+$/.test(seq.slice(n - tailLength)) ? "Poly(A)-rich tail / illustrative" : "3′ terminal region / not poly(A)-verified";
  }
  return "3′ UTR / illustrative";
}
function makeRnaGroup(view, seq, scale = 1, maxN = 0, clickable = false) {
  const group = new THREE.Group();
  const text = maxN > 0 ? seq.slice(0, maxN) : seq;
  const n = text.length;
  if (!n) return group;
  const positions = [];
  const centerY = (n - 1) * 0.5;
  for (let i = 0; i < n; i++) {
    const angle = i * 0.36;
    const y = (centerY - i) * 0.075;
    const radius = (1.15 + 0.18 * Math.sin(i * 0.11)) * scale;
    const p = new THREE.Vector3(Math.cos(angle) * radius, y * scale, Math.sin(angle) * radius);
    const tangent = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize();
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();
    const phosphate = p.clone().add(tangent.clone().multiplyScalar(-0.16 * scale));
    const sugar = p.clone().add(tangent.clone().multiplyScalar(0.14 * scale));
    const base = p.clone().add(radial.multiplyScalar(0.42 * scale)).add(tangent.clone().multiplyScalar(0.13 * scale));
    positions.push({ phosphate, sugar, base });
    const info = { ntIndex: i, base: text[i], region: nucleotideRegion(i, text), kind: "nucleotide" };
    view.addAtom(group, phosphate, "P", 0.11 * scale, { ...info, part: "phosphate" });
    const sugarRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.078 * scale, 0.021 * scale, 6, 5),
      view.addMaterial(0x8ea7b5)
    );
    sugarRing.position.copy(sugar);
    sugarRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), radial);
    sugarRing.userData = { ...info, part: "ribose", selectable: false, layer: "rna-backbone" };
    group.add(sugarRing);
    const baseColor = view.addMaterial(BASES[text[i]]);
    const isPurine = text[i] === "A" || text[i] === "G";
    const baseRings = isPurine ? [0, 0.17] : [0];
    baseRings.forEach((shift, ringIndex) => {
      const ringRadius = (ringIndex ? 0.105 : 0.13) * scale;
      const baseMesh = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius, 0.024 * scale, 8, 12),
        baseColor
      );
      baseMesh.position.copy(base).add(tangent.clone().multiplyScalar(shift * scale));
      baseMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), radial);
      baseMesh.userData = { ...info, part: "base", selectable: clickable, layer: "rna-bases" };
      group.add(baseMesh);

      // Atom-and-bond detail is an educational ring motif, not an atom-coordinate model.
      const ringNodes = [];
      const ringCount = ringIndex && isPurine ? 5 : 6;
      for (let atomIndex = 0; atomIndex < ringCount; atomIndex++) {
        const angle = (Math.PI * 2 * atomIndex / ringCount) + Math.PI / 6;
        const nodePos = base.clone()
          .add(tangent.clone().multiplyScalar((shift + Math.cos(angle) * ringRadius) *  scale))
          .add(new THREE.Vector3(0, Math.sin(angle) * ringRadius, 0));
        const hetero = text[i] === "A" ? [1, 4].includes(atomIndex)
          : text[i] === "G" ? [1, 3].includes(atomIndex)
          : text[i] === "U" ? [1, 3].includes(atomIndex)
          : [1, 3].includes(atomIndex);
        const atomElement = hetero ? (text[i] === "U" || text[i] === "C" ? "N" : "N") : "C";
        const node = view.addAtom(group, nodePos, atomElement, 0.032 * scale, {
          ...info, part: "base", selectable: clickable, label: text[i] + " ring " + atomElement + " motif"
        });
        ringNodes.push(node);
      }
      ringNodes.forEach((node, atomIndex) => {
        const next = ringNodes[(atomIndex + 1) % ringNodes.length];
        view.addBond(group, node.position, next.position, 0x8da3b4, 0.012 * scale, info);
      });
    });
    // Two non-bridging phosphate oxygen markers make the backbone chemistry more legible.
    const oxygenA = phosphate.clone().add(tangent.clone().multiplyScalar(0.105 * scale)).add(radial.clone().multiplyScalar(0.045 * scale));
    const oxygenB = phosphate.clone().add(tangent.clone().multiplyScalar(-0.105 * scale)).add(radial.clone().multiplyScalar(-0.045 * scale));
    view.addAtom(group, oxygenA, "O", 0.052 * scale, { ...info, part: "phosphate", label: "Phosphate oxygen motif" });
    view.addAtom(group, oxygenB, "O", 0.052 * scale, { ...info, part: "phosphate", label: "Phosphate oxygen motif" });
    view.addBond(group, phosphate, oxygenA, 0xff8c76, 0.014 * scale, info);
    view.addBond(group, phosphate, oxygenB, 0xff8c76, 0.014 * scale, info);
    view.addBond(group, phosphate, sugar, 0xb6c6d6, 0.022 * scale, info);
    view.addBond(group, sugar, base, 0x6a7c8f, 0.018 * scale, info);
    if (i > 0) view.addBond(group, positions[i - 1].sugar, phosphate, 0x758aa0, 0.021 * scale, info);
  }
  if (clickable && activeFoldingPairs.length) {
    activeFoldingPairs.forEach(pair => {
      const a = positions[pair[0] - 1], b = positions[pair[1] - 1];
      if (!a || !b) return;
      const p1 = a.base.clone(), p2 = b.base.clone();
      view.addBond(group, p1, p2, 0x36d6c4, 0.026 * scale, {
        kind: "basePair", pair: [pair[0], pair[1]], label: "RNA base pair"
      });
    });
  }
  const capPosition = positions[0].phosphate.clone().add(new THREE.Vector3(-0.22 * scale, 0.28 * scale, 0));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19 * scale, 14, 10), view.addMaterial(0xffc857));
  cap.position.copy(capPosition);
  cap.userData = { kind: "cap", name: "5′ cap (schematic)", element: "CAP", layer: "rna-ends" };
  group.add(cap);
  const tailPosition = positions[n - 1].base.clone();
  const tailMarker = new THREE.Mesh(new THREE.SphereGeometry(0.15 * scale, 12, 8), view.addMaterial(0xb7f36b));
  tailMarker.position.copy(tailPosition);
  tailMarker.userData = { kind: "polyA", name: "3′ end / poly(A)-rich region (schematic)", layer: "rna-ends" };
  group.add(tailMarker);
  return group;
}
function updateRnaSelection(info) {
  if (!info || !Number.isInteger(info.ntIndex)) {
    $("mrnaSelectionInfo").textContent = info && info.kind === "cap" ? "5′ cap: a separate transcript feature, not a nucleotide base." : "3′ end marker: the poly(A)-rich region is represented schematically.";
    return;
  }
  selectedIndex = info.ntIndex;
  const b = sequence[selectedIndex];
  $("selectedBase").textContent = "#" + String(selectedIndex + 1).padStart(3, "0") + " / " + b;
  $("rnaRegion").textContent = nucleotideRegion(selectedIndex, sequence);
  $("mrnaSelectionInfo").textContent = "Nucleotide " + (selectedIndex + 1) + " of " + sequence.length + " · " + b + " · " + nucleotideRegion(selectedIndex, sequence.length) + ". Select a replacement base or insert/remove a nucleotide.";
}
function renderRna() {
  if (!mrnaView) return;
  const group = makeRnaGroup(mrnaView, sequence, 1, 0, true);
  mrnaView.setGroup(group);
  const counts = { A: 0, U: 0, G: 0, C: 0 };
  for (const b of sequence) counts[b]++;
  const gc = sequence.length ? ((counts.G + counts.C) / sequence.length * 100) : 0;
  $("rnaLength").textContent = sequence.length + " nt";
  $("rnaGC").textContent = gc.toFixed(1) + "%";
  $("mrnaStatus").textContent = "EDITED / MODEL ONLY";
  updateRnaSelection({ ntIndex: clamp(selectedIndex, 0, sequence.length - 1) });
}
function applySequenceFromEditor() {
  const seq = cleanSequence($("mrnaSequence").value);
  if (seq.length < 12 || seq.length > 300) {
    $("mrnaSelectionInfo").textContent = "Sequence must contain 12–300 valid RNA nucleotides (A, U, G, C).";
    return;
  }
  sequence = seq;
  $("mrnaSequence").value = sequence;
  selectedIndex = clamp(selectedIndex, 0, sequence.length - 1);
  renderRna(); saveState();
}
function saveState() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      sequence,
      lipidInputs: ["ionizableRatio", "helperRatio", "cholesterolRatio", "pegRatio", "omegaMode", "omegaShare"].reduce((a, id) => { a[id] = $(id).value; return a; }, {})
    }));
  } catch (e) {}
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved.sequence === "string") sequence = cleanSequence(saved.sequence) || DEFAULT_RNA;
    if (saved && saved.lipidInputs) Object.keys(saved.lipidInputs).forEach(id => { if ($(id)) $(id).value = saved.lipidInputs[id]; });
  } catch (e) {}
  $("mrnaSequence").value = sequence;
}

function localPoint(normal, x, y, z) {
  const n = normal.clone().normalize();
  const reference = Math.abs(n.y) > 0.88 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const t = new THREE.Vector3().crossVectors(reference, n).normalize();
  const b = new THREE.Vector3().crossVectors(n, t).normalize();
  return t.multiplyScalar(x).add(b.multiplyScalar(y)).add(n.multiplyScalar(z));
}
function addLipidAtom(view, group, normal, loc, el, radius, type, label) {
  const pos = localPoint(normal, loc[0], loc[1], loc[2]);
  return view.addAtom(group, pos, el, radius, { kind: "lipidAtom", lipidType: type, label: label || type });
}
function addLipidBond(view, group, normal, a, b, type, color = 0x77899a) {
  return view.addBond(group, localPoint(normal, ...a), localPoint(normal, ...b), color, 0.026, { kind: "lipidBond", lipidType: type });
}
function createLipidMotif(view, group, type, normal, id, omegaMode = "none") {
  const offset = 3.65;
  if (type === "cholesterol") {
    // Four fused rings: three six-membered rings and one five-membered ring.
    const ringDefs = [
      { cx: -0.30, count: 6, radius: 0.19 },
      { cx: -0.10, count: 6, radius: 0.19 },
      { cx: 0.10, count: 6, radius: 0.19 },
      { cx: 0.29, count: 5, radius: 0.17 }
    ];
    let previousRing = null;
    ringDefs.forEach((ring, ringIndex) => {
      const pts = [];
      for (let k = 0; k < ring.count; k++) {
        const angle = (Math.PI * 2 * k / ring.count) + (ring.count === 5 ? Math.PI / 2 : Math.PI / 6);
        const p = [ring.cx + Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, offset - ringIndex * 0.018];
        pts.push(p);
        addLipidAtom(view, group, normal, p, "C", 0.085, type, "Cholesterol fused steroid-ring carbon");
      }
      for (let k = 0; k < ring.count; k++) addLipidBond(view, group, normal, pts[k], pts[(k + 1) % ring.count], type, 0x9d8cff);
      if (previousRing) {
        let bestA = previousRing[0], bestB = pts[0], best = Infinity;
        previousRing.forEach(a => pts.forEach(b => {
          const d = (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
          if (d < best) { best = d; bestA = a; bestB = b; }
        }));
        addLipidBond(view, group, normal, bestA, bestB, type, 0x9d8cff);
      }
      previousRing = pts;
    });
    const tail = [[0.43,0.03,offset-0.05],[0.57,0.10,offset-0.16],[0.69,0.04,offset-0.29],[0.82,0.10,offset-0.39]];
    let prior = [0.37,0.10,offset-0.02];
    tail.forEach(p => {
      addLipidAtom(view, group, normal, p, "C", 0.075, type, "Cholesterol alkyl side chain");
      addLipidBond(view, group, normal, prior, p, type, 0x9d8cff);
      prior = p;
    });
    const hydroxyl = [-0.42, 0.02, offset + 0.16];
    addLipidAtom(view, group, normal, hydroxyl, "O", 0.095, type, "Cholesterol hydroxyl group");
    addLipidBond(view, group, normal, [-0.46,0.02,offset+0.04], hydroxyl, type, 0xff625f);
    return;
  }

  const isPeg = type === "peg";
  const isOmega = type === "omega3";
  const omegaAsFifth = isOmega && omegaMode.endsWith("-fifth");
  const isIon = type === "ionizable";
  const head = omegaAsFifth ? [
    ["O", [0, 0, offset + 0.12]], ["O", [0.16, 0.03, offset + 0.04]], ["C", [-0.13, 0.02, offset - 0.08]]
  ] : isIon ? [
    ["N", [0, 0, offset + 0.10]], ["C", [0.18, 0.04, offset - 0.05]],
    ["O", [-0.17, 0.05, offset - 0.03]], ["C", [0, -0.18, offset - 0.10]]
  ] : [
    ["P", [0, 0, offset + 0.12]], ["O", [0.17, 0, offset + 0.06]],
    ["O", [-0.16, 0.02, offset + 0.04]], ["N", [0, 0.17, offset - 0.02]],
    ["C", [0, -0.15, offset - 0.16]]
  ];
  head.forEach(([el, p]) => addLipidAtom(view, group, normal, p, el, el === "P" ? 0.13 : 0.09, type, isIon ? "Ionizable lipid headgroup" : "Phospholipid headgroup"));
  for (let i = 0; i < head.length - 1; i++) addLipidBond(view, group, normal, head[i][1], head[i + 1][1], type);
  if (isPeg) {
    let prior = head[0][1];
    for (let k = 0; k < 10; k++) {
      const p = [0.055 * Math.sin(k * 0.9), 0.035 * Math.cos(k * 0.8), offset + 0.27 + k * 0.13];
      const el = k % 2 ? "O" : "C";
      addLipidAtom(view, group, normal, p, el, 0.075, type, "PEG polymer repeat");
      addLipidBond(view, group, normal, prior, p, type, 0xff9b70);
      prior = p;
    }
  }
  const chainCount = omegaAsFifth ? 1 : 2;
  const omegaCarbonCount = omegaMode.startsWith("dha") ? 22 : 20;
  const omegaDoubleBonds = omegaMode.startsWith("dha") ? [3,6,9,12,15,18] : [3,6,9,12,15];
  for (let chain = 0; chain < chainCount; chain++) {
    let prior = head[head.length - 1][1];
    const isOmegaChain = isOmega && (omegaAsFifth || chain === 0);
    const chainLength = isOmegaChain ? omegaCarbonCount : 10;
    const chainStep = isOmegaChain ? 0.095 : 0.17;
    let previousPoint = prior;
    for (let k = 0; k < chainLength; k++) {
      const kink = isOmegaChain ? Math.sin(k * 0.72) * 0.095 : 0;
      const x = (omegaAsFifth ? 0 : (chain === 0 ? -0.13 : 0.13)) + kink + (k % 2 ? 0.035 : -0.035);
      const y = (omegaAsFifth ? 0 : (chain === 0 ? -0.11 : 0.11)) + (k % 2 ? 0.035 : -0.035);
      const z = offset - 0.30 - k * chainStep;
      const p = [x, y, z];
      const atomLabel = isOmegaChain
        ? (omegaMode.startsWith("dha") ? "DHA chain carbon / schematic 22-carbon motif" : "EPA chain carbon / schematic 20-carbon motif")
        : "Hydrocarbon chain carbon";
      addLipidAtom(view, group, normal, p, "C", 0.075, type, atomLabel);
      addLipidBond(view, group, normal, prior, p, type, isOmegaChain && omegaDoubleBonds.includes(k) ? 0x54e6ff : 0x72889d);
      if (isOmegaChain && omegaDoubleBonds.includes(k)) {
        const offsetA = [previousPoint[0] + 0.045, previousPoint[1] + 0.025, previousPoint[2]];
        const offsetB = [p[0] + 0.045, p[1] + 0.025, p[2]];
        addLipidBond(view, group, normal, offsetA, offsetB, type, 0x54e6ff);
      }
      previousPoint = p;
      prior = p;
    }
  }
}

function computeComposition() {
  const raw = {
    ionizable: Math.max(0, Number($("ionizableRatio").value) || 0),
    helper: Math.max(0, Number($("helperRatio").value) || 0),
    cholesterol: Math.max(0, Number($("cholesterolRatio").value) || 0),
    peg: Math.max(0, Number($("pegRatio").value) || 0)
  };
  const mode = $("omegaMode").value;
  const amount = clamp(Number($("omegaShare").value) || 0, 0, 10);
  let omega = 0;
  if (mode === "dha-phospholipid" || mode === "epa-phospholipid") {
    omega = Math.min(amount, raw.helper);
    raw.helper = Math.max(0, raw.helper - omega);
  } else if (mode === "dha-fifth" || mode === "epa-fifth") {
    omega = amount;
  }
  const sum = raw.ionizable + raw.helper + raw.cholesterol + raw.peg + omega;
  $("compositionTotal").textContent = sum.toFixed(1) + "%";
  if (sum <= 0) return null;
  const scale = 100 / sum;
  return {
    ionizable: raw.ionizable * scale,
    helper: raw.helper * scale,
    cholesterol: raw.cholesterol * scale,
    peg: raw.peg * scale,
    omega: omega * scale,
    mode,
    cargoIndex: mode.endsWith("-cargo") ? amount : 0
  };
}
function compositionSpecies(c) {
  const s = [
    { type: "ionizable", ratio: c.ionizable },
    { type: "helper", ratio: c.helper },
    { type: "cholesterol", ratio: c.cholesterol },
    { type: "peg", ratio: c.peg },
    { type: "omega3", ratio: c.omega }
  ];
  const totalUnits = 44;
  const counts = s.map(x => Math.floor(totalUnits * x.ratio / 100));
  let remainder = totalUnits - counts.reduce((a, b) => a + b, 0);
  const order = s.map((x, i) => ({ i, frac: totalUnits * x.ratio / 100 - counts[i] })).sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < remainder; i++) counts[order[i % order.length].i]++;
  return s.flatMap((x, i) => Array(counts[i]).fill(x.type));
}
function drawLnp() {
  if (!lnpView) return;
  const c = computeComposition();
  if (!c) {
    $("lnpSelectionInfo").textContent = "Composition total must be greater than zero.";
    return;
  }
  currentComposition = c;
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(3.48, 40, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x38bfa0, transparent: true, opacity: 0.075, roughness: 0.34, metalness: 0.04, side: THREE.DoubleSide, depthWrite: false })
  );
  shell.userData = { kind: "particleShell", name: "Illustrative lipid-particle envelope", layer: "particle-boundary" };
  group.add(shell);
  const shellTrace = new THREE.Mesh(
    new THREE.SphereGeometry(3.51, 36, 24),
    new THREE.MeshBasicMaterial({ color: 0x59d8c1, transparent: true, opacity: 0.14, wireframe: true, depthWrite: false })
  );
  shellTrace.userData = { kind: "particleShell", name: "Illustrative particle boundary trace", layer: "particle-boundary" };
  group.add(shellTrace);

  // A second, offset contour gives the envelope depth without implying a measured bilayer.
  const innerContour = new THREE.Mesh(
    new THREE.SphereGeometry(3.30, 32, 22),
    new THREE.MeshBasicMaterial({ color: 0x9d8cff, transparent: true, opacity: 0.075, wireframe: true, depthWrite: false })
  );
  innerContour.userData = { kind: "particleShell", name: "Secondary schematic contour; not a bilayer measurement", layer: "particle-boundary" };
  group.add(innerContour);

  // Sparse radial surface markers visually separate the particle envelope from its contents.
  const surfaceMarkers = new THREE.Group();
  const markerCount = 72;
  const markerGolden = Math.PI * (3 - Math.sqrt(5));
  for (let markerIndex = 0; markerIndex < markerCount; markerIndex++) {
    const y = 1 - 2 * (markerIndex + 0.5) / markerCount;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = markerIndex * markerGolden;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 7, 6),
      new THREE.MeshBasicMaterial({ color: markerIndex % 3 === 0 ? 0x9d8cff : 0x59d8c1, transparent: true, opacity: 0.55 })
    );
    marker.position.set(Math.cos(angle) * rr * 3.49, y * 3.49, Math.sin(angle) * rr * 3.49);
    marker.userData = { layer: "particle-boundary" };
    surfaceMarkers.add(marker);
  }
  group.add(surfaceMarkers);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 32, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x285d70, transparent: true, opacity: 0.075, roughness: 0.3, metalness: 0.02, depthWrite: false })
  );
  core.userData = { kind: "rnaCore", name: "RNA-containing interior (schematic)", layer: "particle-boundary" };
  group.add(core);
  const coreTrace = new THREE.Mesh(
    new THREE.SphereGeometry(1.48, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x6aacc0, transparent: true, opacity: 0.12, wireframe: true, depthWrite: false })
  );
  coreTrace.userData = { kind: "rnaCore", name: "RNA interior boundary (schematic)", layer: "particle-boundary" };
  group.add(coreTrace);
  const rna = makeRnaGroup(lnpView, sequence, 0.38, Math.min(58, sequence.length), false);
  group.add(rna);
  const species = compositionSpecies(c);
  const golden = Math.PI * (3 - Math.sqrt(5));
  species.forEach((type, i) => {
    const y = 1 - (2 * (i + 0.5)) / species.length;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = i * golden;
    const normal = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    createLipidMotif(lnpView, group, type, normal, i, c.mode);
  });
  if (c.mode.endsWith("-cargo") && c.cargoIndex > 0) {
    const fatty = c.mode.startsWith("dha") ? "DHA" : "EPA";
    const count = Math.max(1, Math.round(c.cargoIndex * 1.2));
    const carbonCount = fatty === "DHA" ? 22 : 20;
    const doubleBonds = fatty === "DHA" ? [3,6,9,12,15,18] : [3,6,9,12,15];
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4, y = 1 - 2 * (i + .5) / count, rr = Math.sqrt(Math.max(0, 1 - y * y));
      const n = new THREE.Vector3(Math.cos(angle) * rr, y, Math.sin(angle) * rr);
      let prev = null;
      let previousPosition = null;
      for (let k = 0; k < carbonCount; k++) {
        const radius = 0.72 + k * 0.026;
        const kink = Math.sin(k * 0.72) * 0.045;
        const pos = n.clone().multiplyScalar(radius).add(new THREE.Vector3(Math.sin(k * .9 + i) * .055 + kink, Math.cos(k * .7 + i) * .05, 0));
        const atom = lnpView.addAtom(group, pos, "C", 0.065, { kind: "omegaCargo", lipidType: fatty, label: fatty + " / schematic " + carbonCount + "-carbon fatty-acid chain" });
        if (prev) {
          lnpView.addBond(group, prev.position, atom.position, 0x83c7eb, .02, { kind: "omegaCargoBond", lipidType: fatty });
          if (doubleBonds.includes(k)) {
            const offset = new THREE.Vector3(0.035, 0.025, 0);
            lnpView.addBond(group, previousPosition.clone().add(offset), atom.position.clone().add(offset), 0x54e6ff, .014, { kind: "omegaCargoBond", lipidType: fatty });
          }
        }
        previousPosition = atom.position.clone();
        prev = atom;
      }
      const endO = lnpView.addAtom(group, prev.position.clone().add(new THREE.Vector3(.08, .02, .02)), "O", .085, { kind: "omegaCargo", lipidType: fatty, label: fatty + " carboxyl oxygen" });
      lnpView.addBond(group, prev.position, endO.position, 0x83c7eb, .02, { kind: "omegaCargoBond", lipidType: fatty });
    }
  }
  lnpView.setGroup(group);
  $("readIon").textContent = c.ionizable.toFixed(1) + "%";
  $("readHelper").textContent = c.helper.toFixed(1) + "%";
  $("readChol").textContent = c.cholesterol.toFixed(1) + "%";
  $("readPeg").textContent = c.peg.toFixed(1) + "%";
  $("readOmega").textContent = c.mode.endsWith("-cargo") ? c.cargoIndex.toFixed(1) + " index" : c.omega.toFixed(1) + "%";
  $("readUnits").textContent = species.length;
  $("omegaShareValue").textContent = Number($("omegaShare").value).toFixed(1) + (c.mode.endsWith("-cargo") ? " index" : "%");
  updateOmegaDescription(c);
  saveState();
}
function updateOmegaDescription(c) {
  const mode = $("omegaMode").value;
  const label = $("omegaShareLabel");
  if (mode.endsWith("-cargo")) {
    label.firstChild.textContent = "CO-ENCAPSULATED CARGO DISPLAY INDEX / NOT MOL %";
    $("omegaExplanation").textContent = mode.startsWith("dha")
      ? "DHA is displayed as a separate co-encapsulated cargo motif inside the particle. It is not connected to the mRNA backbone. The slider is a visual loading index, not a measured cargo ratio."
      : "EPA is displayed as a separate co-encapsulated cargo motif inside the particle. It is not connected to the mRNA backbone. The slider is a visual loading index, not a measured cargo ratio.";
  } else if (mode.endsWith("-phospholipid")) {
    label.firstChild.textContent = "OMEGA-3 PHOSPHOLIPID SHARE / REPLACES HELPER LIPID";
    $("omegaExplanation").textContent = mode.startsWith("dha")
      ? "DHA-containing helper phospholipid is shown as a hypothetical replacement for part of the helper-lipid fraction. This is a model assumption; its behaviour in mRNA-LNPs and avian cells is unvalidated."
      : "EPA-containing helper phospholipid is shown as a hypothetical replacement for part of the helper-lipid fraction. This is a model assumption; its behaviour in mRNA-LNPs and avian cells is unvalidated.";
  } else if (mode.endsWith("-fifth")) {
    label.firstChild.textContent = "FIFTH LIPID-ASSOCIATED COMPONENT / INPUT SHARE";
    $("omegaExplanation").textContent = mode.startsWith("dha")
      ? "DHA is represented as an additional fifth component. A published precedent exists in plasmid-DNA LNPs, but this is not evidence of equivalent performance in mRNA-LNPs or chicken cells."
      : "EPA is represented as an additional fifth component. A published precedent exists in plasmid-DNA LNPs, but this is not evidence of equivalent performance in mRNA-LNPs or chicken cells.";
  } else {
    label.firstChild.textContent = "OMEGA-3 INPUT / SELECT A PLACEMENT";
    $("omegaExplanation").textContent = "No omega-3 component is included in this reference view.";
  }
}
function normalizeBaseComposition() {
  const ids = ["ionizableRatio", "helperRatio", "cholesterolRatio", "pegRatio"];
  const vals = ids.map(id => Math.max(0, Number($(id).value) || 0));
  const mode = $("omegaMode").value;
  const amount = clamp(Number($("omegaShare").value) || 0, 0, 10);
  const target = (mode === "dha-fifth" || mode === "epa-fifth") ? 100 - amount : 100;
  const sum = vals.reduce((a, b) => a + b, 0);
  if (sum <= 0 || target < 0) return;
  ids.forEach((id, i) => { $(id).value = (vals[i] * target / sum).toFixed(1); });
  drawLnp();
}
function setOmegaMode() {
  const mode = $("omegaMode").value;
  $("omegaShare").max = mode === "dha-phospholipid" || mode === "epa-phospholipid" ? 10 : 10;
  if (mode === "none") $("omegaShare").value = 0;
  updateOmegaDescription(computeComposition());
}
function addOmega(delta) {
  if ($("omegaMode").value === "none" && delta > 0) $("omegaMode").value = "dha-fifth";
  if ($("omegaMode").value === "none") return;
  $("omegaShare").value = clamp((Number($("omegaShare").value) || 0) + delta, 0, 10);
  updateOmegaDescription(computeComposition());
  drawLnp();
}
function wireMoleculeControls() {
  $("applySequence").addEventListener("click", applySequenceFromEditor);
  $("resetSequence").addEventListener("click", () => { sequence = DEFAULT_RNA; selectedIndex = 0; $("mrnaSequence").value = sequence; renderRna(); saveState(); });
  document.querySelectorAll(".nm-base-buttons button").forEach(button => button.addEventListener("click", () => {
    const base = button.dataset.base;
    const chars = sequence.split("");
    chars[selectedIndex] = base;
    sequence = chars.join("");
    $("mrnaSequence").value = sequence;
    renderRna(); saveState();
  }));
  $("insertBase").addEventListener("click", () => {
    if (sequence.length >= 300) return;
    const chars = sequence.split("");
    chars.splice(selectedIndex + 1, 0, "U");
    sequence = chars.join("");
    selectedIndex = Math.min(selectedIndex + 1, sequence.length - 1);
    $("mrnaSequence").value = sequence;
    renderRna(); saveState();
  });
  $("removeBase").addEventListener("click", () => {
    if (sequence.length <= 12) return;
    const chars = sequence.split("");
    chars.splice(selectedIndex, 1);
    sequence = chars.join("");
    selectedIndex = clamp(selectedIndex, 0, sequence.length - 1);
    $("mrnaSequence").value = sequence;
    renderRna(); saveState();
  });
  $("mrnaResetView").addEventListener("click", () => mrnaView && mrnaView.reset());
  $("lnpResetView").addEventListener("click", () => lnpView && lnpView.reset());
  $("mrnaFullscreen").addEventListener("click", () => mrnaView && mrnaView.fullscreen());
  $("lnpFullscreen").addEventListener("click", () => lnpView && lnpView.fullscreen());
  document.querySelectorAll("[data-molecular-view][data-layer]").forEach(input => {
    input.addEventListener("change", () => {
      const view = input.dataset.molecularView === "mrna" ? mrnaView : lnpView;
      if (view) view.setLayerVisibility(input.dataset.layer, input.checked);
    });
  });
  ["ionizableRatio", "helperRatio", "cholesterolRatio", "pegRatio"].forEach(id => $(id).addEventListener("input", () => {
    const sum = ["ionizableRatio", "helperRatio", "cholesterolRatio", "pegRatio"].reduce((a, x) => a + Math.max(0, Number($(x).value) || 0), 0);
    const mode = $("omegaMode").value;
    const addOn = (mode === "dha-fifth" || mode === "epa-fifth") ? (Number($("omegaShare").value) || 0) : 0;
    $("compositionTotal").textContent = (sum + addOn).toFixed(1) + "%";
  }));
  $("normalizeComposition").addEventListener("click", normalizeBaseComposition);
  $("omegaMode").addEventListener("change", () => { setOmegaMode(); drawLnp(); });
  $("omegaShare").addEventListener("input", () => { updateOmegaDescription(computeComposition()); $("omegaShareValue").textContent = Number($("omegaShare").value).toFixed(1) + ($("omegaMode").value.endsWith("-cargo") ? " index" : "%"); });
  $("addOmega").addEventListener("click", () => addOmega(1));
  $("removeOmega").addEventListener("click", () => addOmega(-1));
  $("applyLnpComposition").addEventListener("click", drawLnp);
  $("resetLnpComposition").addEventListener("click", () => {
    $("ionizableRatio").value = 50; $("helperRatio").value = 10; $("cholesterolRatio").value = 38.5; $("pegRatio").value = 1.5;
    $("omegaMode").value = "none"; $("omegaShare").value = 0; $("compositionTotal").textContent = "100.0%"; drawLnp();
  });
}
function initialize() {
  loadState();
  wireMoleculeControls();
  if (!window.THREE) {
    ["mrnaViewport", "lnpViewport"].forEach(id => { if ($(id)) $(id).innerHTML = '<div class="nm-3d-loading">THREE-D LIBRARY UNAVAILABLE — CHECK CONNECTION AND WEBGL SUPPORT</div>'; });
    return;
  }
  mrnaView = createViewer("mrnaViewport", 12.5, info => updateRnaSelection(info));
  lnpView = createViewer("lnpViewport", 12.8, info => {
    if (info.kind === "rnaCore") $("lnpSelectionInfo").textContent = "RNA-containing interior: schematic mRNA cargo. This does not specify a measured RNA packing state.";
    else if (info.lipidType) {
      const labels = { ionizable: "Ionizable lipid", helper: "Helper phospholipid", cholesterol: "Cholesterol / sterol", peg: "PEG-lipid", omega3: "Omega-3 lipid-associated component" };
      $("lnpSelectionInfo").textContent = (labels[info.lipidType] || info.lipidType) + " · " + (info.label || info.kind) + ". Simplified molecular motif; not exact atomic coordinates.";
    } else if (info.kind === "omegaCargo") $("lnpSelectionInfo").textContent = info.label + ". Displayed as a separate cargo motif, not a covalent modification of RNA.";
    else if (Number.isInteger(info.ntIndex)) $("lnpSelectionInfo").textContent = "RNA payload · nucleotide " + (info.ntIndex + 1) + " / " + info.base + " · " + info.element + " atom. The transcript is shown as a schematic single strand.";
    else if (info.element) $("lnpSelectionInfo").textContent = "Element: " + info.element + (info.lipidType ? " · Component: " + info.lipidType : "") + ". Atoms and bonds are schematic.";
  });
  renderRna();
  setOmegaMode();
  drawLnp();
}
window.NanoMyoRNA = {
  applyFoldingPairs(pairs, importedSequence) {
    if (typeof importedSequence === "string") {
      const next = cleanSequence(importedSequence);
      if (next.length < 12 || next.length > 300 || next !== importedSequence) throw new Error("Sequence must contain 12–300 valid RNA bases.");
      sequence = next;
      $("mrnaSequence").value = sequence;
      selectedIndex = clamp(selectedIndex, 0, sequence.length - 1);
    }
    activeFoldingPairs = Array.isArray(pairs) ? pairs.slice() : [];
    renderRna();
    saveState();
    drawLnp();
  },
  clearFoldingPairs() {
    activeFoldingPairs = [];
    renderRna();
  }
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
else initialize();
})();