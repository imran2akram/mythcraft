// Block Lab: main app (tabs, Blockly workspace, projects, copy-for-Claude).
import { el } from './dom.js';
import { newProject, saveProject, deleteProject, loadAll, loadProject, getCurrentId, setCurrentId, makeProjectId, exportCode, importCode, newId, lsGet, lsSet } from './store.js';
import { blankCostume, costumeCanvas } from './spritedata.js';
import { registerBlocks, registerGenerators, makeToolbox, setSpriteNamesProvider, lineCodeFromWorkspace, lineCodeFromJson } from './blocks.js';
import { createSpritesTab } from './sprites.js';
import { Player } from './player.js';
import { extractMod } from './extract.js';
import { describeProject } from './summary.js';
import { encodeMod, modIsEmpty } from './modcode.js';

const $ = (s) => document.querySelector(s);
const B = window.Blockly;

const app = {
  project: null, projectId: null, selected: 0, tab: 'code', ws: null, loading: false, lineText: '',
  changed() { scheduleSave(); },
  select(i) { selectSprite(i); },
  addSprite, renameSprite, deleteSprite,
};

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
  const base = (bg, tb, fg, fly) => ({
    base: B.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: bg, toolboxBackgroundColour: tb, toolboxForegroundColour: fg,
      flyoutBackgroundColour: fly, flyoutForegroundColour: fg, flyoutOpacity: 1, scrollbarColour: '#8a93a0',
      insertionMarkerColour: '#ffffff', insertionMarkerOpacity: 0.3, scrollbarOpacity: 0.45, cursorColour: '#9aa3ae',
    },
  });
  themeLight = B.Theme.defineTheme('blocklab-light', base('#f4f6f9', '#e6eaf0', '#2a2f36', '#dde3ea'));
  themeDark = B.Theme.defineTheme('blocklab-dark', base('#1d2127', '#262b33', '#e2e5e9', '#2e343d'));
}

// ---------- players ----------
const players = [];
const mainPlayer = new Player($('#stage'), $('#gameLog'));
const previewPlayer = new Player($('#pvStage'), $('#pvLog'));
players.push(mainPlayer, previewPlayer);

// ---------- project / sprites ----------
const spriteNames = () => (app.project ? app.project.sprites.map((s) => s.name) : []);
setSpriteNamesProvider(spriteNames);

function syncCode() {
  if (app.ws && !app.loading && app.project.sprites[app.selected]) {
    try { app.project.sprites[app.selected].code = B.serialization.workspaces.save(app.ws); } catch (e) { /* keep old code */ }
  }
}
let saveTimer = 0;
let warned = false;
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); }
function saveNow() {
  clearTimeout(saveTimer);
  if (!app.project) return;
  syncCode();
  const ok = saveProject(app.projectId, app.project);
  setCurrentId(app.projectId);
  if (!ok && !warned) { warned = true; note('I could not save on this device (storage is full or blocked). Use "Copy project code" to keep your game.'); }
}

function setProject(project, id) {
  app.project = project; app.projectId = id; app.selected = 0;
  $('#projectName').textContent = project.name;
  spritesTab.resetCostume();
  loadCode(); renderSpriteBar(); spritesTab.refresh();
}

function renderSpriteBar() {
  const bar = $('#spriteBar');
  bar.textContent = '';
  app.project.sprites.forEach((s, i) => {
    const cv = el('canvas', { width: 36, height: 36, class: 'thumb' });
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(costumeCanvas(s.costumes[0]), 0, 0, 36, 36);
    bar.append(el('button', { class: 'sprite-chip', type: 'button', 'aria-current': String(i === app.selected), onclick: () => selectSprite(i) }, cv, s.name));
  });
}

function selectSprite(i) {
  syncCode();
  app.selected = Math.max(0, Math.min(i, app.project.sprites.length - 1));
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh();
}
function addSprite() {
  syncCode();
  const n = app.project.sprites.length + 1;
  if (n > 20) return;
  const names = spriteNames();
  let name = 'Sprite ' + n; for (let k = n; names.includes(name); k++) name = 'Sprite ' + (k + 1);
  app.project.sprites.push({ id: newId(), name, x: 0, y: 0, costumes: [blankCostume(16, 'costume 1')], code: null });
  selectSprite(app.project.sprites.length - 1);
  scheduleSave();
}
function renameSprite(i, raw) {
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
  loadCode(); renderSpriteBar(); spritesTab.refresh(); scheduleSave();
}
function deleteSprite(i) {
  if (app.project.sprites.length <= 1) return;
  syncCode();
  const gone = app.project.sprites[i].name;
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
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh(); scheduleSave();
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
    zoom: { controls: true, wheel: false, startScale: 1, maxScale: 2, minScale: 0.5, scaleSpeed: 1.2 },
    move: { scrollbars: true, drag: true, wheel: true },
    grid: { spacing: 28, length: 2, colour: 'rgba(128,138,150,.25)', snap: false },
  });
  window.__blocklabWs = app.ws; // handy for tests and debugging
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
function updateLine() { renderLine(app.ws ? lineCodeFromWorkspace(app.ws) : ''); }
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
  if (app.tab === 'play' && name !== 'play') { mainPlayer.stop(); mainPlayer.setVisible(false); }
  if (app.tab === 'code' || app.tab === 'sprites') syncCode();
  app.tab = name;
  for (const b of document.querySelectorAll('.tab')) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const t of ['code', 'sprites', 'play']) $('#panel-' + t).hidden = t !== name;
  if (name === 'code') { renderSpriteBar(); if (app.ws) { loadCode(); } }
  if (name === 'sprites') spritesTab.refresh();
  if (name === 'play') { mainPlayer.load(app.project); mainPlayer.setVisible(true); }
  saveNow();
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
document.querySelectorAll('.tab').forEach((b, i, all) => b.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); showTab(n.dataset.tab);
  }
}));

$('#playBtn').addEventListener('click', () => { syncCode(); mainPlayer.load(app.project); mainPlayer.play(); });
$('#stopBtn').addEventListener('click', () => mainPlayer.stop());
document.querySelectorAll('.keys .key').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); mainPlayer.key(b.dataset.key); }));

const KEYMAP = { ' ': 'space', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const active = $('#previewDlg').open ? previewPlayer : (app.tab === 'play' ? mainPlayer : null);
  if (!active || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = KEYMAP[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : null);
  if (!k) return;
  if (KEYMAP[e.key] && !(t && t.tagName === 'BUTTON' && e.key === ' ')) e.preventDefault();
  if (!e.repeat) active.key(k);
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
  saveNow();
  const p = newProject('New game ' + (loadAll().length + 1));
  const id = makeProjectId();
  setProject(p, id); saveNow(); closeDialog(projDlg); showTab('code');
});
$('#copyProj').addEventListener('click', async () => { saveNow(); copyOrShow(await exportCode(app.project), 'Copied the project code!'); });
$('#importBtn').addEventListener('click', async () => {
  const msg = $('#importMsg');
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
  saveNow();
  window.__blocklab = app; // handy for tests and debugging
})();
