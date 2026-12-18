import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import "./style.css";

const UNLOCK_ISO = "2026-12-25T00:00:00Z";
const STORAGE_KEY = "rohith_wish_tree_3d_v1";

const container = document.getElementById("scene");
const countPill = document.getElementById("countPill");
const shareBtn = document.getElementById("shareBtn");
const noteForm = document.getElementById("noteForm");
const modal = document.getElementById("modal");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

// Scene & Renderer
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b1d33, 0.042);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0, 3.8, 10.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 3.2, 0);
controls.minDistance = 5.5;
controls.maxDistance = 17;
controls.maxPolarAngle = Math.PI * 0.49;

// Lighting (Collusion dusk + warm starlight)
scene.add(new THREE.AmbientLight(0x6f94bd, 0.85));

const hemi = new THREE.HemisphereLight(0x9bc2e8, 0x1b293b, 0.9);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.8);
keyLight.position.set(6, 12, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x74b3f5, 0.95);
rimLight.position.set(-8, 6, -6);
scene.add(rimLight);

const starLight = new THREE.PointLight(0xf7cf76, 5.5, 14, 1.6);
starLight.position.set(0, 7.3, 0);
scene.add(starLight);

// Snow ground
const groundGeo = new THREE.CircleGeometry(28, 64);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0xc8d9ea,
  roughness: 0.92,
  metalness: 0.02
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Tree Group
const treeGroup = new THREE.Group();
scene.add(treeGroup);

// Trunk
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.62, 1.4, 16),
  new THREE.MeshStandardMaterial({ color: 0x4a2e1f, roughness: 0.95 })
);
trunk.position.y = 0.7;
trunk.castShadow = true;
trunk.receiveShadow = true;
treeGroup.add(trunk);

// Layered pine tiers (with subtle bevel/segment variation)
const tiers = [
  { r: 2.85, h: 2.3, y: 2.1, color: 0x164a32 },
  { r: 2.32, h: 2.0, y: 3.45, color: 0x1b583c },
  { r: 1.78, h: 1.75, y: 4.65, color: 0x206646 },
  { r: 1.22, h: 1.5, y: 5.75, color: 0x267550 },
  { r: 0.72, h: 1.15, y: 6.58, color: 0x2d855c }
];

tiers.forEach((t) => {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(t.r, t.h, 24, 1),
    new THREE.MeshStandardMaterial({
      color: t.color,
      roughness: 0.84,
      metalness: 0.04,
      flatShading: false
    })
  );
  cone.position.y = t.y;
  cone.castShadow = true;
  cone.receiveShadow = true;
  treeGroup.add(cone);
});

// Top Star
const starGeo = new THREE.OctahedronGeometry(0.44, 0);
const starMat = new THREE.MeshStandardMaterial({
  color: 0xf7cf76,
  emissive: 0xf2b949,
  emissiveIntensity: 1.4,
  roughness: 0.2,
  metalness: 0.7
});
const star = new THREE.Mesh(starGeo, starMat);
star.position.y = 7.35;
treeGroup.add(star);

// Spiral Fairy Lights
const bulbGeo = new THREE.SphereGeometry(0.065, 10, 10);
const bulbColors = [0xffe7a3, 0xffd0a6, 0xbfe7ff, 0xfff4d2];
const bulbs = [];
const turns = 6.5;
const totalBulbs = 110;

for (let i = 0; i < totalBulbs; i++) {
  const t = i / totalBulbs;
  const y = 1.45 + t * 5.45;
  const radius = (1 - t * 0.82) * 2.58 + 0.08;
  const angle = t * Math.PI * 2 * turns;
  const color = bulbColors[i % bulbColors.length];
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.6,
    roughness: 0.2
  });
  const bulb = new THREE.Mesh(bulbGeo, mat);
  bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  treeGroup.add(bulb);
  bulbs.push({ mesh: bulb, phase: i * 0.35 });
}

// Falling Snow Particles
const snowCount = 900;
const snowPositions = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 28;
  snowPositions[i * 3 + 1] = Math.random() * 18;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
const snowMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.11,
  transparent: true,
  opacity: 0.82
});
const snow = new THREE.Points(snowGeo, snowMat);
scene.add(snow);

// Ornaments + Raycasting
const ornamentGroup = new THREE.Group();
scene.add(ornamentGroup);

let notes = loadNotes();
const ornamentMeshes = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function loadNotes() {
  try {
    const hash = window.location.hash;
    if (hash && hash.startsWith("#tree=")) {
      const decoded = JSON.parse(decodeURIComponent(hash.slice(6)));
      if (Array.isArray(decoded)) return decoded;
    }
  } catch {
    // ignore malformed hash
  }
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function surfacePointForIndex(index) {
  const goldenAngle = index * 2.39996323;
  const t = ((index * 0.173) % 0.78) + 0.08;
  const y = 1.65 + t * 4.85;
  const radius = (1 - t * 0.78) * 2.45 + 0.18;
  return new THREE.Vector3(
    Math.cos(goldenAngle) * radius,
    y,
    Math.sin(goldenAngle) * radius
  );
}

function rebuildOrnaments() {
  while (ornamentGroup.children.length) {
    ornamentGroup.remove(ornamentGroup.children[0]);
  }
  ornamentMeshes.length = 0;

  notes.forEach((n, idx) => {
    const pos = n.pos
      ? new THREE.Vector3(n.pos.x, n.pos.y, n.pos.z)
      : surfacePointForIndex(idx);

    const bauble = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 24),
      new THREE.MeshPhysicalMaterial({
        color: n.color || "#d93848",
        roughness: 0.16,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
      })
    );
    bauble.position.copy(pos);
    bauble.castShadow = true;
    bauble.userData = { note: n, index: idx };

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.075, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0xe6c87c, metalness: 0.85, roughness: 0.25 })
    );
    cap.position.set(0, 0.25, 0);
    bauble.add(cap);

    ornamentGroup.add(bauble);
    ornamentMeshes.push(bauble);
  });

  countPill.textContent = `${notes.length} ${notes.length === 1 ? "ornament" : "ornaments"}`;
}

function openModal(tag, title, body) {
  modalTag.textContent = tag;
  modalTitle.textContent = title;
  modalBody.textContent = body;
  modal.classList.add("open");
}

closeModal.addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.remove("open");
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(ornamentMeshes, false);
  if (!hits.length) return;

  const note = hits[0].object.userData.note;
  const unlocked = Date.now() >= Date.parse(UNLOCK_ISO);
  if (unlocked) {
    openModal("Unlocked", `From ${note.sender}`, note.msg);
  } else {
    openModal(
      "Sealed until Dec 25",
      `Hung by ${note.sender}`,
      "This ornament is locked until Christmas Day. Come back on Dec 25 to read the note."
    );
  }
});

noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const sender = document.getElementById("sender").value.trim() || "Anonymous";
  const color = document.getElementById("color").value;
  const msg = document.getElementById("msg").value.trim();
  if (!msg) return;

  const pos = surfacePointForIndex(notes.length);
  notes.push({
    sender,
    color,
    msg,
    pos: { x: pos.x, y: pos.y, z: pos.z }
  });
  saveNotes();
  document.getElementById("msg").value = "";
  rebuildOrnaments();
});

shareBtn.addEventListener("click", async () => {
  const encoded = encodeURIComponent(JSON.stringify(notes));
  const url = `${window.location.origin}${window.location.pathname}#tree=${encoded}`;
  try {
    await navigator.clipboard.writeText(url);
    shareBtn.textContent = "Copied!";
    setTimeout(() => (shareBtn.textContent = "Copy link"), 1600);
  } catch {
    shareBtn.textContent = "Check URL";
    window.location.hash = `tree=${encoded}`;
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

rebuildOrnaments();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  star.rotation.y = t * 0.65;
  starLight.intensity = 5.0 + Math.sin(t * 2.4) * 1.1;

  for (const b of bulbs) {
    const pulse = 0.75 + 0.85 * (0.5 + 0.5 * Math.sin(t * 2.6 + b.phase));
    b.mesh.material.emissiveIntensity = pulse;
  }

  const posAttr = snowGeo.getAttribute("position");
  for (let i = 0; i < snowCount; i++) {
    let y = posAttr.getY(i) - 0.025;
    let x = posAttr.getX(i) + Math.sin(t * 0.7 + i) * 0.008;
    if (y < 0.05) {
      y = 16 + Math.random() * 4;
      x = (Math.random() - 0.5) * 28;
    }
    posAttr.setXY(i, x, y);
  }
  posAttr.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}
animate();
