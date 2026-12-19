// 物品：像素圖示（程式繪製）與說明文字
import * as C from './pit-core.js?v=5';

// 物品代號：'sword'、'sword:1'（第 2 把劍）、'bow:2'、'obsidian'… ；冒號前是種類（C.HELD 的編號）
export const KINDS = C.HELD;
export const baseOf = id => id.split(':')[0];
export const wiOf = id => +(id.split(':')[1] || 0);
export const DEFAULT_INV = ['sword', 'bow', 'apple', 'first_aid', 'obsidian', 'pickaxe', 'jump_pot', null, 'arrow', ...Array(27).fill(null)];
// 這套裝會有的全部物品（多帶的劍／弓排在後面）
export function itemsFor(loadout) {
  const ex = loadout.extra || { sword: [], bow: [] };
  return [...DEFAULT_INV.filter(Boolean), ...ex.sword.map((_, i) => 'sword:' + (i + 1)), ...ex.bow.map((_, i) => 'bow:' + (i + 1))];
}
// 把存下來的背包排列對齊目前套裝：多的拿掉、缺的補到第一個空格（先物品欄）
export function reconcileInv(inv, loadout) {
  const want = itemsFor(loadout), out = Array.isArray(inv) && inv.length === 36 ? inv.map(x => (want.includes(x) ? x : null)) : DEFAULT_INV.slice();
  for (let i = 0; i < 36; i++) if (out[i] && out.indexOf(out[i]) !== i) out[i] = null; // 重複的只留一個
  for (const id of want) if (!out.includes(id)) { const j = out.indexOf(null); if (j >= 0) out[j] = id; }
  return out;
}
export const TIER_HEX = ['#9aa0aa', '#5bc0eb', '#f6c445', '#ff4d5e'];

const cache = new Map();
export function iconURL(kind, variant = '') {
  const key = kind + '|' + variant;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  switch (kind) {
    case 'sword': {
      const blade = variant || '#cfe8ff';
      for (let t = 0; t <= 8; t++) { px(6 + t, 9 - t, blade); px(6 + t, 8 - t, '#ffffff'); px(7 + t, 9 - t, '#2a3340'); px(5 + t, 8 - t, '#2a3340'); }
      px(15, 0, '#2a3340');
      for (const [x, y] of [[3, 8], [4, 9], [5, 10], [6, 11], [7, 12]]) px(x, y, '#c9a227');
      for (const [x, y] of [[4, 11], [3, 12], [2, 13]]) px(x, y, '#6b4a2e');
      px(1, 14, '#c9a227');
      break;
    }
    case 'bow': {
      for (let i = 0; i <= 14; i++) { const a = -1.15 + i * 0.165; px(Math.round(3 + Math.cos(a) * 9), Math.round(8 + Math.sin(a) * 7.4), i === 0 || i === 14 ? (variant || '#c9a227') : '#8a5a32'); }
      for (let y = 1; y < 16; y++) px(4, y, '#e8e8e8');
      break;
    }
    case 'arrow': {
      for (let t = 0; t < 10; t++) px(3 + t, 12 - t, '#8a6a42');
      for (const [x, y] of [[12, 1], [13, 1], [14, 1], [14, 2], [14, 3], [13, 2]]) px(x, y, '#9aa0a8');
      for (const [x, y] of [[1, 12], [2, 12], [1, 13], [2, 14], [3, 14], [1, 14]]) px(x, y, '#f0f0f0');
      break;
    }
    case 'apple': {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, (y - 9) * 1.1); if (d < 5.6) px(x, y, d < 2 && x < 7 && y < 9 ? '#fff6b0' : d > 4.6 ? '#b07a00' : '#ffc828'); }
      rect(7, 2, 1, 3, '#6b4a2e'); rect(8, 2, 3, 2, '#3faf3a');
      break;
    }
    case 'first_aid': {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x - 7.5) * 1.15, y - 8.5); if (d < 6.2) px(x, y, d > 5.3 ? '#b8b8b8' : '#ffffff'); }
      rect(7, 4, 2, 9, '#e0303a'); rect(4, 7, 8, 2, '#e0303a');
      break;
    }
    case 'obsidian': {
      for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const h = (x * 7 + y * 13) % 5; px(x, y, h === 0 ? '#3b2a5c' : h === 1 ? '#1a1024' : '#0e0a16'); }
      rect(1, 1, 14, 1, '#4a3a6e'); rect(1, 1, 1, 14, '#4a3a6e');
      break;
    }
    case 'pickaxe': {
      for (let t = 0; t < 10; t++) { px(3 + t, 13 - t, '#6b4a2e'); px(4 + t, 13 - t, '#4a321e'); }
      for (const [x, y] of [[6, 2], [7, 1], [8, 1], [9, 1], [10, 1], [11, 2], [12, 3], [13, 4], [14, 5], [14, 6], [14, 7], [14, 8], [14, 9]]) px(x, y, '#ffd84a');
      for (const [x, y] of [[7, 2], [8, 2], [9, 2], [10, 2], [11, 3], [12, 4], [13, 5], [13, 6], [13, 7], [13, 8]]) px(x, y, '#c99a10');
      break;
    }
    case 'jump_pot': {
      const liq = '#7dff5a';
      rect(6, 1, 4, 2, '#a07040'); rect(6, 3, 4, 3, '#dfe8f0');
      for (let y = 6; y < 15; y++) for (let x = 2; x < 14; x++) { const d = Math.hypot(x - 7.5, (y - 10.5) * 1.1); if (d < 5.2) px(x, y, d > 4.3 ? '#dfe8f0' : y < 8 ? '#ffffff88' : liq); }
      px(5, 9, '#ffffff'); px(5, 10, '#ffffff');
      break;
    }
    case 'helmet': { const col = variant || '#c8ccd2'; rect(3, 4, 10, 3, col); rect(3, 7, 3, 4, col); rect(10, 7, 3, 4, col); rect(4, 5, 8, 1, '#ffffff55'); break; }
    case 'chest': { const col = variant || '#c8ccd2'; rect(2, 3, 4, 3, col); rect(10, 3, 4, 3, col); rect(4, 3, 8, 11, col); rect(6, 3, 4, 2, '#00000033'); break; }
    case 'legs': { const col = variant || '#5bc0eb'; rect(3, 3, 10, 3, col); rect(3, 6, 4, 9, col); rect(9, 6, 4, 9, col); rect(3, 3, 10, 1, '#ffffff55'); break; }
    case 'boots': { const col = variant || '#c8ccd2'; rect(2, 8, 4, 5, col); rect(10, 8, 4, 5, col); rect(1, 12, 5, 2, col); rect(10, 12, 5, 2, col); break; }
  }
  const url = c.toDataURL(); cache.set(key, url); return url;
}

// 背包的護甲格（不能移動）
export function armorSlots(self, loadout) {
  const pants = C.PANTS[loadout.pants || 'red'];
  const gear = slot => { const k = (loadout.gear || []).find(k => C.GEAR[k].slot === slot); return k && { kind: slot, variant: C.GEAR[k].color, name: C.GEAR[k].name, color: C.GEAR[k].color, lines: [[C.GEAR[k].desc, '#5b9cff'], ['特殊護甲，死亡不會掉', '#aaaaaa']] }; };
  return [
    gear('helmet') || null, // Pit 預設沒有頭盔
    gear('chest') || { kind: 'chest', variant: self.chest ? '#6fe8e0' : '', name: self.chest ? '鑽石胸甲' : '鎖鏈胸甲', color: self.chest ? '#6fe8e0' : '#ffffff', lines: [[self.chest ? '+8 護甲（商店，死亡消失）' : '+5 護甲', '#5b9cff']] },
    { kind: 'legs', variant: pants.color, ...mysticInfo('armor', loadout), name: `${C.tierOf(loadout.armor) ? '階級 ' + C.ROMAN[C.tierOf(loadout.armor)] + ' ' : ''}${pants.name}`, color: loadout.pants === 'dark' || loadout.pants === 'rage' ? '#ff5555' : pants.color },
    gear('boots') || { kind: 'boots', variant: self.boots ? '#6fe8e0' : '', name: self.boots ? '鑽石靴子' : '鎖鏈靴子', color: self.boots ? '#6fe8e0' : '#ffffff', lines: [[self.boots ? '+3 護甲（商店，死亡消失）' : '+1 護甲', '#5b9cff']] },
  ];
}
function mysticInfo(slot, loadout) {
  const items = loadout[slot], t = C.tierOf(items);
  const lines = [];
  for (const [k, l] of items) { const d = C.ENCHANTS[k]; lines.push([`${d.rare ? '★ ' : ''}${d.name} ${C.ROMAN[l]}`, d.rare ? '#ff7ad9' : '#5b9cff']); lines.push([d.desc(l), '#aaaaaa']); }
  if (!items.length) lines.push(['沒有附魔', '#777']);
  return { name: `${t ? '階級 ' + C.ROMAN[t] + ' ' : ''}${C.SLOTS[slot]}`, color: TIER_HEX[t], lines };
}
export function itemInfo(id, loadout, self) {
  const kind = baseOf(id); loadout = C.weaponView(loadout, kind, wiOf(id));
  switch (kind) {
    case 'sword': { const m = mysticInfo('sword', loadout); m.lines.push(['', ''], ['手持時：', '#aaaaaa'], [` ${self.dsword ? 8 : 7} 攻擊傷害（下落時暴擊 ×1.5）`, '#55ff55'], [' 右鍵格擋：受到傷害 -50%', '#55ff55']); return m; }
    case 'bow': { const m = mysticInfo('bow', loadout); m.lines.push(['', ''], ['按住右鍵拉弓，需要箭', '#aaaaaa'], [` 拉滿 ${C.drawTime(loadout).toFixed(2)} 秒`, '#55ff55']); return m; }
    case 'apple': return { name: '金蘋果', color: '#ffc63a', lines: [['按住右鍵吃（1.6 秒）', '#aaaaaa'], ['3 顆吸收心＋回復 II 5 秒', '#5b9cff'], ['擊殺可得 1 顆，最多帶 2 顆', '#aaaaaa']] };
    case 'first_aid': return { name: '急救蛋', color: '#ff6b6b', lines: [['右鍵立刻回復 2.5 心', '#5b9cff'], ['冷卻 30 秒，商店購買', '#aaaaaa']] };
    case 'obsidian': return { name: '黑曜石', color: '#c58bff', lines: [[`剩 ${self.obsidian || 0} 個`, '#aaaaaa'], ['右鍵放在方塊旁邊，120 秒後消失', '#5b9cff'], ['商店購買，死亡消失', '#aaaaaa']] };
    case 'pickaxe': return { name: '金鎬', color: '#ffd84a', lines: [['左鍵挖掉黑曜石', '#5b9cff'], ['死亡消失', '#aaaaaa']] };
    case 'jump_pot': return { name: '跳躍藥水 IV', color: '#7dff5a', lines: [[`剩 ${self.jumpPot || 0} 瓶`, '#aaaaaa'], ['按住右鍵喝（1.6 秒）', '#aaaaaa'], ['跳躍 IV 30 秒（跳約 4 格高）', '#5b9cff']] };
    case 'arrow': return { name: '箭', color: '#ffffff', lines: [[`剩餘 ${self.arrows ?? 0} 支`, '#aaaaaa'], ['每條命 32 支，每次擊殺 +8 支', '#aaaaaa']] };
  }
  return { name: '', lines: [] };
}
export function tooltipHTML(info) {
  const e = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return `<div style="color:${info.color || '#fff'}">${e(info.name)}</div>` + info.lines.map(([t, c]) => t ? `<div style="color:${c}">${e(t)}</div>` : '<div style="height:6px"></div>').join('');
}
