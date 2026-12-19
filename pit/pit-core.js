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
  // ── 深紅褲專屬（pit.wiki Rage Pants，pool: 'rage'）──
  brakes:       { slot: 'armor', pool: 'rage', rare: false, name: '煞車',     desc: l => l > 1 ? `被比你高的玩家打時傷害 -${[0, 0, 5, 10][l]}%` : '對方速度降到 I（本遊戲速度只有 I 級）' },
  french:       { slot: 'armor', pool: 'rage', rare: false, name: '法式風格', desc: l => `對戴金頭盔的玩家傷害 +${[0, 0.5, 1, 1.5][l]} 心` },
  heigh_ho:     { slot: 'armor', pool: 'rage', rare: false, name: '破鏡',     desc: l => `對穿「鏡反」褲子的玩家傷害 +${[0, 0.5, 1, 1.5][l]} 心` },
  new_deal:     { slot: 'armor', pool: 'rage', rare: false, name: '新政',     desc: l => `「富豪」對你無效${l > 1 ? `，受到所有傷害 -${[0, 0, 4, 8][l]}%` : ''}` },
  toxic:        { slot: 'armor', pool: 'rage', rare: false, name: '劇毒',     desc: l => `打中時對方中毒 30 秒，每層回復量 -2%，最多 ${[0, 10, 15, 20][l]} 層` },
  sybil:        { slot: 'armor', pool: 'rage', rare: false, name: '分身',     desc: l => `附魔判定人數時你算 ${[0, 2, 3, 4][l]} 人` },
  regularity:   { slot: 'armor', pool: 'rage', rare: true,  name: '規律',     desc: l => `近戰一擊低於 ${[0, 1.1, 1.3, 1.5][l]} 心時自動再打一次（${[0, 45, 60, 75][l]}% 傷害）` },
  think_people: { slot: 'armor', pool: 'rage', rare: true,  name: '為民著想', desc: l => `你和 10 格內的玩家不受斷頭台、雷霆連擊影響${l > 1 ? `，受到這兩種武器傷害 -${[0, 0, 10, 20][l]}%` : ''}` },
  // ── 黑褲專屬（pit.wiki Dark Pants，pool: 'dark'，只有一個等級）。本遊戲每個人都穿皮褲 = 皆算「穿皮甲」──
  somber:       { slot: 'armor', pool: 'dark', rare: false, name: '陰鬱',     desc: () => '神秘附魔對你無效；你也不能用神秘附魔' },
  grim_reaper:  { slot: 'armor', pool: 'dark', rare: false, name: '死神',     desc: () => '10 格內有人死亡時你算助攻；擊殺金幣、經驗 -80%' },
  hedge_fund:   { slot: 'armor', pool: 'dark', rare: false, name: '避險基金', desc: () => '擊殺 +6g，對方穿有附魔的褲子再 +66g；死亡扣 50g' },
  mind_assault: { slot: 'armor', pool: 'dark', rare: false, name: '心靈衝擊', desc: () => '傷害 -60%，12 格內每個穿皮甲的玩家（含自己）+0.75 心，最多 +8 心' },
  misery:       { slot: 'armor', pool: 'dark', rare: false, name: '悲慘',     desc: () => '每次攻擊多 0.5 心真實傷害；每次被打多受 0.3 心真實傷害' },
  needless:     { slot: 'armor', pool: 'dark', rare: false, name: '無謂受苦', desc: () => '被玩家殺一次後，每次重生有 30 心吸收；完全不能回血' },
  sanguisuge:   { slot: 'armor', pool: 'dark', rare: false, name: '吸血鬼',   desc: () => '打中時回 0.5 心（冷卻 2 秒）；回復效果對你無效' },
  spite:        { slot: 'armor', pool: 'dark', rare: false, name: '怨恨',     desc: () => '對穿皮甲的玩家傷害 +20%；受到他們的傷害 +5%' },
  venom:        { slot: 'armor', pool: 'dark', rare: true,  name: '蛇毒連擊', desc: () => '每第 3 擊讓對方中毒 12 秒、自己 24 秒；中毒的人獲得「陰鬱」' },
  nostalgia:    { slot: 'armor', pool: 'dark', rare: true,  name: '懷舊',     desc: () => '受到傷害 -10%' },
};
// 褲子種類：五色神秘褲（一般附魔）、深紅褲（可放深紅褲附魔）、黑褲（陰鬱＋最多 1 個黑褲附魔）
export const PANTS = {
  red:    { name: '紅色神秘褲', color: '#ff5555' }, orange: { name: '橘色神秘褲', color: '#ffaa00' }, yellow: { name: '黃色神秘褲', color: '#ffff55' },
  green:  { name: '綠色神秘褲', color: '#55ff55' }, blue:   { name: '藍色神秘褲', color: '#5555ff' },
  rage:   { name: '深紅褲', color: '#780000' }, dark: { name: '黑褲', color: '#1a1a1a' },
};
// 特殊護甲（pit.wiki：Golden Helmet / Archangel Chestplate / Armageddon Boots）
export const GEAR = {
  golden_helmet: { name: '金頭盔',       slot: 'helmet', color: '#ffd84a', armor: 0.08, desc: '皇族：擊殺經驗 +10%（+2 護甲）' },
  archangel:     { name: '大天使胸甲',   slot: 'chest',  color: '#6fe8e0', armor: 0.12, desc: '守護者：受到傷害 -10%（鑽石胸甲 +8 護甲）' },
  armageddon:    { name: '末日靴',       slot: 'boots',  color: '#c62828', armor: 0,    desc: '內在邪惡：你的攻擊無視「陰鬱」（皮靴，護甲同鎖鏈靴）' },
};
export const hasGear = (lo, k) => !!lo.gear?.includes(k);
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
  brakes: [0, 0, .05, .1], french: [0, 1, 2, 3], heigh_ho: [0, 1, 2, 3], new_deal: [0, 0, .04, .08], toxic: [0, 10, 15, 20], sybil: [0, 2, 3, 4],
  regularity: [0, 2.2, 2.6, 3], regularity_pct: [0, .45, .6, .75], think_people: [0, 0, .1, .2],
};
export const SLOTS = { sword: '神秘之劍', bow: '神秘之弓', armor: '神秘護褲' };
export const MAX_ENCH = 3;      // 每件最多 3 個附魔
export const MAX_TOKENS = 8;    // 每件等級總和上限（階級 III）
export const MAX_RARE = 1;      // 每件最多 1 個稀有附魔
export const tierOf = item => { if (item.some(e => ENCHANTS[e[0]]?.pool === 'dark')) return item.length; const t = item.reduce((s, e) => s + e[1], 0); return t >= 6 ? 3 : t >= 3 ? 2 : t > 0 ? 1 : 0; };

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

export const MAX_EXTRA = 2; // 劍、弓各可再多帶 2 把（共 3 把）
function validateItem(slot, list, pants = 'red') {
  const dark = slot === 'armor' && pants === 'dark';
  const out = dark ? [['somber', 1]] : [], seen = new Set(dark ? ['somber'] : []); let tokens = 0, rares = 0;
  for (const e of Array.isArray(list) ? list : []) {
    if (!Array.isArray(e)) continue;
    const [k, lvRaw] = e, def = ENCHANTS[k], lv = dark ? 1 : Math.floor(Number(lvRaw));
    if (!def || def.slot !== slot || seen.has(k) || !(lv >= 1 && lv <= 3)) continue;
    // 黑褲只能放黑褲附魔且最多 2 個；深紅褲附魔只能放深紅褲；一般褲子只能放一般附魔
    if (dark ? def.pool !== 'dark' || out.length >= 2 : def.pool === 'dark' || (def.pool === 'rage' && pants !== 'rage')) continue;
    if (out.length >= MAX_ENCH || tokens + lv > MAX_TOKENS || (def.rare && rares >= MAX_RARE)) continue;
    seen.add(k); tokens += lv; if (def.rare) rares++;
    out.push([k, lv]);
  }
  return out;
}
export function validateLoadout(raw) {
  const out = { sword: [], bow: [], armor: [], extra: { sword: [], bow: [] }, pants: 'red', gear: [] };
  if (!raw || typeof raw !== 'object') return out;
  if (PANTS[raw.pants]) out.pants = raw.pants;
  if (Array.isArray(raw.gear)) out.gear = Object.keys(GEAR).filter(k => raw.gear.includes(k));
  for (const slot of ['sword', 'bow', 'armor']) out[slot] = validateItem(slot, raw[slot], out.pants);
  for (const slot of ['sword', 'bow']) {
    const list = raw.extra?.[slot];
    if (Array.isArray(list)) out.extra[slot] = list.slice(0, MAX_EXTRA).map(l => validateItem(slot, l));
  }
  return out;
}
// 拿第 wi 把劍／弓時的附魔視角（0 = 主武器）
export function weaponView(lo, slot, wi) {
  const e = wi > 0 && lo.extra?.[slot]?.[wi - 1];
  return e ? { ...lo, [slot]: e } : lo;
}
for (const p of PRESETS) p.loadout = validateLoadout(p.loadout); // 補齊 extra 欄位
export const lvl = (loadout, slot, key) => (loadout[slot].find(e => e[0] === key) || [0, 0])[1];
const L = (p, slot, key) => T[key][lvl(p.loadout, slot, key)];
const has = (p, key) => lvl(p.loadout, 'armor', key) > 0; // 黑褲附魔只有一級
const weight = p => T.sybil[lvl(p.loadout, 'armor', 'sybil')] || 1; // 分身：算多人
const gearArmor = lo => (lo.gear || []).reduce((s, k) => s + GEAR[k].armor, 0);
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

// 照 pit.wiki Item Shop：預設商品＋跳躍藥水、急救蛋（原本是聲望解鎖），全部死亡消失
export const SHOP = {
  diamond_sword: { name: '鑽石劍',     price: 150, desc: '劍基礎傷害 7→8，對有懸賞的玩家 +20%' },
  obsidian:      { name: '黑曜石 ×8',  price: 40,  desc: '右鍵放置（重生點不能放），120 秒後消失' },
  diamond_chest: { name: '鑽石胸甲',   price: 500, desc: '護甲 +3 點（+12%）' },
  diamond_boots: { name: '鑽石靴子',   price: 300, desc: '護甲 +2 點（+8%）' },
  pickaxe:       { name: '金鎬',       price: 500, desc: '敲黑曜石 2 下挖掉它和上面最多 4 個相連的黑曜石' },
  jump_pot:      { name: '跳躍藥水 IV', price: 150, desc: '按住右鍵喝：跳躍 IV 30 秒（跳約 4 格高）' },
  first_aid:     { name: '急救蛋',     price: 200, desc: '右鍵立刻回復 2.5 心，冷卻 30 秒' },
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
    if (ctx.bill && !lvl(tgt.loadout, 'armor', 'new_deal')) add += L(att, 'sword', 'billionaire');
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
  // 深紅褲／黑褲的攻擊方效果（心 → HP ×2）
  if (hasGear(tgt.loadout, 'golden_helmet')) dmg += L(att, 'armor', 'french');
  if (lvl(tgt.loadout, 'armor', 'mirror')) dmg += L(att, 'armor', 'heigh_ho');
  if (has(att, 'spite')) dmg *= 1.2;
  if (has(tgt, 'spite')) dmg *= 1.05;
  if (has(att, 'mind_assault')) dmg = dmg * 0.4 + Math.min(16, 1.5 * (ctx.leather ?? 1));
  if (has(att, 'misery')) trueDmg += 1;
  if (has(tgt, 'misery')) trueDmg += 0.6;
  if (ctx.shielded) trueDmg = 0; // 為民著想：雷霆連擊的真實傷害無效
  if (tgt.anim === 3) dmg *= 0.5; // 右鍵格擋
  let red = BASE_ARMOR + (tgt.extraArmor || 0) + L(tgt, 'armor', 'guard');
  if (tgt.hp < 6) red += L(tgt, 'armor', 'last_stand');
  if (att.bounty > 0) red += L(tgt, 'armor', 'david');
  if (lvl(tgt.loadout, 'armor', 'wrath') && tgt.streak >= T.wrath[lvl(tgt.loadout, 'armor', 'wrath')]) red += 0.2;
  const sol = lvl(tgt.loadout, 'armor', 'solitude');
  if (sol && (ctx.nearby ?? 99) <= (sol >= 3 ? 2 : 1)) red += T.solitude[sol];
  red += gearArmor(tgt.loadout) + (hasGear(tgt.loadout, 'archangel') ? 0.1 : 0) + L(tgt, 'armor', 'new_deal') + (has(tgt, 'nostalgia') ? 0.1 : 0);
  if (att.y > tgt.y + 0.5) red += L(tgt, 'armor', 'brakes');
  if (ctx.shieldRed && (lvl(att.loadout, 'sword', 'executioner') || lvl(att.loadout, 'sword', 'thunder'))) red += ctx.shieldRed;
  red = Math.min(0.8, red) * (1 - pierce);
  dmg = dmg * (1 - red);
  const reflect = trueDmg * L(tgt, 'armor', 'mirror');
  return { dmg: Math.round(dmg * 100) / 100, trueDmg, reflect, heal: ctx.weapon === 'sword' ? Math.min(3, dmg * L(att, 'sword', 'lifesteal')) : 0 };
}
export const drawTime = loadout => 1.0 * (1 - T.quick_draw[lvl(loadout, 'bow', 'quick_draw')]);
export const WALK = 4.317, SPRINT = 5.612;
export const moveSpeed = (loadout, sprint = true) => (sprint ? SPRINT : WALK) * (1 + T.speed_pants[lvl(loadout, 'armor', 'speed_pants')]);
export const HELD = ['sword', 'bow', 'apple', 'first_aid', 'arrow', 'obsidian', 'pickaxe', 'jump_pot']; // 手持物編號，99 = 空手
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
export const PW = 0.3, PH = 1.8, GRAV = 30, JUMP_V = 9, JUMP_V2 = 15.9; // JUMP_V2：跳躍 IV（約 4.2 格高，同 pit.wiki）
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
  if (jump && e.onGround) { e.vy = e.jumpV || JUMP_V; e.onGround = false; }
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
    this.h.send(pid, { t: 'welcome', you: pid, players: [...this.players.values()].map(q => this.pub(q)), coins: [...this.coins.values()], blocks: [...(this.placed?.values() || [])].map(b => [b.x, b.y, b.z]), event: this.event && { k: this.event.k, left: this.event.until - this.t } });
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
  pub(p) { return { pid: p.pid, name: p.name, bot: p.bot, lv: levelFromXp(p.xp, p.prestige).lv, pr: p.prestige, streak: p.streak, bounty: p.bounty, kills: p.kills, hp: p.hp, alive: p.alive, tier: { sword: tierOf(p.loadout.sword), bow: tierOf(p.loadout.bow), armor: tierOf(p.loadout.armor) }, pants: p.loadout.pants, gear: p.loadout.gear }; }
  sendSelf(p) {
    if (p.bot) return;
    this.h.send(p.pid, { t: 'self', gold: p.gold, xp: p.xp, prestige: p.prestige, hp: p.hp, maxHp: p.maxHp, absorb: p.absorb, dsword: p.dsword || 0, apples: p.apples, arrows: p.arrows, firstAid: p.firstAid || 0, obsidian: p.obsidian || 0, pickaxe: p.pickaxe || 0, jumpPot: p.jumpPot || 0, aidCd: Math.max(0, p.firstAidAt + 30 - this.t), jump: Math.max(0, (p.jumpUntil || 0) - this.t), chest: p.chest || 0, boots: p.boots || 0, streak: p.streak, best: p.best, bounty: p.bounty,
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
        Object.assign(p, { x, y, z, yaw, pitch, w: m.w | 0, anim: m.a | 0, wi: Math.max(0, Math.min(MAX_EXTRA, m.wi | 0)) });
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
      case 'place': return this.place(p, m);
      case 'break': return this.breakBlock(p, m);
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
    if (cmd === '/gold') { // 設定自己的金幣；連機時這次連線的金幣就不再存檔、不進排行榜
      const v = Math.floor(Number(text.split(/\s+/)[1]));
      if (!(v >= 0 && v <= 1e9)) return say('用法：/gold 數字（0～1000000000）', true);
      p.gold = v; p.customGold = true; this.sendSelf(p);
      return say(`金幣設為 ${v.toLocaleString()}g（這次連線的金幣不會存檔）`);
    }
    if (cmd !== '/spawn' && cmd !== '/respawn' && cmd !== '/oof') return say('指令：/spawn（或 /respawn）回重生點、/oof 立刻死亡、/gold 數字 設定金幣', true);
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
  // 黑曜石：只能放在坑裡、要貼著別的方塊、不能卡到人；120 秒後消失（同 pit.wiki）
  place(p, m) {
    const x = m.x | 0, y = m.y | 0, z = m.z | 0, key = x + ',' + z;
    if (!p.alive || !(p.obsidian > 0) || y < 0 || y > 14 || Math.hypot(x + 0.5, z + 0.5) > ARENA_R - 2) return;
    if (Math.hypot(x + 0.5 - p.x, y + 0.5 - (p.y + 1.6), z + 0.5 - p.z) > 6) return;
    const solid = (cx, cy, cz) => (this.map.cells.get(cx + ',' + cz) || []).some(s => s.b <= cy && s.t >= cy + 1);
    if (solid(x, y, z) || ![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => solid(x + a, y + b, z + c))) return;
    for (const q of this.players.values()) if (q.alive && q.x + PW > x && q.x - PW < x + 1 && q.z + PW > z && q.z - PW < z + 1 && q.y < y + 1 && q.y + PH > y) return;
    if (!this.map.cells.has(key)) this.map.cells.set(key, []);
    this.map.cells.get(key).push({ b: y, t: y + 1, placed: true });
    (this.placed ||= new Map()).set(x + ',' + y + ',' + z, { x, y, z, until: this.t + 120 });
    p.obsidian--; this.sendSelf(p);
    this.h.broadcast({ t: 'block', x, y, z, on: 1 });
  }
  breakBlock(p, m) {
    const x = m.x | 0, y = m.y | 0, z = m.z | 0;
    if (!p.alive || !p.pickaxe || !this.placed?.has(x + ',' + y + ',' + z)) return;
    if (Math.hypot(x + 0.5 - p.x, y + 0.5 - (p.y + 1.6), z + 0.5 - p.z) > 6) return;
    const b = this.placed.get(x + ',' + y + ',' + z);
    if ((b.hits = (b.hits || 0) + 1) < 2) return this.h.send(p.pid, { t: 'blockhit', x, y, z });
    this.removeBlock(x, y, z);
    for (let k = 1; k <= 4 && this.placed.has(x + ',' + (y + k) + ',' + z); k++) this.removeBlock(x, y + k, z);
  }
  removeBlock(x, y, z) {
    this.placed.delete(x + ',' + y + ',' + z);
    const segs = this.map.cells.get(x + ',' + z), i = segs ? segs.findIndex(s => s.placed && s.b === y) : -1;
    if (i >= 0) segs.splice(i, 1);
    this.h.broadcast({ t: 'block', x, y, z, on: 0 });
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
  somber(p) { return has(p, 'somber') || this.t < (p.poisonUntil || 0); }
  // 陰鬱的人不能用神秘附魔（只留黑褲附魔）；打陰鬱的人時神秘武器附魔無效（末日靴例外）
  hit(att, m) {
    const slot = m.w === 'bow' ? 'bow' : 'sword', real = att.loadout, tgt = this.players.get(m.target | 0), treal = tgt?.loadout;
    const strip = lo => ({ ...lo, sword: [], bow: [], armor: lo.armor.filter(e => ENCHANTS[e[0]].pool === 'dark') });
    let lo = weaponView(real, slot, Math.max(0, Math.min(MAX_EXTRA, m.wi | 0)));
    if (tgt) {
      if (this.somber(att)) lo = strip(lo);
      else if (this.somber(tgt) && !hasGear(real, 'armageddon')) lo = { ...lo, sword: [], bow: [] };
      if (this.somber(tgt)) tgt.loadout = strip(treal);
    }
    att.loadout = lo;
    try { return this.hitWith(att, m); } finally { att.loadout = real; if (tgt) tgt.loadout = treal; }
  }
  heal(p, amt) { // 所有回血都走這裡：無謂受苦不能回血、劇毒減少回復量
    if (!p.alive || amt <= 0 || has(p, 'needless')) return;
    if (this.t < (p.toxicUntil || 0)) amt *= 1 - 0.02 * p.toxic;
    p.hp = Math.min(p.maxHp, p.hp + amt);
  }
  hitWith(att, m) {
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
    let nearby = 0, leather = 0, people = 0;
    for (const q of this.players.values()) {
      if (!q.alive) continue;
      if (q !== tgt && Math.hypot(q.x - tgt.x, q.z - tgt.z) < 7) nearby += weight(q);
      if (Math.hypot(q.x - att.x, q.z - att.z) < 12) leather += weight(q); // 心靈衝擊：含自己
      if (Math.hypot(q.x - tgt.x, q.z - tgt.z) < 10) people = Math.max(people, lvl(q.loadout, 'armor', 'think_people'));
    }
    const shielded = people > 0 && weapon === 'sword' && !!lvl(att.loadout, 'sword', 'thunder');
    const r = computeDamage(att, tgt, { weapon, charge: m.charge, dist, crit, bill, nearby, leather, shielded, shieldRed: T.think_people[people] || 0 }, this.t);
    let total = r.dmg + r.trueDmg;
    const rg = lvl(tgt.loadout, 'armor', 'regularity') ? 0 : lvl(att.loadout, 'armor', 'regularity');
    if (weapon !== 'bow' && rg && total < T.regularity[rg]) total += total * T.regularity_pct[rg]; // shortcut: 規律的第二擊直接併入這一擊，沒有 0.1 秒延遲
    this.applyDamage(tgt, att, total);
    if (r.reflect > 0) this.applyDamage(att, tgt, r.reflect, true);
    const tx = lvl(att.loadout, 'armor', 'toxic');
    if (tx) { tgt.toxic = this.t < (tgt.toxicUntil || 0) ? Math.min(T.toxic[tx], tgt.toxic + 1) : 1; tgt.toxicUntil = this.t + 30; }
    if (has(att, 'sanguisuge') && this.t - (att.sangAt || -9) >= 2) { att.sangAt = this.t; this.heal(att, 1); }
    if (has(att, 'venom') && att.hits % 3 === 0) { tgt.poisonUntil = this.t + 12; att.poisonUntil = this.t + 24; }
    if (weapon === 'sword') {
      let heal = r.heal;
      if (lvl(att.loadout, 'sword', 'combo_heal') && att.hits % 4 === 0) heal += L(att, 'sword', 'combo_heal');
      this.heal(att, heal);
      const gs = L(att, 'sword', 'gold_strike');
      if (gs && this.t - (att.goldStrikeAt || -9) >= 1) { att.goldStrikeAt = this.t; att.gold += gs; this.h.onGold?.(att); }
    } else if (weapon === 'bow') {
      const sp = L(att, 'bow', 'sprint_bow');
      if (sp) att.speedUntil = Math.max(att.speedUntil, this.t + sp);
      const q = L(att, 'bow', 'quiver'); if (q) att.arrows = Math.min(128, att.arrows + q);
      this.heal(att, L(att, 'bow', 'parasite'));
    }
    if (lvl(tgt.loadout, 'armor', 'peroxide')) tgt.regenUntil = this.t + 3;
    // 斷頭台
    const ex = L(att, 'sword', 'executioner');
    if (weapon === 'sword' && tgt.alive && ex && !people && tgt.hp <= ex) this.applyDamage(tgt, att, 99, true);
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
    xp = Math.min(400, Math.round(xp * (1 + L(k, 'armor', 'xp_boost') + (hasGear(k.loadout, 'golden_helmet') ? 0.1 : 0)) * mult));
    if (has(k, 'hedge_fund')) gold += 6 + (v.loadout.armor.length ? 66 : 0);
    if (has(k, 'grim_reaper')) { gold = Math.round(gold * 0.2); xp = Math.round(xp * 0.2); }
    if (has(v, 'hedge_fund')) v.gold = Math.max(0, v.gold - 50);
    if (has(v, 'needless')) v.needlessArmed = true;
    for (const q of this.players.values()) if (q !== k && q !== v && q.alive && has(q, 'grim_reaper') && Math.hypot(q.x - v.x, q.z - v.z) < 10) v.assist.set(q.pid, this.t); // 死神
    k.gold += gold; k.xp += xp; k.apples = Math.min(2, k.apples + 1); k.arrows = Math.min(128, k.arrows + 8); // 商店不賣箭（同 Pit），擊殺補 8 支 // 擊殺得金蘋果，最多 2 顆
    this.heal(k, L(k, 'sword', 'guts'));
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
    Object.assign(p, { alive: true, maxHp: maxHpOf(p.loadout), chest: 0, boots: 0, dsword: 0, extraArmor: 0, firstAid: 0, obsidian: 0, pickaxe: 0, jumpPot: 0, jumpUntil: 0, arrows: START_ARROWS, apples: 0, absorb: 0,
      strengthUntil: 0, speedUntil: 0, regenUntil: 0, regen2Until: 0, lastHurt: -99, lifeKills: 0, phoenixUsed: false, hits: 0, eatStart: 0, toxicUntil: 0, poisonUntil: 0 });
    p.hp = p.maxHp;
    if (has(p, 'needless') && p.needlessArmed) p.absorb = 60; // 無謂受苦：30 心吸收
    this.teleportSpawn(p); this.sendSelf(p);
    this.h.broadcast({ t: 'roster', p: this.pub(p) });
  }
  use(p, item) {
    if (!p.alive) return;
    // 金蘋果：3 心吸收（最多 5 心）＋回復 II 5 秒
    if (item === 'apple' && p.apples > 0) { p.apples--; p.absorb = Math.min(10, Math.max(p.absorb, 6)); p.regen2Until = this.t + 5; }
    else if (item === 'jump_pot' && p.jumpPot > 0) { p.jumpPot--; p.jumpUntil = this.t + 30; }
    else if (item === 'first_aid' && p.firstAid > 0 && this.t - p.firstAidAt >= 30) { p.firstAid--; p.firstAidAt = this.t; this.heal(p, 5); }
    else return;
    this.h.broadcast({ t: 'used', pid: p.pid, item }); this.sendSelf(p);
  }
  buy(p, item) {
    const s = SHOP[item]; if (!s || !p.alive) return;
    if (p.gold < s.price) return this.h.send(p.pid, { t: 'msg', text: '金幣不足', bad: true });
    const own = () => this.h.send(p.pid, { t: 'msg', text: '已經有了', bad: true });
    if (item === 'diamond_sword') { if (p.dsword) return own(); p.dsword = 1; }
    else if (item === 'diamond_chest') { if (p.chest || hasGear(p.loadout, 'archangel')) return own(); p.chest = 1; p.extraArmor += 0.12; }
    else if (item === 'diamond_boots') { if (p.boots) return own(); p.boots = 1; p.extraArmor += 0.08; }
    else if (item === 'first_aid') { if ((p.firstAid || 0) >= 5) return own(); p.firstAid = (p.firstAid || 0) + 1; }
    else if (item === 'obsidian') { if (p.obsidian >= 64) return own(); p.obsidian = Math.min(64, (p.obsidian || 0) + 8); }
    else if (item === 'pickaxe') { if (p.pickaxe) return own(); p.pickaxe = 1; }
    else if (item === 'jump_pot') { if ((p.jumpPot || 0) >= 5) return own(); p.jumpPot = (p.jumpPot || 0) + 1; }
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
    if (this.placed) for (const b of [...this.placed.values()]) if (this.t > b.until) this.removeBlock(b.x, b.y, b.z);
    // 金錠
    const rush = this.event?.k === 'gold_rush';
    if ((this.coinTimer -= dt) <= 0) { this.coinTimer = rush ? 0.4 : 3.5; if (this.coins.size < (rush ? 40 : 10)) this.spawnCoin(); }
    for (const p of this.players.values()) {
      // 回血：金蘋果回復 II、回春附魔、脫戰自然回復、重生點快速回復
      let regen = 0;
      const potion = !has(p, 'sanguisuge'); // 吸血鬼：回復效果無效
      if (potion && this.t < p.regen2Until) regen += 0.8;
      if (potion && this.t < p.regenUntil) regen += L(p, 'armor', 'peroxide');
      if (this.t - p.lastHurt > 6) regen += 0.5;
      if (inSpawn(p)) regen += 4;
      if (regen && p.hp < p.maxHp && !has(p, 'needless')) { this.heal(p, regen * dt); if (!p.bot && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.sendSelf(p); }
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
