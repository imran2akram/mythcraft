// Block Lab: main app (tabs, Blockly workspace, projects, copy-for-Claude).
import { el } from './dom.js';
import { newProject, saveProject, deleteProject, loadAll, loadProject, getCurrentId, setCurrentId, makeProjectId, exportCode, importCode, newId, lsGet, lsSet } from './store.js';
import { blankCostume, costumeCanvas } from './spritedata.js';
import { registerBlocks, registerGenerators, makeToolbox, variablesFlyout, setSpriteNamesProvider, lineCodeFromWorkspace, lineCodeFromJson, CATS } from './blocks.js';
import { createSpritesTab } from './sprites.js';
import { Player } from './player.js';
import { extractMod } from './extract.js';
import { describeProject } from './summary.js';
import { encodeMod, modIsEmpty } from './modcode.js';
import { WorldView } from './worldview.js';
import { createCollab } from './collabctl.js';

const $ = (s) => document.querySelector(s);
const B = window.Blockly;

const app = {
  project: null, projectId: null, selected: 0, tab: 'code', ws: null, loading: false, lineText: '', view: '2d',
  changed() { scheduleSave(); scheduleBar(); },
  badge(id) { return collab ? collab.badge(id) : null; },
  select(i) { selectSprite(i); },
  addSprite, renameSprite, deleteSprite,
  readOnly: false, collabOn: false,
};
let collab = null; // Code together (created at the end; stays idle when the page has no room / db)

// ---------- little helpers ----------
function showDialog(d) { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
function closeDialog(d) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
let noteTimer = 0;
function note(msg) {
  const n = $('#note');
  n.textContent = msg; n.hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { n.hidden = true; }, 9000);
}
async function copyOrShow(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    note(okMsg);
    return;
  } catch (e) { /* clipboard blocked: show a select-all box instead */ }
  const box = $('#copyBox');
  box.value = text;
  showDialog($('#copyDlg'));
  box.focus(); box.select();
}

// ---------- theme ----------
function isDark() {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'dark' || (t !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function applyTheme(mode) {
  if (mode === 'light' || mode === 'dark') document.documentElement.setAttribute('data-theme', mode);
  else document.documentElement.removeAttribute('data-theme');
  afterThemeChange();
}
function afterThemeChange() {
  if (app.ws && B) app.ws.setTheme(isDark() ? themeDark : themeLight);
  players.forEach((p) => p.refreshColors());
}
let themeLight = null; let themeDark = null;
function makeThemes() {
  if (!B) return;
  const st = (c) => ({ colourPrimary: c, colourSecondary: shade(c, 0.12), colourTertiary: shade(c, -0.12) });
  const C = Object.fromEntries(CATS.map((c) => [c.id, c.colour]));
  const blockStyles = {
    math_blocks: st(C.operators), logic_blocks: st(C.operators), text_blocks: st(C.operators),
    loop_blocks: st(C.control), variable_blocks: st(C.variables), variable_dynamic_blocks: st(C.variables),
  };
  const base = (bg, tb, fg, fly) => ({
    base: B.Themes.Classic,
    blockStyles,
    fontStyle: { family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', weight: '600', size: 12 },
    componentStyles: {
      workspaceBackgroundColour: bg, toolboxBackgroundColour: tb, toolboxForegroundColour: fg,
      flyoutBackgroundColour: fly, flyoutForegroundColour: fg, flyoutOpacity: 1, scrollbarColour: '#8a93a0',
      insertionMarkerColour: '#ffffff', insertionMarkerOpacity: 0.3, scrollbarOpacity: 0.45, cursorColour: '#9aa3ae',
    },
  });
  themeLight = B.Theme.defineTheme('blocklab-light', base('#f4f6f9', '#e6eaf0', '#2a2f36', '#e3e8ef'));
  themeDark = B.Theme.defineTheme('blocklab-dark', base('#1d2127', '#262b33', '#e2e5e9', '#2b3139'));
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}

// ---------- players ----------
const players = [];
// chat lines and toasts sit on top of the stage (both views)
let toastTimer = 0;
function chatLine(text) {
  const box = $('#chat');
  const d = el('div', { text });
  box.append(d);
  while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => d.classList.add('fade'), 6000);
  setTimeout(() => d.remove(), 7500);
}
function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3000);
}
const mainPlayer = new Player($('#stage'), {
  onChat: chatLine, onToast: toast,
  onAsk: (q) => {
    const f = $('#askBar');
    f.hidden = q === null;
    if (q !== null) { $('#askQ').textContent = q; $('#askInput').value = ''; setTimeout(() => $('#askInput').focus(), 0); }
  },
});
const previewPlayer = new Player($('#pvStage'), { logEl: $('#pvLog') });
players.push(mainPlayer, previewPlayer);
const worldView = new WorldView($('#world'), mainPlayer.world);
mainPlayer.worldView = worldView;

// ---------- project / sprites ----------
const spriteNames = () => (app.project ? app.project.sprites.map((s) => s.name) : []);
setSpriteNamesProvider(spriteNames);

function syncCode() {
  if (app.ws && !app.loading && !app.readOnly && app.project.sprites[app.selected]) {
    try { app.project.sprites[app.selected].code = B.serialization.workspaces.save(app.ws); } catch (e) { /* keep old code */ }
  }
}
let saveTimer = 0;
let warned = false;
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); if (collab) collab.changed(); }
function saveNow() {
  clearTimeout(saveTimer);
  if (!app.project) return;
  syncCode();
  if (app.collabOn) return; // the shared project lives in the shared doc, not in this device's list
  const ok = saveProject(app.projectId, app.project);
  setCurrentId(app.projectId);
  if (!ok && !warned) { warned = true; note('I could not save on this device (storage is full or blocked). Use "Copy project code" to keep your game.'); }
}

function setProject(project, id) {
  app.project = project; app.projectId = id; app.selected = 0;
  $('#projectName').textContent = project.name;
  spritesTab.resetCostume();
  loadCode(); renderSpriteBar(); spritesTab.refresh();
  reloadStage();
  setView(usesMythcraft(project) ? 'world' : '2d');
}
function usesMythcraft(p) { return p.sprites.some((s) => s.code && JSON.stringify(s.code).includes('"type":"mc_')); }
// the stage always shows the sprites as they start; a new run starts from the saved state
function reloadStage() { mainPlayer.load(app.project); refreshInfo(true); }

let barTimer = 0;
function scheduleBar() { clearTimeout(barTimer); barTimer = setTimeout(renderSpriteBar, 200); }
function renderSpriteBar() {
  const bar = $('#spriteBar');
  bar.textContent = '';
  app.project.sprites.forEach((s, i) => {
    const cv = el('canvas', { width: 40, height: 40, class: 'thumb' });
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(costumeCanvas(s.costumes[0]), 0, 0, 40, 40);
    bar.append(el('button', { class: 'sprite-chip', type: 'button', 'aria-current': String(i === app.selected), onclick: () => selectSprite(i) }, cv, el('span', { text: s.name }), app.badge(s.id)));
  });
  bar.append(el('button', { class: 'sprite-chip add', type: 'button', 'aria-label': 'Add a sprite', title: 'Add a sprite', onclick: () => addSprite() }, '+'));
}

// ---------- the selected sprite's fields ----------
const F = { name: $('#spName'), x: $('#spX'), y: $('#spY'), size: $('#spSize'), dir: $('#spDir') };
function liveSprite() {
  const def = app.project && app.project.sprites[app.selected];
  const I = mainPlayer.interp;
  return def && I ? I.sprites.find((s) => s.def === def && !s.isClone) || null : null;
}
function refreshInfo(force) {
  const def = app.project && app.project.sprites[app.selected];
  if (!def) return;
  const sp = liveSprite() || { x: def.x, y: def.y, size: def.size == null ? 100 : def.size, dir: def.dir == null ? 90 : def.dir, visible: def.visible !== false };
  const put = (k, v) => { if (force || document.activeElement !== F[k]) F[k].value = String(v); };
  put('name', def.name); put('x', Math.round(sp.x)); put('y', Math.round(sp.y)); put('size', Math.round(sp.size)); put('dir', Math.round(sp.dir));
  $('#spShow').setAttribute('aria-pressed', String(!!sp.visible)); $('#spHide').setAttribute('aria-pressed', String(!sp.visible));
}
function setSpriteProp(k, v) {
  if (app.readOnly) return;
  const def = app.project.sprites[app.selected];
  const sp = liveSprite();
  if (sp) sp[k] = v;
  if (!mainPlayer.running) def[k] = v; // while running only the live sprite changes
  scheduleSave();
}
const clampN = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
F.name.addEventListener('change', () => renameSprite(app.selected, F.name.value));
F.x.addEventListener('change', () => { setSpriteProp('x', clampN(parseFloat(F.x.value), -2000, 2000, 0)); refreshInfo(true); });
F.y.addEventListener('change', () => { setSpriteProp('y', clampN(parseFloat(F.y.value), -2000, 2000, 0)); refreshInfo(true); });
F.size.addEventListener('change', () => { setSpriteProp('size', clampN(parseFloat(F.size.value), 10, 500, 100)); refreshInfo(true); });
F.dir.addEventListener('change', () => { const d = parseFloat(F.dir.value); setSpriteProp('dir', Number.isFinite(d) ? ((d % 360) + 360) % 360 : 90); refreshInfo(true); });
$('#spShow').addEventListener('click', () => { setSpriteProp('visible', true); refreshInfo(true); });
$('#spHide').addEventListener('click', () => { setSpriteProp('visible', false); refreshInfo(true); });
setInterval(() => { if (app.project && !document.hidden) refreshInfo(false); }, 250);

function selectSprite(i) {
  syncCode();
  if (collab) collab.beforeSelect();
  app.selected = Math.max(0, Math.min(i, app.project.sprites.length - 1));
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh(); refreshInfo(true);
  if (collab) collab.onSelect();
}
function addSprite() {
  syncCode();
  const n = app.project.sprites.length + 1;
  if (n > 20) return;
  const names = spriteNames();
  let name = 'Sprite ' + n; for (let k = n; names.includes(name); k++) name = 'Sprite ' + (k + 1);
  app.project.sprites.push({ id: newId(), name, x: 0, y: 0, costumes: [blankCostume(16, 'costume 1')], code: null });
  reloadStage();
  selectSprite(app.project.sprites.length - 1);
  scheduleSave();
}
function renameSprite(i, raw) {
  if (app.readOnly && i === app.selected) { refreshInfo(true); return; }
  syncCode();
  const s = app.project.sprites[i];
  let name = String(raw).trim().slice(0, 24) || s.name;
  if (app.project.sprites.some((o, j) => j !== i && o.name === name)) name += ' 2';
  const old = s.name;
  s.name = name;
  // keep "touching" blocks pointing at the renamed sprite
  const fix = (o) => {
    if (Array.isArray(o)) o.forEach(fix);
    else if (o && typeof o === 'object') {
      if (o.type === 'bl_touching_sprite' && o.fields && o.fields.NAME === old) o.fields.NAME = name;
      Object.values(o).forEach(fix);
    }
  };
  app.project.sprites.forEach((sp) => fix(sp.code));
  loadCode(); renderSpriteBar(); spritesTab.refresh(); reloadStage(); scheduleSave();
}
function deleteSprite(i) {
  if (app.project.sprites.length <= 1 || (app.readOnly && i === app.selected)) return;
  syncCode();
  const gone = app.project.sprites[i].name;
  if (collab) collab.spriteDeleted(app.project.sprites[i].id);
  app.project.sprites.splice(i, 1);
  app.selected = Math.min(app.selected, app.project.sprites.length - 1);
  const fix = (o) => {
    if (Array.isArray(o)) o.forEach(fix);
    else if (o && typeof o === 'object') {
      if (o.type === 'bl_touching_sprite' && o.fields && o.fields.NAME === gone) o.fields.NAME = '';
      Object.values(o).forEach(fix);
    }
  };
  app.project.sprites.forEach((sp) => fix(sp.code));
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh(); reloadStage(); scheduleSave();
}

// ---------- Code together: hooks the collab controller uses ----------
// Someone else is on this sprite: look but do not touch (blocks locked, block categories, costume editor and sprite fields off).
function setReadOnly(ro) {
  app.readOnly = ro;
  if (app.ws) {
    app.ws.options.readOnly = ro;
    if (ro) { try { app.ws.getToolbox().clearSelection(); } catch (e) { /* ignore */ } }
  }
  for (const b of $('#catCol').children) b.disabled = ro;
  for (const k of Object.values(F)) k.disabled = ro;
  $('#spShow').disabled = ro; $('#spHide').disabled = ro;
  $('#panel-sprites').classList.toggle('ro', ro);
  const ec = document.querySelector('#panel-sprites .editor-col');
  if (ec) ec.inert = ro;
  document.querySelector('.blocks-wrap').classList.toggle('ro', ro);
}
// the project object was replaced with newer parts from other people
function remoteApplied(info) {
  $('#projectName').textContent = app.project.name;
  if (info.selGone) spritesTab.resetCostume();
  if (info.selChanged) { loadCode(); refreshInfo(true); }
  renderSpriteBar(); spritesTab.refresh();
  if (!mainPlayer.running) reloadStage(); // a run that is going keeps going: it is yours
}
function saveLocal(copyName) {
  saveNow();
  if (copyName) saveProject(makeProjectId(), { name: copyName, sprites: app.project.sprites });
}
function leaveShared(localId) {
  let p = localId ? loadProject(localId) : null;
  let id = localId;
  if (!p) { p = newProject(); id = makeProjectId(); }
  setProject(p, id); setCurrentId(id); showTab('code');
}

// ---------- round category buttons (they drive Blockly's toolbox) ----------
function setupCategoryButtons() {
  const col = $('#catCol');
  col.textContent = '';
  const toolbox = app.ws.getToolbox();
  CATS.forEach((c, i) => {
    col.append(el('button', { class: 'cat', type: 'button', 'aria-pressed': 'false', 'data-cat': c.id, onclick: () => {
      const sel = toolbox.getSelectedItem();
      if (sel && toolbox.getToolboxItems().indexOf(sel) === i) toolbox.clearSelection(); else toolbox.selectItemByPosition(i);
    } }, el('span', { class: 'dot', style: 'background:' + c.colour, text: c.icon }), c.name));
  });
  app.ws.addChangeListener((e) => {
    if (e.type !== B.Events.TOOLBOX_ITEM_SELECT) return;
    for (const b of col.children) b.setAttribute('aria-pressed', String(b.dataset.cat === (CATS.find((c) => c.name === e.newItem) || {}).id));
  });
}

// ---------- Blockly ----------
function setupBlockly() {
  if (!B || !B.inject || !(B.JavaScript)) { $('#blocklyDiv').hidden = true; $('#noBlockly').hidden = false; renderLine(''); return; }
  makeThemes();
  registerBlocks();
  registerGenerators();
  app.ws = B.inject('blocklyDiv', {
    toolbox: makeToolbox(),
    theme: isDark() ? themeDark : themeLight,
    renderer: 'zelos',
    sounds: false,
    media: 'https://cdn.jsdelivr.net/npm/blockly@10.4.3/media/',
    trashcan: true,
    zoom: { controls: true, wheel: false, startScale: 1.2, maxScale: 2, minScale: 0.5, scaleSpeed: 1.2 },
    move: { scrollbars: true, drag: true, wheel: true },
    grid: { spacing: 28, length: 2, colour: 'rgba(128,138,150,.25)', snap: false },
  });
  window.__blocklabWs = app.ws; // handy for tests and debugging
  app.ws.registerToolboxCategoryCallback('BL_VARIABLES', variablesFlyout);
  setupCategoryButtons();
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { try { B.svgResize(app.ws); } catch (e) { /* ignore */ } }).observe($('#blocklyDiv'));
  app.ws.addChangeListener((e) => {
    if (e.isUiEvent || app.loading) return;
    scheduleSave();
    scheduleLine();
  });
}
function loadCode() {
  if (!app.ws) return;
  app.loading = true;
  try {
    app.ws.clear();
    const code = app.project.sprites[app.selected].code;
    if (code) { try { B.serialization.workspaces.load(code, app.ws); } catch (e) { app.ws.clear(); } }
  } finally { app.loading = false; }
  updateLine();
  setTimeout(() => { try { B.svgResize(app.ws); } catch (e) { /* ignore */ } }, 0);
}

let lineTimer = 0;
function scheduleLine() { clearTimeout(lineTimer); lineTimer = setTimeout(updateLine, 120); }
function updateLine() { if ($('#linePanel').hidden && !app.forceLine) return; renderLine(app.ws ? lineCodeFromWorkspace(app.ws) : ''); }
function renderLine(text) {
  app.lineText = text;
  const box = $('#lineCode');
  box.textContent = '';
  if (!text) { box.append(el('div', { class: 'empty', text: '// Drag blocks to see line code here.' })); return; }
  for (const l of text.split('\n')) box.append(el('div', { class: 'cl', text: l }));
}

// ---------- copy for Claude ----------
function buildClaudeText() {
  syncCode();
  const p = app.project;
  const parts = [`Block Lab project: ${p.name}`, '', 'What my blocks do:', describeProject(p), '', 'Line code:'];
  p.sprites.forEach((s, i) => {
    const code = i === app.selected && app.ws ? lineCodeFromWorkspace(app.ws) : lineCodeFromJson(s.code);
    parts.push(`// ${s.name}`, code || '// (no blocks yet)', '');
  });
  let mod = null; let notes = [];
  try { ({ mod, notes } = extractMod(p)); } catch (e) { mod = null; }
  if (mod && !modIsEmpty(mod)) {
    parts.push('Mythcraft mod code:', encodeMod(mod));
    if (notes.length) parts.push('', ...notes.map((n) => 'Note: ' + n));
  } else {
    parts.push('(No Mythcraft blocks yet, so there is no mod code.)');
  }
  return parts.join('\n');
}

// ---------- tabs ----------
const spritesTab = createSpritesTab($('#panel-sprites'), app);
function showTab(name) {
  if (app.tab === 'code' || app.tab === 'sprites') syncCode();
  app.tab = name;
  for (const b of document.querySelectorAll('.tab')) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const t of ['code', 'sprites']) $('#panel-' + t).hidden = t !== name;
  $('#catCol').style.visibility = name === 'code' ? '' : 'hidden';
  $('#lineBtn').hidden = name !== 'code';
  if (name === 'code') { renderSpriteBar(); if (app.ws) { loadCode(); } }
  if (name === 'sprites') spritesTab.refresh();
  saveNow();
  if (collab) collab.onTab();
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
document.querySelectorAll('.tab').forEach((b, i, all) => b.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); showTab(n.dataset.tab);
  }
}));

// ---------- stage controls ----------
$('#playBtn').addEventListener('click', () => { syncCode(); mainPlayer.load(app.project); mainPlayer.play(); });
$('#stopBtn').addEventListener('click', () => { mainPlayer.stop(); });
$('#askBar').addEventListener('submit', (e) => { e.preventDefault(); mainPlayer.submitAnswer($('#askInput').value); });
document.querySelectorAll('.keys .key').forEach((b) => {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); mainPlayer.keyDown(b.dataset.key); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => mainPlayer.keyUp(b.dataset.key));
});

// 2D stage <-> Mythcraft world. The 3D renderer exists only while the world is shown.
async function setView(v) {
  app.view = v;
  mainPlayer.setView(v);
  $('#view2d').setAttribute('aria-pressed', String(v === '2d'));
  $('#viewWorld').setAttribute('aria-pressed', String(v === 'world'));
  $('#stage').hidden = v === 'world';
  $('#world').hidden = v !== 'world';
  if (v === 'world') {
    try { await worldView.show(); } catch (e) {
      if (app.view === 'world') { note('The 3D world could not load (no internet?). Showing the 2D stage.'); setView('2d'); }
    }
  } else worldView.hide();
}
$('#view2d').addEventListener('click', () => setView('2d'));
$('#viewWorld').addEventListener('click', () => setView('world'));

// full-screen stage (falls back to a full-window layout where the browser has no element full screen, like iPhone)
const stageBox = $('#stageBox');
function toggleFull() {
  const fs = document.fullscreenElement === stageBox || stageBox.classList.contains('is-full');
  if (fs) {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    stageBox.classList.remove('is-full');
  } else if (stageBox.requestFullscreen) {
    stageBox.requestFullscreen().catch(() => stageBox.classList.add('is-full'));
  } else stageBox.classList.add('is-full');
}
$('#fullBtn').addEventListener('click', toggleFull);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') stageBox.classList.remove('is-full'); });

// Line code is a toggle under the code area
function setLine(on) {
  $('#linePanel').hidden = !on;
  $('#lineBtn').setAttribute('aria-pressed', String(on));
  lsSet('blocklab.line', on ? '1' : '0');
  if (on) updateLine();
  setTimeout(() => { if (app.ws) try { B.svgResize(app.ws); } catch (e) { /* ignore */ } }, 0);
}
$('#lineBtn').addEventListener('click', () => setLine($('#linePanel').hidden));

const KEYMAP = { ' ': 'space', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
function keyTarget(e) {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return null;
  if ($('#previewDlg').open) return previewPlayer;
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return null;
  return mainPlayer;
}
window.addEventListener('keydown', (e) => {
  const active = keyTarget(e);
  if (!active) return;
  const k = KEYMAP[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : null);
  if (!k) return;
  const t = e.target;
  if (KEYMAP[e.key] && active.running && !(t && t.tagName === 'BUTTON' && e.key === ' ')) e.preventDefault();
  if (!e.repeat) active.keyDown(k);
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : null);
  if (k) { mainPlayer.keyUp(k); previewPlayer.keyUp(k); }
});

// ---------- header buttons ----------
$('#copyClaude').addEventListener('click', () => copyOrShow(buildClaudeText(), 'Copied! Now paste it to Claude.'));
$('#copyLine').addEventListener('click', () => copyOrShow(app.lineText || '// (no blocks yet)', 'Copied the line code!'));
let themeMode = 'auto';
try { const m = lsGet('blocklab.theme'); if (m === 'light' || m === 'dark') themeMode = m; } catch (e) { /* ignore */ }
$('#themeBtn').addEventListener('click', () => {
  themeMode = themeMode === 'auto' ? (isDark() ? 'light' : 'dark') : themeMode === 'dark' ? 'light' : 'dark';
  lsSet('blocklab.theme', themeMode); applyTheme(themeMode);
});
if (window.matchMedia) { try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', afterThemeChange); } catch (e) { /* old browsers */ } }
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d || (e.target.closest && e.target.closest('[data-close]'))) closeDialog(d); });
}
$('#selectAll').addEventListener('click', () => { const b = $('#copyBox'); b.focus(); b.select(); });
window.addEventListener('resize', () => { if (app.ws) try { B.svgResize(app.ws); } catch (e) { /* ignore */ } });
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

// ---------- projects dialog ----------
const projDlg = $('#projectsDlg');
$('#projectBtn').addEventListener('click', () => { saveNow(); renderProjects(); $('#projName').value = app.project.name; $('#importMsg').textContent = ''; showDialog(projDlg); });
$('#projName').addEventListener('change', () => {
  app.project.name = $('#projName').value.trim().slice(0, 40) || 'My Game';
  $('#projectName').textContent = app.project.name; scheduleSave(); renderProjects();
});
$('#newProj').addEventListener('click', () => {
  if (app.collabOn) { note('Turn off Code together to start a different project.'); return; }
  saveNow();
  const p = newProject('New game ' + (loadAll().length + 1));
  const id = makeProjectId();
  setProject(p, id); saveNow(); closeDialog(projDlg); showTab('code');
});
$('#copyProj').addEventListener('click', async () => { saveNow(); copyOrShow(await exportCode(app.project), 'Copied the project code!'); });
$('#importBtn').addEventListener('click', async () => {
  const msg = $('#importMsg');
  if (app.collabOn) { msg.textContent = 'Turn off Code together to open a different project.'; return; }
  try {
    const p = await importCode($('#importBox').value);
    saveNow();
    setProject(p, makeProjectId()); saveNow();
    $('#importBox').value = ''; closeDialog(projDlg); showTab('code');
    note('Opened "' + p.name + '".');
  } catch (e) { msg.textContent = e && e.message ? e.message : 'That code did not work.'; }
});
const confirming = new Set();
function renderProjects() {
  const list = $('#projList');
  list.textContent = '';
  const items = loadAll().sort((a, b) => b.updated - a.updated);
  if (!items.length) list.append(el('li', { class: 'muted', text: 'Nothing saved yet.' }));
  for (const it of items) {
    const cur = it.id === app.projectId;
    list.append(el('li', {},
      el('span', { class: 'pname', text: it.name + (cur ? ' (open now)' : '') }),
      cur ? null : el('button', { class: 'btn', type: 'button', onclick: () => openSaved(it.id) }, 'Open'),
      el('button', { class: 'btn', type: 'button', onclick: () => preview(it.id) }, '👀 Preview'),
      cur ? null : el('button', { class: 'btn danger', type: 'button', onclick: () => {
        if (!confirming.has(it.id)) { confirming.add(it.id); renderProjects(); return; }
        confirming.delete(it.id); deleteProject(it.id); renderProjects();
      } }, confirming.has(it.id) ? 'Really delete?' : '🗑')));
  }
}
function openSaved(id) {
  if (app.collabOn) { note('Turn off Code together to open a different project.'); return; }
  saveNow();
  const p = loadProject(id);
  if (!p) { note('That project could not be opened.'); return; }
  setProject(p, id); setCurrentId(id); closeDialog(projDlg); showTab('code');
}
function preview(id) {
  saveNow();
  const p = loadProject(id);
  if (!p) { note('That project could not be opened.'); return; }
  $('#previewTitle').textContent = 'Preview: ' + p.name;
  previewPlayer.load(p);
  showDialog($('#previewDlg'));
  previewPlayer.setVisible(true);
  previewPlayer.play();
}
$('#pvPlay').addEventListener('click', () => { previewPlayer.log(null); previewPlayer.play(); });
$('#pvStop').addEventListener('click', () => previewPlayer.stop());
$('#previewDlg').addEventListener('close', () => { previewPlayer.stop(); previewPlayer.setVisible(false); });

// ---------- start ----------
(function init() {
  const m = lsGet('blocklab.theme');
  if (m === 'light' || m === 'dark') document.documentElement.setAttribute('data-theme', m);
  let project = null; let id = getCurrentId();
  if (id) project = loadProject(id);
  if (!project) { project = newProject(); id = makeProjectId(); }
  app.project = project; app.projectId = id;
  setupBlockly();
  setProject(project, id);
  mainPlayer.setVisible(true);
  if (lsGet('blocklab.line') === '1') setLine(true);
  saveNow();
  app.player = mainPlayer; app.worldView = worldView;
  window.__blocklab = app; // handy for tests and debugging
  // Code together: after the first paint; it only shows up when the page can reach room, db and user
  collab = createCollab(app, {
    setProject, saveLocal, leave: leaveShared, syncCode, setReadOnly, renderSpriteBar, remoteApplied, note, showDialog, closeDialog,
  });
  collab.init().catch(() => {});
})();
