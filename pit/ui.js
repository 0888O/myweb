import * as C from './pit-core.js?v=4';
import { startGame, setLoadout, setEditorOpen, settings, saveSettings, API, Sfx } from './game.js?v=4';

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
function enchList(lo) {
  return ['sword', 'bow', 'armor'].map(slot => {
    const t = C.tierOf(lo[slot]);
    const es = lo[slot].map(([k, l]) => `<span class="${C.ENCHANTS[k].rare ? 'rare' : ''}">${C.ENCHANTS[k].name} ${C.ROMAN[l]}</span>`).join('、') || '<span>無附魔</span>';
    return `<li><b>${t ? C.ROMAN[t] + ' ' : ''}${{ sword: '劍', bow: '弓', armor: '褲' }[slot]}</b>：${es}</li>`;
  }).join('');
}
function renderSets() {
  $('sets').innerHTML = allSets().map(s => `<button class="set${s.key === sel ? ' on' : ''}" data-k="${s.key}" style="--c:${s.color}"><h4>${esc(s.name)}${s.custom != null ? ' <small style="color:var(--mute)">自訂</small>' : ''}</h4><ul>${enchList(s.loadout)}</ul></button>`).join('')
    + (profile.loadouts.length < 6 ? '<button class="set add" data-k="new">＋ 新增自訂套裝</button>' : '');
}
$('sets').addEventListener('click', e => {
  const b = e.target.closest('.set'); if (!b) return; Sfx.init(); Sfx.click();
  if (b.dataset.k === 'new') return openEditor({ name: '我的套裝', loadout: { sword: [], bow: [], armor: [] } }, null);
  sel = b.dataset.k; localStorage.setItem('pit_sel', sel); renderSets();
});
$('editbtn').onclick = () => { const s = current(); openEditor({ name: s.custom != null ? s.name : s.name + ' (複製)', loadout: structuredClone(s.loadout) }, s.custom ?? null); };

// ───────── 編輯器 ─────────
let ed = null;
function openEditor(set, index, ingame = false) {
  ed = { name: set.name, lo: { sword: [...set.loadout.sword.map(e => [...e])], bow: [...set.loadout.bow.map(e => [...e])], armor: [...set.loadout.armor.map(e => [...e])] }, index, ingame };
  $('setname').value = ed.name; $('edDelete').hidden = index == null || ingame; $('editerr').textContent = '';
  $('editor').hidden = false; renderEditor();
}
function renderEditor() {
  const v = C.validateLoadout(ed.lo);
  $('cols').innerHTML = ['sword', 'bow', 'armor'].map(slot => {
    const list = ed.lo[slot], tok = list.reduce((s, e) => s + e[1], 0), t = C.tierOf(v[slot]);
    const opts = cur => Object.entries(C.ENCHANTS).filter(([, d]) => d.slot === slot).map(([k, d]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${d.rare ? '★ ' : ''}${d.name}</option>`).join('');
    return `<div class="col"><h3>${C.SLOTS[slot]} <span class="tier t${t}">階級 ${C.ROMAN[t] || '-'}</span></h3><div class="tok">等級總和 ${tok} / ${C.MAX_TOKENS}</div>
      ${list.map(([k, l], i) => `<div class="ench" data-s="${slot}" data-i="${i}"><select class="k">${opts(k)}</select><select class="l">${[1, 2, 3].map(n => `<option ${n === l ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="x" title="移除">✕</button>
        <div class="d" style="${C.ENCHANTS[k].rare ? 'color:#ff9ae0' : ''}">${C.ENCHANTS[k].desc(l)}</div></div>`).join('')}
      ${list.length < C.MAX_ENCH ? `<button class="btn small add" data-s="${slot}" style="margin-top:10px;width:100%">＋ 加附魔</button>` : ''}</div>`;
  }).join('');
  const bad = ['sword', 'bow', 'armor'].some(s => JSON.stringify(v[s]) !== JSON.stringify(ed.lo[s]));
  $('editerr').textContent = bad ? '有附魔不合規則（重複、超過 8 級或 2 個稀有），存檔時會被移除' : '';
}
$('cols').addEventListener('change', e => {
  const row = e.target.closest('.ench'); if (!row) return;
  const it = ed.lo[row.dataset.s][+row.dataset.i];
  if (e.target.classList.contains('k')) it[0] = e.target.value; else it[1] = +e.target.value;
  renderEditor();
});
$('cols').addEventListener('click', e => {
  if (e.target.classList.contains('x')) { const row = e.target.closest('.ench'); ed.lo[row.dataset.s].splice(+row.dataset.i, 1); renderEditor(); }
  if (e.target.classList.contains('add')) { const s = e.target.dataset.s, used = new Set(ed.lo[s].map(x => x[0])); const k = Object.keys(C.ENCHANTS).find(k => C.ENCHANTS[k].slot === s && !used.has(k) && !C.ENCHANTS[k].rare); ed.lo[s].push([k, 1]); renderEditor(); }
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
  $('botsbox').hidden = $('goldbox').hidden = mode !== 'ai';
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
    mode, name, loadout: current().loadout, bots: +$('bots').value, profile, gold: mode === 'ai' && $('aigold').value !== '' ? Math.max(0, Math.min(1e9, Math.floor(+$('aigold').value) || 0)) : undefined,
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
  $('settings').hidden = false;
  if (inGame) { $('pause').hidden = true; setEditorOpen(true); } // 遊戲中開設定：先放開滑鼠，關掉時再鎖回去
}
$('settingsbtn').onclick = openSettings;
$('pauseSettings').onclick = openSettings;
$('sClose').onclick = () => {
  Object.assign(settings, { sens: +$('sSens').value, fov: +$('sFov').value, volume: +$('sVol').value, shadows: $('sShadow').checked, viewBob: $('sBob').checked, fullscreen: $('sFull').checked });
  saveSettings(); $('settings').hidden = true;
  if (inGame) setEditorOpen(false);
};

$('name').value = localStorage.getItem('pit_name') || '';
if (!navigator.onLine) offline = true;
profile.loadouts = JSON.parse(localStorage.getItem('pit_loadouts') || '[]');
renderProfile(); renderSets(); renderMode();
loadProfile(); loadLb(); loadOnline(); setInterval(loadOnline, 10000);
