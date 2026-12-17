import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';

/* Labels drawn on a canvas, one look per wine. Three are the real GNC labels as seen on
   Instagram (Papaluas Branco, Sacrifício, Ostium); the other three are placeholders in the
   same family until the client sends the real artwork. */
const LOOK = {
  papaluas:        { family: 'papaluas', ground: '#0f6a4d', ink: '#e9efe9', kind: 'VINHO BRANCO  |  WHITE WINE', year: '2024', tier: 'RESERVA' },
  papaluasTinto:   { family: 'papaluas', ground: '#1c2a4a', ink: '#e8d9a8', kind: 'VINHO TINTO  |  RED WINE', year: '2022', tier: 'RESERVA' },
  sacrificio:      { family: 'sacrificio', ground: '#c4d29c', ink: '#3c4a2a', rose: '#a8683a', kind: 'VINHO TINTO  ·  DOC ALENTEJO' },
  sacrificioBranco:{ family: 'sacrificio', ground: '#efe9d2', ink: '#4a4126', rose: '#b08a3a', kind: 'VINHO BRANCO  ·  DOC ALENTEJO' },
  ostium:          { family: 'ostium', ground: '#f4f3ef', ink: '#1d1f2a', line: '#2c3f8f', kind: 'VINHO TINTO  |  RED WINE', year: '2024' },
  ostiumRose:      { family: 'ostium', ground: '#f7f1ef', ink: '#2a1a1e', line: '#b4566a', kind: 'VINHO ROSÉ  |  ROSÉ WINE', year: '2025' },
};

export function labelTexture(k) {
  const L = LOOK[k] || LOOK.papaluas;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d'); x.textAlign = 'center';
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grain = a => { for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(40,30,20,${rnd() * a})`; x.fillRect(rnd() * 1024, rnd() * 512, 1.5, 1.5); } };
  x.fillStyle = L.ground; x.fillRect(0, 0, 1024, 512);
  if (L.family === 'papaluas') {
    grain(0.04);
    x.fillStyle = L.ink; x.font = '600 64px Raleway, sans-serif'; x.fillText('PAPALUAS', 512, 120);
    for (let r = 0; r < 14; r++) for (let cc = 0; cc < 30; cc++) {
      const px = 362 + cc * 10.4, py = 170 + r * 10.4, d = Math.hypot(px - 512, py - 238);
      const lit = 1 - Math.min(1, d / 120); x.globalAlpha = 0.25 + lit * 0.75; x.fillStyle = L.ink;
      x.beginPath(); x.arc(px, py, 1.6 + lit * 2.4, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; x.fillStyle = L.ink; x.font = '600 30px Raleway, sans-serif'; x.fillText(L.tier, 512, 360);
    x.font = '18px Raleway, sans-serif'; x.fillText(L.kind, 512, 396); x.fillText('DOC ALENTEJO  ·  ' + L.year, 512, 422);
  } else if (L.family === 'sacrificio') {
    grain(0.05);
    x.save(); x.translate(512, 140); x.strokeStyle = L.rose; x.lineWidth = 3;
    for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(22, -38); x.lineTo(0, -60); x.lineTo(-22, -38); x.closePath(); x.stroke(); }
    x.restore();
    x.fillStyle = L.ink; x.font = '62px "Bodoni Moda", serif'; x.fillText('SACRIFÍCIO', 512, 290);
    x.font = '18px Raleway, sans-serif'; x.globalAlpha = .85; x.fillText(L.kind, 512, 340);
    x.fillText('GONÇALO CARAPETO', 512, 420); x.globalAlpha = 1;
  } else {
    grain(0.03);
    x.fillStyle = L.ink; x.font = '600 58px Raleway, sans-serif'; x.fillText('OSTIUM', 512, 92);
    x.fillStyle = L.line; x.font = '18px Raleway, sans-serif'; x.fillText('COLHEITA SELECIONADA', 512, 124);
    x.strokeStyle = L.line; x.lineWidth = 3; x.strokeRect(452, 160, 120, 190); x.lineWidth = 2;
    x.beginPath(); x.moveTo(440, 160); x.lineTo(512, 140); x.lineTo(584, 160); x.stroke();
    x.strokeRect(466, 176, 92, 158); x.beginPath(); x.moveTo(512, 176); x.lineTo(512, 334); x.stroke();
    for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(470 + rnd() * 84, 190 + rnd() * 130, 4 + rnd() * 8, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = L.ink; x.font = '20px Raleway, sans-serif'; x.fillText(L.year, 512, 395);
    x.font = '16px Raleway, sans-serif'; x.fillText(L.kind, 512, 425); x.fillText('DOC ALENTEJO PORTUGAL', 512, 448);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export const RANGE = {
  papaluas: { glass: 0x1d3a2a, atten: 0.5, wine: 0xa8781c, cap: 0x0f6a4d, grape: 0x8d9a3a, sheen: 0xe6e9b0, must: 0xc89a3a },
  papaluasTinto: { glass: 0x1a2420, atten: 0.45, wine: 0x4a0612, cap: 0x1c2a4a, grape: 0x2a1030, sheen: 0x8a7aa0, must: 0x5a0716 },
  sacrificio: { glass: 0x1b2a1c, atten: 0.45, wine: 0x4a0612, cap: 0x8a7434, grape: 0x2a1030, sheen: 0x8a7aa0, must: 0x5a0716 },
  sacrificioBranco: { glass: 0x6f8a55, atten: 0.9, wine: 0xb8902a, cap: 0xb08a3a, grape: 0x8d9a3a, sheen: 0xe6e9b0, must: 0xc89a3a },
  ostium: { glass: 0x1c2a20, atten: 0.45, wine: 0x4a0612, cap: 0x231a1c, grape: 0x2a1030, sheen: 0x8a7aa0, must: 0x5a0716 },
  ostiumRose: { glass: 0xf3e6e6, atten: 1.6, wine: 0xc2685a, cap: 0xb4566a, grape: 0x6a2035, sheen: 0xc89aa8, must: 0xb84a5a },
};

export function makeBottle() {
  const g = new THREE.Group();
  const P = a => a.map(([x, y]) => new THREE.Vector2(x, y));
  const glassProfile = P([[0, 0.16], [0.18, 0.12], [0.3, 0.02], [0.36, 0.0], [0.375, 0.06], [0.378, 0.3], [0.378, 1.9], [0.36, 2.06], [0.3, 2.22], [0.2, 2.38], [0.145, 2.52], [0.132, 2.66], [0.132, 2.9], [0.148, 2.93], [0.148, 3.0], [0.118, 3.0]]);
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 96), new THREE.MeshPhysicalMaterial({
    metalness: 0, roughness: 0.06, transmission: 1, thickness: 0.35, ior: 1.5,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3, transparent: true, side: THREE.DoubleSide
  }));
  const liqProfile = P([[0, 0.19], [0.17, 0.15], [0.29, 0.05], [0.352, 0.05], [0.356, 0.12], [0.356, 1.86], [0.335, 2.04], [0, 2.04]]);
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(liqProfile, 72), new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1, sheen: 0.4 }));
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.5, 40), new THREE.MeshStandardMaterial({ color: 0xc89d6a, roughness: 0.9 }));
  cork.position.y = 2.76;
  const capProfile = P([[0.137, 2.5], [0.137, 2.53], [0.142, 2.62], [0.152, 2.9], [0.155, 2.97], [0.15, 3.02], [0.0, 3.025]]);
  const capsule = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 64), new THREE.MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.32, clearcoat: 0.5, side: THREE.DoubleSide }));
  const len = Math.PI * 1.05;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.381, 0.381, 0.88, 64, 1, true, -len / 2, len),
    new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, transparent: true }));
  label.position.y = 1.12;
  label.userData.y0 = 1.12;
  g.add(liquid, glass, cork, capsule, label);
  g.userData = { glass, liquid, cork, capsule, label };
  // keep the procedural parts so wines without a real model can fall back to them
  g.userData.proc = { glass: [glass.geometry, glass.material], capsule: [capsule.geometry, capsule.material], label: [label.geometry, label.material] };
  return g;
}

/* Real bottles: modelled in Blender from the client's photos (labels and capsules
   are the real artwork, unwrapped from the photos). One .glb per wine, made of three
   meshes: *_glass, *_label, *_capsule. Scaled so every bottle is 3 units tall, like
   the procedural one, so the tour animation keeps working. */
const MODELS = {
  papaluas: 'models/Papaluas_Branco_Reserva_2024.glb?v=20261217',
  sacrificio: 'models/Sacrificio_Grande_Reserva_2019.glb?v=20261217',
  ostium: 'models/Ostium_Colheita_Selecionada.glb?v=20261217',
};
const REAL = {};
let STUDIO = null;            // studio environment for the bottles (soft boxes, clean highlights)
export function setBottleEnv(tex) { STUDIO = tex; Object.values(REAL).forEach(r => ['glass', 'label', 'capsule'].forEach(p => { r[p].mat.envMap = tex; r[p].mat.needsUpdate = true; })); }

/* Materials for the real bottles, rebuilt from the glTF ones:
   - glass: dark dielectric (metalness 0, ior 1.5) with a clear coat. A full bottle of wine
     is practically opaque, so no transmission: that also avoids the low-res transmission
     buffer and the cost on phones. Roughness above mirror so the cylinder doesn't smear the
     environment into streaks; reflections come from a studio env (RoomEnvironment).
   - label: paper, high roughness and low specular so the artwork reads and doesn't wash out.
   - capsule: copper is metal; painted capsules are a satin coat over colour. */
function realMaterial(part, src) {
  const map = src.map || null;
  if (map) { map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace; }
  if (part === 'glass') {
    return new THREE.MeshPhysicalMaterial({
      color: src.color.clone(), metalness: 0, roughness: 0.07, ior: 1.5,
      specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.03,
      envMap: STUDIO, envMapIntensity: 1.0, opacity: 1, transparent: false,
    });
  }
  if (part === 'label') {
    return new THREE.MeshPhysicalMaterial({
      map, color: 0xffffff, metalness: 0, roughness: 0.82, specularIntensity: 0.25,
      sheen: 0.25, sheenRoughness: 0.8, sheenColor: 0xffffff,
      envMap: STUDIO, envMapIntensity: 0.6, transparent: true, side: THREE.FrontSide,
    });
  }
  const metal = src.metalness > 0.5;
  return new THREE.MeshPhysicalMaterial({
    map, color: map ? 0xffffff : src.color.clone(), metalness: metal ? 1 : 0.15,
    roughness: metal ? 0.3 : 0.38, clearcoat: metal ? 0.3 : 0.6, clearcoatRoughness: 0.18,
    envMap: STUDIO, envMapIntensity: metal ? 1.1 : 0.8,
  });
}
export function loadRealBottles(onModel = () => {}) {
  const loader = new GLTFLoader();
  return Promise.all(Object.entries(MODELS).map(([k, url]) => loader.loadAsync(url).then(gltf => {
    const root = gltf.scene; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), s = 3 / (box.max.y - box.min.y);
    const parts = {};
    root.traverse(o => {
      if (!o.isMesh) return;
      const part = ['glass', 'label', 'capsule'].find(p => o.name.toLowerCase().includes(p)); if (!part) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      geo.translate(0, -box.min.y, 0); geo.scale(s, s, s);
      const mat = realMaterial(part, o.material);
      let y0 = 0;
      if (part === 'label') { geo.computeBoundingBox(); y0 = (geo.boundingBox.min.y + geo.boundingBox.max.y) / 2; geo.translate(0, -y0, 0); mat.transparent = true; }
      parts[part] = { geo, mat, y0 };
      if (part === 'glass') { geo.computeBoundingBox(); parts.radius = Math.max(geo.boundingBox.max.x, geo.boundingBox.max.z); }
    });
    if (parts.glass && parts.label && parts.capsule) { REAL[k] = parts; onModel(k); }
  }).catch(() => {})));
}

/* Paint a bottle (made by makeBottle) as one of the wines in RANGE. */
export function paintBottle(b, k, cache = {}) {
  const o = RANGE[k], { glass, liquid, capsule, label, proc } = b.userData;
  const r = REAL[k];
  liquid.material.color.set(o.wine); liquid.material.sheenColor = new THREE.Color(o.wine);
  if (r) {
    glass.geometry = r.glass.geo; glass.material = r.glass.mat;
    capsule.geometry = r.capsule.geo; capsule.material = r.capsule.mat;
    label.geometry = r.label.geo; label.material = r.label.mat; label.userData.y0 = r.label.y0;
    liquid.userData.sxz = Math.min(1, (r.radius - 0.02) / 0.356);
    glass.userData.real = true;
    return;
  }
  [glass.geometry, glass.material] = proc.glass; [capsule.geometry, capsule.material] = proc.capsule; [label.geometry, label.material] = proc.label;
  label.userData.y0 = 1.12; liquid.userData.sxz = 1; glass.userData.real = false;
  glass.material.color.set(o.glass); glass.material.attenuationColor = new THREE.Color(o.glass); glass.material.attenuationDistance = o.atten;
  capsule.material.color.set(o.cap);
  label.material.map = cache[k] ||= labelTexture(k); label.material.needsUpdate = true;
}
