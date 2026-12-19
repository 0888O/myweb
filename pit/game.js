import * as THREE from 'three';
import * as C from './pit-core.js';
import { blockMaterial, TRANSPARENT, faceTexture } from './textures.js';

const $ = id => document.getElementById(id);
export const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://pit-api.08home.com';
export const settings = Object.assign({ sens: 1, fov: 80, volume: 0.6, shadows: true, viewBob: true }, JSON.parse(localStorage.getItem('pit_settings') || '{}'));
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
  eat() { for (let i = 0; i < 4; i++) this.noise(0.05, 0.12, 300 + i * 200); },
  death() { this.tone(330, 0.5, 'sawtooth', 0.12, -250); },
  event() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, 0, i * 0.12)); },
  click() { this.tone(600, 0.04, 'square', 0.05); },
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

// 天空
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
  const occ = new Set(), opaque = new Set();
  for (const [x, y, z, t] of WORLD.map.blocks) { const k = x + ',' + y + ',' + z; occ.add(k); if (!TRANSPARENT.has(t)) opaque.add(k); }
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
    mesh.castShadow = t !== 'rune'; mesh.receiveShadow = true;
    scene.add(mesh);
  }
  // 燈籠光
  const lamp = new THREE.PointLight(0xffb060, 18, 14, 1.6); lamp.position.set(0, C.SPAWN_Y + 3, 0); scene.add(lamp);
  const rune = new THREE.PointLight(0x55aaff, 25, 18, 1.5); rune.position.set(0, 3, 0); scene.add(rune);
}
// 浮空標牌
function textSprite(lines, w = 512, h = 128, bg = 'rgba(20,24,40,.82)') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  spr.userData.draw = (ls) => {
    g.clearRect(0, 0, w, h);
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 14); g.fill(); }
    ls.forEach((l, i) => { g.font = `900 ${l.size || 40}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(l.text, w / 2, l.y); g.fillStyle = l.color || '#fff'; g.fillText(l.text, w / 2, l.y); });
    tex.needsUpdate = true;
  };
  spr.userData.draw(lines);
  return spr;
}
{
  const s = textSprite([{ text: '08 PIT', y: 46, size: 58, color: '#ffc63a' }, { text: '從邊緣跳下去開打 ↓', y: 98, size: 30 }], 512, 140);
  s.scale.set(9, 2.45, 1); s.position.set(0, C.SPAWN_Y + 5.5, 0); scene.add(s);
  const sh = textSprite([{ text: '商店 [B]', y: 64, size: 46, color: '#7dffb0' }], 320, 128); sh.scale.set(3.2, 1.28, 1); sh.position.set(-4, C.SPAWN_Y + 2.6, -4); scene.add(sh);
  const lo = textSprite([{ text: '套裝 [L]', y: 64, size: 46, color: '#c99bff' }], 320, 128); lo.scale.set(3.2, 1.28, 1); lo.position.set(4, C.SPAWN_Y + 2.6, -4); scene.add(lo);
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
  const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xeeeeee })); g.add(str);
  const arrow = box(0.6, 0.03, 0.03, lam(0xdddddd), 0, 0, 0); arrow.visible = false; g.add(arrow);
  g.userData.pull = p => { pos[3] = tx - p * 0.35; sg.attributes.position.needsUpdate = true; arrow.visible = p > 0.02; arrow.position.x = pos[3] + 0.3; };
  g.rotation.y = Math.PI / 2;
  const wrap = new THREE.Group(); wrap.add(g); wrap.userData = g.userData; return wrap;
}
function appleModel(aid) {
  const g = new THREE.Group();
  if (aid) { g.add(box(0.22, 0.22, 0.22, lam(0xffffff))); g.add(box(0.06, 0.16, 0.23, lam(0xe0303a))); g.add(box(0.16, 0.06, 0.23, lam(0xe0303a))); }
  else { g.add(box(0.2, 0.2, 0.2, lam(0xffc828, { emissive: 0x553300 }))); g.add(box(0.03, 0.08, 0.03, lam(0x5a3a22), 0, 0.13, 0)); g.add(box(0.08, 0.03, 0.05, lam(0x3faf3a), 0.05, 0.16, 0)); }
  return g;
}
const SHIRTS = [0x3b6fd6, 0xd64545, 0x3fae5a, 0x9a54d6, 0xe08a2e, 0x2fb5b5, 0xe2e2e2, 0x333844, 0xd65aa0];
const SKINS = [0xf2c9a0, 0xd9a67a, 0xa8754e, 0xffe0c2, 0x7a4f32];
const HAIRS = [0x2b1b10, 0x6b4423, 0xe8c26a, 0x111111, 0xb5533c, 0xdedede, 0x6a7cff];
const hashStr = s => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

class Avatar {
  constructor(info) {
    this.info = info; this.buf = []; this.hurtT = 0; this.swingT = 0; this.hp = C.MAX_HP; this.alive = true; this.deadT = 0;
    const h = hashStr(info.name), skin = SKINS[h % 5], hair = HAIRS[(h >> 3) % 7], shirt = SHIRTS[(h >> 6) % 9];
    const pants = TIER_COLOR[info.tier?.armor || 1];
    const g = this.g = new THREE.Group(), mats = [];
    const M = c => { const m = lam(c); mats.push(m); return m; };
    const face = new THREE.MeshLambertMaterial({ map: faceTexture(skin, hair, [0x3355aa, 0x2a7a3a, 0x553311][h % 3]) }); mats.push(face);
    const hairM = M(hair), skinM = M(skin), shirtM = M(shirt), pantsM = M(pants), shoeM = M(0x3a3a44);
    const head = this.head = new THREE.Group(); head.position.y = 1.38;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), [skinM, skinM, hairM, skinM, skinM, face]));
    head.children[0].position.y = 0.23; head.children[0].castShadow = true;
    g.add(head);
    g.add(box(0.48, 0.68, 0.26, shirtM, 0, 1.04, 0));
    const limb = (x, y, mat, lower) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = box(0.22, 0.68, 0.22, mat, 0, -0.34, 0); p.add(m); if (lower) p.add(box(0.23, 0.14, 0.23, lower, 0, -0.62, 0)); g.add(p); return p; };
    this.armR = limb(-0.35, 1.36, shirtM, skinM); this.armL = limb(0.35, 1.36, shirtM, skinM);
    this.legR = limb(-0.12, 0.7, pantsM, shoeM); this.legL = limb(0.12, 0.7, pantsM, shoeM);
    this.items = [swordModel(info.tier?.sword || 1), bowModel(info.tier?.bow || 1), appleModel(), appleModel(true)];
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
    if (i.bounty > 0) lines.unshift({ text: `${i.bounty}g 懸賞`, y: 40, size: 34, color: '#ffc63a' });
    this.tag.userData.draw(lines); this.tagKey = `${lv}|${i.name}|${i.bounty}|${Math.ceil(this.hp / 2)}`;
  }
  push(s) { this.buf.push(s); if (this.buf.length > 30) this.buf.shift(); }
  update(rt, dt, now) {
    // 插值
    const b = this.buf; if (!b.length) return;
    let a = b[0], c = b[b.length - 1];
    for (let i = 0; i < b.length - 1; i++) if (b[i].tm <= rt && b[i + 1].tm >= rt) { a = b[i]; c = b[i + 1]; break; }
    const k = c.tm > a.tm ? Math.min(1, Math.max(0, (rt - a.tm) / (c.tm - a.tm))) : 1;
    const x = a.x + (c.x - a.x) * k, y = a.y + (c.y - a.y) * k, z = a.z + (c.z - a.z) * k;
    let dy = c.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yaw = a.yaw + dy * k, pitch = a.pitch + (c.pitch - a.pitch) * k;
    const speed = Math.hypot(c.x - a.x, c.z - a.z) / Math.max(0.05, c.tm - a.tm);
    this.pos = { x, y, z }; this.yaw = yaw; this.vel = speed;
    this.g.position.set(x, y, z); this.g.rotation.y = yaw;
    this.head.rotation.x = pitch;
    const st = c;
    if (this.hp !== st.hp) { this.hp = st.hp; }
    if (this.alive && !st.alive) this.deadT = now;
    this.alive = !!st.alive;
    this.items.forEach((it, i) => it.visible = i === st.w);
    // 動作
    this.phase = (this.phase || 0) + dt * Math.min(speed, 8) * 1.6;
    const sw = Math.sin(this.phase) * Math.min(1, speed / 4) * 0.9;
    this.legR.rotation.x = sw; this.legL.rotation.x = -sw;
    this.armL.rotation.x = -sw * 0.8;
    const swing = Math.max(0, 1 - (now - this.swingT) / 0.25);
    if (st.w === 1 && st.anim === 2) { this.armR.rotation.set(-Math.PI / 2 + pitch, -0.1, 0); this.armL.rotation.set(-Math.PI / 2 + pitch, 0.5, 0); this.items[1].userData.pull(0.8); }
    else { this.armR.rotation.set(sw * 0.8 - Math.sin(swing * Math.PI) * 1.6, 0, 0); this.armL.rotation.y = 0; this.items[1].userData.pull(0); }
    const hurt = Math.max(0, 1 - (now - this.hurtT) / 0.35);
    for (const m of this.mats) { m.emissive?.setRGB(hurt * 0.8, 0, 0); }
    // 死亡倒下
    if (!this.alive) { const t = Math.min(1, (now - this.deadT) / 0.4); this.g.rotation.z = t * Math.PI / 2; this.g.position.y -= 0; }
    else this.g.rotation.z = 0;
    if (this.tagKey !== `${this.info.lv || 1}|${this.info.name}|${this.info.bounty}|${Math.ceil(this.hp / 2)}`) this.drawTag();
  }
  dispose() { scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); }); }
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
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; p.life -= dt; if (p.life <= 0) continue;
    p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    parts[j++] = p;
  }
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
  const tip = box(0.07, 0.07, 0.12, lam(opts.blink ? 0xb060ff : 0x777777), 0, 0, -0.38); m.add(tip);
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
    this.arena.join({ name: opts.name, loadout: opts.loadout, gold: opts.profile.gold, xp: opts.profile.xp, prestige: opts.profile.prestige });
    const p = this.arena.players.get(this.me); this.saved = { gold: p.gold, xp: p.xp, kills: 0 };
    for (let i = 0; i < opts.bots; i++) this.arena.addBot();
    this.iv = setInterval(() => { this.arena.tick(0.05); this.q.push(this.arena.snapshot()); }, 50);
    this.rep = setInterval(() => this.report(), 30000);
    this.ready = Promise.resolve();
  }
  send(m) { this.arena.handle(this.me, m); }
  drain() { const q = this.q; this.q = []; return q; }
  report(id = localStorage.getItem('pit_id'), keepalive = false) {
    const p = this.arena.players.get(this.me); if (!p) return;
    const body = { id, kills: p.kills - this.saved.kills, gold: p.gold - this.saved.gold, xp: p.xp - this.saved.xp };
    if (!body.kills && !body.gold && !body.xp) return;
    Object.assign(this.saved, { gold: p.gold, xp: p.xp, kills: p.kills });
    fetch(API + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive }).catch(() => {});
  }
  close() { this.report(undefined, true); clearInterval(this.iv); clearInterval(this.rep); }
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
let G = null; // 目前這一局
const keys = new Set();
const SLOT_NAMES = () => [
  `${C.ROMAN[C.tierOf(G.loadout.sword)] || ''} ${C.SLOTS.sword}`,
  `${C.ROMAN[C.tierOf(G.loadout.bow)] || ''} ${C.SLOTS.bow}`,
  `金蘋果 ×${G.self.apples ?? 0}`, `急救包 ×${G.self.firstAid ?? 0}`];

export async function startGame(opts) {
  Sfx.init();
  if (G) stopGame();
  const net = opts.mode === 'online' ? new OnlineNet(opts) : new LocalNet(opts);
  G = { net, opts, loadout: C.validateLoadout(opts.loadout), me: null, avatars: new Map(), infos: new Map(), self: { gold: 0, xp: 0, apples: 1 },
    pos: { x: 0, y: C.SPAWN_Y, z: 2, vx: 0, vy: 0, vz: 0, onGround: false }, yaw: 0, pitch: -0.1, slot: 0, alive: true,
    drawStart: 0, drawing: false, swingT: -9, lastSend: 0, tp: true, serverT: 0, snapAt: 0, speedEnd: 0, strengthEnd: 0,
    event: null, eventEnd: 0, lastLevel: null, picked: new Set(), deadUntil: 0, killer: '', hurtT: -9, startedAt: performance.now(), bob: 0 };
  $('hud').hidden = false; $('lobby').hidden = true;
  buildHotbar(); rebuildViewmodels(); setSlot(0);
  try { await net.ready; } catch (e) { stopGame(); opts.onExit?.(e.message); return; }
  lockPointer();
  feed(`<b style="color:#7dffb0">已進入 ${opts.mode === 'online' ? '連機房間' : 'AI 練習場'}</b>，從平台邊緣跳下去開打！`);
}
export function stopGame() {
  if (!G) return;
  G.net.close();
  for (const a of G.avatars.values()) a.dispose();
  for (const a of arrows) scene.remove(a.m); arrows.length = 0;
  for (const c of coins.values()) scene.remove(c); coins.clear();
  const exit = G.opts.onExit; G = null;
  $('hud').hidden = true; $('death').hidden = true; $('pause').hidden = true; $('shop').hidden = true;
  document.exitPointerLock?.();
  exit?.();
}

// ───────────────────────── HUD ─────────────────────────
function icon(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  if (kind === 0) { for (let i = 0; i < 10; i++) { px(5 + i, 10 - i, '#cfe8ff'); px(6 + i, 10 - i, '#8fb8e8'); } for (let i = 0; i < 4; i++) px(2 + i, 13 - i, '#6b4a2e'); [[3, 9], [4, 10], [5, 11], [6, 12]].forEach(([x, y]) => px(x, y, '#c9a227')); }
  else if (kind === 1) { for (let i = 0; i < 12; i++) { const a = -1 + i / 6; px(Math.round(4 + Math.cos(a) * 7), Math.round(8 + Math.sin(a) * 7), '#8a5a32'); } for (let y = 2; y < 15; y++) px(4, y, '#eeeeee'); for (let i = 0; i < 9; i++) px(4 + i, 8, '#bbbbbb'); px(13, 8, '#888'); }
  else if (kind === 2) { g.fillStyle = '#ffc828'; g.fillRect(4, 5, 8, 8); g.fillStyle = '#fff3a0'; g.fillRect(5, 6, 2, 2); g.fillStyle = '#6b4a2e'; g.fillRect(8, 3, 1, 3); g.fillStyle = '#3faf3a'; g.fillRect(9, 3, 3, 2); }
  else { g.fillStyle = '#fff'; g.fillRect(3, 3, 10, 10); g.fillStyle = '#e0303a'; g.fillRect(7, 4, 2, 8); g.fillRect(4, 7, 8, 2); }
  return c.toDataURL();
}
function buildHotbar() {
  $('hotbar').innerHTML = [0, 1, 2, 3].map(i => `<div class="slot" data-i="${i}"><img src="${icon(i)}"><span class="n">${i + 1}</span><span class="cnt"></span></div>`).join('');
  $('hearts').innerHTML = '';
}
function setSlot(i) {
  if (!G) return;
  G.slot = (i + 4) % 4; G.drawing = false;
  document.querySelectorAll('#hotbar .slot').forEach((el, j) => el.classList.toggle('on', j === G.slot));
  const n = $('itemname'); n.textContent = SLOT_NAMES()[G.slot]; n.classList.remove('fade'); void n.offsetWidth; n.classList.add('fade');
  for (let j = 0; j < vmItems.length; j++) vmItems[j].visible = j === G.slot;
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
function dmgNumber(pos, dmg, crit, mine) {
  const el = document.createElement('div'); el.className = 'dmg' + (crit ? ' crit' : '') + (mine ? ' mine' : '');
  el.textContent = (dmg / 2).toFixed(1) + '❤';
  $('dmgnums').appendChild(el);
  dmgList.push({ el, p: new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.6, pos.y + 2, pos.z + (Math.random() - 0.5) * 0.6), t: 0 });
}
const dmgList = [];
function updateHud(now) {
  const s = G.self, hp = G.myHp ?? C.MAX_HP;
  // 愛心
  let h = '';
  for (let i = 0; i < 10; i++) { const v = hp - i * 2; h += `<i class="${v >= 2 ? 'full' : v >= 1 ? 'half' : 'empty'}${hp <= 6 ? ' low' : ''}"></i>`; }
  for (let i = 0; i < Math.ceil((s.absorb || 0) / 2); i++) h += '<i class="gold"></i>';
  if ($('hearts').dataset.k !== h) { $('hearts').innerHTML = h; $('hearts').dataset.k = h; }
  const L = C.levelFromXp(s.xp || 0);
  $('xpfill').style.width = (L.rest / L.need * 100).toFixed(1) + '%';
  $('xplv').textContent = L.lv; $('xplv').style.color = C.levelColor(L.lv);
  if (G.lastLevel != null && L.lv > G.lastLevel) { big(`升級！ ${L.lv}`, '', C.levelColor(L.lv)); Sfx.levelUp(); }
  G.lastLevel = L.lv;
  const cnt = document.querySelectorAll('#hotbar .cnt'); if (cnt.length) { cnt[2].textContent = s.apples || ''; cnt[3].textContent = s.firstAid || ''; }
  // 效果
  const eff = [];
  if (G.speedEnd > now) eff.push(`<span style="color:#7fd7ff">⚡ 速度 ${((G.speedEnd - now) / 1000).toFixed(0)}s</span>`);
  if (G.strengthEnd > now) eff.push(`<span style="color:#ff7a7a">⚔ 力量 ${((G.strengthEnd - now) / 1000).toFixed(0)}s</span>`);
  if (s.extraArmor) eff.push(`<span style="color:#9ff">🛡 鑽石 +${Math.round(s.extraArmor * 100)}%</span>`);
  if (C.blinkCooldown(G.loadout)) eff.push(G.blinkReadyAt > now ? `<span style="color:#b98cff">瞬影 ${((G.blinkReadyAt - now) / 1000).toFixed(0)}s</span>` : `<span style="color:#d6b8ff">瞬影 就緒 (Shift+射箭)</span>`);
  $('effects').innerHTML = eff.join('');
  // 計分板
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
    <div>最佳：<b>${s.best || 0}</b></div>
    <div>懸賞：<b style="color:#ffc63a">${s.bounty || 0}g</b></div>
    <div>擊殺/死亡：<b>${s.kills || 0}</b>/<b>${s.deaths || 0}</b></div><hr>
    <div>狀態：<b style="color:${inSpawn ? '#7dffb0' : fighting ? '#ff6b6b' : '#ccc'}">${inSpawn ? '重生點' : fighting ? '戰鬥中' : '閒置'}</b></div>
    <div>玩家：<b>${humans}</b> 真人 · <b>${bots}</b> AI</div>${ev}
    <div class="site">08home.com/pit</div>`;
  if (!$('tablist').hidden) renderTab();
  // 傷害數字
  for (let i = dmgList.length - 1; i >= 0; i--) {
    const d = dmgList[i]; d.t += 1 / 60; d.p.y += 0.02;
    const v = d.p.clone().project(camera);
    if (d.t > 0.9 || v.z > 1) { d.el.remove(); dmgList.splice(i, 1); continue; }
    d.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
    d.el.style.opacity = 1 - d.t;
  }
  // 死亡
  if (!G.alive) { const left = Math.max(0, (G.deadUntil - now) / 1000); $('deathcount').textContent = left.toFixed(1); }
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function renderTab() {
  const rows = [...G.infos.values()].sort((a, b) => (b.pr - a.pr) || (b.lv - a.lv));
  $('tablist').innerHTML = `<h3>08 PIT · ${rows.length} 位玩家</h3>` + rows.map(i => `<div class="row${i.pid === G.me ? ' me' : ''}"><span>${nameOf(i.pid)}${i.bot ? ' <em>AI</em>' : ''}</span><span>${i.kills || 0} 殺 · ${i.streak || 0} 連殺${i.bounty ? ` · <b style="color:#ffc63a">${i.bounty}g</b>` : ''}</span></div>`).join('');
}

// ───────────────────────── 第一人稱手持物 ─────────────────────────
const vmRoot = new THREE.Group(); vmScene.add(vmRoot); vmCam.add(vmRoot); vmScene.add(vmCam);
const vmItems = [swordModel(1), bowModel(1), appleModel(), appleModel(true)];
vmItems.forEach(it => { vmRoot.add(it); it.visible = false; });
vmItems[0].scale.setScalar(0.58);
function rebuildViewmodels() {
  const tiers = [C.tierOf(G.loadout.sword), C.tierOf(G.loadout.bow)];
  [swordModel(tiers[0] || 1), bowModel(tiers[1] || 1)].forEach((m, i) => { vmRoot.remove(vmItems[i]); vmItems[i] = m; vmRoot.add(m); m.visible = G.slot === i; });
  vmItems[0].scale.setScalar(0.58);
}
function updateViewmodel(now, dt, moving) {
  if (moving && G.pos.onGround && settings.viewBob) G.bob += dt * 9; else G.bob *= 0.9;
  const bx = Math.sin(G.bob) * 0.025, by = Math.abs(Math.cos(G.bob)) * 0.025;
  const sw = Math.max(0, 1 - (now - G.swingT) / 220), sp = Math.sin(sw * Math.PI);
  const sword = vmItems[0], bow = vmItems[1];
  sword.position.set(0.46 + bx - sp * 0.25, -0.5 - by + sp * 0.12, -0.78 - sp * 0.2);
  sword.rotation.set(-0.5 - sp * 1.3, -0.35 + sp * 0.6, -0.25 - sp * 0.4);
  const pull = G.drawing ? Math.min(1, (now - G.drawStart) / 1000 / C.drawTime(G.loadout)) : 0;
  bow.position.set(0.32 + bx - pull * 0.28, -0.32 - by + pull * 0.12, -0.75 + pull * 0.1);
  bow.rotation.set(0, -0.15 + pull * 0.15, -0.25 + pull * 0.25);
  bow.userData.pull(C.lvl(G.loadout, 'bow', 'overcharge') && G.drawing ? 1 : pull);
  for (const i of [2, 3]) { const it = vmItems[i]; it.position.set(0.38 + bx, -0.38 - by - sp * 0.1, -0.65); it.rotation.set(0.3 + sp, 0.6, 0.1); }
  $('crosshair').classList.toggle('charged', pull >= 1);
  camera.fov = settings.fov - pull * 12 + (G.speedEnd > now ? 6 : 0); camera.updateProjectionMatrix();
}

// ───────────────────────── 輸入 ─────────────────────────
const locked = () => document.pointerLockElement === canvas || window.__pitTest;
function lockPointer() { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch {} }
window.__pit = () => G; // 除錯用
addEventListener('keydown', e => {
  if (!G) return;
  if ($('chatinput') === document.activeElement) {
    if (e.key === 'Enter') { const t = $('chatinput').value.trim(); if (t) G.net.send({ t: 'chat', text: t }); closeChat(); }
    else if (e.key === 'Escape') closeChat();
    return;
  }
  if (e.code === 'Tab') { e.preventDefault(); $('tablist').hidden = false; renderTab(); return; }
  if (!locked() && !['KeyB', 'KeyL'].includes(e.code)) return;
  keys.add(e.code);
  if (/^Digit[1-4]$/.test(e.code)) setSlot(+e.code.slice(5) - 1);
  if (e.code === 'KeyT' || e.code === 'Enter') { e.preventDefault(); openChat(); }
  if (e.code === 'KeyB') toggleShop();
  if (e.code === 'KeyL') G.opts.openEditor?.(inSpawnNow());
  if (e.code === 'KeyQ' || e.code === 'KeyF') useItem();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Tab' && G) $('tablist').hidden = true; });
function openChat() { document.exitPointerLock?.(); $('chatbox').classList.add('open'); $('chatinput').focus(); G.chatOpen = true; }
function closeChat() { $('chatinput').value = ''; $('chatinput').blur(); $('chatbox').classList.remove('open'); G.chatOpen = false; lockPointer(); }
addEventListener('mousemove', e => {
  if (!G || !locked()) return;
  const k = 0.0022 * settings.sens * (G.drawing ? 0.6 : 1);
  G.yaw -= e.movementX * k; G.pitch = Math.max(-1.55, Math.min(1.55, G.pitch - e.movementY * k));
});
addEventListener('wheel', e => { if (G && locked()) setSlot(G.slot + Math.sign(e.deltaY)); });
canvas.addEventListener('mousedown', e => {
  if (!G) return;
  if (!locked()) { lockPointer(); return; }
  if (!G.alive) return;
  if (G.slot === 0 && e.button === 0) attack();
  else if (G.slot === 1) { G.drawing = true; G.drawStart = performance.now(); }
  else if (G.slot >= 2) useItem();
});
addEventListener('mouseup', e => { if (G?.drawing) fireBow(); });
addEventListener('contextmenu', e => { if (G) e.preventDefault(); });
document.addEventListener('pointerlockchange', () => {
  if (!G) return;
  if (!locked() && !G.chatOpen && $('shop').hidden && !G.editorOpen) $('pause').hidden = false;
  if (locked()) $('pause').hidden = true;
  keys.clear(); G.drawing = false;
});
const inSpawnNow = () => C.inSpawn(G.pos);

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
function attack() {
  const now = performance.now();
  if (now - G.swingT < 90) return; // 防止連點過快
  G.swingT = now; G.net.send({ t: 'swing' });
  const o = eye(), d = forward();
  let best = null, bt = 3.4;
  for (const [pid, a] of G.avatars) {
    if (!a.alive || !a.pos) continue;
    const t = rayBox(o, d, { x: a.pos.x, y: a.pos.y + 0.95, z: a.pos.z }, 0.45, 1.0, 0.45);
    if (t != null && t < bt) { bt = t; best = pid; }
  }
  if (best != null && C.lineClear(WORLD.map, o, o.clone().addScaledVector(d, bt))) {
    const crit = !G.pos.onGround && G.pos.vy < 0;
    G.net.send({ t: 'hit', target: best, w: 'sword', crit });
  }
}
function fireBow() {
  const now = performance.now();
  G.drawing = false; if (!G.alive || G.slot !== 1) return;
  const charge = C.lvl(G.loadout, 'bow', 'overcharge') ? 1 : Math.min(1, (now - G.drawStart) / 1000 / C.drawTime(G.loadout));
  if (charge < 0.15) return;
  const n = C.volleyCount(G.loadout), o = eye(), d = forward(), speed = 14 + 38 * charge;
  const blink = keys.has('ShiftLeft') && C.blinkCooldown(G.loadout) && !(G.blinkReadyAt > now);
  for (let i = 0; i < n; i++) {
    const dd = d.clone(); if (i) { dd.x += (Math.random() - 0.5) * 0.12; dd.y += (Math.random() - 0.5) * 0.06; dd.z += (Math.random() - 0.5) * 0.12; dd.normalize(); }
    spawnArrow([o.x, o.y - 0.1, o.z], [dd.x * speed, dd.y * speed, dd.z * speed], { mine: true, charge, volley: n > 1, blink: blink && i === 0 });
  }
  G.net.send({ t: 'arrow', p: [o.x, o.y - 0.1, o.z], v: [d.x * speed, d.y * speed, d.z * speed], n });
  Sfx.bow();
}
function useItem() {
  if (!G.alive) return;
  if (G.slot === 2) G.net.send({ t: 'use', item: 'apple' });
  else if (G.slot === 3) G.net.send({ t: 'use', item: 'first_aid' });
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
export function setLoadout(loadout) { if (!G) return; G.loadout = C.validateLoadout(loadout); G.net.send({ t: 'loadout', loadout: G.loadout }); rebuildViewmodels(); setSlot(G.slot); }
export function setEditorOpen(v) { if (G) { G.editorOpen = v; if (!v) lockPointer(); } }

// ───────────────────────── 訊息處理 ─────────────────────────
function onMsg(m, now) {
  switch (m.t) {
    case 'welcome': G.me = m.you; for (const p of m.players) G.infos.set(p.pid, p); for (const c of m.coins) addCoin(c); if (m.event) { G.event = m.event.k; G.eventEnd = now + m.event.left * 1000; } break;
    case 'join': G.infos.set(m.p.pid, m.p); if (G.me && m.p.pid !== G.me && !m.p.bot) feed(`${nameOf(m.p.pid)} 加入了`, 'sys'); break;
    case 'roster': G.infos.set(m.p.pid, m.p); break;
    case 'leave': { if (!G.infos.get(m.pid)?.bot) feed(`${nameOf(m.pid)} 離開了`, 'sys'); G.infos.delete(m.pid); const a = G.avatars.get(m.pid); if (a) { a.dispose(); G.avatars.delete(m.pid); } break; }
    case 'self': {
      const s = m;
      G.self = s; G.myHp = s.hp; G.speedEnd = now + s.speed * 1000; G.strengthEnd = now + s.strength * 1000; G.blinkReadyAt = now + s.blinkCd * 1000;
      if (!$('shop').hidden) renderShop();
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
      const pos = m.v === G.me ? G.pos : G.avatars.get(m.v)?.pos;
      if (pos) { burst(pos.x, pos.y + 1, pos.z, 0xd8263a, 30, 6, 0.9); burst(pos.x, pos.y + 1, pos.z, 0xffcf3a, 12, 4, 1); }
      if (m.k === G.me) {
        Sfx.kill(); feed(`<b class="k">擊殺！</b> 你擊殺了 ${vn} <span class="g">+${m.gold}g</span> <span class="x">+${m.xp}XP</span>${m.bounty ? ` <span class="g">（懸賞 ${m.bounty}g）</span>` : ''}`, 'mine');
        if (m.streak >= 3 && (m.streak % 5 === 0 || m.streak <= 3 || m.streak === 10)) big(`${m.streak} 連殺！`, m.streak >= 5 ? '你的頭上有懸賞了' : '');
      } else if (m.v === G.me) {
        Sfx.death(); G.alive = false; G.deadUntil = now + 3000; G.killer = kn; G.drawing = false;
        $('death').hidden = false; $('deathby').innerHTML = `被 ${kn} 擊殺`;
        feed(`<b class="d">陣亡！</b> 你被 ${kn} 擊殺`, 'mine');
      } else feed(`${kn} 擊殺了 ${vn}${m.bounty ? ` <span class="g">搶走 ${m.bounty}g 懸賞</span>` : ''}`);
      if (m.streak >= 5 && m.streak % 5 === 0 && m.k !== G.me) feed(`<b class="g">懸賞！</b> ${kn} 已經 ${m.streak} 連殺`, 'sys');
      break;
    }
    case 'assist': feed(`<b class="a">助攻</b> 擊殺 ${esc(m.name)} <span class="g">+${m.gold}g</span>`, 'mine'); break;
    case 'respawn': {
      if (m.pid === G.me) { Object.assign(G.pos, { x: m.p[0], y: m.p[1], z: m.p[2], vx: 0, vy: 0, vz: 0 }); G.alive = true; G.tp = true; $('death').hidden = true; G.myHp = C.MAX_HP; }
      const a = G.avatars.get(m.pid); if (a) a.buf.length = 0;
      break;
    }
    case 'arrow': if (m.pid !== G.me) { for (let i = 0; i < (m.n || 1); i++) { const v = m.v.slice(); if (i) { v[0] += (Math.random() - 0.5) * 5; v[2] += (Math.random() - 0.5) * 5; } spawnArrow(m.p, v, { mine: false }); } } break;
    case 'used': { const pos = m.pid === G.me ? G.pos : G.avatars.get(m.pid)?.pos; if (pos) burst(pos.x, pos.y + 1.6, pos.z, m.item === 'apple' ? 0xffc828 : 0xff5a6a, 14, 2, 0.6, 2); if (m.pid === G.me) Sfx.eat(); break; }
    case 'coin': addCoin(m.c); break;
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
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  clouds.children.forEach(c => { c.position.x += dt * 1.2; if (c.position.x > 170) c.position.x = -170; });
  if (G) tick(now, dt);
  else { // 大廳背景：繞場鏡頭
    const t = now / 1000 * 0.06;
    camera.position.set(Math.cos(t) * 38, 26, Math.sin(t) * 38); camera.lookAt(0, 8, 0);
  }
  updateParticles(dt);
  for (const c of coins.values()) { c.rotation.y += dt * 2; c.position.y += Math.sin(now / 300 + c.userData.id) * 0.004; }
  renderer.clear(); renderer.render(scene, camera);
  if (G && G.alive) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}
function tick(now, dt) {
  for (const m of G.net.drain()) { onMsg(m, now); if (!G) return; }
  if (G.me == null) return;
  const p = G.pos;
  // 移動
  let mx = 0, mz = 0;
  if (G.alive && locked()) {
    if (keys.has('KeyW')) mz -= 1; if (keys.has('KeyS')) mz += 1; if (keys.has('KeyA')) mx -= 1; if (keys.has('KeyD')) mx += 1;
  }
  const len = Math.hypot(mx, mz) || 1;
  let sp = C.moveSpeed(G.loadout) * (G.speedEnd > now ? 1.2 : 1) * (keys.has('ShiftLeft') ? 0.35 : 1) * (G.drawing ? 0.45 : 1);
  const sin = Math.sin(G.yaw), cos = Math.cos(G.yaw);
  const wx = (mx * cos + mz * sin) / len * sp, wz = (-mx * sin + mz * cos) / len * sp;
  if (G.alive) C.stepPhysics(WORLD.map, p, wx, wz, keys.has('Space') && locked(), dt);
  const r = Math.hypot(p.x, p.z); if (r > C.ARENA_R - 0.6) { p.x *= (C.ARENA_R - 0.6) / r; p.z *= (C.ARENA_R - 0.6) / r; }
  // 相機
  const sneak = keys.has('ShiftLeft') ? 0.17 : 0;
  if (G.alive) { camera.position.set(p.x, p.y + 1.62 - sneak, p.z); camera.rotation.set(G.pitch, G.yaw, 0); }
  else { camera.position.y += dt * 1.5; camera.rotation.x = Math.max(-1.2, camera.rotation.x - dt * 0.6); }
  sun.position.set(p.x + 40, 70, p.z + 25); sun.target.position.set(p.x, 0, p.z);
  sky.position.copy(camera.position);
  // 傳送狀態
  if (now - G.lastSend > 50 && G.alive) {
    G.lastSend = now;
    G.net.send({ t: 'state', s: [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +G.yaw.toFixed(3), +G.pitch.toFixed(3)], w: G.slot, a: G.drawing ? 2 : sneak ? 1 : 0, tp: G.tp || undefined });
    G.tp = false;
  }
  // 撿金錠
  for (const [id, c] of coins) if (!G.picked.has(id) && Math.hypot(c.position.x - p.x, c.position.y - p.y, c.position.z - p.z) < 1.8 && G.alive) { G.picked.add(id); G.net.send({ t: 'pick', c: id }); setTimeout(() => G?.picked.delete(id), 1000); }
  // 其他玩家
  const est = G.serverT + (now - G.snapAt) / 1000, rt = est - 0.1;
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
            G.net.send({ t: 'hit', target: pid, w: 'bow', charge: a.charge, volley: a.volley });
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
function applySettings() {
  const sh = !!settings.shadows;
  if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  camera.fov = settings.fov; camera.updateProjectionMatrix();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize(); applySettings();
requestAnimationFrame(frame);
