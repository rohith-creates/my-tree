import './style.css';
import * as THREE from 'three';

const UNLOCK_ISO = '2026-12-25T00:00:00Z';
const STORAGE_KEY = 'rohith_wish_tree_hybrid_v3';

const ORNAMENT_META = {
  bauble: { label: 'Ruby Bauble', emoji: '🔴' },
  star: { label: 'Gold Star', emoji: '⭐' },
  bell: { label: 'Brass Bell', emoji: '🔔' },
  candy: { label: 'Candy Cane', emoji: '🍬' },
  gift: { label: 'Wrapped Gift', emoji: '🎁' },
};

// --- Load / Save / URL Hash Sharing ---
function loadNotes() {
  try {
    if (window.location.hash.startsWith('#notes=')) {
      const raw = decodeURIComponent(window.location.hash.slice(7));
      const parsed = JSON.parse(atob(raw));
      if (Array.isArray(parsed)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    }
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch (err) {
    console.warn('Could not load saved notes:', err);
  }
  // Starter demo ornaments so the tree looks alive immediately
  return [
    { sender: 'Monzy', type: 'star', msg: 'Merry Christmas! Hope this year brings everything you worked for.', yNorm: 0.72, angle: 0.4 },
    { sender: 'Rohan', type: 'bauble', msg: 'Best wishes for an awesome 2027 ahead!', yNorm: 0.48, angle: -0.6 },
    { sender: 'Anonymous', type: 'bell', msg: 'Thanks for always making the group chat laugh.', yNorm: 0.34, angle: 1.5 },
    { sender: 'Aarav', type: 'candy', msg: 'Save me a slice of cake on Dec 25!', yNorm: 0.56, angle: 2.3 },
    { sender: 'Priya', type: 'gift', msg: 'Built our own tree and it actually spins!', yNorm: 0.24, angle: -2.0 },
  ];
}

function saveNotes(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let notes = loadNotes();
let selectedType = 'bauble';

// --- Procedural Pine Bough Alpha Texture (Soft Fluffy Needles, NOT triangles) ---
function createBoughTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Subtle dark woody center stem
  ctx.strokeStyle = '#2d1c10';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.08);
  ctx.stroke();

  // Layer many angled pine needles for a soft, fluffy natural look
  const palette = ['#0d2e1b', '#144428', '#1d5b35', '#277041', '#184b2c', '#2e7d47'];
  for (let i = 0; i < 420; i++) {
    const t = Math.random();
    const y = size * (0.94 - t * 0.84);
    const maxSpread = (1 - t * 0.65) * size * 0.44;
    const side = Math.random() > 0.5 ? 1 : -1;
    const len = maxSpread * (0.45 + Math.random() * 0.6);
    const angle = (Math.random() - 0.35) * 0.55;
    const ex = size * 0.5 + side * Math.cos(angle) * len;
    const ey = y - Math.sin(angle) * len - Math.random() * 14;

    ctx.strokeStyle = palette[Math.floor(Math.random() * palette.length)];
    ctx.lineWidth = 2.6 + Math.random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + side * (Math.random() * 5), y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Slight frost / warm highlight tips
  for (let i = 0; i < 75; i++) {
    const t = 0.25 + Math.random() * 0.72;
    const y = size * (0.9 - t * 0.78);
    const spread = (1 - t * 0.62) * size * 0.36;
    const side = Math.random() > 0.5 ? 1 : -1;
    const ex = size * 0.5 + side * spread * (0.5 + Math.random() * 0.5);
    ctx.strokeStyle = 'rgba(130, 178, 128, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - side * 12, y + 6);
    ctx.lineTo(ex, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCandyTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff5f2';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#c81d2d';
  for (let i = -64; i < 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 8, 0);
    ctx.lineTo(i - 24, 64);
    ctx.lineTo(i - 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Three.js Transparent Scene (ONLY the Tree!) ---
const stage = document.getElementById('tree-stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 40);
camera.position.set(0, 1.75, 6.2);
camera.lookAt(0, 1.55, 0);

// Warm cabin lighting matching the static room
const hemiLight = new THREE.HemisphereLight(0xffe7c2, 0x2b1d14, 1.05);
scene.add(hemiLight);

const fireplaceLight = new THREE.PointLight(0xff9b42, 6.5, 14);
fireplaceLight.position.set(3.2, 1.5, 2.2);
scene.add(fireplaceLight);

const windowRimLight = new THREE.DirectionalLight(0xaad0ff, 1.15);
windowRimLight.position.set(-4, 3.2, 1.5);
scene.add(windowRimLight);

const treePivot = new THREE.Group();
treePivot.position.set(0, -0.22, 0);
scene.add(treePivot);

// Ground contact shadow disc so the tree sits naturally on the braided rug
const shadowGeo = new THREE.CircleGeometry(1.42, 32);
const shadowMat = new THREE.MeshBasicMaterial({
  color: 0x0a0604,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
});
const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.02;
treePivot.add(contactShadow);

// Tree trunk
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.18, 0.72, 10),
  new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.92 })
);
trunk.position.y = 0.34;
treePivot.add(trunk);

// Inner dark foliage core so you never see awkward gaps through the branches
const innerCore = new THREE.Mesh(
  new THREE.ConeGeometry(0.95, 2.9, 12),
  new THREE.MeshStandardMaterial({ color: 0x0c2416, roughness: 0.95 })
);
innerCore.position.y = 1.98;
treePivot.add(innerCore);

// Layered fluffy branch cards around the core (looks natural, stays smooth on cheap phones)
const boughTex = createBoughTexture();
const boughMat = new THREE.MeshStandardMaterial({
  map: boughTex,
  alphaTest: 0.32,
  side: THREE.DoubleSide,
  roughness: 0.86,
  metalness: 0.02,
});

const boughGeo = new THREE.PlaneGeometry(0.88, 1.02);
// Shift pivot toward base of bough so cards fan outward cleanly
boughGeo.translate(0, 0.42, 0);

const boughGroup = new THREE.Group();
const layers = 15;
for (let l = 0; l < layers; l++) {
  const t = l / (layers - 1); // 0 bottom -> 1 top
  const y = 0.56 + t * 2.86;
  const radius = (1 - t * 0.92) * 1.18 + 0.06;
  const count = Math.max(5, Math.round(14 - t * 8.5));
  const scale = 1.15 - t * 0.62;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + l * 0.58 + (Math.random() - 0.5) * 0.18;
    const card = new THREE.Mesh(boughGeo, boughMat);
    card.position.set(
      Math.cos(angle) * radius * 0.34,
      y + (Math.random() - 0.5) * 0.08,
      Math.sin(angle) * radius * 0.34
    );
    card.scale.set(scale * (0.9 + Math.random() * 0.25), scale * (0.95 + Math.random() * 0.2), 1);
    card.rotation.order = 'YXZ';
    card.rotation.y = -angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.25;
    card.rotation.x = 1.08 + (1 - t) * 0.24 + (Math.random() - 0.5) * 0.18;
    card.rotation.z = (Math.random() - 0.5) * 0.22;
    boughGroup.add(card);
  }
}
treePivot.add(boughGroup);

// Glowing topper star
const topperMat = new THREE.MeshStandardMaterial({
  color: 0xffdf80,
  emissive: 0xf7b93e,
  emissiveIntensity: 0.9,
  roughness: 0.25,
  metalness: 0.75,
});
const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), topperMat);
topper.scale.set(1, 1.15, 0.45);
topper.position.y = 3.74;
treePivot.add(topper);

const topperGlow = new THREE.PointLight(0xffd26a, 2.2, 4.5);
topperGlow.position.y = 3.74;
treePivot.add(topperGlow);

// Warm spiraling fairy lights
const lightCount = 46;
const bulbGeo = new THREE.SphereGeometry(0.036, 8, 8);
const bulbColors = [0xffe7a8, 0xffd08a, 0xfff3cf];
const fairyMeshes = [];

for (let i = 0; i < lightCount; i++) {
  const t = i / (lightCount - 1);
  const y = 0.72 + t * 2.75;
  const r = (1 - t * 0.88) * 1.18 + 0.08;
  const angle = t * Math.PI * 10;
  const c = bulbColors[i % bulbColors.length];
  const mat = new THREE.MeshBasicMaterial({ color: c });
  const bulb = new THREE.Mesh(bulbGeo, mat);
  bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  bulb.userData.phase = Math.random() * Math.PI * 2;
  treePivot.add(bulb);
  fairyMeshes.push(bulb);
}

// --- 5 Distinct 3D Ornament Builders ---
const candyTex = createCandyTexture();
const ornamentGroup = new THREE.Group();
treePivot.add(ornamentGroup);

function buildOrnamentMesh(type) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c75b, metalness: 0.82, roughness: 0.24 });

  if (type === 'star') {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
    m.scale.set(1, 1.15, 0.45);
    g.add(m);
  } else if (type === 'bell') {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.14, 12), goldMat);
    bell.position.y = -0.02;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd9a13b }));
    clapper.position.y = -0.09;
    g.add(bell, clapper);
  } else if (type === 'candy') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.19, 8),
      new THREE.MeshStandardMaterial({ map: candyTex, roughness: 0.3 })
    );
    stick.rotation.z = 0.25;
    g.add(stick);
  } else if (type === 'gift') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xba2230, roughness: 0.45 })
    );
    const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.035, 0.148), goldMat);
    const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.148, 0.148), goldMat);
    g.add(box, ribbon1, ribbon2);
  } else {
    // Ruby bauble
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xc21e2f, metalness: 0.45, roughness: 0.18 })
    );
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 8), goldMat);
    cap.position.y = 0.095;
    g.add(ball, cap);
  }
  return g;
}

const clickableOrnaments = [];
function renderOrnaments() {
  while (ornamentGroup.children.length) {
    ornamentGroup.remove(ornamentGroup.children[0]);
  }
  clickableOrnaments.length = 0;

  notes.forEach((n, index) => {
    const yNorm = typeof n.yNorm === 'number' ? n.yNorm : 0.22 + Math.random() * 0.62;
    const angle = typeof n.angle === 'number' ? n.angle : Math.random() * Math.PI * 2;
    const y = 0.78 + yNorm * 2.55;
    const r = (1 - yNorm * 0.88) * 1.18 + 0.12;

    const mesh = buildOrnamentMesh(n.type || 'bauble');
    mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    mesh.lookAt(mesh.position.x * 2, y, mesh.position.z * 2);
    mesh.userData = { noteIndex: index };
    ornamentGroup.add(mesh);

    // Push all sub-meshes for raycasting
    mesh.traverse((child) => {
      if (child.isMesh) {
        child.userData.noteIndex = index;
        clickableOrnaments.push(child);
      }
    });
  });

  document.getElementById('ornament-count').textContent =
    `${notes.length} ${notes.length === 1 ? 'ornament' : 'ornaments'}`;
}
renderOrnaments();

// --- Smooth Pointer-Drag Rotation (ONLY rotates the tree, not the room) ---
let isDragging = false;
let pointerMoved = false;
let lastX = 0;
let targetRotY = 0;
let autoSpinSpeed = 0.0018;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

stage.addEventListener('pointerdown', (e) => {
  isDragging = true;
  pointerMoved = false;
  lastX = e.clientX;
  stage.setPointerCapture(e.pointerId);
});

stage.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastX;
  if (Math.abs(dx) > 3) pointerMoved = true;
  lastX = e.clientX;
  targetRotY += dx * 0.009;
});

stage.addEventListener('pointerup', (e) => {
  isDragging = false;
  if (!pointerMoved) {
    // Handle tap/click on ornament
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableOrnaments, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.noteIndex;
      openNoteModal(notes[idx]);
    }
  }
});

// --- UI Wiring ---
const modal = document.getElementById('note-modal');
const modalIcon = document.getElementById('modal-icon');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

function openNoteModal(note) {
  if (!note) return;
  const meta = ORNAMENT_META[note.type] || ORNAMENT_META.bauble;
  const unlocked = Date.now() >= Date.parse(UNLOCK_ISO);
  modalIcon.textContent = meta.emoji;
  if (unlocked) {
    modalTitle.textContent = `From ${note.sender || 'Anonymous'}`;
    modalBody.textContent = note.msg;
  } else {
    modalTitle.textContent = 'Sealed until Dec 25';
    modalBody.textContent = `Hung by ${note.sender || 'Anonymous'} (${meta.label}). Come back on Christmas Day to read this note.`;
  }
  modal.classList.add('open');
}

document.getElementById('close-modal').onclick = () => modal.classList.remove('open');
modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };

document.querySelectorAll('.orn-choice').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.orn-choice').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedType = btn.dataset.type;
  });
});

document.getElementById('note-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const sender = document.getElementById('sender-input').value.trim() || 'Anonymous';
  const msg = document.getElementById('note-input').value.trim();
  if (!msg) return;

  const yNorm = 0.16 + Math.random() * 0.68;
  // Place facing near the camera so the user sees it pop in immediately!
  const angle = -treePivot.rotation.y + Math.PI * 0.5 + (Math.random() - 0.5) * 0.9;

  notes.push({ sender, type: selectedType, msg, yNorm, angle });
  saveNotes(notes);
  renderOrnaments();
  document.getElementById('note-input').value = '';
});

document.getElementById('copy-link-btn').addEventListener('click', async () => {
  const btn = document.getElementById('copy-link-btn');
  try {
    const encoded = btoa(JSON.stringify(notes));
    const shareUrl = `${window.location.origin}${window.location.pathname}#notes=${encodeURIComponent(encoded)}`;
    await navigator.clipboard.writeText(shareUrl);
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy link'; }, 1800);
  } catch {
    btn.textContent = 'Copy failed';
    setTimeout(() => { btn.textContent = 'Copy link'; }, 1800);
  }
});

// --- Lightweight 2D Window Snow Overlay ---
const snowCanvas = document.getElementById('window-snow');
const sctx = snowCanvas.getContext('2d');
let flakes = [];

function resizeAll() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  snowCanvas.width = w;
  snowCanvas.height = h;
  flakes = Array.from({ length: 42 }, () => ({
    x: Math.random() * w * 0.45,
    y: Math.random() * h * 0.8,
    r: 1.1 + Math.random() * 2.1,
    s: 0.45 + Math.random() * 0.9,
    d: Math.random() * Math.PI * 2,
  }));
}
window.addEventListener('resize', resizeAll);
resizeAll();

function drawWindowSnow() {
  const w = snowCanvas.width;
  const h = snowCanvas.height;
  sctx.clearRect(0, 0, w, h);
  sctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
  for (const f of flakes) {
    sctx.beginPath();
    sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    sctx.fill();
    f.y += f.s;
    f.x += Math.sin(f.d) * 0.35;
    f.d += 0.015;
    if (f.y > h * 0.78) {
      f.y = h * 0.14;
      f.x = Math.random() * w * 0.42;
    }
  }
}

// --- Animation Loop ---
let clockTime = 0;
function animate() {
  requestAnimationFrame(animate);
  clockTime += 0.03;

  if (!isDragging) {
    targetRotY += autoSpinSpeed;
  }
  treePivot.rotation.y += (targetRotY - treePivot.rotation.y) * 0.09;

  // Subtle fairy light twinkle & fireplace flicker on tree
  for (const b of fairyMeshes) {
    const pulse = 0.72 + Math.sin(clockTime * 2.2 + b.userData.phase) * 0.28;
    b.scale.setScalar(pulse);
  }
  fireplaceLight.intensity = 6.2 + Math.sin(clockTime * 5.2) * 0.6;
  topper.rotation.y += 0.008;

  drawWindowSnow();
  renderer.render(scene, camera);
}
animate();
