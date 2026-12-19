import * as C from './pit-core.js?v=5';
import { startGame, setLoadout, setEditorOpen, settings, saveSettings, API, Sfx } from './game.js?v=5';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
if (!localStorage.getItem('pit_id')) localStorage.setItem('pit_id', crypto.randomUUID());
const ID = localStorage.getItem('pit_id');

let profile = { name: localStorage.getItem('pit_name') || '', loadouts: [], gold: 0, xp: 0, prestige: 0, kills: 0, deaths: 0, best: 0, aiKills: 0, level: 1 };
let offline = false, mode = localStorage.getItem('pit_mode') || 'ai', sel = localStorage.getItem('pit_sel') || 'p:default', lbKind = 'kills', inGame = false;

const post = (path, body) => fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ID, ...body }) }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; });

async function loadProfile() {
  try { profile = await post('/profile', { name: $('name').value || undefined }); offline = false; }
  catch { offline = true; }
  if (!$('name').value) $('name').value = profile.name !== '玩家' ? profile.name : '';
  renderProfile(); renderSets(); renderMode();
}
function renderProfile() {
  const L = C.levelFromXp(profile.xp, profile.prestige), cost = C.PRESTIGE_GOLD(profile.prestige);
  $('profile').innerHTML = `
    <div class="row" style="justify-content:space-between"><h3 style="margin:0">👤 我的資料</h3>${offline ? '<span class="err">離線（只能打 AI，不存檔）</span>' : ''}</div>
    <div class="lv" style="color:${C.levelColor(L.lv)}">${profile.prestige ? `<span style="color:var(--gold)">${C.ROMAN[profile.prestige]}·</span>` : ''}[${L.lv}]</div>
    <div class="note">${L.lv >= 120 ? '已滿級，可以轉生！' : `升級還差 ${L.need - L.rest} XP`}</div>
    <div class="stats">
      <div>金幣<b style="color:var(--gold)">${profile.gold.toLocaleString()}g</b></div>
      <div>最佳連殺<b>${profile.best}</b></div>
      <div>連機擊殺<b>${profile.kills}</b></div>
      <div>AI 擊殺<b>${profile.aiKills}</b></div>
    </div>
    ${L.lv >= 120 ? `<button class="btn purple" id="prestige" style="width:100%;margin-top:12px" ${profile.gold < cost ? 'disabled' : ''}>✦ 轉生 ${C.ROMAN[profile.prestige + 1]}（${cost.toLocaleString()}g）</button>` : ''}`;
  $('prestige')?.addEventListener('click', async () => {
    if (!confirm('轉生會把等級歸零並扣金幣，換到新的轉生階級。確定？')) return;
    try { profile = await post('/prestige', {}); renderProfile(); } catch (e) { alert(e.message); }
  });
}

// ───────── 套裝 ─────────
const allSets = () => [
  ...C.PRESETS.map(p => ({ key: 'p:' + p.key, name: p.name, color: p.color, loadout: p.loadout, preset: true })),
  ...profile.loadouts.map((l, i) => ({ key: 'c:' + i, name: l.name, color: '#7dffb0', loadout: C.validateLoadout(l.loadout), custom: i })),
];
const current = () => allSets().find(s => s.key === sel) || allSets()[0];
// 套裝裡每一件：['sword', 0]、['sword', 1]（第 2 把劍）…、['armor', 0]
const pieces = lo => [['sword', 0], ...(lo.extra?.sword || []).map((_, i) => ['sword', i + 1]), ['bow', 0], ...(lo.extra?.bow || []).map((_, i) => ['bow', i + 1]), ['armor', 0]];
const pieceList = (lo, slot, i) => (i ? lo.extra[slot][i - 1] : lo[slot]);
const pieceName = (slot, i, lo) => (slot === 'armor' ? C.PANTS[lo?.pants || 'red'].name : { sword: '劍', bow: '弓' }[slot]) + (i ? ' ' + (i + 1) : '');
// 這條褲子能放哪些附魔（跟核心 validateItem 同規則）
const allowed = (slot, k, pants) => { const d = C.ENCHANTS[k]; return d.slot === slot && (slot !== 'armor' || (pants === 'dark' ? d.pool === 'dark' && k !== 'somber' : d.pool !== 'dark' && (d.pool !== 'rage' || pants === 'rage'))); };
function enchList(lo) {
  return pieces(lo).map(([slot, i]) => {
    const list = pieceList(lo, slot, i), t = C.tierOf(list);
    const es = list.map(([k, l]) => `<span class="${C.ENCHANTS[k].rare ? 'rare' : ''}">${C.ENCHANTS[k].name} ${C.ROMAN[l]}</span>`).join('、') || '<span>無附魔</span>';
    return `<li><b>${t ? C.ROMAN[t] + ' ' : ''}${pieceName(slot, i, lo)}</b>：${es}</li>`;
  }).join('') + (lo.gear?.length ? `<li><b>特殊護甲</b>：${lo.gear.map(k => `<span style="color:${C.GEAR[k].color}">${C.GEAR[k].name}</span>`).join('、')}</li>` : '');
}
function renderSets() {
  $('sets').innerHTML = allSets().map(s => `<button class="set${s.key === sel ? ' on' : ''}" data-k="${s.key}" style="--c:${s.color}"><h4>${esc(s.name)}${s.custom != null ? ' <small style="color:var(--mute)">自訂</small>' : ''}</h4><ul>${enchList(s.loadout)}</ul></button>`).join('')
    + (profile.loadouts.length < 6 ? '<button class="set add" data-k="new">＋ 新增自訂套裝</button>' : '');
}
$('sets').addEventListener('click', e => {
  const b = e.target.closest('.set'); if (!b) return; Sfx.init(); Sfx.click();
  if (b.dataset.k === 'new') return openEditor({ name: '我的套裝', loadout: C.validateLoadout({}) }, null);
  sel = b.dataset.k; localStorage.setItem('pit_sel', sel); renderSets();
});
$('editbtn').onclick = () => { const s = current(); openEditor({ name: s.custom != null ? s.name : s.name + ' (複製)', loadout: structuredClone(s.loadout) }, s.custom ?? null); };

// ───────── 編輯器 ─────────
let ed = null;
function openEditor(set, index, ingame = false) {
  ed = { name: set.name, lo: structuredClone(C.validateLoadout(set.loadout)), index, ingame };
  $('setname').value = ed.name; $('edDelete').hidden = index == null || ingame; $('editerr').textContent = '';
  $('editor').hidden = false; renderEditor();
}
function renderEditor() {
  const v = C.validateLoadout(ed.lo);
  $('cols').innerHTML = pieces(ed.lo).map(([slot, wi]) => {
    const key = slot + ':' + wi, list = pieceList(ed.lo, slot, wi), tok = list.reduce((s, e) => s + e[1], 0), t = C.tierOf(pieceList(v, slot, wi));
    const last = slot !== 'armor' && wi === (ed.lo.extra[slot] || []).length;
    const more = last && ed.lo.extra[slot].length < C.MAX_EXTRA ? `<button class="btn small more" data-s="${slot}" style="margin-top:8px;width:100%">＋ 多帶一把${slot === 'sword' ? '劍' : '弓'}</button>` : '';
    const dark = slot === 'armor' && ed.lo.pants === 'dark';
    const opts = cur => Object.entries(C.ENCHANTS).filter(([k]) => k === cur || allowed(slot, k, ed.lo.pants)).map(([k, d]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${d.rare ? '★ ' : ''}${d.name}</option>`).join('');
    const head = slot !== 'armor' ? '' : `<select class="pants" style="width:100%;margin:4px 0">${Object.entries(C.PANTS).map(([k, p]) => `<option value="${k}" ${k === ed.lo.pants ? 'selected' : ''} style="color:${p.color}">${p.name}</option>`).join('')}</select>
      <div class="tok">${ed.lo.pants === 'rage' ? '深紅褲：可放深紅褲專屬附魔' : ed.lo.pants === 'dark' ? '黑褲：固定有陰鬱，最多再 1 個黑褲附魔' : '一般神秘褲'}</div>`;
    const gear = slot !== 'armor' ? '' : `<div class="tok" style="margin-top:10px">特殊護甲</div>${Object.entries(C.GEAR).map(([k, g]) => `<label class="row" style="gap:6px;font-size:13px" title="${g.desc}"><input type="checkbox" class="gear" value="${k}" ${ed.lo.gear.includes(k) ? 'checked' : ''}><span style="color:${g.color}">${g.name}</span><span class="note">${g.desc}</span></label>`).join('')}`;
    return `<div class="col"><h3>${slot === 'armor' ? C.PANTS[ed.lo.pants].name : C.SLOTS[slot]}${wi ? ' ' + (wi + 1) : ''} <span class="tier t${t}">階級 ${t ? C.ROMAN[t] : "-"}</span>${wi ? `<button class="btn small drop" data-k="${key}" title="拿掉這把" style="float:right">✕</button>` : ''}</h3>${head}<div class="tok">等級總和 ${tok} / ${C.MAX_TOKENS}</div>
      ${list.map(([k, l], i) => k === 'somber' ? `<div class="ench"><b>陰鬱</b><div class="d">${C.ENCHANTS.somber.desc()}</div></div>` : `<div class="ench" data-s="${key}" data-i="${i}"><select class="k">${opts(k)}</select><select class="l">${(dark ? [1] : [1, 2, 3]).map(n => `<option ${n === l ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="x" title="移除">✕</button>
        <div class="d" style="${C.ENCHANTS[k].rare ? 'color:#ff9ae0' : ''}">${C.ENCHANTS[k].desc(l)}</div></div>`).join('')}
      ${list.length < (dark ? 2 : C.MAX_ENCH) ? `<button class="btn small add" data-s="${key}" style="margin-top:10px;width:100%">＋ 加附魔</button>` : ''}${more}${gear}</div>`;
  }).join('');
  const bad = JSON.stringify(v) !== JSON.stringify(ed.lo);
  $('editerr').textContent = bad ? '有附魔不合規則（重複、超過 8 級或 2 個稀有），存檔時會被移除' : '';
}
$('cols').addEventListener('change', e => {
  if (e.target.classList.contains('pants')) { ed.lo.pants = e.target.value; ed.lo = structuredClone(C.validateLoadout(ed.lo)); return renderEditor(); }
  if (e.target.classList.contains('gear')) { ed.lo.gear = [...$('cols').querySelectorAll('.gear:checked')].map(c => c.value); return renderEditor(); }
  const row = e.target.closest('.ench'); if (!row?.dataset.s) return;
  const [slot, wi] = row.dataset.s.split(':'), it = pieceList(ed.lo, slot, +wi)[+row.dataset.i];
  if (e.target.classList.contains('k')) it[0] = e.target.value; else it[1] = +e.target.value;
  renderEditor();
});
$('cols').addEventListener('click', e => {
  if (e.target.classList.contains('x')) { const row = e.target.closest('.ench'), [slot, wi] = row.dataset.s.split(':'); pieceList(ed.lo, slot, +wi).splice(+row.dataset.i, 1); renderEditor(); }
  if (e.target.classList.contains('add')) { const [s, wi] = e.target.dataset.s.split(':'), list = pieceList(ed.lo, s, +wi), used = new Set(list.map(x => x[0])); const k = Object.keys(C.ENCHANTS).find(k => allowed(s, k, ed.lo.pants) && !used.has(k) && !C.ENCHANTS[k].rare); if (k) list.push([k, 1]); renderEditor(); }
  if (e.target.classList.contains('more')) { ed.lo.extra[e.target.dataset.s].push([]); renderEditor(); }
  if (e.target.classList.contains('drop')) { const [s, wi] = e.target.dataset.k.split(':'); ed.lo.extra[s].splice(+wi - 1, 1); renderEditor(); }
});
const closeEditor = () => { $('editor').hidden = true; if (ed?.ingame) setEditorOpen(false); ed = null; };
$('edCancel').onclick = closeEditor;
$('edDelete').onclick = async () => {
  if (!confirm('刪除這套自訂套裝？')) return;
  profile.loadouts.splice(ed.index, 1); sel = 'p:default'; await saveLoadouts(); closeEditor(); renderSets();
};
$('edSave').onclick = async () => {
  const lo = C.validateLoadout(ed.lo), name = $('setname').value.trim() || '我的套裝';
  if (ed.index != null) profile.loadouts[ed.index] = { name, loadout: lo };
  else { if (profile.loadouts.length >= 6) return ($('editerr').textContent = '最多 6 套自訂套裝'); profile.loadouts.push({ name, loadout: lo }); ed.index = profile.loadouts.length - 1; }
  sel = 'c:' + ed.index; localStorage.setItem('pit_sel', sel);
  await saveLoadouts();
  if (ed.ingame) setLoadout(lo);
  closeEditor(); renderSets();
};
async function saveLoadouts() {
  if (offline) { localStorage.setItem('pit_loadouts', JSON.stringify(profile.loadouts)); return; }
  try { profile = await post('/save', { name: $('name').value, loadouts: profile.loadouts }); } catch (e) { alert('存檔失敗：' + e.message); }
}

// ───────── 模式 / 開始 ─────────
function renderMode() {
  document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  $('botsbox').hidden = mode !== 'ai';
}
$('mode').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; localStorage.setItem('pit_mode', mode); renderMode(); };
$('bots').value = localStorage.getItem('pit_bots') || 8; $('botsn').textContent = $('bots').value;
$('aigold').value = localStorage.getItem('pit_aigold') || '';
$('aigold').oninput = () => localStorage.setItem('pit_aigold', $('aigold').value);
$('bots').oninput = () => { $('botsn').textContent = $('bots').value; localStorage.setItem('pit_bots', $('bots').value); };
$('start').onclick = async () => {
  if (inGame) return;
  Sfx.init();
  const name = $('name').value.trim(); if (!name) { $('lobbyerr').textContent = '先輸入暱稱'; $('name').focus(); return; }
  localStorage.setItem('pit_name', name); $('lobbyerr').textContent = '';
  if (mode === 'online' && offline) { $('lobbyerr').textContent = '伺服器連不上，先玩 AI 模式吧'; return; }
  if (!offline && name !== profile.name) post('/save', { name }).catch(() => {});
  inGame = true;
  await startGame({
    mode, name, loadout: current().loadout, bots: +$('bots').value, profile, gold: $('aigold').value !== '' ? Math.max(0, Math.min(1e9, Math.floor(+$('aigold').value) || 0)) : undefined,
    openEditor: inSpawn => {
      if (!inSpawn) return alert('只能在空島（重生點）換套裝');
      document.exitPointerLock?.(); setEditorOpen(true);
      const s = current(); openEditor({ name: s.name, loadout: structuredClone(s.loadout) }, s.custom ?? null, true);
    },
    onExit: err => { inGame = false; $('lobby').hidden = false; if (err) $('lobbyerr').textContent = err; loadProfile(); loadLb(); },
  });
};

// ───────── 排行榜 / 線上人數 ─────────
async function loadLb() {
  try {
    const d = await fetch(API + '/leaderboard').then(r => r.json()), list = d[lbKind] || [];
    $('lblist').innerHTML = list.length ? list.map((r, i) => `<li><span>${i + 1}. <span style="color:${C.levelColor(r.level)}">[${r.prestige ? C.ROMAN[r.prestige] + '·' : ''}${r.level}]</span> ${esc(r.name)}</span><b>${lbKind === 'kills' ? r.kills + ' 殺' : '最佳 ' + r.best}</b></li>`).join('') : '<li>還沒有人上榜，快去拿第一！</li>';
  } catch { $('lblist').innerHTML = '<li>排行榜暫時無法載入</li>'; }
}
$('lbtabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; lbKind = b.dataset.k; document.querySelectorAll('#lbtabs button').forEach(x => x.classList.toggle('on', x === b)); loadLb(); };
async function loadOnline() {
  if (inGame) return;
  try { const d = await fetch(API + '/online').then(r => r.json()); $('onlineinfo').innerHTML = `<span class="online-dot"></span>連機房間：${d.online} 位真人在線`; }
  catch { $('onlineinfo').textContent = ''; }
}

// ───────── 設定 ─────────
function openSettings() {
  $('sSens').value = settings.sens; $('sFov').value = settings.fov; $('sVol').value = settings.volume; $('sShadow').checked = settings.shadows; $('sBob').checked = settings.viewBob; $('sFull').checked = settings.fullscreen;
  const show = () => { $('vSens').textContent = (+$('sSens').value).toFixed(2); $('vFov').textContent = $('sFov').value; $('vVol').textContent = Math.round($('sVol').value * 100) + '%'; };
  ['sSens', 'sFov', 'sVol'].forEach(id => $(id).oninput = show); show();
  renderHotkeys();
  $('settings').hidden = false;
  if (inGame) { $('pause').hidden = true; setEditorOpen(true); } // 遊戲中開設定：先放開滑鼠，關掉時再鎖回去
}
// ───────── 物品欄快捷鍵（鍵盤或滑鼠中鍵／側鍵） ─────────
const RESERVED = ['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyE', 'KeyB', 'KeyL', 'KeyT', 'Tab', 'Enter', 'Slash', 'F1', 'F5', 'KeyV', 'Mouse1', 'Mouse2'];
const keyLabel = c => ({ Mouse3: '滑鼠中鍵', Mouse4: '滑鼠側鍵 4', Mouse5: '滑鼠側鍵 5' }[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, '數字鍵盤 '));
let binding = null;
function renderHotkeys() {
  $('hotkeys').innerHTML = settings.hotkeys.map((k, i) => `<button class="btn small hk${binding === i ? ' on' : ''}" data-i="${i}">${i + 1}：${binding === i ? '按下新的鍵…' : keyLabel(k)}</button>`).join('');
}
function bindKey(code) {
  if (binding == null) return false;
  if (code !== 'Escape') {
    if (RESERVED.includes(code)) { $('hkerr').textContent = `「${keyLabel(code)}」已經有別的功能，換一個`; return true; }
    const other = settings.hotkeys.indexOf(code); if (other >= 0) settings.hotkeys[other] = settings.hotkeys[binding]; // 跟別格互換
    settings.hotkeys[binding] = code; saveSettings(); $('hkerr').textContent = '';
  }
  binding = null; renderHotkeys(); return true;
}
$('hotkeys').onclick = e => { const b = e.target.closest('.hk'); if (!b) return; binding = +b.dataset.i; $('hkerr').textContent = ''; renderHotkeys(); };
$('hkreset').onclick = () => { settings.hotkeys = Array.from({ length: 9 }, (_, i) => 'Digit' + (i + 1)); saveSettings(); binding = null; renderHotkeys(); };
addEventListener('keydown', e => { if (binding != null && !$('settings').hidden) { e.preventDefault(); e.stopImmediatePropagation(); bindKey(e.code); } }, true);
addEventListener('mousedown', e => { if (binding != null && !$('settings').hidden && ![0, 2].includes(e.button)) { e.preventDefault(); e.stopImmediatePropagation(); bindKey('Mouse' + (e.button + 1)); } }, true);
addEventListener('mouseup', e => { if (!$('settings').hidden && [3, 4].includes(e.button)) e.preventDefault(); }); // 側鍵不要觸發上一頁

$('settingsbtn').onclick = openSettings;
$('pauseSettings').onclick = openSettings;
$('sClose').onclick = () => {
  Object.assign(settings, { sens: +$('sSens').value, fov: +$('sFov').value, volume: +$('sVol').value, shadows: $('sShadow').checked, viewBob: $('sBob').checked, fullscreen: $('sFull').checked });
  binding = null; saveSettings(); $('settings').hidden = true;
  if (inGame) setEditorOpen(false);
};

$('name').value = localStorage.getItem('pit_name') || '';
if (!navigator.onLine) offline = true;
profile.loadouts = JSON.parse(localStorage.getItem('pit_loadouts') || '[]');
renderProfile(); renderSets(); renderMode();
loadProfile(); loadLb(); loadOnline(); setInterval(loadOnline, 10000);
