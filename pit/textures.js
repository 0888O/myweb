// 程式產生的 16x16 像素材質（不用外部圖片）
import * as THREE from 'three';

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

function canvasTex(draw, size = 16) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  const set = (x, y, rgb, a = 255) => { const i = (y * size + x) * 4; img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = a; };
  draw(set, size);
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const shade = (rgb, f) => rgb.map(v => Math.max(0, Math.min(255, Math.round(v * f))));
const noisy = (base, amt = 0.12) => (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) set(x, y, shade(hex(base), 1 - amt + rnd() * amt * 2)); };

const DEF = {
  grass_top: noisy(0x5fb544, 0.14),
  grass_side: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const g = y < 3 + (rnd() * 2 | 0); set(x, y, shade(hex(g ? 0x5fb544 : 0x8a5a3b), 0.86 + rnd() * 0.26)); } },
  dirt: noisy(0x8a5a3b, 0.16),
  stone: noisy(0x8d9099, 0.12),
  sand: noisy(0xe3d39a, 0.07),
  path: noisy(0xa58a5c, 0.15),
  obsidian: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) set(x, y, shade(hex(rnd() < 0.12 ? 0x4b2a78 : 0x1a1027), 0.8 + rnd() * 0.4)); },
  rune: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15, glyph = (x === 7 || x === 8 || y === 7 || y === 8 || x === y || x === 15 - y) && x > 2 && x < 13 && y > 2 && y < 13; set(x, y, glyph ? [120, 240, 255] : edge ? [60, 30, 100] : shade([26, 16, 40], 0.8 + rnd() * 0.4)); } },
  gold: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const hl = (x + y) % 7 === 0; set(x, y, shade(hex(hl ? 0xfff3a0 : 0xf2c12e), 0.85 + rnd() * 0.25)); } },
  brick: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const row = y >> 2, mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7; set(x, y, mortar ? [90, 92, 98] : shade([142, 146, 154], 0.85 + rnd() * 0.25)); } },
  mossy: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const row = y >> 2, mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7; set(x, y, mortar ? [80, 90, 70] : shade(hex(rnd() < 0.35 ? 0x5c8a3c : 0x8e9298), 0.85 + rnd() * 0.25)); } },
  quartz: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) set(x, y, shade([238, 232, 224], (x === 0 || y === 0) ? 0.85 : 0.96 + rnd() * 0.06)); },
  fence: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) set(x, y, shade(hex(y % 4 === 0 ? 0x5a3a22 : 0x7b5232), 0.88 + rnd() * 0.2)); },
  log_side: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) set(x, y, shade(hex(x % 4 === 0 ? 0x4a3220 : 0x6b4a2e), 0.85 + rnd() * 0.25)); },
  log_top: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x - 7.5, y - 7.5); set(x, y, r > 7 ? [74, 50, 32] : shade(hex(Math.floor(r) % 3 === 0 ? 0x9c7a4c : 0xb8925e), 0.9 + rnd() * 0.15)); } },
  leaves: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const hole = rnd() < 0.18; set(x, y, shade(hex(0x3f8f35), 0.7 + rnd() * 0.5), hole ? 0 : 255); } },
  cherry: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const hole = rnd() < 0.15; set(x, y, shade(hex(rnd() < 0.2 ? 0xffd2e6 : 0xf49ac1), 0.82 + rnd() * 0.3), hole ? 0 : 255); } },
  glass: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15, streak = (x - y === 4 || x - y === 5) && x > 3 && x < 11; set(x, y, edge ? [200, 230, 240] : [230, 245, 255], edge ? 255 : streak ? 140 : 40); } },
  lantern: (set, s) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const frame = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8; set(x, y, frame ? [60, 50, 40] : shade([255, 196, 90], 0.85 + rnd() * 0.3)); } },
};

const TEX = {};
export function tex(name) { if (!TEX[name]) { seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647 || 1; TEX[name] = canvasTex(DEF[name]); } return TEX[name]; }

// 方塊種類 → 材質（陣列順序 +x -x +y -y +z -z）
export function blockMaterial(type) {
  const std = (name, o = {}) => new THREE.MeshLambertMaterial({ map: tex(name), ...o });
  switch (type) {
    case 'grass': { const side = std('grass_side'); return [side, side, std('grass_top'), std('dirt'), side, side]; }
    case 'log': { const side = std('log_side'), top = std('log_top'); return [side, side, top, top, side, side]; }
    case 'leaves': return std('leaves', { alphaTest: 0.5, side: THREE.DoubleSide });
    case 'cherry': return std('cherry', { alphaTest: 0.5, side: THREE.DoubleSide });
    case 'rune': return std('rune', { emissive: 0x3a8fff, emissiveIntensity: 0.45, emissiveMap: tex('rune') });
    case 'lantern': return std('lantern', { emissive: 0xffb347, emissiveIntensity: 1, emissiveMap: tex('lantern') });
    case 'gold': return std('gold', { emissive: 0x332200 });
    case 'glass': return std('glass', { transparent: true, depthWrite: false });
    default: return std(type);
  }
}
export const TRANSPARENT = new Set(['leaves', 'cherry', 'lantern', 'glass']);

// 玩家臉部材質
export function faceTexture(skin, hair, eye) {
  seed = (skin ^ hair) % 2147483647 || 3;
  return canvasTex((set) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      let c = hex(skin);
      if (y < 2 || (y === 2 && (x === 0 || x === 7))) c = hex(hair);
      if (y === 4 && (x === 1 || x === 6)) c = [255, 255, 255];
      if (y === 4 && (x === 2 || x === 5)) c = hex(eye);
      if (y === 6 && x > 2 && x < 5) c = shade(hex(skin), 0.7);
      set(x, y, shade(c, 0.94 + rnd() * 0.1));
    }
  }, 8);
}
