// 08PIT 核心：附魔、傷害、地圖、物理、房間邏輯、AI。
// 前端 (myweb/pit/pit-core.js) 與後端 (pit-api/src/pit-core.js) 必須是同一份檔案，test 會檢查。

// ───────────────────────── 附魔 ─────────────────────────
// lv 陣列索引 = 等級 (0 未使用)
export const ENCHANTS = {
  // 劍
  combo_heal:  { slot: 'sword', rare: false, name: '連擊回生', desc: l => `每第 4 擊回復 ${[0, 0.8, 1.6, 2.4][l]} 心` },
  lifesteal:   { slot: 'sword', rare: false, name: '吸血',     desc: l => `回復造成傷害的 ${[0, 4, 8, 13][l]}%` },
  sharp:       { slot: 'sword', rare: false, name: '鋒銳',     desc: l => `近戰傷害 +${[0, 4, 7, 12][l]}%` },
  king_slayer: { slot: 'sword', rare: false, name: '弒王',     desc: l => `對比你血量多的玩家傷害 +${[0, 10, 20, 30][l]}%` },
  bounty_hunt: { slot: 'sword', rare: false, name: '賞金獵手', desc: l => `對有懸賞的玩家傷害 +${[0, 10, 20, 30][l]}%` },
  crit_funky:  { slot: 'sword', rare: false, name: '暴擊蓄能', desc: l => `每 3 次暴擊，下一擊 +${[0, 15, 30, 50][l]}%` },
  thunder:     { slot: 'sword', rare: true,  name: '雷霆三連', desc: l => `每第 5 擊對目標造成 ${[0, 1, 1.5, 2][l]} 心真實傷害` },
  executioner: { slot: 'sword', rare: true,  name: '斷頭台',   desc: l => `目標低於 ${[0, 1, 1.5, 2][l]} 心時直接斬殺` },
  frenzy:      { slot: 'sword', rare: true,  name: '狂熱',     desc: l => `每連殺 1 次傷害 +${[0, 1, 2, 3][l]}%（最多 15 次）` },
  // 弓
  quick_draw:  { slot: 'bow', rare: false, name: '疾弦',     desc: l => `拉弓時間 -${[0, 15, 30, 45][l]}%` },
  sniper:      { slot: 'bow', rare: false, name: '狙擊',     desc: l => `距離 15 格以上傷害 +${[0, 10, 20, 30][l]}%` },
  piercer:     { slot: 'bow', rare: false, name: '破甲箭',   desc: l => `無視目標 ${[0, 25, 50, 75][l]}% 護甲` },
  sprint_bow:  { slot: 'bow', rare: false, name: '疾風箭',   desc: l => `射中後獲得速度 ${[0, 1, 2, 3][l]} 秒` },
  volley:      { slot: 'bow', rare: true,  name: '散射',     desc: l => `一次射出 ${[0, 2, 3, 4][l]} 支箭（每支 60% 傷害）` },
  blink_bow:   { slot: 'bow', rare: true,  name: '瞬影弓',   desc: l => `蹲下射箭會傳送到落點，冷卻 ${[0, 90, 45, 20][l]} 秒` },
  overcharge:  { slot: 'bow', rare: true,  name: '巨弓',     desc: l => `一拉即滿弓，傷害 ${[0, 85, 90, 100][l]}%` },
  // 護甲（褲子）
  guard:       { slot: 'armor', rare: false, name: '守護',   desc: l => `受到傷害 -${[0, 4, 7, 10][l]}%` },
  last_stand:  { slot: 'armor', rare: false, name: '背水',   desc: l => `低於 3 心時受到傷害 -${[0, 10, 20, 30][l]}%` },
  gold_boost:  { slot: 'armor', rare: false, name: '淘金',   desc: l => `擊殺金幣 +${[0, 15, 30, 45][l]}%` },
  xp_boost:    { slot: 'armor', rare: false, name: '博學',   desc: l => `擊殺經驗 +${[0, 10, 20, 30][l]}%` },
  peroxide:    { slot: 'armor', rare: false, name: '回春',   desc: l => `被打中時每秒回復 ${[0, 0.25, 0.4, 0.6][l]} 心，持續 3 秒` },
  mirror:      { slot: 'armor', rare: true,  name: '鏡反',   desc: l => `反彈 ${[0, 25, 50, 75][l]}% 受到的真實傷害` },
  wrath:       { slot: 'armor', rare: true,  name: '不朽',   desc: l => `連殺 ${[0, 5, 4, 3][l]} 次以上時受到傷害 -20%` },
  speed_pants: { slot: 'armor', rare: false, name: '疾行',   desc: l => `移動速度 +${[0, 5, 10, 15][l]}%` },
};
const T = {
  combo_heal: [0, 1.6, 3.2, 4.8], lifesteal: [0, .04, .08, .13], sharp: [0, .04, .07, .12],
  king_slayer: [0, .1, .2, .3], bounty_hunt: [0, .1, .2, .3], crit_funky: [0, .15, .3, .5],
  thunder: [0, 2, 3, 4], executioner: [0, 2, 3, 4], frenzy: [0, .01, .02, .03],
  quick_draw: [0, .15, .3, .45], sniper: [0, .1, .2, .3], piercer: [0, .25, .5, .75],
  sprint_bow: [0, 1, 2, 3], volley: [0, 2, 3, 4], blink_bow: [0, 90, 45, 20], overcharge: [0, .85, .9, 1],
  guard: [0, .04, .07, .1], last_stand: [0, .1, .2, .3], gold_boost: [0, .15, .3, .45],
  xp_boost: [0, .1, .2, .3], peroxide: [0, .5, .8, 1.2], mirror: [0, .25, .5, .75],
  wrath: [0, 5, 4, 3], speed_pants: [0, .05, .1, .15],
};
export const SLOTS = { sword: '神秘之劍', bow: '神秘之弓', armor: '神秘護褲' };
export const MAX_ENCH = 3;      // 每件最多 3 個附魔
export const MAX_TOKENS = 8;    // 每件等級總和上限（階級 III）
export const MAX_RARE = 1;      // 每件最多 1 個稀有附魔
export const tierOf = item => { const t = item.reduce((s, e) => s + e[1], 0); return t >= 6 ? 3 : t >= 3 ? 2 : t > 0 ? 1 : 0; };

export const PRESETS = [
  { key: 'default', name: '預設套裝', color: '#ffb020', loadout: {
    sword: [['combo_heal', 3], ['lifesteal', 3], ['executioner', 2]],
    bow:   [['volley', 3], ['sprint_bow', 2], ['piercer', 3]],
    armor: [['guard', 3], ['last_stand', 3], ['gold_boost', 2]] } },
  { key: 'gunner', name: '神射手', color: '#4fc3ff', loadout: {
    sword: [['sharp', 3], ['bounty_hunt', 2]],
    bow:   [['overcharge', 3], ['sniper', 3], ['piercer', 2]],
    armor: [['speed_pants', 3], ['peroxide', 2], ['xp_boost', 3]] } },
  { key: 'berserker', name: '狂戰士', color: '#ff4a5a', loadout: {
    sword: [['frenzy', 3], ['sharp', 3], ['king_slayer', 2]],
    bow:   [['quick_draw', 3], ['sprint_bow', 3]],
    armor: [['wrath', 3], ['guard', 3], ['last_stand', 2]] } },
  { key: 'newbie', name: '新手', color: '#9aa4b8', loadout: { sword: [['sharp', 1]], bow: [['quick_draw', 1]], armor: [['guard', 1]] } },
];

export function validateLoadout(raw) {
  const out = { sword: [], bow: [], armor: [] };
  if (!raw || typeof raw !== 'object') return out;
  for (const slot of Object.keys(out)) {
    const seen = new Set(); let tokens = 0, rares = 0;
    for (const e of Array.isArray(raw[slot]) ? raw[slot] : []) {
      if (!Array.isArray(e)) continue;
      const [k, lvRaw] = e, def = ENCHANTS[k], lv = Math.floor(Number(lvRaw));
      if (!def || def.slot !== slot || seen.has(k) || !(lv >= 1 && lv <= 3)) continue;
      if (out[slot].length >= MAX_ENCH || tokens + lv > MAX_TOKENS || (def.rare && rares >= MAX_RARE)) continue;
      seen.add(k); tokens += lv; if (def.rare) rares++;
      out[slot].push([k, lv]);
    }
  }
  return out;
}
export const lvl = (loadout, slot, key) => (loadout[slot].find(e => e[0] === key) || [0, 0])[1];
const L = (p, slot, key) => T[key][lvl(p.loadout, slot, key)];

// ───────────────────────── 等級 / 數值 ─────────────────────────
export const MAX_HP = 20, BASE_ARMOR = 0.32; // 鑽石褲+鐵甲約 32%
export const xpForLevel = lv => Math.floor(15 + lv * lv * 1.6);  // 升到 lv+1 需要的 xp
export function levelFromXp(xp) { let lv = 1; while (lv < 120 && xp >= xpForLevel(lv)) { xp -= xpForLevel(lv); lv++; } return { lv, rest: xp, need: xpForLevel(lv) }; }
export const PRESTIGE_GOLD = lv => 10000 * (lv + 1); // 轉生需求：120 級 + 金幣
export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
export const levelColor = lv => ['#aaaaaa', '#5b9cff', '#3ad1c6', '#47d65a', '#e8e84a', '#ffaa22', '#ff5555', '#d24bff', '#ffffff'][Math.min(8, Math.floor(lv / 15))];

export const SHOP = {
  diamond_chest: { name: '鑽石胸甲', price: 250, desc: '護甲 +8%（死亡後消失）' },
  diamond_boots: { name: '鑽石靴子', price: 150, desc: '護甲 +4%（死亡後消失）' },
  apple:         { name: '金蘋果',   price: 60,  desc: '回復 2 心 + 2 顆吸收心' },
  strength:      { name: '力量藥水', price: 180, desc: '30 秒內傷害 +20%' },
  first_aid:     { name: '急救包',   price: 120, desc: '立刻回復 4 心，冷卻 10 秒' },
};

export const EVENTS = {
  double_gold: { name: '雙倍金幣', desc: '所有擊殺金幣 ×2', dur: 60 },
  gold_rush:   { name: '金礦雨',   desc: '中央大量掉落金錠', dur: 45 },
  bounty_mad:  { name: '懸賞狂潮', desc: '每次擊殺懸賞 +100g', dur: 60 },
  xp_frenzy:   { name: '經驗狂歡', desc: '擊殺經驗 ×2', dur: 60 },
};

// ───────────────────────── 傷害計算 ─────────────────────────
// att/tgt: arena 玩家物件；ctx: { weapon, charge, dist, crit }
export function computeDamage(att, tgt, ctx, now = 0) {
  let dmg, pierce = 0, trueDmg = 0;
  if (ctx.weapon === 'sword') {
    dmg = 7 * (ctx.crit ? 1.5 : 1) * (1 + L(att, 'sword', 'sharp'));
    if (tgt.hp > att.hp) dmg *= 1 + L(att, 'sword', 'king_slayer');
    if (tgt.bounty > 0) dmg *= 1 + L(att, 'sword', 'bounty_hunt');
    if (att.funkyReady) dmg *= 1 + L(att, 'sword', 'crit_funky');
    dmg *= 1 + L(att, 'sword', 'frenzy') * Math.min(att.streak, 15);
    if (lvl(att.loadout, 'sword', 'thunder') && att.hits % 5 === 0) trueDmg += L(att, 'sword', 'thunder');
  } else {
    const ov = lvl(att.loadout, 'bow', 'overcharge');
    const charge = ov ? T.overcharge[ov] : Math.max(0.1, Math.min(1, ctx.charge || 0));
    dmg = 9 * charge * (ctx.volley ? 0.6 : 1);
    if ((ctx.dist || 0) >= 15) dmg *= 1 + L(att, 'bow', 'sniper');
    pierce = L(att, 'bow', 'piercer');
  }
  if (now < att.strengthUntil) dmg *= 1.2;
  let red = BASE_ARMOR + tgt.extraArmor + L(tgt, 'armor', 'guard');
  if (tgt.hp < 6) red += L(tgt, 'armor', 'last_stand');
  if (lvl(tgt.loadout, 'armor', 'wrath') && tgt.streak >= T.wrath[lvl(tgt.loadout, 'armor', 'wrath')]) red += 0.2;
  red = Math.min(0.75, red) * (1 - pierce);
  dmg = dmg * (1 - red);
  const reflect = trueDmg * L(tgt, 'armor', 'mirror');
  return { dmg: Math.round(dmg * 100) / 100, trueDmg, reflect, heal: ctx.weapon === 'sword' ? dmg * L(att, 'sword', 'lifesteal') : 0 };
}
export const drawTime = loadout => 1.0 * (1 - T.quick_draw[lvl(loadout, 'bow', 'quick_draw')]);
export const moveSpeed = loadout => 5.6 * (1 + T.speed_pants[lvl(loadout, 'armor', 'speed_pants')]);
export const blinkCooldown = loadout => T.blink_bow[lvl(loadout, 'bow', 'blink_bow')];
export const volleyCount = loadout => T.volley[lvl(loadout, 'bow', 'volley')] || 1;

// ───────────────────────── 地圖 ─────────────────────────
// 每格 (x,z) 一串實心區段 [底, 頂]；方塊種類另存給繪圖用。
export const ARENA_R = 44, SPAWN_Y = 24, SPAWN_R = 12, MID_R = 10;
function hash(x, z, s = 0) { let h = (x * 374761393 + z * 668265263 + s * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function smooth(x, z, scale, s) {
  const fx = x / scale, fz = z / scale, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
  const a = hash(x0, z0, s), b = hash(x0 + 1, z0, s), c = hash(x0, z0 + 1, s), d = hash(x0 + 1, z0 + 1, s);
  const u = tx * tx * (3 - 2 * tx), v = tz * tz * (3 - 2 * tz);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function buildMap() {
  const cells = new Map(); // key "x,z" -> [{b,t,type}]
  const blocks = [];       // 繪圖用 [x,y,z,type]
  const add = (x, z, b, t, type, solid = true) => {
    const k = x + ',' + z;
    if (solid) { if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ b, t }); }
    for (let y = b; y < t; y++) blocks.push([x, y, z, type]);
  };
  const ground = new Map();
  const R = ARENA_R;
  for (let x = -R - 3; x <= R + 3; x++) for (let z = -R - 3; z <= R + 3; z++) {
    const r = Math.hypot(x, z);
    if (r > R + 2.5) continue;
    if (r > R) { add(x, z, -2, 16 + (((x + z) & 3) === 0 ? 1 : 0), 'brick'); continue; }
    let h, top;
    if (r < MID_R) { h = 1; top = (Math.abs(x) + Math.abs(z)) % 6 === 0 && r > 3 ? 'rune' : 'obsidian'; }
    else if (r < MID_R + 2) { h = 2; top = 'gold'; }
    else {
      const n = smooth(x, z, 9, 1);
      h = 2 + Math.max(0, Math.floor((r - 16) / 7)) + Math.floor(n * 2.2 * Math.min(1, (r - 12) / 10));
      const s = smooth(x, z, 6, 7);
      top = s > 0.72 ? 'sand' : s < 0.2 ? 'path' : 'grass';
      if (r > 36 && smooth(x, z, 5, 3) > 0.6) { h += 1; top = 'stone'; }
    }
    ground.set(x + ',' + z, h);
    add(x, z, h - 2, h - 1, top === 'grass' ? 'dirt' : top === 'sand' ? 'sand' : 'stone');
    add(x, z, h - 1, h, top);
    // 下方填實（碰撞用，不畫）
    cells.get(x + ',' + z).push({ b: -20, t: h - 2 });
  }
  // 中央空島（重生點）
  for (let x = -SPAWN_R; x <= SPAWN_R; x++) for (let z = -SPAWN_R; z <= SPAWN_R; z++) {
    const r = Math.hypot(x, z);
    if (r > SPAWN_R) continue;
    const depth = Math.max(1, Math.floor((SPAWN_R - r) * 0.9 + hash(x, z, 5) * 2));
    add(x, z, SPAWN_Y - depth, SPAWN_Y - 1, r < SPAWN_R - 1.5 ? 'stone' : 'dirt');
    add(x, z, SPAWN_Y - 1, SPAWN_Y, r < 3 ? 'quartz' : 'grass');
    const gap = Math.min(Math.abs(x), Math.abs(z)) <= 1; // 四個缺口可以跳下去
    if (r > SPAWN_R - 1 && !gap) add(x, z, SPAWN_Y, SPAWN_Y + 1, 'fence');
  }
  // 裝飾：樹、石柱、廢墟
  for (let i = 0; i < 70; i++) {
    const a = hash(i, 0, 11) * Math.PI * 2, r = 15 + hash(i, 1, 11) * (ARENA_R - 19);
    const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), h = ground.get(x + ',' + z);
    if (h == null) continue;
    const kind = hash(i, 2, 11);
    if (kind < 0.55) { // 樹
      const th = 4 + Math.floor(hash(i, 3, 11) * 2), cherry = hash(i, 4, 11) < 0.4;
      add(x, z, h, h + th, 'log');
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 1; dy++) {
        if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) > 3 || (dx === 0 && dz === 0 && dy < 1)) continue;
        if (hash(x + dx, z + dz, h + dy) < 0.12) continue;
        add(x + dx, z + dz, h + th + dy, h + th + dy + 1, cherry ? 'cherry' : 'leaves', false);
      }
    } else if (kind < 0.8) { // 石柱
      const ph = 2 + Math.floor(hash(i, 5, 11) * 4);
      add(x, z, h, h + ph, 'brick');
      if (hash(i, 6, 11) < 0.5) add(x, z, h + ph, h + ph + 1, 'lantern', false);
    } else { // 矮牆
      const dir = hash(i, 7, 11) < 0.5;
      for (let j = -2; j <= 2; j++) { const xx = dir ? x + j : x, zz = dir ? z : z + j, hh = ground.get(xx + ',' + zz); if (hh != null && hash(j, i, 9) > 0.25) add(xx, zz, hh, hh + 1 + (j === 0 ? 1 : 0), 'mossy'); }
    }
  }
  // 空島上的燈籠與樹
  for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { add(x, z, SPAWN_Y, SPAWN_Y + 3, 'log'); add(x, z, SPAWN_Y + 3, SPAWN_Y + 4, 'lantern', false);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) add(x + dx, z + dz, SPAWN_Y + 4, SPAWN_Y + 5, 'cherry', false); }
  const solidAt = new Map(); for (const [k, segs] of cells) solidAt.set(k, segs);
  return { cells: solidAt, blocks };
}

// ───────────────────────── 物理 ─────────────────────────
export const PW = 0.3, PH = 1.8, GRAV = 30, JUMP_V = 9;
export const inSpawn = p => p.y > SPAWN_Y - 2 && Math.hypot(p.x, p.z) < SPAWN_R + 1;
function blocked(map, x, y, z) {
  for (let cx = Math.floor(x - PW); cx <= Math.floor(x + PW); cx++)
    for (let cz = Math.floor(z - PW); cz <= Math.floor(z + PW); cz++) {
      const segs = map.cells.get(cx + ',' + cz); if (!segs) continue;
      for (const s of segs) if (s.t > y + 0.001 && s.b < y + PH - 0.001) return s;
    }
  return null;
}
// e: {x,y,z,vx,vy,vz,onGround}; 輸入: wish {x,z} 已乘上速度
export function stepPhysics(map, e, wishX, wishZ, jump, dt) {
  const accel = e.onGround ? 14 : 3;
  e.vx += (wishX - e.vx) * Math.min(1, accel * dt);
  e.vz += (wishZ - e.vz) * Math.min(1, accel * dt);
  if (jump && e.onGround) { e.vy = JUMP_V; e.onGround = false; }
  e.vy = Math.max(-50, e.vy - GRAV * dt);
  e.hitWall = false;
  for (const ax of ['x', 'z']) {
    const d = (ax === 'x' ? e.vx : e.vz) * dt, old = e[ax];
    e[ax] += d;
    if (blocked(map, e.x, e.y, e.z)) { e[ax] = old; if (ax === 'x') e.vx = 0; else e.vz = 0; e.hitWall = true; }
  }
  e.y += e.vy * dt;
  const s = blocked(map, e.x, e.y, e.z);
  e.onGround = false;
  if (s) {
    if (e.vy <= 0) { e.y = s.t; e.onGround = true; } else e.y = s.b - PH;
    e.vy = 0;
  }
  if (e.y < -30) { e.y = SPAWN_Y; e.x = 0; e.z = 0; }
}
export function groundY(map, x, z, fromY = 99) {
  let best = -20;
  const segs = map.cells.get(Math.floor(x) + ',' + Math.floor(z)) || [];
  for (const s of segs) if (s.t <= fromY + 0.01 && s.t > best) best = s.t;
  return best;
}
// 視線檢查（射線步進）
export function lineClear(map, a, b) {
  const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.ceil(d * 2);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
    const segs = map.cells.get(Math.floor(x) + ',' + Math.floor(z));
    if (segs) for (const s of segs) if (y >= s.b && y < s.t) return false;
  }
  return true;
}

// ───────────────────────── 房間 ─────────────────────────
const BOT_NAMES = ['Kuro_Fang', 'MintyBlade', 'Shiro_Arc', 'NoScopeNeko', 'Tofu_Tank', 'ComboKitsune', 'SakuraSniper', 'Rin_Rush', 'PixelRonin', 'GoldDigga', 'Mochi_Main', 'ZeroPing_Z', 'HayateHeals', 'Yuzu_Yeet', 'LagSwitchLin', 'BentoBrawler'];

export class Arena {
  // hooks: { send(pid,msg), broadcast(msg), onKill(killer,victim,info), onGold(p), onXp(p), rand }
  constructor(hooks, opts = {}) {
    this.h = hooks; this.map = opts.map || buildMap();
    this.players = new Map(); this.nextId = 1; this.t = 0;
    this.coins = new Map(); this.nextCoin = 1; this.coinTimer = 0;
    this.event = null; this.eventTimer = 120 + Math.random() * 60;
    this.botTarget = opts.bots ?? 0; this.botFill = opts.botFill ?? false;
    this.rand = hooks.rand || Math.random;
  }
  join({ name, loadout, gold = 0, xp = 0, prestige = 0, acct = null, bot = false }) {
    const pid = this.nextId++;
    const p = { pid, name: String(name || '玩家').slice(0, 16), loadout: validateLoadout(loadout), gold, xp, prestige, acct, bot,
      x: 0, y: SPAWN_Y, z: 0, yaw: 0, pitch: 0, w: 0, anim: 0, vx: 0, vy: 0, vz: 0, onGround: false,
      hp: MAX_HP, absorb: 0, alive: true, deadUntil: 0, streak: 0, best: 0, kills: 0, deaths: 0, bounty: 0,
      hits: 0, crits: 0, funkyReady: false, lastSwing: 0, lastHurt: -99, lastAttacker: null, assist: new Map(),
      apples: 1, extraArmor: 0, strengthUntil: 0, speedUntil: 0, regenUntil: 0, firstAidAt: -99, blinkAt: -999, joinedAt: this.t };
    this.players.set(pid, p);
    this.h.broadcast({ t: 'join', p: this.pub(p) });
    this.h.send(pid, { t: 'welcome', you: pid, players: [...this.players.values()].map(q => this.pub(q)), coins: [...this.coins.values()], event: this.event && { k: this.event.k, left: this.event.until - this.t } });
    this.sendSelf(p);
    if (!bot) this.balanceBots();
    return pid;
  }
  leave(pid) { const p = this.players.get(pid); if (!p) return; this.players.delete(pid); this.h.broadcast({ t: 'leave', pid }); if (!p.bot) this.balanceBots(); }
  humans() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  balanceBots() {
    if (!this.botFill) return;
    const want = this.humans() === 0 ? 0 : Math.max(0, this.botTarget - this.humans());
    const bots = [...this.players.values()].filter(p => p.bot);
    while (bots.length > want) this.leave(bots.pop().pid);
    for (let i = bots.length; i < want; i++) this.addBot();
  }
  addBot() {
    const used = new Set([...this.players.values()].map(p => p.name));
    const name = BOT_NAMES.find(n => !used.has(n)) || 'Bot' + this.nextId;
    const preset = PRESETS[Math.floor(this.rand() * 3)];
    const pid = this.join({ name, loadout: preset.loadout, bot: true, xp: Math.floor(this.rand() * 20000) });
    const p = this.players.get(pid);
    p.ai = new BotBrain(p, this.rand);
    const a = this.rand() * Math.PI * 2; p.x = Math.cos(a) * 25; p.z = Math.sin(a) * 25; p.y = groundY(this.map, p.x, p.z) + 0.01;
    return pid;
  }
  pub(p) { return { pid: p.pid, name: p.name, bot: p.bot, lv: levelFromXp(p.xp).lv, pr: p.prestige, streak: p.streak, bounty: p.bounty, kills: p.kills, hp: p.hp, alive: p.alive, tier: { sword: tierOf(p.loadout.sword), bow: tierOf(p.loadout.bow), armor: tierOf(p.loadout.armor) } }; }
  sendSelf(p) {
    if (p.bot) return;
    this.h.send(p.pid, { t: 'self', gold: p.gold, xp: p.xp, prestige: p.prestige, hp: p.hp, absorb: p.absorb, apples: p.apples, streak: p.streak, best: p.best, bounty: p.bounty,
      kills: p.kills, deaths: p.deaths, extraArmor: p.extraArmor, strength: Math.max(0, p.strengthUntil - this.t), speed: Math.max(0, p.speedUntil - this.t), loadout: p.loadout,
      blinkCd: Math.max(0, p.blinkAt + blinkCooldown(p.loadout) - this.t) });
  }
  snapshot() {
    const a = [];
    for (const p of this.players.values()) a.push([p.pid, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(2), +p.pitch.toFixed(2), p.w, p.anim, +p.hp.toFixed(1), p.alive ? 1 : 0]);
    return { t: 'snap', s: a, tm: +this.t.toFixed(2) };
  }

  handle(pid, m) {
    const p = this.players.get(pid); if (!p || !m || typeof m !== 'object') return;
    switch (m.t) {
      case 'state': {
        if (!p.alive) return;
        const [x, y, z, yaw, pitch] = (m.s || []).map(Number);
        if (![x, y, z, yaw, pitch].every(Number.isFinite)) return;
        // shortcut: 位置由客戶端決定，只擋明顯瞬移；要防外掛時改成伺服器跑物理
        const jump = Math.hypot(x - p.x, z - p.z);
        if (jump > 12 && !m.tp) return;
        Object.assign(p, { x, y, z, yaw, pitch, w: m.w | 0, anim: m.a | 0 });
        return;
      }
      case 'hit': return this.hit(p, m);
      case 'arrow': this.h.broadcast({ t: 'arrow', pid, p: m.p, v: m.v, n: m.n }); return;
      case 'swing': this.h.broadcast({ t: 'swing', pid }); return;
      case 'use': return this.use(p, m.item);
      case 'buy': return this.buy(p, m.item);
      case 'pick': return this.pick(p, m.c);
      case 'blink': {
        const cd = blinkCooldown(p.loadout);
        if (!cd || this.t < p.blinkAt + cd || !p.alive) return;
        p.blinkAt = this.t; this.sendSelf(p); this.h.send(pid, { t: 'blinkok', p: m.p }); return;
      }
      case 'chat': {
        const text = String(m.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120);
        if (text && this.t - (p.lastChat || -9) > 0.8) { p.lastChat = this.t; this.h.broadcast({ t: 'chat', pid, name: p.name, lv: levelFromXp(p.xp).lv, pr: p.prestige, text }); }
        return;
      }
      case 'loadout': if (inSpawn(p)) { p.loadout = validateLoadout(m.loadout); this.sendSelf(p); this.h.broadcast({ t: 'roster', p: this.pub(p) }); } return;
    }
  }
  hit(att, m) {
    const tgt = this.players.get(m.target | 0);
    if (!tgt || tgt === att || !att.alive || !tgt.alive || inSpawn(tgt) || inSpawn(att)) return;
    const dist = Math.hypot(tgt.x - att.x, tgt.y - att.y, tgt.z - att.z);
    const weapon = m.w === 'bow' ? 'bow' : 'sword';
    if (weapon === 'sword') {
      if (dist > 6 || this.t - att.lastSwing < 0.24) return; // 6 格 = 3 格攻擊距離 + 延遲
      att.lastSwing = this.t;
      att.hits++;
    } else if (dist > 90) return;
    if (this.t - tgt.lastHurt < 0.35 && weapon === 'sword') return; // 無敵幀
    const crit = weapon === 'sword' && !!m.crit;
    if (crit) { att.crits++; }
    const r = computeDamage(att, tgt, { weapon, charge: m.charge, dist, crit, volley: !!m.volley }, this.t);
    att.funkyReady = crit && att.crits % 3 === 0;
    const total = r.dmg + r.trueDmg;
    this.applyDamage(tgt, att, total);
    if (r.reflect > 0) this.applyDamage(att, tgt, r.reflect, true);
    if (weapon === 'sword') {
      let heal = r.heal;
      if (lvl(att.loadout, 'sword', 'combo_heal') && att.hits % 4 === 0) heal += T.combo_heal[lvl(att.loadout, 'sword', 'combo_heal')];
      if (heal > 0 && att.alive) att.hp = Math.min(MAX_HP, att.hp + heal);
    } else {
      const sp = T.sprint_bow[lvl(att.loadout, 'bow', 'sprint_bow')];
      if (sp) att.speedUntil = Math.max(att.speedUntil, this.t + sp);
    }
    if (lvl(tgt.loadout, 'armor', 'peroxide')) tgt.regenUntil = this.t + 3;
    // 斷頭台
    const ex = T.executioner[lvl(att.loadout, 'sword', 'executioner')];
    if (weapon === 'sword' && tgt.alive && ex && tgt.hp <= ex) this.applyDamage(tgt, att, 99, true);
    const dx = tgt.x - att.x, dz = tgt.z - att.z, dl = Math.hypot(dx, dz) || 1, kb = weapon === 'sword' ? 6.5 : 4;
    if (tgt.bot) { tgt.kbx = dx / dl * kb; tgt.kby = 5.5; tgt.kbz = dz / dl * kb; }
    this.h.broadcast({ t: 'hurt', pid: tgt.pid, by: att.pid, dmg: +total.toFixed(2), crit, w: weapon, kb: [dx / dl * kb, 5.5, dz / dl * kb], hp: +tgt.hp.toFixed(1), exec: !tgt.alive && !!ex });
    this.sendSelf(att); this.sendSelf(tgt);
  }
  applyDamage(tgt, att, dmg, silent) {
    if (!tgt.alive) return;
    const ab = Math.min(tgt.absorb, dmg); tgt.absorb -= ab; dmg -= ab;
    tgt.hp -= dmg; tgt.lastHurt = this.t; tgt.lastAttacker = att.pid;
    tgt.assist.set(att.pid, this.t);
    if (tgt.hp <= 0.001) this.kill(att, tgt);
  }
  kill(k, v) {
    v.alive = false; v.hp = 0; v.deadUntil = this.t + 3; v.deaths++;
    const vBounty = v.bounty;
    v.streak = 0; v.bounty = 0; v.extraArmor = 0; v.strengthUntil = 0; v.absorb = 0; v.apples = 1;
    k.streak++; k.kills++; k.best = Math.max(k.best, k.streak);
    const ev = this.event?.k;
    let gold = (10 + Math.min(k.streak, 10) * 2) * (1 + T.gold_boost[lvl(k.loadout, 'armor', 'gold_boost')]);
    if (ev === 'double_gold') gold *= 2;
    gold = Math.round(gold) + vBounty;
    let xp = Math.round((8 + Math.min(k.streak, 15)) * (1 + T.xp_boost[lvl(k.loadout, 'armor', 'xp_boost')]) * (ev === 'xp_frenzy' ? 2 : 1));
    k.gold += gold; k.xp += xp; k.apples = Math.min(5, k.apples + 1);
    if (k.streak >= 5 && k.streak % 5 === 0) k.bounty += 100;
    else if (k.streak > 5) k.bounty += 25;
    if (ev === 'bounty_mad') k.bounty += 100;
    k.bounty = Math.min(5000, k.bounty);
    // 助攻
    for (const [apid, at] of v.assist) {
      const a = this.players.get(apid);
      if (a && a !== k && this.t - at < 12) { const g = Math.round(gold * 0.35); a.gold += g; a.xp += 3; this.h.send(apid, { t: 'assist', name: v.name, gold: g }); this.sendSelf(a); this.h.onGold?.(a); }
    }
    v.assist.clear();
    this.h.broadcast({ t: 'kill', k: k.pid, v: v.pid, gold, xp, bounty: vBounty, streak: k.streak });
    this.h.broadcast({ t: 'roster', p: this.pub(k) }); this.h.broadcast({ t: 'roster', p: this.pub(v) });
    this.sendSelf(k); this.sendSelf(v);
    this.h.onKill?.(k, v, { gold, xp });
  }
  use(p, item) {
    if (!p.alive) return;
    if (item === 'apple' && p.apples > 0) { p.apples--; p.hp = Math.min(MAX_HP, p.hp + 4); p.absorb = Math.max(p.absorb, 4); p.speedUntil = Math.max(p.speedUntil, this.t + 4); }
    else if (item === 'first_aid' && p.firstAid > 0 && this.t - p.firstAidAt > 10) { p.firstAid--; p.firstAidAt = this.t; p.hp = Math.min(MAX_HP, p.hp + 8); }
    else return;
    this.h.broadcast({ t: 'used', pid: p.pid, item }); this.sendSelf(p);
  }
  buy(p, item) {
    const s = SHOP[item]; if (!s || p.gold < s.price || !p.alive) return this.h.send(p.pid, { t: 'msg', text: '金幣不足', bad: true });
    if (item === 'diamond_chest') { if (p.chest) return; p.chest = 1; p.extraArmor += 0.08; }
    else if (item === 'diamond_boots') { if (p.boots) return; p.boots = 1; p.extraArmor += 0.04; }
    else if (item === 'apple') p.apples = Math.min(8, p.apples + 1);
    else if (item === 'strength') p.strengthUntil = this.t + 30;
    else if (item === 'first_aid') p.firstAid = Math.min(3, (p.firstAid || 0) + 1);
    p.gold -= s.price;
    this.h.send(p.pid, { t: 'msg', text: `購買了 ${s.name}（-${s.price}g）` });
    this.sendSelf(p); this.h.onGold?.(p);
  }
  pick(p, cid) {
    const c = this.coins.get(cid | 0); if (!c || !p.alive) return;
    if (Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) > 3) return;
    this.coins.delete(c.id);
    const g = Math.round(c.v * (1 + T.gold_boost[lvl(p.loadout, 'armor', 'gold_boost')]));
    p.gold += g; this.h.broadcast({ t: 'coingone', c: c.id, pid: p.pid, g }); this.sendSelf(p); this.h.onGold?.(p);
  }
  spawnCoin() {
    const a = this.rand() * Math.PI * 2, r = 2 + this.rand() * (MID_R - 3);
    const c = { id: this.nextCoin++, x: +(Math.cos(a) * r).toFixed(2), y: 1, z: +(Math.sin(a) * r).toFixed(2), v: 4 + Math.floor(this.rand() * 9) };
    this.coins.set(c.id, c); this.h.broadcast({ t: 'coin', c });
  }
  tick(dt) {
    this.t += dt;
    runTimers(this);
    // 事件
    if (this.event && this.t > this.event.until) { this.h.broadcast({ t: 'event', k: null }); this.event = null; this.eventTimer = 150 + this.rand() * 120; }
    if (!this.event && (this.eventTimer -= dt) <= 0 && this.players.size > 0) {
      const keys = Object.keys(EVENTS), k = keys[Math.floor(this.rand() * keys.length)];
      this.event = { k, until: this.t + EVENTS[k].dur }; this.h.broadcast({ t: 'event', k, left: EVENTS[k].dur });
    }
    // 金錠
    const rush = this.event?.k === 'gold_rush';
    if ((this.coinTimer -= dt) <= 0) { this.coinTimer = rush ? 0.4 : 3.5; if (this.coins.size < (rush ? 40 : 10)) this.spawnCoin(); }
    for (const p of this.players.values()) {
      if (!p.alive) {
        if (this.t >= p.deadUntil) {
          p.alive = true; p.hp = MAX_HP; p.chest = 0; p.boots = 0; p.firstAid = 0;
          const a = this.rand() * Math.PI * 2; p.x = Math.cos(a) * 4; p.z = Math.sin(a) * 4; p.y = SPAWN_Y; p.vx = p.vy = p.vz = 0;
          this.h.broadcast({ t: 'respawn', pid: p.pid, p: [p.x, p.y, p.z] }); this.sendSelf(p);
        }
        continue;
      }
      // 回血：回春附魔 + 脫戰自然回復
      let regen = 0;
      if (this.t < p.regenUntil) regen += T.peroxide[lvl(p.loadout, 'armor', 'peroxide')];
      if (this.t - p.lastHurt > 6) regen += 0.5;
      if (inSpawn(p)) regen += 4;
      if (regen && p.hp < MAX_HP) { p.hp = Math.min(MAX_HP, p.hp + regen * dt); if (!p.bot && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.sendSelf(p); }
      if (p.ai) p.ai.update(this, dt);
    }
  }
}

// ───────────────────────── AI ─────────────────────────
export class BotBrain {
  constructor(p, rand) { this.p = p; this.rand = rand; this.target = null; this.retarget = 0; this.strafe = 1; this.strafeT = 0; this.draw = 0; this.skill = 0.55 + rand() * 0.4; this.jumpT = 0; this.wander = null; }
  update(arena, dt) {
    const p = this.p, map = arena.map, R = this.rand;
    if ((this.retarget -= dt) <= 0) {
      this.retarget = 0.8 + R();
      let best = null, bd = 1e9;
      for (const q of arena.players.values()) {
        if (q === p || !q.alive || inSpawn(q)) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z) - q.bounty * 0.01 - (q.lastAttacker === p.pid ? 5 : 0) - (p.lastAttacker === q.pid ? 8 : 0);
        if (d < bd) { bd = d; best = q; }
      }
      this.target = best;
    }
    let wx = 0, wz = 0, jump = false;
    const sp = moveSpeed(p.loadout) * (arena.t < p.speedUntil ? 1.2 : 1) * (0.88 + this.skill * 0.12);
    const t = this.target && arena.players.get(this.target.pid) === this.target && this.target.alive ? this.target : null;
    const archer = p.loadout.bow.some(e => e[0] === 'overcharge' || e[0] === 'sniper');
    if (inSpawn(p)) { // 走到邊緣跳下去
      if (!this.wander) { const a = Math.floor(R() * 4) * Math.PI / 2; this.wander = { x: Math.cos(a) * 20, z: Math.sin(a) * 20 }; }
      const dx = this.wander.x - p.x, dz = this.wander.z - p.z, d = Math.hypot(dx, dz) || 1;
      wx = dx / d * sp; wz = dz / d * sp; p.yaw = Math.atan2(-dx, -dz); p.w = 0;
    } else if (t) {
      this.wander = null;
      const dx = t.x - p.x, dz = t.z - p.z, dy = (t.y + 1.5) - (p.y + 1.6), d = Math.hypot(dx, dz) || 1;
      const aimErr = (1 - this.skill) * 0.25;
      p.yaw = Math.atan2(-dx, -dz) + (R() - 0.5) * aimErr; p.pitch = Math.atan2(dy, d);
      if ((this.strafeT -= dt) <= 0) { this.strafeT = 0.4 + R() * 1.2; this.strafe = R() < 0.5 ? -1 : 1; }
      const lowHp = p.hp < 7 && p.apples > 0;
      if (lowHp && arena.t - (p.lastApple || 0) > 2) { p.lastApple = arena.t; arena.use(p, 'apple'); }
      const wantBow = archer ? d > 6 : d > 14 && d < 40;
      p.w = wantBow ? 1 : 0;
      if (wantBow) {
        const sx = -dz / d * this.strafe, sz = dx / d * this.strafe;
        const keep = archer ? (d < 14 ? -1 : d > 26 ? 1 : 0) : 1;
        wx = (dx / d * keep + sx * 0.8) * sp; wz = (dz / d * keep + sz * 0.8) * sp;
        this.draw += dt; p.anim = 2;
        if (this.draw >= drawTime(p.loadout) * (1 + R() * 0.3) && lineClear(map, { x: p.x, y: p.y + 1.6, z: p.z }, { x: t.x, y: t.y + 1.2, z: t.z })) {
          this.draw = 0; p.anim = 0;
          // 預判 + 失誤
          const miss = R() > this.skill * 0.85 ? 1 : 0;
          const lead = d / 45, ax = t.x + (t.vx || 0) * lead + miss * (R() - 0.5) * 6, az = t.z + (t.vz || 0) * lead + miss * (R() - 0.5) * 6;
          const n = volleyCount(p.loadout);
          arena.h.broadcast({ t: 'arrow', pid: p.pid, p: [p.x, p.y + 1.5, p.z], v: [(ax - p.x) / d * 45, (t.y + 1 - p.y - 1.5) / d * 45 + d * 0.33, (az - p.z) / d * 45], n, bot: 1 });
          if (!miss) { const hits = 1 + Math.floor(R() * n); for (let i = 0; i < hits; i++) setTimeoutSafe(arena, d / 45, () => arena.hit(p, { target: t.pid, w: 'bow', charge: 1, volley: n > 1 })); }
        }
      } else {
        this.draw = 0; p.anim = 0;
        const sx = -dz / d * this.strafe, sz = dx / d * this.strafe;
        const close = d < 2.2 ? -0.3 : 1;
        wx = (dx / d * close + sx * 0.45) * sp; wz = (dz / d * close + sz * 0.45) * sp;
        const cps = 5 + this.skill * 6;
        if (d < 3.2 && Math.abs(dy) < 2.5 && R() < cps * dt) {
          const crit = !p.onGround && p.vy < 0;
          arena.h.broadcast({ t: 'swing', pid: p.pid });
          if (R() < 0.55 + this.skill * 0.4) arena.hit(p, { target: t.pid, w: 'sword', crit });
        }
        if (d < 4 && p.onGround && R() < 1.5 * dt) jump = true; // 跳砍
      }
    } else {
      p.w = 0; p.anim = 0;
      if (!this.wander || Math.hypot(this.wander.x - p.x, this.wander.z - p.z) < 2) { const a = R() * 6.28, r = R() * 30; this.wander = { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
      const dx = this.wander.x - p.x, dz = this.wander.z - p.z, d = Math.hypot(dx, dz) || 1;
      wx = dx / d * sp * 0.6; wz = dz / d * sp * 0.6; p.yaw = Math.atan2(-dx, -dz);
    }
    if (p.hitWall && p.onGround) jump = true;
    if (p.kbx) { p.vx += p.kbx; p.vz += p.kbz; p.vy = Math.max(p.vy, p.kby); p.onGround = false; p.kbx = p.kbz = p.kby = 0; }
    stepPhysics(map, p, wx, wz, jump, dt);
    if (Math.hypot(p.x, p.z) > ARENA_R - 1) { const a = Math.atan2(p.z, p.x); p.x = Math.cos(a) * (ARENA_R - 1); p.z = Math.sin(a) * (ARENA_R - 1); }
  }
}
function setTimeoutSafe(arena, delay, fn) { (arena.timers ||= []).push({ at: arena.t + delay, fn }); }
function runTimers(arena) { if (!arena.timers) return; const due = arena.timers.filter(x => x.at <= arena.t); arena.timers = arena.timers.filter(x => x.at > arena.t); due.forEach(x => x.fn()); }
