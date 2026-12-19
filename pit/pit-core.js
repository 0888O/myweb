// 08PIT 核心：附魔、傷害、地圖、物理、房間邏輯、AI。
// 前端 (myweb/pit/pit-core.js) 與後端 (pit-api/src/pit-core.js) 必須是同一份檔案，test 會檢查。

// ───────────────────────── 附魔 ─────────────────────────
// 效果數值參考 pit.wiki，名稱為原創。lv 陣列索引 = 等級 (0 未使用)；心 = 2 HP
export const ENCHANTS = {
  // ── 劍 ──
  sharp:        { slot: 'sword', rare: false, name: '鋒銳',     desc: l => `近戰傷害 +${[0, 4, 7, 12][l]}%` },
  combo_dmg:    { slot: 'sword', rare: false, name: '連擊重擊', desc: l => `每第 ${[0, 4, 3, 3][l]} 擊傷害 +${[0, 20, 30, 45][l]}%` },
  combo_heal:   { slot: 'sword', rare: false, name: '連擊回生', desc: l => `每第 4 擊回復 ${[0, 0.8, 1.6, 2.4][l]} 心` },
  lifesteal:    { slot: 'sword', rare: false, name: '吸血',     desc: l => `回復造成傷害的 ${[0, 4, 8, 13][l]}%（每擊最多 1.5 心）` },
  punisher:     { slot: 'sword', rare: false, name: '懲戒',     desc: l => `對血量低於 50% 的目標 +${[0, 6, 12, 18][l]}%` },
  king_slayer:  { slot: 'sword', rare: false, name: '弒王',     desc: l => `對血量高於 50% 的目標 +${[0, 7, 13, 20][l]}%` },
  pain_focus:   { slot: 'sword', rare: false, name: '痛覺專注', desc: l => `自己每少 1 心，傷害 +${[0, 1, 2, 5][l]}%` },
  bounty_hunt:  { slot: 'sword', rare: false, name: '賞金收割', desc: l => `對有懸賞的玩家 +${[0, 7, 15, 25][l]}%` },
  guts:         { slot: 'sword', rare: false, name: '膽識',     desc: l => `擊殺回復 ${[0, 0.25, 0.5, 1][l]} 心` },
  speedy_kill:  { slot: 'sword', rare: false, name: '殺戮疾行', desc: l => `擊殺後獲得速度 ${[0, 4, 7, 12][l]} 秒` },
  gold_strike:  { slot: 'sword', rare: false, name: '擊金',     desc: l => `每次命中 +${l}g（冷卻 1 秒）` },
  executioner:  { slot: 'sword', rare: true,  name: '斷頭台',   desc: l => `目標低於 ${[0, 1, 1.5, 2][l]} 心時直接斬殺` },
  thunder:      { slot: 'sword', rare: true,  name: '雷霆連擊', desc: l => `每第 ${[0, 5, 4, 4][l]} 擊落雷，造成 ${[0, 1, 1.5, 2][l]} 心真實傷害` },
  billionaire:  { slot: 'sword', rare: true,  name: '富豪',     desc: l => `傷害 +${[0, 33, 67, 100][l]}%，每擊花費 ${[0, 100, 200, 350][l]}g` },
  knock:        { slot: 'sword', rare: true,  name: '重擊退',   desc: l => `擊退距離 +${[0, 3, 6, 9][l]} 格` },
  frenzy:       { slot: 'sword', rare: true,  name: '狂熱',     desc: l => `每連殺 1 次傷害 +${[0, 1, 2, 3][l]}%（最多 15 次）` },
  // ── 弓 ──
  fletching:    { slot: 'bow', rare: false, name: '羽箭',     desc: l => `箭矢傷害 +${[0, 7, 12, 20][l]}%` },
  sniper:       { slot: 'bow', rare: false, name: '狙擊',     desc: l => `24 格外傷害 +${[0, 9, 18, 30][l]}%` },
  spammer:      { slot: 'bow', rare: false, name: '近射',     desc: l => `8 格內傷害 +${[0, 9, 15, 21][l]}%` },
  quiver:       { slot: 'bow', rare: false, name: '無底箭袋', desc: l => `射中後獲得 ${[0, 1, 3, 8][l]} 支箭` },
  parasite:     { slot: 'bow', rare: false, name: '寄生',     desc: l => `射中後回復 ${[0, 0.25, 0.5, 1][l]} 心` },
  chipping:     { slot: 'bow', rare: false, name: '削骨',     desc: l => `每支箭額外 ${[0, 0.5, 1, 1.5][l]} 心真實傷害` },
  quick_draw:   { slot: 'bow', rare: false, name: '疾弦',     desc: l => `拉弓時間 -${[0, 15, 30, 45][l]}%` },
  sprint_bow:   { slot: 'bow', rare: false, name: '疾風箭',   desc: l => `射中後獲得速度 ${[0, 1, 2, 3][l]} 秒` },
  piercer:      { slot: 'bow', rare: false, name: '破甲箭',   desc: l => `無視目標 ${[0, 25, 50, 75][l]}% 護甲` },
  volley:       { slot: 'bow', rare: true,  name: '散射',     desc: l => `一次射出 ${[0, 3, 4, 5][l]} 支箭，不額外耗箭` },
  blink_bow:    { slot: 'bow', rare: true,  name: '瞬影弓',   desc: l => `蹲下射箭會傳送到落點，冷卻 ${[0, 90, 45, 20][l]} 秒` },
  overcharge:   { slot: 'bow', rare: true,  name: '巨弓',     desc: l => `一拉即滿弓，傷害 ${[0, 85, 90, 100][l]}%` },
  explosive:    { slot: 'bow', rare: true,  name: '爆裂箭',   desc: l => `命中爆炸，額外 ${[0, 0.5, 1, 1.5][l]} 心真實傷害＋強力擊退` },
  // ── 護褲 ──
  guard:        { slot: 'armor', rare: false, name: '守護',     desc: l => `受到傷害 -${[0, 4, 6, 10][l]}%` },
  ring_armor:   { slot: 'armor', rare: false, name: '箭盾',     desc: l => `受到箭矢傷害 -${[0, 20, 40, 60][l]}%` },
  david:        { slot: 'armor', rare: false, name: '以小搏大', desc: l => `受到有懸賞玩家的傷害 -${[0, 15, 25, 40][l]}%` },
  last_stand:   { slot: 'armor', rare: false, name: '背水',     desc: l => `低於 3 心時受到傷害 -${[0, 10, 20, 30][l]}%` },
  hearts:       { slot: 'armor', rare: false, name: '強心',     desc: l => `最大生命 +${[0, 0.25, 0.5, 1][l]} 心` },
  peroxide:     { slot: 'armor', rare: false, name: '回春',     desc: l => `被打中時每秒回復 ${[0, 0.25, 0.4, 0.6][l]} 心，持續 3 秒` },
  golden_heart: { slot: 'armor', rare: false, name: '金心',     desc: l => `擊殺獲得 ${[0, 0.5, 1, 2][l]} 顆吸收心` },
  speed_pants:  { slot: 'armor', rare: false, name: '疾行',     desc: l => `移動速度 +${[0, 5, 10, 20][l]}%` },
  gold_boost:   { slot: 'armor', rare: false, name: '淘金',     desc: l => `擊殺金幣 +${[0, 15, 30, 45][l]}%` },
  gold_bump:    { slot: 'armor', rare: false, name: '金幣加碼', desc: l => `擊殺金幣 +${[0, 4, 8, 12][l]}g` },
  xp_boost:     { slot: 'armor', rare: false, name: '博學',     desc: l => `擊殺經驗 +${[0, 10, 20, 30][l]}%` },
  xp_bump:      { slot: 'armor', rare: false, name: '經驗加碼', desc: l => `擊殺經驗 +${[0, 2, 4, 6][l]}` },
  pebble:       { slot: 'armor', rare: false, name: '撿金',     desc: l => `撿金錠 +${[0, 10, 20, 30][l]}g` },
  mirror:       { slot: 'armor', rare: true,  name: '鏡反',     desc: l => `反彈 ${[0, 25, 50, 75][l]}% 受到的真實傷害` },
  phoenix:      { slot: 'armor', rare: true,  name: '鳳凰',     desc: l => `每條命一次：致命傷害時改成回滿血${l > 1 ? `，並 ${[0, 0, 10, 30][l]}% 傷害 12 秒` : ''}` },
  solitude:     { slot: 'armor', rare: true,  name: '孤狼',     desc: l => `7 格內不超過 ${l >= 3 ? 2 : 1} 名玩家時，受到傷害 -${[0, 40, 50, 60][l]}%` },
  wrath:        { slot: 'armor', rare: true,  name: '不朽',     desc: l => `連殺 ${[0, 5, 4, 3][l]} 次以上時受到傷害 -20%` },
};
const T = {
  sharp: [0, .04, .07, .12], combo_dmg: [0, .2, .3, .45], combo_dmg_n: [0, 4, 3, 3], combo_heal: [0, 1.6, 3.2, 4.8], lifesteal: [0, .04, .08, .13],
  punisher: [0, .06, .12, .18], king_slayer: [0, .07, .13, .2], pain_focus: [0, .01, .02, .05], bounty_hunt: [0, .07, .15, .25],
  guts: [0, .5, 1, 2], speedy_kill: [0, 4, 7, 12], gold_strike: [0, 1, 2, 3], executioner: [0, 2, 3, 4],
  thunder: [0, 2, 3, 4], thunder_n: [0, 5, 4, 4], billionaire: [0, .33, .67, 1], billionaire_cost: [0, 100, 200, 350], knock: [0, 3, 6, 9], frenzy: [0, .01, .02, .03],
  fletching: [0, .07, .12, .2], sniper: [0, .09, .18, .3], spammer: [0, .09, .15, .21], quiver: [0, 1, 3, 8], parasite: [0, .5, 1, 2],
  chipping: [0, 1, 2, 3], quick_draw: [0, .15, .3, .45], sprint_bow: [0, 1, 2, 3], piercer: [0, .25, .5, .75],
  volley: [0, 3, 4, 5], blink_bow: [0, 90, 45, 20], overcharge: [0, .85, .9, 1], explosive: [0, 1, 2, 3],
  guard: [0, .04, .06, .1], ring_armor: [0, .2, .4, .6], david: [0, .15, .25, .4], last_stand: [0, .1, .2, .3], hearts: [0, .5, 1, 2],
  peroxide: [0, .5, .8, 1.2], golden_heart: [0, 1, 2, 4], speed_pants: [0, .05, .1, .2], gold_boost: [0, .15, .3, .45], gold_bump: [0, 4, 8, 12],
  xp_boost: [0, .1, .2, .3], xp_bump: [0, 2, 4, 6], pebble: [0, 10, 20, 30], mirror: [0, .25, .5, .75], phoenix: [0, 0, .1, .3],
  solitude: [0, .4, .5, .6], wrath: [0, 5, 4, 3],
};
export const SLOTS = { sword: '神秘之劍', bow: '神秘之弓', armor: '神秘護褲' };
export const MAX_ENCH = 3;      // 每件最多 3 個附魔
export const MAX_TOKENS = 8;    // 每件等級總和上限（階級 III）
export const MAX_RARE = 1;      // 每件最多 1 個稀有附魔
export const tierOf = item => { const t = item.reduce((s, e) => s + e[1], 0); return t >= 6 ? 3 : t >= 3 ? 2 : t > 0 ? 1 : 0; };

export const PRESETS = [
  { key: 'default', name: '預設套裝', color: '#ffb020', loadout: {
    sword: [['combo_heal', 3], ['lifesteal', 3], ['executioner', 2]],
    bow:   [['volley', 3], ['fletching', 3], ['quiver', 2]],
    armor: [['guard', 3], ['gold_boost', 3], ['golden_heart', 2]] } },
  { key: 'miles', name: 'xxmilesgunnerxx（暫定）', color: '#7dffb0', loadout: {
    sword: [['sharp', 3], ['lifesteal', 3], ['bounty_hunt', 2]],
    bow:   [['overcharge', 3], ['fletching', 3], ['parasite', 2]],
    armor: [['guard', 3], ['last_stand', 3], ['gold_boost', 2]] } },
  { key: 'gunner', name: '神射手', color: '#4fc3ff', loadout: {
    sword: [['sharp', 3], ['bounty_hunt', 2]],
    bow:   [['overcharge', 3], ['sniper', 3], ['quiver', 2]],
    armor: [['speed_pants', 3], ['ring_armor', 3], ['xp_boost', 2]] } },
  { key: 'berserker', name: '狂戰士', color: '#ff4a5a', loadout: {
    sword: [['frenzy', 3], ['combo_dmg', 3], ['king_slayer', 2]],
    bow:   [['blink_bow', 3], ['fletching', 3], ['spammer', 2]],
    armor: [['wrath', 3], ['guard', 3], ['david', 2]] } },
  { key: 'newbie', name: '新手', color: '#9aa4b8', loadout: { sword: [['sharp', 1]], bow: [['fletching', 1]], armor: [['guard', 1]] } },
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
export const ench = (loadout, slot, key) => T[key][lvl(loadout, slot, key)];

// ───────────────────────── 等級 / 數值 ─────────────────────────
// 護甲照 Minecraft：每點 4%。預設 鎖鏈胸甲 5 + 皮褲 2 + 鎖鏈靴 1 = 8 點 = 32%
export const MAX_HP = 20, BASE_ARMOR = 0.32;
export const maxHpOf = loadout => MAX_HP + T.hearts[lvl(loadout, 'armor', 'hearts')];
// 經驗表：每 10 級一段，轉生 0 共 65,950 XP 升到 120（同 pit.wiki）
const XP_BRACKET = [15, 30, 50, 75, 125, 300, 600, 800, 900, 1000, 1200, 1500];
const PRESTIGE_MULT = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18];
export const xpForLevel = (lv, pr = 0) => Math.ceil(XP_BRACKET[Math.floor((lv - 1) / 10)] * PRESTIGE_MULT[Math.min(20, pr)]);
export function levelFromXp(xp, pr = 0) { let lv = 1; while (lv < 120 && xp >= xpForLevel(lv, pr)) { xp -= xpForLevel(lv, pr); lv++; } return { lv, rest: xp, need: xpForLevel(Math.min(lv, 119), pr) }; }
const PRESTIGE_G = [10000, 20000, 20000, 20000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 90000, 100000, 125000, 150000, 175000, 200000, 250000, 300000, 350000];
export const PRESTIGE_GOLD = pr => PRESTIGE_G[Math.min(20, pr)];
export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
export const levelColor = lv => ['#aaaaaa', '#5b9cff', '#3ad1c6', '#47d65a', '#e8e84a', '#ffaa22', '#ff5555', '#d24bff', '#ff6bd6', '#ffffff', '#ffffff', '#55ffff', '#55ffff'][Math.min(12, Math.floor(lv / 10))];

export const SHOP = {
  diamond_sword: { name: '鑽石劍',   price: 150, desc: '劍基礎傷害 7→8，對懸賞玩家 +20%（死亡消失）' },
  diamond_chest: { name: '鑽石胸甲', price: 500, desc: '護甲 +3 點（+12%，死亡消失）' },
  diamond_boots: { name: '鑽石靴子', price: 300, desc: '護甲 +2 點（+8%，死亡消失）' },
  first_aid:     { name: '急救蛋',   price: 200, desc: '右鍵立刻回復 4 心，冷卻 10 秒' },
  arrows:        { name: '箭 ×16',  price: 20,  desc: '補充 16 支箭（最多 128）' },
};

export const EVENTS = {
  double:     { name: '雙倍獎勵', desc: '擊殺金幣與經驗 ×2', dur: 90 },
  gold_rush:  { name: '金礦雨',   desc: '坑中央大量掉落金錠', dur: 45 },
  all_bounty: { name: '全員懸賞', desc: '每個人都被掛上 200g 懸賞', dur: 30 },
  king_mid:   { name: '坑心之王', desc: '站在坑中央擊殺，獎勵 ×4', dur: 90 },
};

// ───────────────────────── 傷害計算 ─────────────────────────
// att/tgt: arena 玩家物件；ctx: { weapon, charge, dist, crit, bill, nearby }
export function computeDamage(att, tgt, ctx, now = 0) {
  let dmg, pierce = 0, trueDmg = 0;
  if (ctx.weapon === 'fist') dmg = ctx.crit ? 1.5 : 1; // 空手
  else if (ctx.weapon === 'sword') {
    dmg = (att.dsword ? 8 : 7) * (ctx.crit ? 1.5 : 1);
    let add = L(att, 'sword', 'sharp');
    const half = (tgt.maxHp || MAX_HP) / 2;
    if (tgt.hp < half) add += L(att, 'sword', 'punisher'); else add += L(att, 'sword', 'king_slayer');
    if (tgt.bounty > 0) add += L(att, 'sword', 'bounty_hunt') + (att.dsword ? 0.2 : 0);
    add += L(att, 'sword', 'pain_focus') * Math.max(0, ((att.maxHp || MAX_HP) - att.hp) / 2);
    const cn = T.combo_dmg_n[lvl(att.loadout, 'sword', 'combo_dmg')];
    if (cn && att.hits % cn === 0) add += L(att, 'sword', 'combo_dmg');
    add += L(att, 'sword', 'frenzy') * Math.min(att.streak, 15);
    if (ctx.bill) add += L(att, 'sword', 'billionaire');
    dmg *= 1 + add;
    const tn = T.thunder_n[lvl(att.loadout, 'sword', 'thunder')];
    if (tn && att.hits % tn === 0) trueDmg += L(att, 'sword', 'thunder');
  } else {
    const ov = lvl(att.loadout, 'bow', 'overcharge');
    const charge = ov ? T.overcharge[ov] : Math.max(0.1, Math.min(1, ctx.charge || 0));
    dmg = 9 * charge;
    let add = L(att, 'bow', 'fletching');
    if ((ctx.dist || 0) >= 24) add += L(att, 'bow', 'sniper');
    if ((ctx.dist || 99) <= 8) add += L(att, 'bow', 'spammer');
    dmg *= 1 + add;
    pierce = L(att, 'bow', 'piercer');
    trueDmg += L(att, 'bow', 'chipping') + L(att, 'bow', 'explosive');
    dmg *= 1 - L(tgt, 'armor', 'ring_armor');
  }
  if (now < att.strengthUntil) dmg *= 1 + (att.strengthMul || 0.2);
  if (tgt.anim === 3) dmg *= 0.5; // 右鍵格擋
  let red = BASE_ARMOR + (tgt.extraArmor || 0) + L(tgt, 'armor', 'guard');
  if (tgt.hp < 6) red += L(tgt, 'armor', 'last_stand');
  if (att.bounty > 0) red += L(tgt, 'armor', 'david');
  if (lvl(tgt.loadout, 'armor', 'wrath') && tgt.streak >= T.wrath[lvl(tgt.loadout, 'armor', 'wrath')]) red += 0.2;
  const sol = lvl(tgt.loadout, 'armor', 'solitude');
  if (sol && (ctx.nearby ?? 99) <= (sol >= 3 ? 2 : 1)) red += T.solitude[sol];
  red = Math.min(0.8, red) * (1 - pierce);
  dmg = dmg * (1 - red);
  const reflect = trueDmg * L(tgt, 'armor', 'mirror');
  return { dmg: Math.round(dmg * 100) / 100, trueDmg, reflect, heal: ctx.weapon === 'sword' ? Math.min(3, dmg * L(att, 'sword', 'lifesteal')) : 0 };
}
export const drawTime = loadout => 1.0 * (1 - T.quick_draw[lvl(loadout, 'bow', 'quick_draw')]);
export const WALK = 4.317, SPRINT = 5.612;
export const moveSpeed = (loadout, sprint = true) => (sprint ? SPRINT : WALK) * (1 + T.speed_pants[lvl(loadout, 'armor', 'speed_pants')]);
export const START_ARROWS = 32, EAT_TIME = 1.6, COMBAT_TIME = 6, CMD_COOLDOWN = 10;
export const blinkCooldown = loadout => T.blink_bow[lvl(loadout, 'bow', 'blink_bow')];
export const volleyCount = loadout => T.volley[lvl(loadout, 'bow', 'volley')] || 1;

// ───────────────────────── 地圖 ─────────────────────────
// 每格 (x,z) 一串實心區段 [底, 頂]；方塊種類另存給繪圖用。
export const ARENA_R = 44, SPAWN_Y = 24, SPAWN_R = 12, MID_R = 10, HOLE_R = 3.6;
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
    if (r < HOLE_R) continue; // 中央洞口：從這裡跳進坑
    add(x, z, SPAWN_Y - depth, SPAWN_Y - 1, r < HOLE_R + 1 ? 'gold' : r < SPAWN_R - 1.5 ? 'stone' : 'dirt');
    add(x, z, SPAWN_Y - 1, SPAWN_Y, r < HOLE_R + 1 ? 'gold' : r < HOLE_R + 2.5 ? 'quartz' : 'grass');
    if (r > SPAWN_R - 1) add(x, z, SPAWN_Y, SPAWN_Y + 3, 'glass'); // 四周玻璃牆，只能從洞下去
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
  // 快速下墜時分段檢查，免得一步跨過整格地板（伺服器 20Hz 時一步可達 2.5 格）
  const n = Math.max(1, Math.ceil(Math.abs(e.vy * dt) / 0.45));
  e.onGround = false;
  for (let i = 0; i < n; i++) {
    e.y += e.vy * dt / n;
    const s = blocked(map, e.x, e.y, e.z);
    if (s) { if (e.vy <= 0) { e.y = s.t; e.onGround = true; } else e.y = s.b - PH; e.vy = 0; break; }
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
      hp: MAX_HP, maxHp: MAX_HP, absorb: 0, alive: true, streak: 0, best: 0, kills: 0, deaths: 0, bounty: 0,
      hits: 0, lastSwing: 0, lastHurt: -99, lastAttacker: null, assist: new Map(),
      apples: 0, arrows: START_ARROWS, lastArrow: -99, extraArmor: 0, strengthUntil: 0, speedUntil: 0, regenUntil: 0, regen2Until: 0, firstAidAt: -99, blinkAt: -999, joinedAt: this.t };
    p.maxHp = p.hp = maxHpOf(p.loadout);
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
  pub(p) { return { pid: p.pid, name: p.name, bot: p.bot, lv: levelFromXp(p.xp, p.prestige).lv, pr: p.prestige, streak: p.streak, bounty: p.bounty, kills: p.kills, hp: p.hp, alive: p.alive, tier: { sword: tierOf(p.loadout.sword), bow: tierOf(p.loadout.bow), armor: tierOf(p.loadout.armor) } }; }
  sendSelf(p) {
    if (p.bot) return;
    this.h.send(p.pid, { t: 'self', gold: p.gold, xp: p.xp, prestige: p.prestige, hp: p.hp, maxHp: p.maxHp, absorb: p.absorb, dsword: p.dsword || 0, apples: p.apples, arrows: p.arrows, firstAid: p.firstAid || 0, chest: p.chest || 0, boots: p.boots || 0, streak: p.streak, best: p.best, bounty: p.bounty,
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
      case 'arrow': {
        if (!p.alive || p.arrows <= 0) return;
        p.arrows--; p.lastArrow = this.t; this.sendSelf(p);
        this.h.broadcast({ t: 'arrow', pid, p: m.p, v: m.v, n: m.n }); return;
      }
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
        if (text.startsWith('/')) return this.command(p, text.toLowerCase());
        if (text && this.t - (p.lastChat || -9) > 0.8) { p.lastChat = this.t; this.h.broadcast({ t: 'chat', pid, name: p.name, lv: levelFromXp(p.xp, p.prestige).lv, pr: p.prestige, text }); }
        return;
      }
      case 'loadout': if (inSpawn(p)) { p.loadout = validateLoadout(m.loadout); p.maxHp = maxHpOf(p.loadout); p.hp = Math.min(p.hp, p.maxHp); this.sendSelf(p); this.h.broadcast({ t: 'roster', p: this.pub(p) }); } return;
    }
  }
  // 指令（照 pit.wiki）：/spawn、/respawn 傳送回重生點（戰鬥中不能用），/oof 立刻死亡；兩者共用 10 秒冷卻
  command(p, text) {
    const say = (t, bad) => this.h.send(p.pid, { t: 'msg', text: t, bad });
    const cmd = text.split(/\s+/)[0];
    if (cmd !== '/spawn' && cmd !== '/respawn' && cmd !== '/oof') return say('指令：/spawn（或 /respawn）回重生點、/oof 立刻死亡', true);
    if (!p.alive) return;
    const cd = CMD_COOLDOWN - (this.t - (p.lastCmd ?? -99));
    if (cd > 0) return say(`指令冷卻中，還要 ${Math.ceil(cd)} 秒`, true);
    if (cmd === '/oof') {
      p.lastCmd = this.t;
      const k = this.players.get(p.lastAttacker);
      if (k && k !== p && this.t - p.lastHurt < COMBAT_TIME) return this.kill(k, p); // 戰鬥中自殺，擊殺算給最後打你的人
      return this.die(p);
    }
    if (inSpawn(p)) return say('你已經在重生點了', true);
    const fight = COMBAT_TIME - (this.t - Math.max(p.lastHurt, p.lastCombat ?? -99));
    if (fight > 0) return say(`戰鬥中不能回重生點，還要 ${Math.ceil(fight)} 秒`, true);
    p.lastCmd = this.t;
    this.teleportSpawn(p);
    say('已傳送回重生點');
  }
  teleportSpawn(p) {
    for (let i = 0; i < 30; i++) { // 找一個不會卡進牆或燈柱的位置
      const a = this.rand() * Math.PI * 2, r = HOLE_R + 2 + this.rand() * (SPAWN_R - HOLE_R - 5.5);
      p.x = Math.cos(a) * r; p.z = Math.sin(a) * r;
      if (!blocked(this.map, p.x, SPAWN_Y, p.z)) break;
    }
    p.y = SPAWN_Y; p.vx = p.vy = p.vz = 0;
    if (p.ai) p.ai.wander = null;
    this.h.broadcast({ t: 'respawn', pid: p.pid, p: [p.x, p.y, p.z] });
  }
  die(v) { // 沒有擊殺者的死亡（/oof）
    v.hp = 0; v.deaths++; v.streak = 0; v.bounty = 0; v.assist.clear();
    this.h.broadcast({ t: 'kill', k: null, v: v.pid, gold: 0, xp: 0, bounty: 0, streak: 0 });
    this.respawn(v);
  }
  hit(att, m) {
    const tgt = this.players.get(m.target | 0);
    if (!tgt || tgt === att || !att.alive || !tgt.alive || inSpawn(tgt) || inSpawn(att)) return;
    const dist = Math.hypot(tgt.x - att.x, tgt.y - att.y, tgt.z - att.z);
    const weapon = m.w === 'bow' ? 'bow' : m.w === 'fist' ? 'fist' : 'sword';
    if (weapon !== 'bow') {
      if (dist > 6 || this.t - att.lastSwing < 0.24) return; // 6 格 = 3 格攻擊距離 + 延遲
      att.lastSwing = this.t;
      att.lastCombat = this.t;
      att.hits++;
    } else if (dist > 90 || (!att.bot && this.t - att.lastArrow > 6)) return;
    if (this.t - tgt.lastHurt < 0.45) return; // 無敵幀（Minecraft 約 0.5 秒）
    att.lastCombat = this.t;
    const crit = weapon !== 'bow' && !!m.crit;
    let bill = false;
    const bl = lvl(att.loadout, 'sword', 'billionaire');
    if (weapon === 'sword' && bl && att.gold >= T.billionaire_cost[bl]) { att.gold -= T.billionaire_cost[bl]; bill = true; this.h.onGold?.(att); }
    let nearby = 0; for (const q of this.players.values()) if (q !== tgt && q.alive && Math.hypot(q.x - tgt.x, q.z - tgt.z) < 7) nearby++;
    const r = computeDamage(att, tgt, { weapon, charge: m.charge, dist, crit, bill, nearby }, this.t);
    const total = r.dmg + r.trueDmg;
    this.applyDamage(tgt, att, total);
    if (r.reflect > 0) this.applyDamage(att, tgt, r.reflect, true);
    if (weapon === 'sword') {
      let heal = r.heal;
      if (lvl(att.loadout, 'sword', 'combo_heal') && att.hits % 4 === 0) heal += L(att, 'sword', 'combo_heal');
      if (heal > 0 && att.alive) att.hp = Math.min(att.maxHp, att.hp + heal);
      const gs = L(att, 'sword', 'gold_strike');
      if (gs && this.t - (att.goldStrikeAt || -9) >= 1) { att.goldStrikeAt = this.t; att.gold += gs; this.h.onGold?.(att); }
    } else if (weapon === 'bow') {
      const sp = L(att, 'bow', 'sprint_bow');
      if (sp) att.speedUntil = Math.max(att.speedUntil, this.t + sp);
      const q = L(att, 'bow', 'quiver'); if (q) att.arrows = Math.min(128, att.arrows + q);
      const ps = L(att, 'bow', 'parasite'); if (ps && att.alive) att.hp = Math.min(att.maxHp, att.hp + ps);
    }
    if (lvl(tgt.loadout, 'armor', 'peroxide')) tgt.regenUntil = this.t + 3;
    // 斷頭台
    const ex = L(att, 'sword', 'executioner');
    if (weapon === 'sword' && tgt.alive && ex && tgt.hp <= ex) this.applyDamage(tgt, att, 99, true);
    let kb = weapon === 'bow' ? 4 : (m.sprint ? 8.5 : 5.5);
    if (weapon === 'sword') kb += L(att, 'sword', 'knock') * 0.9;
    if (weapon === 'bow') kb += L(att, 'bow', 'explosive') * 2;
    const dx = tgt.x - att.x, dz = tgt.z - att.z, dl = Math.hypot(dx, dz) || 1;
    if (tgt.bot) { tgt.kbx = dx / dl * kb; tgt.kby = 5.5; tgt.kbz = dz / dl * kb; }
    this.h.broadcast({ t: 'hurt', pid: tgt.pid, by: att.pid, dmg: +total.toFixed(2), crit, w: weapon, kb: [dx / dl * kb, 5.5, dz / dl * kb], hp: +tgt.hp.toFixed(1) });
    this.sendSelf(att); this.sendSelf(tgt);
  }
  applyDamage(tgt, att, dmg, silent) {
    if (!tgt.alive) return;
    const ab = Math.min(tgt.absorb, dmg); tgt.absorb -= ab; dmg -= ab;
    tgt.hp -= dmg; tgt.lastHurt = this.t; tgt.lastAttacker = att.pid;
    tgt.assist.set(att.pid, this.t);
    if (tgt.hp <= 0.001) {
      const ph = lvl(tgt.loadout, 'armor', 'phoenix');
      if (ph && !tgt.phoenixUsed) { // 鳳凰：每條命擋一次死亡
        tgt.phoenixUsed = true; tgt.hp = tgt.maxHp;
        if (T.phoenix[ph]) { tgt.strengthUntil = this.t + 12; tgt.strengthMul = T.phoenix[ph]; }
        this.h.broadcast({ t: 'used', pid: tgt.pid, item: 'phoenix' }); return;
      }
      this.kill(att, tgt);
    }
  }
  kill(k, v) {
    v.hp = 0; v.deaths++; v.lastKilledBy = k.pid;
    const vBounty = v.bounty, vStreak = v.streak;
    v.streak = 0; v.bounty = 0;
    k.streak++; k.kills++; k.lifeKills = (k.lifeKills || 0) + 1; k.best = Math.max(k.best, k.streak);
    const ev = this.event?.k;
    const mult = (ev === 'double' ? 2 : 1) * (ev === 'king_mid' && Math.hypot(k.x, k.z) < MID_R && k.y < 4 ? 4 : 1);
    // 金幣：基本 10g，每條命前 3 殺 +4g，終結連殺 +2g×連殺數（最多 80g）
    let gold = 10 + (k.lifeKills <= 3 ? 4 : 0) + (vStreak >= 3 ? Math.min(80, 2 * vStreak) : 0) + L(k, 'armor', 'gold_bump');
    gold = Math.min(2500, Math.round(gold * (1 + L(k, 'armor', 'gold_boost')) * mult)) + vBounty;
    // 經驗：基本 5，前 3 殺 +4，終結連殺額外，等級差加成
    const shutXp = vStreak >= 20 ? Math.min(300, 25 + 15 * Math.floor((vStreak - 20) / 10)) : vStreak >= 5 ? 25 : vStreak >= 3 ? 15 : 0;
    const lvDiff = Math.max(0, Math.floor((levelFromXp(v.xp, v.prestige).lv - levelFromXp(k.xp, k.prestige).lv) / 5));
    let xp = 5 + (k.lifeKills <= 3 ? 4 : 0) + shutXp + lvDiff + L(k, 'armor', 'xp_bump');
    xp = Math.min(400, Math.round(xp * (1 + L(k, 'armor', 'xp_boost')) * mult));
    k.gold += gold; k.xp += xp; k.apples = Math.min(2, k.apples + 1); // 擊殺得金蘋果，最多 2 顆
    const g = L(k, 'sword', 'guts'); if (g) k.hp = Math.min(k.maxHp, k.hp + g);
    const sk = L(k, 'sword', 'speedy_kill'); if (sk) k.speedUntil = Math.max(k.speedUntil, this.t + sk);
    const gh = L(k, 'armor', 'golden_heart'); if (gh) k.absorb = Math.min(10, k.absorb + gh);
    // 懸賞：6 連殺以上隨機加 50~300g，上限 5000g
    if (k.streak >= 6 && this.rand() < 0.45) {
      const bump = 50 * Math.min(6, 1 + Math.floor(this.rand() * (1 + k.streak / 8)));
      k.bounty = Math.min(5000, k.bounty + bump);
      this.h.broadcast({ t: 'bounty', pid: k.pid, add: bump, total: k.bounty });
    }
    // 助攻
    for (const [apid, at] of v.assist) {
      const a = this.players.get(apid);
      if (a && a !== k && this.t - at < 12) { const ag = Math.round(gold * 0.35), ax = Math.round(xp * 0.35); a.gold += ag; a.xp += ax; this.h.send(apid, { t: 'assist', name: v.name, gold: ag }); this.sendSelf(a); this.h.onGold?.(a); }
    }
    v.assist.clear();
    this.h.broadcast({ t: 'kill', k: k.pid, v: v.pid, gold, xp, bounty: vBounty, streak: k.streak });
    this.h.broadcast({ t: 'roster', p: this.pub(k) });
    this.sendSelf(k);
    this.h.onKill?.(k, v, { gold, xp });
    this.respawn(v); // 沒有復活時間
  }
  respawn(p) {
    // 重生時回到預設裝備：鎖鏈胸甲＋鎖鏈靴＋神秘褲、32 支箭，商店買的東西消失
    Object.assign(p, { alive: true, maxHp: maxHpOf(p.loadout), chest: 0, boots: 0, dsword: 0, extraArmor: 0, firstAid: 0, arrows: START_ARROWS, apples: 0, absorb: 0,
      strengthUntil: 0, speedUntil: 0, regenUntil: 0, regen2Until: 0, lastHurt: -99, lifeKills: 0, phoenixUsed: false, hits: 0, eatStart: 0 });
    p.hp = p.maxHp;
    this.teleportSpawn(p); this.sendSelf(p);
    this.h.broadcast({ t: 'roster', p: this.pub(p) });
  }
  use(p, item) {
    if (!p.alive) return;
    // 金蘋果：3 心吸收（最多 5 心）＋回復 II 5 秒
    if (item === 'apple' && p.apples > 0) { p.apples--; p.absorb = Math.min(10, Math.max(p.absorb, 6)); p.regen2Until = this.t + 5; }
    else if (item === 'first_aid' && p.firstAid > 0 && this.t - p.firstAidAt > 10) { p.firstAid--; p.firstAidAt = this.t; p.hp = Math.min(p.maxHp, p.hp + 8); }
    else return;
    this.h.broadcast({ t: 'used', pid: p.pid, item }); this.sendSelf(p);
  }
  buy(p, item) {
    const s = SHOP[item]; if (!s || !p.alive) return;
    if (p.gold < s.price) return this.h.send(p.pid, { t: 'msg', text: '金幣不足', bad: true });
    const own = () => this.h.send(p.pid, { t: 'msg', text: '已經有了', bad: true });
    if (item === 'diamond_sword') { if (p.dsword) return own(); p.dsword = 1; }
    else if (item === 'diamond_chest') { if (p.chest) return own(); p.chest = 1; p.extraArmor += 0.12; }
    else if (item === 'diamond_boots') { if (p.boots) return own(); p.boots = 1; p.extraArmor += 0.08; }
    else if (item === 'first_aid') { if ((p.firstAid || 0) >= 2) return own(); p.firstAid = (p.firstAid || 0) + 1; }
    else if (item === 'arrows') { if (p.arrows >= 128) return own(); p.arrows = Math.min(128, p.arrows + 16); }
    p.gold -= s.price;
    this.h.send(p.pid, { t: 'msg', text: `購買了 ${s.name}（-${s.price}g）` });
    this.sendSelf(p); this.h.onGold?.(p);
  }
  pick(p, cid) {
    const c = this.coins.get(cid | 0); if (!c || !p.alive) return;
    if (Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) > 3) return;
    this.coins.delete(c.id);
    const g = c.v + L(p, 'armor', 'pebble');
    p.gold += g; this.h.broadcast({ t: 'coingone', c: c.id, pid: p.pid, g }); this.sendSelf(p); this.h.onGold?.(p);
  }
  spawnCoin() {
    const a = this.rand() * Math.PI * 2, r = 2 + this.rand() * (MID_R - 3);
    const c = { id: this.nextCoin++, x: +(Math.cos(a) * r).toFixed(2), y: 1, z: +(Math.sin(a) * r).toFixed(2), v: 2 }; // 金錠 2g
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
      if (k === 'all_bounty') for (const p of this.players.values()) { p.bounty += 200; this.h.broadcast({ t: 'roster', p: this.pub(p) }); this.sendSelf(p); }
    }
    // 金錠
    const rush = this.event?.k === 'gold_rush';
    if ((this.coinTimer -= dt) <= 0) { this.coinTimer = rush ? 0.4 : 3.5; if (this.coins.size < (rush ? 40 : 10)) this.spawnCoin(); }
    for (const p of this.players.values()) {
      // 回血：金蘋果回復 II、回春附魔、脫戰自然回復、重生點快速回復
      let regen = 0;
      if (this.t < p.regen2Until) regen += 0.8;
      if (this.t < p.regenUntil) regen += L(p, 'armor', 'peroxide');
      if (this.t - p.lastHurt > 6) regen += 0.5;
      if (inSpawn(p)) regen += 4;
      if (regen && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + regen * dt); if (!p.bot && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.sendSelf(p); }
      if (p.ai) p.ai.update(this, dt);
    }
  }
}

// ───────────────────────── AI ─────────────────────────
export class BotBrain {
  constructor(p, rand) { this.p = p; this.rand = rand; this.target = null; this.retarget = 0; this.strafe = 1; this.strafeT = 0; this.draw = 0; this.skill = 0.55 + rand() * 0.4; this.jumpT = 0; this.wander = null; this.detour = 0; this.detourDir = 1; this.stuckCount = 0; }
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
      if (!this.wander) this.wander = { x: (R() - 0.5) * 2, z: (R() - 0.5) * 2 };
      const dx = this.wander.x - p.x, dz = this.wander.z - p.z, d = Math.hypot(dx, dz) || 1;
      wx = dx / d * sp; wz = dz / d * sp; p.yaw = Math.atan2(-dx, -dz); p.w = 0;
    } else if (t) {
      this.wander = null;
      const dx = t.x - p.x, dz = t.z - p.z, dy = (t.y + 1.5) - (p.y + 1.6), d = Math.hypot(dx, dz) || 1;
      const aimErr = (1 - this.skill) * 0.25;
      p.yaw = Math.atan2(-dx, -dz) + (R() - 0.5) * aimErr; p.pitch = Math.atan2(dy, d);
      if ((this.strafeT -= dt) <= 0) { this.strafeT = 0.4 + R() * 1.2; this.strafe = R() < 0.5 ? -1 : 1; }
      const lowHp = p.hp < 9 && p.apples > 0;
      if (lowHp && !p.eatStart) p.eatStart = arena.t; // AI 也要吃 1.6 秒
      if (p.eatStart && arena.t - p.eatStart >= EAT_TIME) { p.eatStart = 0; arena.use(p, 'apple'); }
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
          if (!miss) setTimeoutSafe(arena, d / 45, () => arena.hit(p, { target: t.pid, w: 'bow', charge: 1 }));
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
    if (this.detour > 0) { // 繞路：把前進方向轉 90 度
      this.detour -= dt; const s = this.detourDir; [wx, wz] = [-wz * s, wx * s];
    }
    const moved = Math.hypot(p.x - (this.lastX ?? p.x), p.z - (this.lastZ ?? p.z)); this.lastX = p.x; this.lastZ = p.z;
    const wish = Math.hypot(wx, wz);
    if (wish > 0.5 && (p.hitWall || moved < wish * dt * 0.2)) this.stuckT = (this.stuckT || 0) + dt; else this.stuckT = Math.max(0, (this.stuckT || 0) - dt * 2);
    if (p.hitWall && p.onGround) jump = true;
    if (this.stuckT > 0.6) { // 跳不過去（樹幹、牆）：繞路，換目標
      // 連續卡住就沿同一邊繞，而且越繞越遠，才繞得過寬牆
      if (this.stuckCount === 0) this.detourDir = R() < 0.5 ? -1 : 1;
      this.stuckCount++; this.stuckT = 0; this.detour = 0.8 * this.stuckCount + R() * 0.5;
      this.wander = null;
      if (this.stuckCount > 5) { this.stuckCount = 0; this.target = null; this.detourDir = -this.detourDir; }
    } else if (this.detour <= 0 && moved > wish * dt * 0.6 && !p.hitWall) this.stuckFree = (this.stuckFree || 0) + dt;
    if ((this.stuckFree || 0) > 2) { this.stuckFree = 0; this.stuckCount = 0; } // 順利走了 2 秒才重置
    if (p.kbx) { p.vx += p.kbx; p.vz += p.kbz; p.vy = Math.max(p.vy, p.kby); p.onGround = false; p.kbx = p.kbz = p.kby = 0; }
    stepPhysics(map, p, wx, wz, jump, dt);
    if (Math.hypot(p.x, p.z) > ARENA_R - 1) { const a = Math.atan2(p.z, p.x); p.x = Math.cos(a) * (ARENA_R - 1); p.z = Math.sin(a) * (ARENA_R - 1); }
  }
}
function setTimeoutSafe(arena, delay, fn) { (arena.timers ||= []).push({ at: arena.t + delay, fn }); }
function runTimers(arena) { if (!arena.timers) return; const due = arena.timers.filter(x => x.at <= arena.t); arena.timers = arena.timers.filter(x => x.at > arena.t); due.forEach(x => x.fn()); }
