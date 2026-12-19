import * as THREE from 'three';
import * as C from './pit-core.js?v=5';
import { blockMaterial, TRANSPARENT, faceTexture } from './textures.js?v=5';
import { KINDS, baseOf, wiOf, reconcileInv, iconURL, itemInfo, armorSlots, tooltipHTML, TIER_HEX } from './items.js?v=5';

const $ = id => document.getElementById(id);
export const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://pit-api.08home.com';
export const settings = Object.assign({ sens: 1, fov: 70, volume: 0.6, shadows: true, viewBob: true, fullscreen: true, hotkeys: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'] }, JSON.parse(localStorage.getItem('pit_settings') || '{}'));
if (!Array.isArray(settings.hotkeys) || settings.hotkeys.length !== 9) settings.hotkeys = Array.from({ length: 9 }, (_, i) => 'Digit' + (i + 1));
export const saveSettings = () => { localStorage.setItem('pit_settings', JSON.stringify(settings)); applySettings(); };

// ───────────────────────── 音效（合成，不用音檔） ─────────────────────────
const Sfx = {
  ctx: null,
  init() { if (!this.ctx) try { this.ctx = new AudioContext(); } catch {} },
  tone(freq, dur, type = 'square', vol = 0.15, slide = 0, delay = 0) {
    const a = this.ctx; if (!a || settings.volume <= 0) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol * settings.volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, hp = 800) {
    const a = this.ctx; if (!a || settings.volume <= 0) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol * settings.volume;
    s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  },
  hit() { this.noise(0.08, 0.25, 600); this.tone(140, 0.08, 'square', 0.12, -60); },
  crit() { this.noise(0.1, 0.3, 1500); this.tone(420, 0.1, 'sawtooth', 0.08, 300); },
  hurt() { this.tone(220, 0.15, 'sawtooth', 0.14, -120); },
  bow() { this.noise(0.12, 0.18, 2500); },
  arrowHit() { this.tone(900, 0.05, 'square', 0.08, -500); },
  kill() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'square', 0.1, 0, i * 0.06)); },
  coin() { this.tone(1318, 0.07, 'square', 0.07); this.tone(1760, 0.12, 'square', 0.07, 0, 0.06); },
  levelUp() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, 0, i * 0.08)); },
  eat() { this.noise(0.06, 0.12, 300 + Math.random() * 600); },
  burp() { this.tone(110, 0.25, 'sawtooth', 0.1, -40); },
  death() { this.tone(330, 0.5, 'sawtooth', 0.12, -250); },
  event() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, 0, i * 0.12)); },
  click() { this.tone(600, 0.04, 'square', 0.05); },
  pop() { this.tone(800, 0.05, 'sine', 0.08, 400); },
};
export { Sfx };

// ───────────────────────── 繪圖基礎 ─────────────────────────
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfd8ff, 60, 170);
const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 500);
camera.rotation.order = 'YXZ';
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 2.2));
const vmSun = new THREE.DirectionalLight(0xffffff, 1.2); vmSun.position.set(1, 2, 1); vmScene.add(vmSun);

scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x5a4a3a, 1.25));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
sun.position.set(40, 70, 25); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 200 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x3f7fe0) }, mid: { value: new THREE.Color(0xa9d0ff) }, bot: { value: new THREE.Color(0xffd9b0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bot, min(1.0, -h * 4.0)); gl_FragColor = vec4(c, 1.0); }',
}));
scene.add(sky);
const sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false }));
sunDisc.position.set(160, 280, 100); sunDisc.lookAt(0, 0, 0); scene.add(sunDisc);
const clouds = new THREE.Group(); scene.add(clouds);
{ const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(8 + Math.random() * 18, 2.5, 6 + Math.random() * 14), m); c.position.set((Math.random() - 0.5) * 320, 58 + Math.random() * 12, (Math.random() - 0.5) * 320); clouds.add(c); } }

// ───────────────────────── 地圖 ─────────────────────────
export const WORLD = { map: C.buildMap() };
{
  const opaque = new Set();
  for (const [x, y, z, t] of WORLD.map.blocks) if (!TRANSPARENT.has(t)) opaque.add(x + ',' + y + ',' + z);
  const byType = new Map();
  for (const b of WORLD.map.blocks) {
    const [x, y, z, t] = b;
    const hidden = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([dx, dy, dz]) => opaque.has((x + dx) + ',' + (y + dy) + ',' + (z + dz)));
    if (hidden) continue;
    if (!byType.has(t)) byType.set(t, []);
    byType.get(t).push(b);
  }
  const geo = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4();
  for (const [t, list] of byType) {
    const mesh = new THREE.InstancedMesh(geo, blockMaterial(t), list.length);
    list.forEach(([x, y, z], i) => { m4.makeTranslation(x + 0.5, y + 0.5, z + 0.5); mesh.setMatrixAt(i, m4); });
    mesh.castShadow = t !== 'rune' && t !== 'glass'; mesh.receiveShadow = true;
    if (t === 'glass') mesh.renderOrder = 2;
    scene.add(mesh);
  }
  const lamp = new THREE.PointLight(0xffb060, 18, 14, 1.6); lamp.position.set(0, C.SPAWN_Y + 3, 0); scene.add(lamp);
  const rune = new THREE.PointLight(0x55aaff, 25, 18, 1.5); rune.position.set(0, 3, 0); scene.add(rune);
}
function textSprite(lines, w = 512, h = 128, bg = 'rgba(20,24,40,.82)') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  spr.userData.draw = (ls) => {
    g.clearRect(0, 0, w, h);
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 14); g.fill(); }
    ls.forEach(l => { g.font = `900 ${l.size || 40}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(l.text, w / 2, l.y); g.fillStyle = l.color || '#fff'; g.fillText(l.text, w / 2, l.y); });
    tex.needsUpdate = true;
  };
  spr.userData.draw(lines);
  return spr;
}
{
  const s = textSprite([{ text: '08 PIT', y: 46, size: 58, color: '#ffc63a' }, { text: '跳進中間的洞開打 ↓', y: 98, size: 30 }], 512, 140);
  s.scale.set(7, 1.9, 1); s.position.set(0, C.SPAWN_Y + 9, 0); scene.add(s);
  const sh = textSprite([{ text: '商店 [B]', y: 64, size: 46, color: '#7dffb0' }], 320, 128); sh.scale.set(3.2, 1.28, 1); sh.position.set(-7, C.SPAWN_Y + 2.4, -7); scene.add(sh);
  const lo = textSprite([{ text: '套裝 [L]', y: 64, size: 46, color: '#c99bff' }], 320, 128); lo.scale.set(3.2, 1.28, 1); lo.position.set(7, C.SPAWN_Y + 2.4, -7); scene.add(lo);
  const inv = textSprite([{ text: '背包 [E]', y: 64, size: 46, color: '#ffe08a' }], 320, 128); inv.scale.set(3.2, 1.28, 1); inv.position.set(0, C.SPAWN_Y + 2.4, 9.5); scene.add(inv);
}

// ───────────────────────── 模型 ─────────────────────────
const TIER_COLOR = [0x8a8f99, 0x5bc0eb, 0xf6c445, 0xff4d5e];
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function swordModel(tier = 1) {
  const g = new THREE.Group(), col = TIER_COLOR[tier] || 0xcfe8ff;
  g.add(box(0.05, 0.22, 0.05, lam(0x5a3a22), 0, 0, 0));
  g.add(box(0.07, 0.07, 0.07, lam(0xc9a227), 0, -0.13, 0));
  g.add(box(0.28, 0.05, 0.08, lam(0xc9a227), 0, 0.13, 0));
  g.add(box(0.085, 0.78, 0.03, lam(col, { emissive: col, emissiveIntensity: 0.25 }), 0, 0.55, 0));
  g.add(box(0.03, 0.72, 0.035, lam(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), 0.035, 0.55, 0));
  g.add(box(0.05, 0.06, 0.03, lam(col), 0, 0.97, 0));
  return g;
}
function bowModel(tier = 1) {
  const g = new THREE.Group(), wood = lam(0x7b5232), accent = lam(TIER_COLOR[tier]);
  for (let i = -3; i <= 3; i++) { const a = i * 0.28, s = box(0.06, 0.16, 0.06, Math.abs(i) === 3 ? accent : wood, Math.cos(a) * 0.42 - 0.42, Math.sin(a) * 0.42, 0); s.rotation.z = a; g.add(s); }
  const tx = -0.42 + Math.cos(0.84) * 0.42, pos = new Float32Array([tx, Math.sin(0.84) * 0.42, 0, tx, 0, 0, tx, -Math.sin(0.84) * 0.42, 0]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xeeeeee })));
  const arrow = box(0.6, 0.03, 0.03, lam(0xdddddd), 0, 0, 0); arrow.visible = false; g.add(arrow);
  g.rotation.y = Math.PI / 2;
  const wrap = new THREE.Group(); wrap.add(g);
  wrap.userData.pull = p => { pos[3] = tx - p * 0.35; sg.attributes.position.needsUpdate = true; arrow.visible = p > 0.02; arrow.position.x = pos[3] + 0.3; };
  return wrap;
}
function appleModel(aid) {
  const g = new THREE.Group();
  if (aid) { g.add(box(0.22, 0.26, 0.22, lam(0xffffff))); g.add(box(0.06, 0.16, 0.23, lam(0xe0303a))); g.add(box(0.16, 0.06, 0.23, lam(0xe0303a))); }
  else { g.add(box(0.2, 0.2, 0.2, lam(0xffc828, { emissive: 0x553300 }))); g.add(box(0.03, 0.08, 0.03, lam(0x5a3a22), 0, 0.13, 0)); g.add(box(0.08, 0.03, 0.05, lam(0x3faf3a), 0.05, 0.16, 0)); }
  return g;
}
function arrowItemModel() {
  const g = new THREE.Group();
  g.add(box(0.03, 0.55, 0.03, lam(0x8a6a42)));
  g.add(box(0.07, 0.1, 0.07, lam(0x9aa0a8), 0, 0.3, 0));
  g.add(box(0.1, 0.1, 0.02, lam(0xf0f0f0), 0, -0.24, 0));
  return g;
}
function obsidianModel() { const g = new THREE.Group(); g.add(box(0.22, 0.22, 0.22, blockMaterial('obsidian'))); return g; }
function pickaxeModel() {
  const g = new THREE.Group(), gold = lam(0xffd84a, { emissive: 0x553300 });
  g.add(box(0.04, 0.6, 0.04, lam(0x6b4a2e)));
  g.add(box(0.42, 0.06, 0.06, gold, 0, 0.27, 0)); g.add(box(0.06, 0.1, 0.06, gold, -0.2, 0.22, 0)); g.add(box(0.06, 0.1, 0.06, gold, 0.2, 0.22, 0));
  return g;
}
function potionModel(color) {
  const g = new THREE.Group();
  g.add(box(0.16, 0.16, 0.16, lam(color, { transparent: true, opacity: 0.85, emissive: color, emissiveIntensity: 0.3 })));
  g.add(box(0.07, 0.08, 0.07, lam(0xdfe8f0), 0, 0.12, 0)); g.add(box(0.06, 0.04, 0.06, lam(0xa07040), 0, 0.17, 0));
  return g;
}
function handModel() { const g = new THREE.Group(); g.add(box(0.2, 0.6, 0.2, lam(0xe8b98f))); return g; }
const SHIRTS = [0x3b6fd6, 0xd64545, 0x3fae5a, 0x9a54d6, 0xe08a2e, 0x2fb5b5, 0xe2e2e2, 0x333844, 0xd65aa0];
const SKINS = [0xf2c9a0, 0xd9a67a, 0xa8754e, 0xffe0c2, 0x7a4f32];
const HAIRS = [0x2b1b10, 0x6b4423, 0xe8c26a, 0x111111, 0xb5533c, 0xdedede, 0x6a7cff];
const hashStr = s => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

class Avatar {
  constructor(info) {
    this.info = info; this.buf = []; this.hurtT = 0; this.swingT = 0; this.hp = C.MAX_HP; this.alive = true;
    const h = hashStr(info.name), skin = SKINS[h % 5], hair = HAIRS[(h >> 3) % 7];
    const pants = new THREE.Color(C.PANTS[info.pants]?.color || C.PANTS.red.color).getHex();
    const g = this.g = new THREE.Group(), mats = [];
    const M = c => { const m = lam(c); mats.push(m); return m; };
    const face = new THREE.MeshLambertMaterial({ map: faceTexture(skin, hair, [0x3355aa, 0x2a7a3a, 0x553311][h % 3]) }); mats.push(face);
    const hairM = M(hair), skinM = M(skin), chainM = M(0x9aa0a8), pantsM = M(pants), bootM = M(0x8a9098), sleeveM = M(SHIRTS[(h >> 6) % 9]);
    this.chainM = chainM; this.bootM = bootM; this.gear = info.gear || [];
    const head = this.head = new THREE.Group(); head.position.y = 1.38;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), [skinM, skinM, hairM, skinM, skinM, face]));
    head.children[0].position.y = 0.23; head.children[0].castShadow = true;
    if (this.gear.includes('golden_helmet')) { const hm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.52), M(0xffd84a)); hm.position.y = 0.38; head.add(hm); }
    g.add(head);
    g.add(box(0.5, 0.7, 0.28, chainM, 0, 1.04, 0)); // 鎖鏈胸甲
    const limb = (x, y, mat, lower) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(box(0.22, 0.68, 0.22, mat, 0, -0.34, 0)); if (lower) p.add(box(0.235, 0.16, 0.235, lower, 0, -0.6, 0)); g.add(p); return p; };
    this.armR = limb(-0.36, 1.36, sleeveM, skinM); this.armL = limb(0.36, 1.36, sleeveM, skinM);
    this.legR = limb(-0.12, 0.7, pantsM, bootM); this.legL = limb(0.12, 0.7, pantsM, bootM);
    this.items = [swordModel(info.tier?.sword || 1), bowModel(info.tier?.bow || 1), appleModel(), appleModel(true), arrowItemModel(), obsidianModel(), pickaxeModel(), potionModel(0x7dff5a)];
    this.items.forEach((it, i) => { it.scale.setScalar(0.8); it.position.set(0, -0.62, -0.12); it.rotation.x = -Math.PI / 2 + (i === 0 ? 0.3 : 0); it.visible = false; this.armR.add(it); });
    this.items[1].rotation.set(0, 0, 0); this.items[1].position.set(0, -0.62, -0.1);
    this.mats = mats;
    this.tag = textSprite([], 512, 160, null); this.tag.scale.set(2.4, 0.75, 1); this.tag.position.y = 2.25; g.add(this.tag);
    this.drawTag();
    scene.add(g);
  }
  drawTag() {
    const i = this.info, lv = i.lv || 1, pre = i.pr ? C.ROMAN[i.pr] + '·' : '';
    const hpTxt = '❤'.repeat(Math.max(0, Math.ceil(this.hp / 2))) || '☠';
    const lines = [{ text: `[${pre}${lv}] ${i.name}`, y: 92, size: 40, color: C.levelColor(lv) }, { text: hpTxt, y: 136, size: 26, color: '#ff4a5a' }];
    if (i.bounty > 0) lines.unshift({ text: `${i.bounty}g`, y: 40, size: 36, color: '#ffc63a' });
    this.tag.userData.draw(lines); this.tagKey = this.key();
  }
  key() { return `${this.info.lv || 1}|${this.info.name}|${this.info.bounty}|${Math.ceil(this.hp / 2)}`; }
  push(s) { this.buf.push(s); if (this.buf.length > 30) this.buf.shift(); }
  update(rt, dt, now) {
    const b = this.buf; if (!b.length) return;
    let a = b[0], c = b[b.length - 1];
    for (let i = 0; i < b.length - 1; i++) if (b[i].tm <= rt && b[i + 1].tm >= rt) { a = b[i]; c = b[i + 1]; break; }
    const k = c.tm > a.tm ? Math.min(1, Math.max(0, (rt - a.tm) / (c.tm - a.tm))) : 1;
    let dy = c.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const speed = Math.hypot(c.x - a.x, c.z - a.z) / Math.max(0.05, c.tm - a.tm);
    this.apply({ x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, z: a.z + (c.z - a.z) * k, yaw: a.yaw + dy * k, pitch: a.pitch + (c.pitch - a.pitch) * k, w: c.w, anim: c.anim, hp: c.hp, alive: c.alive }, speed, dt, now);
  }
  apply(st, speed, dt, now) {
    this.pos = { x: st.x, y: st.y, z: st.z }; this.yaw = st.yaw;
    this.g.position.set(st.x, st.y, st.z); this.g.rotation.y = st.yaw;
    this.head.rotation.x = st.pitch;
    this.hp = st.hp; this.alive = !!st.alive;
    this.items.forEach((it, i) => it.visible = i === st.w);
    const sneak = st.anim === 1;
    this.g.children[1].rotation.x = sneak ? 0.4 : 0; this.head.position.y = sneak ? 1.28 : 1.38;
    this.phase = (this.phase || 0) + dt * Math.min(speed, 8) * 1.6;
    const sw = Math.sin(this.phase) * Math.min(1, speed / 4) * 0.9;
    this.legR.rotation.x = sw; this.legL.rotation.x = -sw;
    this.armL.rotation.set(-sw * 0.8, 0, 0);
    const swing = Math.max(0, 1 - (now - this.swingT) / 0.25);
    if (st.w === 1 && st.anim === 2) { this.armR.rotation.set(-Math.PI / 2 + st.pitch, -0.1, 0); this.armL.rotation.set(-Math.PI / 2 + st.pitch, 0.5, 0); this.items[1].userData.pull(0.8); }
    else if (st.anim === 3) this.armR.rotation.set(-0.9, 0.5, 0); // 格擋
    else if (st.anim === 4) this.armR.rotation.set(-1.3 + Math.sin(now * 20) * 0.1, 0.5, 0); // 吃東西
    else { this.armR.rotation.set(sw * 0.8 - Math.sin(swing * Math.PI) * 1.6, 0, 0); this.items[1].userData.pull(0); }
    const hurt = Math.max(0, 1 - (now - this.hurtT) / 0.35);
    for (const m of this.mats) m.emissive?.setRGB(hurt * 0.8, 0, 0);
    if (this.tagKey !== this.key()) this.drawTag();
  }
  setArmor(chest, boots) { // 特殊護甲蓋過商店買的
    this.chainM.color.set(chest || this.gear.includes('archangel') ? 0x6fe8e0 : 0x9aa0a8);
    this.bootM.color.set(this.gear.includes('armageddon') ? 0xc62828 : boots ? 0x6fe8e0 : 0x8a9098);
  }
  dispose() { scene.remove(this.g); this.g.traverse(o => o.geometry?.dispose()); }
}

// ───────────────────────── 粒子 / 投射物 / 金錠 ─────────────────────────
const P_MAX = 600;
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }), P_MAX);
pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pMesh.frustumCulled = false; scene.add(pMesh);
const parts = [];
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
function burst(x, y, z, color, n = 12, speed = 4, life = 0.6, grav = 12) {
  for (let i = 0; i < n && parts.length < P_MAX; i++) parts.push({ x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed, vz: (Math.random() - 0.5) * speed, life, max: life, color, grav, s: 0.6 + Math.random() * 0.8 });
}
function updateParticles(dt) {
  let j = 0;
  for (let i = 0; i < parts.length; i++) { const p = parts[i]; p.life -= dt; if (p.life <= 0) continue; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; parts[j++] = p; }
  parts.length = j;
  for (let i = 0; i < P_MAX; i++) {
    const p = parts[i];
    if (!p) { tmpM.makeScale(0, 0, 0); pMesh.setMatrixAt(i, tmpM); continue; }
    const s = p.s * (p.life / p.max);
    tmpM.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pMesh.setMatrixAt(i, tmpM); pMesh.setColorAt(i, tmpC.set(p.color));
  }
  pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
}
const arrowGeo = new THREE.BoxGeometry(0.05, 0.05, 0.7), arrowMat = lam(0xe8e2d0), arrows = [];
function spawnArrow(pos, vel, opts = {}) {
  const m = new THREE.Mesh(arrowGeo, arrowMat); m.castShadow = true; scene.add(m);
  m.add(box(0.07, 0.07, 0.12, lam(opts.blink ? 0xb060ff : 0x777777), 0, 0, -0.38));
  arrows.push({ m, p: new THREE.Vector3(...pos), v: new THREE.Vector3(...vel), life: 8, stuck: false, ...opts });
}
const coinGeo = new THREE.BoxGeometry(0.42, 0.16, 0.22), coinMat = lam(0xffcf3a, { emissive: 0x7a5200 });
const coins = new Map();

// ───────────────────────── 網路 ─────────────────────────
class LocalNet {
  constructor(opts) {
    this.q = []; this.mode = 'ai';
    this.arena = new C.Arena({ send: (pid, m) => { if (pid === this.me) this.q.push(m); }, broadcast: m => this.q.push(m) }, { map: WORLD.map });
    this.me = this.arena.nextId;
    this.arena.join({ name: opts.name, loadout: opts.loadout, gold: opts.gold ?? opts.profile.gold, xp: opts.profile.xp, prestige: opts.profile.prestige });
    const p = this.arena.players.get(this.me); this.saved = { gold: p.gold, xp: p.xp, kills: 0 };
    for (let i = 0; i < opts.bots; i++) this.arena.addBot();
    this.iv = setInterval(() => { this.arena.tick(0.05); this.q.push(this.arena.snapshot()); }, 50);
    this.rep = setInterval(() => this.report(), 30000);
    this.ready = Promise.resolve();
  }
  send(m) {
    const g = m.t === 'chat' && /^\/gold\s+(\d+)$/.exec(m.text.trim()); // AI 模式：/gold 數字 設定自己的金幣
    if (g) { const p = this.arena.players.get(this.me), v = Math.min(1e9, +g[1]); this.saved.gold += v - p.gold; p.gold = v; this.arena.sendSelf(p); this.q.push({ t: 'msg', text: `金幣設為 ${v.toLocaleString()}g（不會存到排行榜）` }); return; }
    this.arena.handle(this.me, m);
  }
  drain() { const q = this.q; this.q = []; return q; }
  report(keepalive = false) {
    const p = this.arena.players.get(this.me); if (!p) return;
    const body = { id: localStorage.getItem('pit_id'), kills: p.kills - this.saved.kills, gold: p.gold - this.saved.gold, xp: p.xp - this.saved.xp };
    if (!body.kills && !body.gold && !body.xp) return;
    Object.assign(this.saved, { gold: p.gold, xp: p.xp, kills: p.kills });
    fetch(API + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive }).catch(() => {});
  }
  close() { this.report(true); clearInterval(this.iv); clearInterval(this.rep); }
}
class OnlineNet {
  constructor(opts) {
    this.q = []; this.mode = 'online';
    this.ws = new WebSocket(API.replace(/^http/, 'ws') + '/room');
    this.ready = new Promise((ok, bad) => {
      this.ws.onopen = () => { this.ws.send(JSON.stringify({ t: 'hello', id: localStorage.getItem('pit_id'), name: opts.name, loadout: opts.loadout })); ok(); };
      this.ws.onerror = () => bad(new Error('連不上伺服器'));
    });
    this.ws.onmessage = e => { try { this.q.push(JSON.parse(e.data)); } catch {} };
    this.ws.onclose = e => this.q.push({ t: 'disconnect', reason: e.reason || '與伺服器斷線' });
  }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  drain() { const q = this.q; this.q = []; return q; }
  close() { this.ws.onclose = null; this.ws.close(); }
}

// ───────────────────────── 遊戲狀態 ─────────────────────────
let G = null;
const keys = new Set();
function loadInv(loadout) {
  let v = null; try { v = JSON.parse(localStorage.getItem('pit_inv')); } catch {}
  return reconcileInv(v, loadout);
}
const saveInv = () => localStorage.setItem('pit_inv', JSON.stringify(G.inv));
function countOf(id) {
  if (!id) return 0;
  const k = baseOf(id);
  if (k === 'sword' || k === 'bow') return 1;
  return { apple: G.self.apples, first_aid: G.self.firstAid, arrow: G.self.arrows, obsidian: G.self.obsidian, pickaxe: G.self.pickaxe, jump_pot: G.self.jumpPot }[k] || 0;
}
const heldId = () => { const k = G.inv[G.slot]; return countOf(k) > 0 ? k : null; }; // 'sword:1' 之類
const held = () => { const k = heldId(); return k ? baseOf(k) : null; }; // 種類：'sword'、'bow'…
const heldWi = () => { const k = heldId(); return k ? wiOf(k) : 0; };
const heldIdx = () => { const k = held(); return k ? KINDS.indexOf(k) : 99; };
const curLo = () => C.weaponView(G.loadout, held(), heldWi()); // 手上這把武器的附魔
const CONSUME = ['apple', 'jump_pot']; // 按住右鍵 1.6 秒吃／喝

export async function startGame(opts) {
  Sfx.init();
  if (G) stopGame();
  const net = opts.mode === 'online' ? new OnlineNet(opts) : new LocalNet(opts);
  G = { net, opts, loadout: C.validateLoadout(opts.loadout), me: null, avatars: new Map(), infos: new Map(), self: { gold: 0, xp: 0, apples: 0, arrows: 32, firstAid: 0, maxHp: 20 },
    pos: { x: 0, y: C.SPAWN_Y, z: 6, vx: 0, vy: 0, vz: 0, onGround: false }, yaw: 0, pitch: -0.1, slot: 0, inv: loadInv(C.validateLoadout(opts.loadout)), cursor: null, invOpen: false, jumpEnd: 0, placed: new Map(),
    drawStart: 0, drawing: false, eatStart: 0, blocking: false, rmb: false, sprinting: false, lastWTap: 0, view: 0, hideHud: false,
    swingT: -9, lastSend: 0, tp: true, serverT: 0, snapAt: 0, speedEnd: 0, strengthEnd: 0, blinkReadyAt: 0,
    event: null, eventEnd: 0, lastLevel: null, picked: new Set(), hurtT: -9, bob: 0, selfAv: null, fovNow: settings.fov, skipMouse: 0, hotKey: '' };
  $('hud').hidden = false; $('lobby').hidden = true; $('hud').classList.remove('nohud');
  rebuildViewmodels(); setSlot(0);
  try { await net.ready; } catch (e) { stopGame(); opts.onExit?.(e.message); return; }
  lockPointer();
  feed(`<b style="color:#7dffb0">已進入 ${opts.mode === 'online' ? '連機房間' : 'AI 練習場'}</b>，走到浮島中央的洞跳下去開打！按 <b>E</b> 開背包。`);
}
export function stopGame() {
  if (!G) return;
  if (G.invOpen) closeInv();
  G.net.close();
  for (const a of G.avatars.values()) a.dispose();
  G.selfAv?.dispose();
  for (const a of arrows) scene.remove(a.m); arrows.length = 0;
  for (const c of coins.values()) scene.remove(c); coins.clear();
  for (const key of [...G.placed.keys()]) { const [x, y, z] = key.split(',').map(Number); setBlock(x, y, z, false); }
  const exit = G.opts.onExit; G = null;
  for (const id of ['hud', 'pause', 'shop', 'inv']) $(id).hidden = true;
  document.exitPointerLock?.();
  navigator.keyboard?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  exit?.();
}

// ───────────────────────── HUD ─────────────────────────
const enchOf = id => { const k = baseOf(id); return k === 'sword' || k === 'bow' ? C.weaponView(G.loadout, k, wiOf(id))[k] : null; };
const variantOf = id => { const e = enchOf(id); return e ? TIER_HEX[C.tierOf(e)] : ''; };
const enchanted = id => !!enchOf(id)?.length;
function slotHTML(kind, i, extra = '') {
  const n = countOf(kind);
  if (!kind || n <= 0) return `<div class="mcslot${extra}" data-i="${i}"></div>`;
  return `<div class="mcslot${extra}${enchanted(kind) ? ' glint' : ''}" data-i="${i}"><img src="${iconURL(baseOf(kind), variantOf(kind))}">${n > 1 ? `<b>${n}</b>` : ''}</div>`;
}
function renderHotbar() {
  const key = G.inv.slice(0, 9).map(k => k + ':' + countOf(k)).join() + '|' + G.slot + '|' + JSON.stringify(G.loadout);
  if (key === G.hotKey) return; G.hotKey = key;
  $('hotbar').innerHTML = G.inv.slice(0, 9).map((k, i) => slotHTML(k, i, i === G.slot ? ' on' : '')).join('');
}
function setSlot(i) {
  if (!G) return;
  G.slot = ((i % 9) + 9) % 9; G.drawing = false; G.eatStart = 0;
  renderHotbar();
  const k = heldId(), n = $('itemname');
  if (k) { const info = itemInfo(k, G.loadout, G.self); n.textContent = info.name; n.style.color = info.color; } else n.textContent = '';
  n.classList.remove('fade'); void n.offsetWidth; n.classList.add('fade');
}
function feed(html, cls = '') {
  const d = document.createElement('div'); d.className = 'line ' + cls; d.innerHTML = html;
  const f = $('feed'); f.appendChild(d); while (f.children.length > 9) f.firstChild.remove();
  setTimeout(() => d.classList.add('old'), 9000);
}
function big(text, sub = '', color = '#ffc63a') {
  const b = $('bigmsg'); b.innerHTML = `<div style="color:${color}">${text}</div>${sub ? `<small>${sub}</small>` : ''}`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = pid => { const i = G.infos.get(pid); if (!i) return '???'; return `<span style="color:${C.levelColor(i.lv || 1)}">[${i.pr ? C.ROMAN[i.pr] + '·' : ''}${i.lv || 1}]</span> ${esc(i.name)}`; };
const dmgList = [];
function dmgNumber(pos, dmg, crit, mine) {
  const el = document.createElement('div'); el.className = 'dmg' + (crit ? ' crit' : '') + (mine ? ' mine' : '');
  el.textContent = (dmg / 2).toFixed(1) + '❤';
  $('dmgnums').appendChild(el);
  dmgList.push({ el, p: new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.6, pos.y + 2, pos.z + (Math.random() - 0.5) * 0.6), t: 0 });
}
const armorPoints = () => Math.min(20, Math.round((C.BASE_ARMOR + (G.self.extraArmor || 0) + C.ench(G.loadout, 'armor', 'guard')) * 25));
function updateHud(now) {
  const s = G.self, hp = G.myHp ?? 20, maxHp = s.maxHp || 20;
  let h = '';
  for (let i = 0; i < Math.ceil(maxHp / 2); i++) { const v = hp - i * 2; h += `<i class="${v >= 2 ? 'full' : v >= 1 ? 'half' : 'empty'}${hp <= 6 ? ' low' : ''}"></i>`; }
  for (let i = 0; i < Math.ceil((s.absorb || 0) / 2); i++) h += '<i class="gold"></i>';
  if ($('hearts').dataset.k !== h) { $('hearts').innerHTML = h; $('hearts').dataset.k = h; }
  const ap = armorPoints(); let a = '';
  for (let i = 0; i < 10; i++) a += `<i class="${ap >= i * 2 + 2 ? 'full' : ap >= i * 2 + 1 ? 'half' : 'empty'}"></i>`;
  if ($('armorbar').dataset.k !== a) { $('armorbar').innerHTML = a; $('armorbar').dataset.k = a; }
  const L = C.levelFromXp(s.xp || 0, s.prestige || 0);
  $('xpfill').style.width = (L.lv >= 120 ? 100 : L.rest / L.need * 100).toFixed(1) + '%';
  $('xplv').textContent = L.lv; $('xplv').style.color = C.levelColor(L.lv);
  if (G.lastLevel != null && L.lv > G.lastLevel) { big(`升級！ ${L.lv}`, '', C.levelColor(L.lv)); Sfx.levelUp(); }
  G.lastLevel = L.lv;
  renderHotbar();
  // 效果
  const eff = [];
  if (G.sprinting) eff.push('<span style="color:#9fe">» 疾跑</span>');
  if (G.jumpEnd > now) eff.push(`<span style="color:#7dff5a">⇑ 跳躍 IV ${((G.jumpEnd - now) / 1000).toFixed(0)}s</span>`);
  if (G.speedEnd > now) eff.push(`<span style="color:#7fd7ff">⚡ 速度 ${((G.speedEnd - now) / 1000).toFixed(0)}s</span>`);
  if (G.strengthEnd > now) eff.push(`<span style="color:#ff7a7a">⚔ 力量 ${((G.strengthEnd - now) / 1000).toFixed(0)}s</span>`);
  if (s.dsword) eff.push('<span style="color:#6fe8e0">◆ 鑽石劍</span>');
  if (C.blinkCooldown(curLo())) eff.push(G.blinkReadyAt > now ? `<span style="color:#b98cff">瞬影 ${((G.blinkReadyAt - now) / 1000).toFixed(0)}s</span>` : '<span style="color:#d6b8ff">瞬影 就緒（Shift＋射箭）</span>');
  if (G.eatStart) eff.push(`<span style="color:#ffc63a">吃 ${Math.min(100, (now - G.eatStart) / 16).toFixed(0)}%</span>`);
  const effH = eff.join(''); if ($('effects').innerHTML !== effH) $('effects').innerHTML = effH;
  // 計分板
  if (now - (G.sbAt || 0) > 200) {
    G.sbAt = now;
    const ev = G.event && G.eventEnd > now ? `<div class="ev">${C.EVENTS[G.event].name} ${fmtTime((G.eventEnd - now) / 1000)}</div>` : '';
    const inSpawn = C.inSpawn(G.pos), fighting = now - G.hurtT < 6000 || now - G.swingT < 6000;
    let humans = 0, bots = 0; for (const i of G.infos.values()) i.bot ? bots++ : humans++;
    const d = new Date();
    $('scoreboard').innerHTML = `<h3>08 PIT</h3><div class="date">${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} · ${G.net.mode === 'online' ? '連機' : 'AI 練習'}</div>
      ${s.prestige ? `<div>轉生：<b style="color:#ffc63a">${C.ROMAN[s.prestige]}</b></div>` : ''}
      <div>等級：<b style="color:${C.levelColor(L.lv)}">[${L.lv}]</b></div>
      <div>升級還差：<b style="color:#7fd7ff">${L.lv >= 120 ? '已滿級' : L.need - L.rest + ' XP'}</b></div><hr>
      <div>金幣：<b style="color:#ffc63a">${(s.gold || 0).toLocaleString()}g</b></div><hr>
      <div>連殺：<b style="color:#7dffb0">${s.streak || 0}</b></div>
      <div>懸賞：<b style="color:#ffc63a">${s.bounty || 0}g</b></div><hr>
      <div>狀態：<b style="color:${inSpawn ? '#7dffb0' : fighting ? '#ff6b6b' : '#ccc'}">${inSpawn ? '重生點' : fighting ? '戰鬥中' : '閒置'}</b></div>
      <div>玩家：<b>${humans}</b> 真人 · <b>${bots}</b> AI</div>${ev}
      <div class="site">08home.com/pit</div>`;
    if (!$('tablist').hidden) renderTab();
  }
  for (let i = dmgList.length - 1; i >= 0; i--) {
    const d = dmgList[i]; d.t += 1 / 60; d.p.y += 0.02;
    const v = d.p.clone().project(camera);
    if (d.t > 0.9 || v.z > 1) { d.el.remove(); dmgList.splice(i, 1); continue; }
    d.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
    d.el.style.opacity = 1 - d.t;
  }
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function renderTab() {
  const rows = [...G.infos.values()].sort((a, b) => (b.pr - a.pr) || (b.lv - a.lv));
  $('tablist').innerHTML = `<h3>08 PIT · ${rows.length} 位玩家</h3>` + rows.map(i => `<div class="row${i.pid === G.me ? ' me' : ''}"><span>${nameOf(i.pid)}${i.bot ? ' <em>AI</em>' : ''}</span><span>${i.kills || 0} 殺 · ${i.streak || 0} 連殺${i.bounty ? ` · <b style="color:#ffc63a">${i.bounty}g</b>` : ''}</span></div>`).join('');
}

// ───────────────────────── 背包（E） ─────────────────────────
function openInv() {
  if (!G || G.invOpen) return;
  G.invOpen = true; G.drawing = false; G.eatStart = 0; G.rmb = false; keys.clear();
  document.exitPointerLock?.(); $('inv').hidden = false; renderInv();
}
function closeInv() {
  if (!G?.invOpen) return;
  if (G.cursor) { const i = G.inv.indexOf(null); G.inv[i] = G.cursor; G.cursor = null; }
  G.invOpen = false; $('inv').hidden = true; $('tooltip').hidden = true; $('cursoritem').hidden = true;
  saveInv(); G.hotKey = ''; setSlot(G.slot); lockPointer();
}
function renderInv() {
  const ar = armorSlots(G.self, G.loadout);
  $('invarmor').innerHTML = ar.map((a, i) => a ? `<div class="mcslot armor" data-a="${i}"><img src="${iconURL(a.kind, a.variant)}"></div>` : '<div class="mcslot empty"></div>').join('');
  $('invstore').innerHTML = G.inv.slice(9).map((k, i) => slotHTML(k, i + 9)).join('');
  $('invhot').innerHTML = G.inv.slice(0, 9).map((k, i) => slotHTML(k, i)).join('');
  const L = C.levelFromXp(G.self.xp || 0, G.self.prestige || 0);
  $('invstats').innerHTML = `<b style="color:${C.levelColor(L.lv)}">[${G.self.prestige ? C.ROMAN[G.self.prestige] + '·' : ''}${L.lv}] ${esc(G.opts.name)}</b>
    <div>❤ 最大生命 ${(G.self.maxHp || 20) / 2} 心</div><div>🛡 護甲 ${armorPoints()} 點（-${armorPoints() * 4}%）</div>
    <div>⚔ 劍 ${G.self.dsword ? 8 : 7} 傷害</div><div>➶ 箭 ${G.self.arrows ?? 0} 支</div><div style="color:#c90">⛃ ${(G.self.gold || 0).toLocaleString()}g</div>`;
  const cur = $('cursoritem');
  if (G.cursor) { cur.hidden = false; cur.innerHTML = `<img src="${iconURL(baseOf(G.cursor), variantOf(G.cursor))}">`; } else cur.hidden = true;
}
function invClick(i, shift) {
  if (shift && !G.cursor) { // Shift 點擊：物品欄 ↔ 背包
    const k = G.inv[i]; if (!k) return;
    const range = i < 9 ? [9, 36] : [0, 9];
    for (let j = range[0]; j < range[1]; j++) if (!G.inv[j]) { G.inv[j] = k; G.inv[i] = null; break; }
  } else { const k = G.inv[i]; G.inv[i] = G.cursor; G.cursor = k; }
  Sfx.click(); renderInv();
}
$('inv').addEventListener('mousedown', e => {
  const s = e.target.closest('.mcslot[data-i]'); if (!s || !G) return;
  e.preventDefault(); invClick(+s.dataset.i, e.shiftKey);
});
$('inv').addEventListener('mousemove', e => {
  if (!G) return;
  $('cursoritem').style.transform = `translate(${e.clientX - 18}px, ${e.clientY - 18}px)`;
  const s = e.target.closest('.mcslot'); const tt = $('tooltip');
  G.hover = s?.dataset.i != null ? +s.dataset.i : null;
  let info = null;
  if (s?.dataset.a != null) info = armorSlots(G.self, G.loadout)[+s.dataset.a];
  else if (s?.dataset.i != null && G.inv[+s.dataset.i] && !G.cursor) info = itemInfo(G.inv[+s.dataset.i], G.loadout, G.self);
  if (!info) { tt.hidden = true; return; }
  tt.hidden = false; tt.innerHTML = tooltipHTML(info);
  tt.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - tt.offsetWidth - 8)}px, ${Math.max(8, e.clientY - 30)}px)`;
});
$('invclose').onclick = () => closeInv();

// ───────────────────────── 第一人稱手持物 ─────────────────────────
const vmRoot = new THREE.Group(); vmCam.add(vmRoot); vmScene.add(vmCam);
let vm = {};
function rebuildViewmodels() { for (const m of Object.values(vm)) vmRoot.remove(m); vm = {}; }
function vmFor(id) { // 依物品建立（並快取）第一人稱模型
  if (vm[id]) return vm[id];
  const k = baseOf(id), t = enchOf(id) ? C.tierOf(enchOf(id)) || 1 : 1;
  const m = { sword: () => swordModel(t), bow: () => bowModel(t), apple: appleModel, first_aid: () => appleModel(true), arrow: arrowItemModel, obsidian: obsidianModel, pickaxe: pickaxeModel, jump_pot: () => potionModel(0x7dff5a), hand: handModel }[k]();
  m.scale.setScalar({ sword: 0.46, arrow: 0.7, apple: 0.55, first_aid: 0.55, obsidian: 0.9, pickaxe: 0.7, jump_pot: 0.7 }[k] || 1);
  vmRoot.add(m); return (vm[id] = m);
}
function updateViewmodel(now, dt, moving) {
  const id = heldId() || 'hand', k = baseOf(id);
  vmFor(id); for (const [name, mm] of Object.entries(vm)) mm.visible = name === id;
  if (moving && G.pos.onGround && settings.viewBob) G.bob += dt * (G.sprinting ? 11 : 8); else G.bob *= 0.9;
  const bx = Math.sin(G.bob) * 0.025, by = Math.abs(Math.cos(G.bob)) * 0.025;
  const sw = Math.max(0, 1 - (now - G.swingT) / 220), sp = Math.sin(sw * Math.PI);
  const m = vm[id];
  if (k === 'sword' || k === 'pickaxe') {
    if (G.blocking) { m.position.set(0.22 + bx, -0.32 - by, -0.62); m.rotation.set(-0.1, 0.9, 0.9); }
    else { m.position.set(0.5 + bx - sp * 0.25, -0.52 - by + sp * 0.12, -0.78 - sp * 0.2); m.rotation.set(-0.5 - sp * 1.3, -0.35 + sp * 0.6, -0.25 - sp * 0.4); }
  } else if (k === 'bow') {
    const pull = G.drawing ? Math.min(1, (now - G.drawStart) / 1000 / C.drawTime(curLo())) : 0;
    m.position.set(0.32 + bx - pull * 0.28, -0.32 - by + pull * 0.12, -0.75 + pull * 0.1);
    m.rotation.set(0, -0.15 + pull * 0.15, -0.25 + pull * 0.25);
    m.userData.pull(C.lvl(curLo(), 'bow', 'overcharge') && G.drawing ? 1 : pull);
  } else if (k === 'hand') { m.position.set(0.42 + bx - sp * 0.15, -0.55 - by + sp * 0.1, -0.6 - sp * 0.2); m.rotation.set(-1.0 - sp * 0.6, 0.2, 0.15); }
  else {
    const eat = G.eatStart ? Math.min(1, (now - G.eatStart) / 400) : 0, jig = G.eatStart ? Math.abs(Math.sin(now / 70)) * 0.03 : 0;
    m.position.set(0.38 + bx - eat * 0.3, -0.38 - by - sp * 0.1 + eat * 0.12 - jig, -0.65 + eat * 0.15); m.rotation.set(0.3 + sp + eat * 0.4, 0.6, 0.1);
  }
}

// ───────────────────────── 輸入 ─────────────────────────
const locked = () => document.pointerLockElement === canvas || window.__pitTest;
const hotkeyIndex = code => settings.hotkeys.indexOf(code);
const LOCK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyT', 'KeyN', 'KeyR', 'KeyQ', 'KeyF', 'KeyB', 'KeyL', 'KeyP', 'KeyH', 'KeyJ', 'KeyD', 'Tab', 'Space', 'F5', ...'123456789'.split('').map(n => 'Digit' + n)];
function enterFullscreen() {
  if (!settings.fullscreen || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.([...new Set([...LOCK_KEYS, ...settings.hotkeys.filter(k => !k.startsWith('Mouse'))])])).catch(() => {});
}
function lockPointer() {
  enterFullscreen();
  // unadjustedMovement：拿 Windows 的原始滑鼠輸入，避免指標加速讓視角突然亂甩
  const plain = () => { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch {} };
  try { const p = canvas.requestPointerLock?.({ unadjustedMovement: true }); if (p?.catch) p.catch(plain); } catch { plain(); }
}
window.__pit = () => G; // 除錯用
addEventListener('keydown', e => {
  if (!G) return;
  if ($('chatinput') === document.activeElement) {
    if (e.key === 'Enter') { const t = $('chatinput').value.trim(); if (t) G.net.send({ t: 'chat', text: t }); closeChat(); }
    else if (e.key === 'Escape') closeChat();
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey || e.code === 'Space' || e.code === 'Tab' || (/^F\d+$/.test(e.code) && e.code !== 'F11' && e.code !== 'F12')) e.preventDefault();
  if (G.invOpen) {
    if (e.code === 'KeyE' || e.code === 'Escape') closeInv();
    else if (hotkeyIndex(e.code) >= 0 && G.hover != null) { const j = hotkeyIndex(e.code), i = G.hover; [G.inv[i], G.inv[j]] = [G.inv[j], G.inv[i]]; renderInv(); }
    return;
  }
  if (!$('shop').hidden) { if (e.code === 'KeyB' || e.code === 'Escape') toggleShop(); return; }
  if (e.code === 'Tab') { e.preventDefault(); $('tablist').hidden = false; renderTab(); return; }
  if (e.code === 'F1') { e.preventDefault(); G.hideHud = !G.hideHud; $('hud').classList.toggle('nohud', G.hideHud); return; }
  if (e.code === 'F5' || e.code === 'KeyV') { e.preventDefault(); G.view = (G.view + 1) % 3; return; }
  if (e.code === 'KeyE') { e.preventDefault(); openInv(); return; }
  if (e.code === 'KeyB') { toggleShop(); return; }
  if (e.code === 'KeyL') { G.opts.openEditor?.(C.inSpawn(G.pos)); return; }
  if (!locked()) return;
  if (e.code === 'KeyW' && !e.repeat) { if (performance.now() - G.lastWTap < 260) G.sprinting = true; G.lastWTap = performance.now(); }
  if (e.code === 'ControlLeft' || e.code === 'ControlRight') { e.preventDefault(); G.sprinting = true; }
  keys.add(e.code);
  if (hotkeyIndex(e.code) >= 0) setSlot(hotkeyIndex(e.code));
  if (e.code === 'KeyT' || e.code === 'Enter' || e.code === 'Slash') { e.preventDefault(); openChat(e.code === 'Slash' ? '/' : ''); }
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if (!G) return;
  if (e.code === 'Tab') $('tablist').hidden = true;
  if (e.code === 'KeyW') G.sprinting = false;
});
function openChat(pre) { document.exitPointerLock?.(); $('chatbox').classList.add('open'); $('hud').classList.add('chatting'); $('chatinput').value = pre; $('chatinput').focus(); G.chatOpen = true; }
function closeChat() { $('chatinput').value = ''; $('chatinput').blur(); $('chatbox').classList.remove('open'); $('hud').classList.remove('chatting'); G.chatOpen = false; lockPointer(); }
addEventListener('mousemove', e => {
  if (!G || !locked() || G.invOpen) return;
  if (G.skipMouse > 0) { G.skipMouse--; return; }
  // 擋掉瀏覽器偶爾送出的超大位移（Windows Chrome 的已知問題，會讓視角突然轉一大圈）
  if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
  const k = 0.0022 * settings.sens * (G.drawing ? 0.6 : 1);
  G.yaw -= e.movementX * k; G.pitch = Math.max(-1.55, Math.min(1.55, G.pitch - e.movementY * k));
});
addEventListener('wheel', e => { if (!G) return; if (e.ctrlKey || locked()) e.preventDefault(); if (locked() && !G.invOpen) setSlot(G.slot + Math.sign(e.deltaY)); }, { passive: false });
addEventListener('beforeunload', e => { if (G && !window.__pitTest) { e.preventDefault(); e.returnValue = ''; } }); // 誤按 Ctrl+W 時先問一下
canvas.addEventListener('mousedown', e => {
  if (!G) return;
  if (!locked()) { lockPointer(); return; }
  if (e.button === 0) attack();
  if (e.button === 2) {
    G.rmb = true;
    const k = held();
    if (k === 'bow') { if (G.self.arrows > 0) { G.drawing = true; G.drawStart = performance.now(); } else feed('<span style="color:#ff6b6b">沒有箭了！擊殺可以補箭</span>', 'sys'); }
    else if (k === 'first_aid') { if (G.self.aidCd > 0 && G.aidReadyAt > performance.now()) feed(`<span style="color:#ff6b6b">急救蛋冷卻中（${Math.ceil((G.aidReadyAt - performance.now()) / 1000)} 秒）</span>`, 'sys'); else G.net.send({ t: 'use', item: 'first_aid' }); }
    else if (k === 'obsidian') placeBlock();
  }
});
addEventListener('mouseup', e => { if (!G || e.button !== 2) return; G.rmb = false; if (G.drawing) fireBow(); G.eatStart = 0; });
addEventListener('contextmenu', e => { if (G) e.preventDefault(); });
// 滑鼠中鍵／側鍵：可設成物品欄快捷鍵；同時擋掉側鍵的「上一頁／下一頁」
addEventListener('mousedown', e => {
  if (!G || e.button === 0 || e.button === 2) return;
  e.preventDefault();
  const i = hotkeyIndex('Mouse' + (e.button + 1));
  if (i < 0) return;
  if (G.invOpen && G.hover != null) { const h = G.hover; [G.inv[h], G.inv[i]] = [G.inv[i], G.inv[h]]; renderInv(); }
  else if (locked()) setSlot(i);
});
for (const ev of ['mouseup', 'auxclick']) addEventListener(ev, e => { if (G && (e.button === 3 || e.button === 4 || e.button === 1)) e.preventDefault(); });
document.addEventListener('pointerlockchange', () => {
  if (!G) return;
  if (!locked() && !G.chatOpen && $('shop').hidden && !G.editorOpen && !G.invOpen) $('pause').hidden = false;
  if (locked()) { $('pause').hidden = true; G.skipMouse = 2; }
  keys.clear(); G.drawing = false; G.rmb = false; G.eatStart = 0;
});

function eye() { return new THREE.Vector3(G.pos.x, G.pos.y + (keys.has('ShiftLeft') ? 1.45 : 1.62), G.pos.z); }
function forward() { return new THREE.Vector3(-Math.sin(G.yaw) * Math.cos(G.pitch), Math.sin(G.pitch), -Math.cos(G.yaw) * Math.cos(G.pitch)); }
function rayBox(o, d, c, hx, hy, hz) {
  let tmin = 0, tmax = 1e9;
  for (const [oa, da, ca, h] of [[o.x, d.x, c.x, hx], [o.y, d.y, c.y, hy], [o.z, d.z, c.z, hz]]) {
    if (Math.abs(da) < 1e-9) { if (oa < ca - h || oa > ca + h) return null; continue; }
    let t1 = (ca - h - oa) / da, t2 = (ca + h - oa) / da; if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return null;
  }
  return tmin;
}
const solidAt = (x, y, z) => (WORLD.map.cells.get(x + ',' + z) || []).some(s => s.b <= y && s.t >= y + 1);
function rayBlock(maxD = 5) {
  const o = eye(), d = forward(); let prev = null;
  for (let t = 0; t <= maxD; t += 0.05) {
    const c = [Math.floor(o.x + d.x * t), Math.floor(o.y + d.y * t), Math.floor(o.z + d.z * t)];
    if (prev && c[0] === prev[0] && c[1] === prev[1] && c[2] === prev[2]) continue;
    if (solidAt(...c)) return { hit: c, prev, t };
    prev = c;
  }
  return null;
}
function placeBlock() {
  const r = rayBlock(); if (!r || !r.prev) return;
  G.net.send({ t: 'place', x: r.prev[0], y: r.prev[1], z: r.prev[2] });
  G.swingT = performance.now();
}
function setBlock(x, y, z, on) {
  const key = x + ',' + y + ',' + z, ck = x + ',' + z;
  if (on && !G.placed.has(key)) {
    const segs = WORLD.map.cells.get(ck) || []; WORLD.map.cells.set(ck, segs);
    if (!segs.some(s => s.placed && s.b === y)) segs.push({ b: y, t: y + 1, placed: true }); // AI 模式和伺服器共用同一張地圖，避免重複
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), blockMaterial('obsidian')); m.position.set(x + 0.5, y + 0.5, z + 0.5); m.castShadow = m.receiveShadow = true;
    scene.add(m); G.placed.set(key, m);
  } else if (!on && G.placed.has(key)) {
    const segs = WORLD.map.cells.get(ck), i = segs ? segs.findIndex(s => s.placed && s.b === y) : -1; if (i >= 0) segs.splice(i, 1);
    const m = G.placed.get(key); scene.remove(m); m.geometry.dispose(); G.placed.delete(key);
    burst(x + 0.5, y + 0.5, z + 0.5, 0x2a1a40, 16, 3, 0.6);
  }
}
function attack() {
  const now = performance.now();
  if (now - G.swingT < 90) return;
  G.swingT = now; G.net.send({ t: 'swing' });
  const o = eye(), d = forward();
  if (held() === 'pickaxe') { const r = rayBlock(); if (r && G.placed.has(r.hit.join(','))) { G.net.send({ t: 'break', x: r.hit[0], y: r.hit[1], z: r.hit[2] }); Sfx.hit(); return; } }
  let best = null, bt = 3.4; // Minecraft 攻擊距離約 3 格
  for (const [pid, a] of G.avatars) {
    if (!a.alive || !a.pos) continue;
    const t = rayBox(o, d, { x: a.pos.x, y: a.pos.y + 0.95, z: a.pos.z }, 0.45, 1.0, 0.45);
    if (t != null && t < bt) { bt = t; best = pid; }
  }
  if (best != null && C.lineClear(WORLD.map, o, o.clone().addScaledVector(d, bt))) {
    const crit = !G.pos.onGround && G.pos.vy < 0 && !G.sprinting;
    G.net.send({ t: 'hit', target: best, w: held() === 'sword' ? 'sword' : 'fist', wi: heldWi(), crit, sprint: G.sprinting });
    if (G.sprinting) G.sprinting = !!(keys.has('ControlLeft') || keys.has('ControlRight')); // 疾跑攻擊後中斷疾跑（W-tap）
  }
}
function fireBow() {
  const now = performance.now();
  G.drawing = false; if (held() !== 'bow' || G.self.arrows <= 0) return;
  const lo = curLo(), wi = heldWi();
  const charge = C.lvl(lo, 'bow', 'overcharge') ? 1 : Math.min(1, (now - G.drawStart) / 1000 / C.drawTime(lo));
  if (charge < 0.1) return;
  const n = C.volleyCount(lo), o = eye(), d = forward(), speed = 14 + 38 * charge;
  const blink = keys.has('ShiftLeft') && C.blinkCooldown(lo) && !(G.blinkReadyAt > now);
  for (let i = 0; i < n; i++) {
    const dd = d.clone(); if (i) { dd.x += (Math.random() - 0.5) * 0.12; dd.y += (Math.random() - 0.5) * 0.06; dd.z += (Math.random() - 0.5) * 0.12; dd.normalize(); }
    spawnArrow([o.x, o.y - 0.1, o.z], [dd.x * speed, dd.y * speed, dd.z * speed], { mine: true, charge, wi, blink: blink && i === 0 });
  }
  G.net.send({ t: 'arrow', p: [o.x, o.y - 0.1, o.z], v: [d.x * speed, d.y * speed, d.z * speed], n });
  Sfx.bow();
}

// ───────────────────────── 商店 ─────────────────────────
function toggleShop() {
  const el = $('shop');
  if (!el.hidden) { el.hidden = true; lockPointer(); return; }
  el.hidden = false; document.exitPointerLock?.(); renderShop();
}
function renderShop() {
  $('shopgold').textContent = (G.self.gold || 0).toLocaleString() + 'g';
  $('shoplist').innerHTML = Object.entries(C.SHOP).map(([k, s]) => `<button class="shopitem" data-k="${k}" ${G.self.gold < s.price ? 'disabled' : ''}><b>${s.name}</b><small>${s.desc}</small><span>${s.price}g</span></button>`).join('');
}
$('shoplist').addEventListener('click', e => { const b = e.target.closest('.shopitem'); if (b && G) { G.net.send({ t: 'buy', item: b.dataset.k }); Sfx.click(); } });
$('shopclose').onclick = () => toggleShop();
$('resume').onclick = () => lockPointer();
$('quit').onclick = () => stopGame();
export function setLoadout(loadout) { if (!G) return; G.loadout = C.validateLoadout(loadout); G.inv = reconcileInv(G.inv, G.loadout); saveInv(); G.net.send({ t: 'loadout', loadout: G.loadout }); rebuildViewmodels(); G.hotKey = ''; setSlot(G.slot); }
export function setEditorOpen(v) { if (G) { G.editorOpen = v; if (!v) lockPointer(); } }

// ───────────────────────── 訊息處理 ─────────────────────────
function onMsg(m, now) {
  switch (m.t) {
    case 'welcome': G.me = m.you; for (const p of m.players) G.infos.set(p.pid, p); for (const c of m.coins) addCoin(c); for (const [x, y, z] of m.blocks || []) setBlock(x, y, z, true); if (G.net.mode === 'online' && G.opts.gold != null) G.net.send({ t: 'chat', text: '/gold ' + G.opts.gold }); if (m.event) { G.event = m.event.k; G.eventEnd = now + m.event.left * 1000; } break;
    case 'join': G.infos.set(m.p.pid, m.p); if (G.me && m.p.pid !== G.me && !m.p.bot) feed(`${nameOf(m.p.pid)} <span class="sys">加入了</span>`, 'sys'); break;
    case 'roster': G.infos.set(m.p.pid, m.p); break;
    case 'leave': { if (!G.infos.get(m.pid)?.bot) feed(`${nameOf(m.pid)} <span class="sys">離開了</span>`, 'sys'); G.infos.delete(m.pid); const a = G.avatars.get(m.pid); if (a) { a.dispose(); G.avatars.delete(m.pid); } break; }
    case 'self': {
      G.self = m; G.myHp = m.hp; G.jumpEnd = now + (m.jump || 0) * 1000; G.aidReadyAt = now + (m.aidCd || 0) * 1000; G.speedEnd = now + m.speed * 1000; G.strengthEnd = now + m.strength * 1000; G.blinkReadyAt = now + m.blinkCd * 1000;
      if (!$('shop').hidden) renderShop();
      if (G.invOpen) renderInv();
      G.selfAv?.setArmor(m.chest, m.boots);
      break;
    }
    case 'snap': {
      if (m.tm > G.serverT) { G.serverT = m.tm; G.snapAt = now; }
      for (const [pid, x, y, z, yaw, pitch, w, anim, hp, alive] of m.s) {
        if (pid === G.me) { G.myHp = hp; continue; }
        let a = G.avatars.get(pid);
        if (!a) { const info = G.infos.get(pid); if (!info) continue; a = new Avatar(info); G.avatars.set(pid, a); }
        a.info = G.infos.get(pid) || a.info;
        a.push({ tm: m.tm, x, y, z, yaw, pitch, w, anim, hp, alive });
      }
      break;
    }
    case 'swing': { const a = G.avatars.get(m.pid); if (a) a.swingT = now / 1000; break; }
    case 'hurt': {
      const tgtPos = m.pid === G.me ? G.pos : G.avatars.get(m.pid)?.pos;
      if (tgtPos) { burst(tgtPos.x, tgtPos.y + 1.1, tgtPos.z, m.crit ? 0xfff1a0 : 0xd8263a, m.crit ? 18 : 10, 5); if (m.crit) burst(tgtPos.x, tgtPos.y + 1.4, tgtPos.z, 0xffffff, 8, 6, 0.4, 0); }
      const a = G.avatars.get(m.pid); if (a) { a.hurtT = now / 1000; a.hp = m.hp; }
      if (m.pid === G.me) {
        G.pos.vx += m.kb[0]; G.pos.vz += m.kb[2]; G.pos.vy = Math.max(G.pos.vy, m.kb[1] * 0.85); G.pos.onGround = false;
        G.hurtT = now; G.myHp = m.hp; Sfx.hurt(); $('vignette').classList.remove('hit'); void $('vignette').offsetWidth; $('vignette').classList.add('hit');
        if (tgtPos) dmgNumber(tgtPos, m.dmg, m.crit, false);
      }
      if (m.by === G.me) { m.w === 'bow' ? Sfx.arrowHit() : m.crit ? Sfx.crit() : Sfx.hit(); if (tgtPos) dmgNumber(tgtPos, m.dmg, m.crit, true); $('crosshair').classList.remove('hitmark'); void $('crosshair').offsetWidth; $('crosshair').classList.add('hitmark'); }
      break;
    }
    case 'kill': {
      const kn = nameOf(m.k), vn = nameOf(m.v);
      if (m.v === G.me) { G.myHp = G.self.maxHp || 20; G.selfAv?.setArmor(0, 0); } else G.avatars.get(m.v)?.setArmor(0, 0);
      const pos = m.v === G.me ? G.pos : G.avatars.get(m.v)?.pos;
      if (pos) { burst(pos.x, pos.y + 1, pos.z, 0xd8263a, 30, 6, 0.9); burst(pos.x, pos.y + 1, pos.z, 0xffcf3a, 12, 4, 1); }
      if (m.k == null) { // /oof
        if (m.v === G.me) { Sfx.death(); G.drawing = false; G.eatStart = 0; big('你陣亡了！', '/oof', '#ff4a5a'); }
        feed(`${vn} <span class="sys">死了</span>`, m.v === G.me ? 'mine' : 'sys');
      } else if (m.k === G.me) {
        Sfx.kill(); feed(`<b class="k">擊殺！</b> 你擊殺了 ${vn} <span class="g">+${m.gold}g</span> <span class="x">+${m.xp}XP</span>${m.bounty ? ` <span class="g">（懸賞 ${m.bounty}g）</span>` : ''}`, 'mine');
        if (m.streak >= 3 && (m.streak <= 3 || m.streak % 5 === 0)) big(`${m.streak} 連殺！`);
      } else if (m.v === G.me) {
        Sfx.death(); G.drawing = false; G.eatStart = 0; G.sprinting = false;
        big('你陣亡了！', `被 ${kn} 擊殺`, '#ff4a5a');
        $('vignette').classList.remove('hit'); void $('vignette').offsetWidth; $('vignette').classList.add('hit');
        feed(`<b class="d">陣亡！</b> 你被 ${kn} 擊殺`, 'mine');
      } else feed(`${kn} 擊殺了 ${vn}${m.bounty ? ` <span class="g">領走 ${m.bounty}g 懸賞</span>` : ''}`);
      break;
    }
    case 'bounty': feed(`<b class="g">懸賞！</b> ${nameOf(m.pid)} 的懸賞增加 <span class="g">+${m.add}g</span>（共 ${m.total}g）`, m.pid === G.me ? 'mine' : 'sys'); if (m.pid === G.me) Sfx.coin(); break;
    case 'assist': feed(`<b class="a">助攻</b> 擊殺 ${esc(m.name)} <span class="g">+${m.gold}g</span>`, 'mine'); break;
    case 'respawn': {
      if (m.pid === G.me) { Object.assign(G.pos, { x: m.p[0], y: m.p[1], z: m.p[2], vx: 0, vy: 0, vz: 0 }); G.tp = true; }
      const a = G.avatars.get(m.pid); if (a) a.buf.length = 0;
      break;
    }
    case 'arrow': if (m.pid !== G.me) for (let i = 0; i < (m.n || 1); i++) { const v = m.v.slice(); if (i) { v[0] += (Math.random() - 0.5) * 5; v[2] += (Math.random() - 0.5) * 5; } spawnArrow(m.p, v, { mine: false }); } break;
    case 'used': {
      const pos = m.pid === G.me ? G.pos : G.avatars.get(m.pid)?.pos;
      if (pos) burst(pos.x, pos.y + 1.6, pos.z, m.item === 'apple' ? 0xffc828 : m.item === 'jump_pot' ? 0x7dff5a : m.item === 'phoenix' ? 0xff7a1a : 0xff5a6a, m.item === 'phoenix' ? 40 : 14, 3, 0.8, 2);
      if (m.pid === G.me) { m.item === 'apple' || m.item === 'jump_pot' ? Sfx.burp() : Sfx.pop(); if (m.item === 'phoenix') big('鳳凰重生！', '回滿血了', '#ff9d2e'); }
      break;
    }
    case 'coin': addCoin(m.c); break;
    case 'block': setBlock(m.x, m.y, m.z, !!m.on); if (m.on) Sfx.tone(160, 0.08, 'square', 0.1); break;
    case 'blockhit': burst(m.x + 0.5, m.y + 0.5, m.z + 0.5, 0x3b2a5c, 6, 2, 0.4); break;
    case 'coingone': { const c = coins.get(m.c); if (c) { burst(c.position.x, c.position.y, c.position.z, 0xffcf3a, 10, 3, 0.5); scene.remove(c); coins.delete(m.c); } if (m.pid === G.me) { Sfx.coin(); feed(`<span class="g">+${m.g}g</span> 撿到金錠`, 'mine'); } break; }
    case 'event': {
      if (m.k) { G.event = m.k; G.eventEnd = now + m.left * 1000; big(`⚡ ${C.EVENTS[m.k].name}`, C.EVENTS[m.k].desc, '#ff9d2e'); feed(`<b class="ev">事件開始</b> ${C.EVENTS[m.k].name}：${C.EVENTS[m.k].desc}`, 'sys'); Sfx.event(); }
      else { feed('<b class="ev">事件結束</b>', 'sys'); G.event = null; }
      break;
    }
    case 'chat': feed(`${nameOf(m.pid)}<span class="c">：${esc(m.text)}</span>`, 'chat'); break;
    case 'msg': feed(m.bad ? `<span style="color:#ff6b6b">${esc(m.text)}</span>` : esc(m.text), 'sys'); if (!m.bad) Sfx.coin(); break;
    case 'blinkok': Object.assign(G.pos, { x: m.p[0], y: m.p[1], z: m.p[2], vx: 0, vy: 0, vz: 0 }); G.tp = true; burst(m.p[0], m.p[1] + 1, m.p[2], 0xb060ff, 30, 4, 0.8, 0); Sfx.tone(300, 0.3, 'sine', 0.15, 600); break;
    case 'disconnect': { const r = m.reason; stopGame(); alert(r); break; }
  }
}
function addCoin(c) {
  if (coins.has(c.id)) return;
  const m = new THREE.Mesh(coinGeo, coinMat); m.position.set(c.x, c.y + 0.3, c.z); m.castShadow = true; m.userData.id = c.id; scene.add(m); coins.set(c.id, m);
}

// ───────────────────────── 主迴圈 ─────────────────────────
let last = performance.now();
camera.position.set(24, 31, 24); camera.lookAt(0, 14, 0); // 大廳背景：固定視角，不會自己轉
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  clouds.children.forEach(c => { c.position.x += dt * 1.2; if (c.position.x > 170) c.position.x = -170; });
  if (G) tick(now, dt);
  updateParticles(dt);
  for (const c of coins.values()) { c.rotation.y += dt * 2; c.position.y += Math.sin(now / 300 + c.userData.id) * 0.004; }
  renderer.clear(); renderer.render(scene, camera);
  if (G && G.view === 0 && !G.hideHud) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}
function tick(now, dt) {
  for (const m of G.net.drain()) { onMsg(m, now); if (!G) return; }
  if (G.me == null) return;
  const p = G.pos, k = held();
  // 右鍵持續動作：格擋 / 吃東西
  G.blocking = G.rmb && k === 'sword';
  if (G.rmb && CONSUME.includes(k) && countOf(k) > 0) {
    if (!G.eatStart) G.eatStart = now;
    if (Math.floor((now - G.eatStart) / 240) !== Math.floor((now - G.eatStart - dt * 1000) / 240)) { Sfx.eat(); burst(p.x - Math.sin(G.yaw) * 0.5, p.y + 1.4, p.z - Math.cos(G.yaw) * 0.5, k === 'apple' ? 0xffc828 : 0x7dff5a, 3, 2, 0.4); }
    if (now - G.eatStart >= C.EAT_TIME * 1000) { G.net.send({ t: 'use', item: k }); G.eatStart = 0; }
  } else G.eatStart = 0;
  if (G.drawing && k !== 'bow') G.drawing = false;
  // 移動
  let mx = 0, mz = 0;
  if (locked() && !G.invOpen) { if (keys.has('KeyW')) mz -= 1; if (keys.has('KeyS')) mz += 1; if (keys.has('KeyA')) mx -= 1; if (keys.has('KeyD')) mx += 1; }
  const sneak = keys.has('ShiftLeft'), using = G.drawing || G.blocking || !!G.eatStart;
  if (keys.has('ControlLeft') && mz < 0) G.sprinting = true;
  if (mz >= 0 || sneak || using || (p.hitWall && p.onGround)) G.sprinting = false;
  const len = Math.hypot(mx, mz) || 1;
  const sp = C.moveSpeed(G.loadout, G.sprinting) * (G.speedEnd > now ? 1.2 : 1) * (sneak ? 0.3 : 1) * (using ? 0.2 : 1);
  const sin = Math.sin(G.yaw), cos = Math.cos(G.yaw);
  p.jumpV = G.jumpEnd > now ? C.JUMP_V2 : 0;
  C.stepPhysics(WORLD.map, p, (mx * cos + mz * sin) / len * sp, (-mx * sin + mz * cos) / len * sp, keys.has('Space') && locked(), dt);
  const r = Math.hypot(p.x, p.z); if (r > C.ARENA_R - 0.6) { p.x *= (C.ARENA_R - 0.6) / r; p.z *= (C.ARENA_R - 0.6) / r; }
  // 相機（F5 第三人稱）
  const eyeY = p.y + 1.62 - (sneak ? 0.17 : 0), f = forward();
  if (G.view === 0) { camera.position.set(p.x, eyeY, p.z); camera.rotation.set(G.pitch, G.yaw, 0); }
  else {
    const o = new THREE.Vector3(p.x, eyeY, p.z), dir = G.view === 1 ? f.clone().negate() : f.clone();
    let dist = 4; while (dist > 0.5 && !C.lineClear(WORLD.map, o, o.clone().addScaledVector(dir, dist))) dist -= 0.25;
    camera.position.copy(o).addScaledVector(dir, dist); camera.lookAt(o);
  }
  const pull = G.drawing ? Math.min(1, (now - G.drawStart) / 1000 / C.drawTime(curLo())) : 0;
  const targetFov = settings.fov * (G.sprinting ? 1.12 : 1) * (G.speedEnd > now ? 1.06 : 1) * (1 - pull * 0.15);
  G.fovNow += (targetFov - G.fovNow) * Math.min(1, dt * 10);
  if (Math.abs(camera.fov - G.fovNow) > 0.01) { camera.fov = G.fovNow; camera.updateProjectionMatrix(); }
  $('crosshair').classList.toggle('charged', pull >= 1);
  sun.position.set(p.x + 40, 70, p.z + 25); sun.target.position.set(p.x, 0, p.z);
  sky.position.copy(camera.position);
  // 自己的角色（第三人稱才看得到）
  if (!G.selfAv && G.infos.get(G.me)) G.selfAv = new Avatar(G.infos.get(G.me));
  if (G.selfAv) {
    G.selfAv.g.visible = G.view !== 0;
    G.selfAv.info = G.infos.get(G.me) || G.selfAv.info;
    G.selfAv.apply({ x: p.x, y: p.y, z: p.z, yaw: G.yaw, pitch: G.pitch, w: heldIdx(), anim: animState(sneak), hp: G.myHp ?? 20, alive: true }, Math.hypot(p.vx, p.vz), dt, now / 1000);
    G.selfAv.swingT = G.swingT / 1000; G.selfAv.tag.visible = false;
  }
  // 傳送狀態
  if (now - G.lastSend > 50) {
    G.lastSend = now;
    G.net.send({ t: 'state', s: [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +G.yaw.toFixed(3), +G.pitch.toFixed(3)], w: heldIdx(), wi: heldWi(), a: animState(sneak), tp: G.tp || undefined });
    G.tp = false;
  }
  for (const [id, c] of coins) if (!G.picked.has(id) && Math.hypot(c.position.x - p.x, c.position.y - p.y, c.position.z - p.z) < 1.8) { G.picked.add(id); G.net.send({ t: 'pick', c: id }); setTimeout(() => G?.picked.delete(id), 1000); }
  const rt = G.serverT + (now - G.snapAt) / 1000 - 0.1;
  for (const a of G.avatars.values()) a.update(rt, dt, now / 1000);
  // 箭
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.life -= dt;
    if (!a.stuck) {
      a.v.y -= 20 * dt;
      const step = a.v.clone().multiplyScalar(dt), np = a.p.clone().add(step);
      const segs = WORLD.map.cells.get(Math.floor(np.x) + ',' + Math.floor(np.z));
      if (segs && segs.some(s => np.y >= s.b && np.y < s.t)) {
        a.stuck = true; a.life = Math.min(a.life, 4);
        if (a.blink) G.net.send({ t: 'blink', p: [np.x - step.x * 2, C.groundY(WORLD.map, np.x - step.x * 2, np.z - step.z * 2, np.y + 2), np.z - step.z * 2] });
      } else if (a.mine) {
        for (const [pid, av] of G.avatars) {
          if (!av.alive || !av.pos) continue;
          if (Math.abs(np.x - av.pos.x) < 0.5 && Math.abs(np.z - av.pos.z) < 0.5 && np.y > av.pos.y - 0.1 && np.y < av.pos.y + 1.95) {
            G.net.send({ t: 'hit', target: pid, w: 'bow', wi: a.wi, charge: a.charge });
            if (a.blink) G.net.send({ t: 'blink', p: [av.pos.x, av.pos.y, av.pos.z] });
            a.life = 0; break;
          }
        }
        a.p.copy(np);
      } else a.p.copy(np);
      a.m.position.copy(a.p); a.m.lookAt(a.p.clone().sub(a.v));
    }
    if (a.life <= 0) { scene.remove(a.m); arrows.splice(i, 1); }
  }
  updateViewmodel(now, dt, mx || mz);
  updateHud(now);
}
const animState = sneak => G.drawing ? 2 : G.blocking ? 3 : G.eatStart ? 4 : sneak ? 1 : 0;
function applySettings() {
  const sh = !!settings.shadows;
  if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  camera.fov = settings.fov; camera.updateProjectionMatrix(); if (G) G.fovNow = settings.fov;
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize(); applySettings();
requestAnimationFrame(frame);
