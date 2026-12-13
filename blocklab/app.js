// Block Lab: main app (tabs, Blockly workspace, projects, copy-for-Claude).
import { el } from './dom.js';
import { newProject, saveProject, deleteProject, loadAll, loadProject, getCurrentId, setCurrentId, makeProjectId, exportCode, importCode, newId, lsGet, lsSet } from './store.js';
import { blankCostume, costumeCanvas, defaultStage } from './spritedata.js';
import { registerBlocks, registerGenerators, makeToolbox, paletteItems, paletteSig, setSpriteNamesProvider, setBackdropNamesProvider, setSoundNamesProvider, setCostumeNamesProvider, setMonitorApi, lineCodeFromWorkspace, lineCodeFromJson, definesIn, CATS } from './blocks.js';
import { createSpritesTab } from './sprites.js';
import { createSoundsTab } from './soundtab.js';
import { createDialogs } from './dialogs.js';
import { openMenu, closeMenu } from './ctxmenu.js';
import { icon } from './icons.js';
import { createMythTest } from './mythtest.js';
import { sendProject } from './sendclaude.js';
import { collectVariables, blockSpec, cleanMonitors } from './projdata.js';
import { Player } from './player.js';
import { extractMod } from './extract.js';
import { describeProject } from './summary.js';
import { encodeMod, modIsEmpty } from './modcode.js';
import { WorldView } from './worldview.js';
import { createCollab } from './collabctl.js';

const $ = (s) => document.querySelector(s);
const B = window.Blockly;

const app = {
  project: null, projectId: null, selected: 0, stageSel: false, tab: 'code', ws: null, loading: false, lineText: '', view: '2d',
  changed() { scheduleSave(); scheduleBar(); scheduleStage(); },
  badge(id) { return collab ? collab.badge(id) : null; },
  select(i) { selectSprite(i); },
  selectStage() { selectSprite(-1); },
  // the sprite or the Stage being edited right now
  target() { return app.stageSel ? app.project.stage : app.project.sprites[app.selected]; },
  askText(title, def) { return dialogs.promptText(title, def); },
  note(msg) { note(msg); },
  addSprite, renameSprite, deleteSprite,
  readOnly: false, collabOn: false,
};
const dialogs = createDialogs();
dialogs.hookBlockly(B);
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
  // drag a sprite on the stage (only while nothing runs): its x and y follow the pointer
  onGrab: (def) => { if (app.collabOn && app.readOnly) return; const i = app.project.sprites.indexOf(def); if (i >= 0 && (app.stageSel || i !== app.selected)) selectSprite(i); },
  onDrag: (def, x, y) => { if (app.readOnly && app.project.sprites[app.selected] === def) return; def.x = x; def.y = y; refreshInfo(true); },
  onDragEnd: () => { scheduleSave(); },
  onMonitorMenu: (m, cx, cy) => monitorMenu(m, cx, cy),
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
setBackdropNamesProvider(() => (app.project && app.project.stage ? app.project.stage.costumes.map((c) => c.name) : []));
setCostumeNamesProvider(() => (app.project && app.target() ? (app.target().costumes || []).map((x) => x.name) : []));
setSoundNamesProvider(() => (app.project && app.target() ? (app.target().sounds || []).map((x) => x.name) : []));

function syncCode() {
  if (app.ws && !app.loading && !app.readOnly && app.target()) {
    try { app.target().code = B.serialization.workspaces.save(app.ws); } catch (e) { /* keep old code */ }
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

// every project has a stage, a variable list and monitor list (old projects and shared ones may arrive without)
function normalizeProject(p) {
  if (!p.stage) p.stage = defaultStage();
  if (!p.stage.sounds) p.stage.sounds = [];
  for (const s of p.sprites) if (!s.sounds) s.sounds = [];
  if (!Array.isArray(p.monitors)) p.monitors = [];
  p.variables = collectVariables(p);
  return p;
}
function setProject(project, id) {
  normalizeProject(project);
  app.project = project; app.projectId = id; app.selected = 0; app.stageSel = false;
  $('#titleInput').value = project.name;
  spritesTab.resetCostume();
  loadCode(); renderSpriteBar(); spritesTab.refresh(); soundsTab.refresh(); syncTargetUi();
  reloadStage();
  setView(usesMythcraft(project) ? 'world' : '2d');
  refreshMythBtn();
}
function usesMythcraft(p) { return [...p.sprites, p.stage].some((s) => s && s.code && JSON.stringify(s.code).includes('"type":"mc_')); }
let mythBtnTimer = 0;
function refreshMythBtn() {
  if (!app.project) return;
  syncCode();
  $('#mythTest').disabled = !app.project.sprites.length; // every project can be tested: its sprites stand in the real game and run their scripts
}
// the stage shows the sprites as they start: show edits to costumes and backdrops right away (a run in progress is left alone)
let stageTimer = 0;
function scheduleStage() { clearTimeout(stageTimer); stageTimer = setTimeout(() => { if (!mainPlayer.running && app.project) reloadStage(); }, 250); }
// the stage always shows the sprites as they start; a new run starts from the saved state
function reloadStage() { mainPlayer.load(app.project); refreshInfo(true); }

let barTimer = 0;
function scheduleBar() { clearTimeout(barTimer); barTimer = setTimeout(() => { renderSpriteBar(); refreshMythBtn(); }, 200); }
function thumbOf(c) {
  const cv = el('canvas', { width: 40, height: 40, class: 'thumb' });
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(costumeCanvas(c), 0, 0, 40, 40);
  return cv;
}
// right-click (or press and hold on a touch screen) on a thumbnail: duplicate, export, delete
function attachSpriteMenu(btn, i) {
  const show = (x, y) => openMenu({ x, y }, [
    { label: 'Duplicate', id: 'dup', onclick: () => duplicateSprite(i) },
    { label: 'Export', id: 'export', onclick: () => exportSprite(i) },
    { sep: true },
    { label: 'Delete', id: 'del', danger: true, disabled: app.project.sprites.length <= 1, onclick: async () => { if (await dialogs.confirm('Delete ' + app.project.sprites[i].name + '?', 'Delete')) deleteSprite(i); } },
  ], 'Sprite menu');
  btn.addEventListener('contextmenu', (e) => { e.preventDefault(); show(e.clientX, e.clientY); });
  let hold = 0;
  btn.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; hold = setTimeout(() => show(e.clientX, e.clientY), 550); });
  for (const ev of ['pointerup', 'pointermove', 'pointercancel']) btn.addEventListener(ev, () => clearTimeout(hold));
}
function renderSpriteBar() {
  const bar = $('#spriteBar');
  bar.textContent = '';
  app.project.sprites.forEach((s, i) => {
    const chip = el('button', { class: 'sprite-chip', type: 'button', 'data-sprite': s.name, 'aria-current': String(!app.stageSel && i === app.selected), onclick: () => selectSprite(i) }, thumbOf(s.costumes[0]), el('span', { text: s.name }), app.badge(s.id));
    attachSpriteMenu(chip, i);
    bar.append(chip);
  });
  bar.append(el('button', { class: 'sprite-chip add', type: 'button', 'aria-label': 'Add a sprite', title: 'Add a sprite', onclick: () => addSprite() }, '+'));
  const sc = $('#stageChip');
  sc.textContent = '';
  const st = app.project.stage;
  sc.append(thumbOf(st.costumes[0]), el('span', { text: 'Stage' }), el('small', { text: st.costumes.length + (st.costumes.length === 1 ? ' backdrop' : ' backdrops') }), app.badge('stage'));
  sc.setAttribute('aria-current', String(app.stageSel));
}
// the parts of the screen that depend on whether the Stage or a sprite is chosen
function syncTargetUi() {
  $('#spriteInfo').hidden = app.stageSel;
  $('#tabSpritesLabel').textContent = app.stageSel ? 'Backdrops' : 'Costumes';
  $('#stageChip').setAttribute('aria-current', String(app.stageSel));
}

// ---------- the selected sprite's fields ----------
const F = { name: $('#spName'), x: $('#spX'), y: $('#spY'), size: $('#spSize'), dir: $('#spDir') };
function liveSprite() {
  const def = app.project && !app.stageSel && app.project.sprites[app.selected];
  const I = mainPlayer.interp;
  return def && I ? I.sprites.find((s) => s.def === def && !s.isClone) || null : null;
}
function refreshInfo(force) {
  const def = app.project && !app.stageSel && app.project.sprites[app.selected];
  if (!def) return;
  const sp = liveSprite() || { x: def.x, y: def.y, size: def.size == null ? 100 : def.size, dir: def.dir == null ? 90 : def.dir, visible: def.visible !== false };
  const put = (k, v) => { if (force || document.activeElement !== F[k]) F[k].value = String(v); };
  put('name', def.name); put('x', Math.round(sp.x)); put('y', Math.round(sp.y)); put('size', Math.round(sp.size)); put('dir', Math.round(sp.dir));
  $('#spShow').setAttribute('aria-pressed', String(!!sp.visible)); $('#spHide').setAttribute('aria-pressed', String(!sp.visible));
}
function setSpriteProp(k, v) {
  if (app.readOnly || app.stageSel) return;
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

// i >= 0: that sprite; i < 0: the Stage
function selectSprite(i) {
  syncCode();
  if (collab) collab.beforeSelect();
  if (i < 0) app.stageSel = true;
  else { app.stageSel = false; app.selected = Math.max(0, Math.min(i, app.project.sprites.length - 1)); }
  soundsTab.leave();
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh(); soundsTab.refresh(); syncTargetUi(); refreshInfo(true);
  if (collab) collab.onSelect();
}
function addSprite() {
  syncCode();
  const n = app.project.sprites.length + 1;
  if (n > 20) return;
  const names = spriteNames();
  let name = 'Sprite ' + n; for (let k = n; names.includes(name); k++) name = 'Sprite ' + (k + 1);
  app.project.sprites.push({ id: newId(), name, x: 0, y: 0, costumes: [blankCostume(16, 'costume 1')], code: null, sounds: [] });
  reloadStage();
  selectSprite(app.project.sprites.length - 1);
  scheduleSave();
}
function duplicateSprite(i) {
  syncCode();
  if (app.project.sprites.length >= 20) { note('That is the most sprites you can have.'); return; }
  const src = app.project.sprites[i];
  const copy = JSON.parse(JSON.stringify({ ...src, rev: undefined }));
  copy.id = newId();
  let name = (src.name + ' 2').slice(0, 24);
  for (let k = 3; app.project.sprites.some((o) => o.name === name); k++) name = (src.name + ' ' + k).slice(0, 24);
  copy.name = name; copy.x = Math.max(-230, Math.min(230, (src.x || 0) + 24)); copy.y = Math.max(-170, Math.min(170, (src.y || 0) - 24));
  app.project.sprites.splice(i + 1, 0, copy);
  reloadStage();
  selectSprite(i + 1);
  scheduleSave();
}
// export one sprite as a small text file (a share code of a project that holds just that sprite)
async function exportSprite(i) {
  syncCode();
  const s = app.project.sprites[i];
  const code = await exportCode({ name: s.name, sprites: [s], stage: app.project.stage, monitors: [], variables: [] });
  try {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    const a = el('a', { href: url, download: s.name.replace(/[^\w .-]+/g, '_') + '.blsprite.txt' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    note('Saved "' + s.name + '" as a file.');
  } catch (e) { copyOrShow(code, 'Copied the sprite code!'); }
}
function renameSprite(i, raw) {
  if (app.readOnly && i === app.selected && !app.stageSel) { refreshInfo(true); return; }
  syncCode();
  const s = app.project.sprites[i];
  let name = String(raw).trim().slice(0, 24) || s.name;
  if (app.project.sprites.some((o, j) => j !== i && o.name === name)) name += ' 2';
  const old = s.name;
  s.name = name;
  // keep blocks that point at the renamed sprite (touching, distance to, x position of)
  const fix = (o) => {
    if (Array.isArray(o)) o.forEach(fix);
    else if (o && typeof o === 'object') {
      if (o.fields) {
        if ((o.type === 'bl_touching_sprite' || o.type === 'bl_distance') && o.fields.NAME === old) o.fields.NAME = name;
        if (o.type === 'bl_of' && o.fields.OBJ === old) o.fields.OBJ = name;
      }
      Object.values(o).forEach(fix);
    }
  };
  [...app.project.sprites, app.project.stage].forEach((sp) => fix(sp.code));
  loadCode(); renderSpriteBar(); spritesTab.refresh(); reloadStage(); scheduleSave();
}
function deleteSprite(i) {
  if (app.project.sprites.length <= 1 || (app.readOnly && i === app.selected && !app.stageSel)) return;
  syncCode();
  const gone = app.project.sprites[i].name;
  if (collab) collab.spriteDeleted(app.project.sprites[i].id);
  app.project.sprites.splice(i, 1);
  if (i < app.selected || app.selected > app.project.sprites.length - 1) app.selected = Math.max(0, Math.min(app.selected - (i < app.selected ? 1 : 0), app.project.sprites.length - 1));
  const fix = (o) => {
    if (Array.isArray(o)) o.forEach(fix);
    else if (o && typeof o === 'object') {
      if (o.fields) {
        if ((o.type === 'bl_touching_sprite' || o.type === 'bl_distance') && o.fields.NAME === gone) o.fields.NAME = '';
        if (o.type === 'bl_of' && o.fields.OBJ === gone) o.fields.OBJ = 'Stage';
      }
      Object.values(o).forEach(fix);
    }
  };
  [...app.project.sprites, app.project.stage].forEach((sp) => fix(sp.code));
  loadCode(); renderSpriteBar(); spritesTab.resetCostume(); spritesTab.refresh(); soundsTab.refresh(); reloadStage(); scheduleSave();
}

// ---------- Code together: hooks the collab controller uses ----------
// Someone else is on this sprite: look but do not touch (blocks locked, palette, costume editor and sprite fields off).
function setReadOnly(ro) {
  app.readOnly = ro;
  if (app.ws) app.ws.options.readOnly = ro;
  for (const b of $('#catCol').children) b.disabled = ro;
  for (const k of Object.values(F)) k.disabled = ro;
  $('#spShow').disabled = ro; $('#spHide').disabled = ro;
  $('#panel-sprites').classList.toggle('ro', ro);
  $('#panel-sounds').classList.toggle('ro', ro);
  for (const sel of ['#panel-sprites .editor-col', '#panel-sounds .sound-card']) { const ec = document.querySelector(sel); if (ec) ec.inert = ro; }
  document.querySelector('.blocks-wrap').classList.toggle('ro', ro);
}
// the project object was replaced with newer parts from other people
function remoteApplied(info) {
  normalizeProject(app.project);
  $('#titleInput').value = app.project.name;
  if (info.selGone) spritesTab.resetCostume();
  if (info.selChanged) { loadCode(); refreshInfo(true); }
  renderSpriteBar(); spritesTab.refresh(); soundsTab.refresh(); syncTargetUi(); refreshPalette(false);
  if (!mainPlayer.running) reloadStage(); // a run that is going keeps going: it is yours
}
function saveLocal(copyName) {
  saveNow();
  if (copyName) saveProject(makeProjectId(), { name: copyName, sprites: app.project.sprites, stage: app.project.stage, monitors: app.project.monitors, variables: app.project.variables });
}
function leaveShared(localId) {
  let p = localId ? loadProject(localId) : null;
  let id = localId;
  if (!p) { p = newProject(); id = makeProjectId(); }
  setProject(p, id); setCurrentId(id); showTab('code');
}

// ---------- the palette: ONE flyout with every category in a row; the round buttons scroll to a category ----------
let paletteSigNow = '';
let labelYs = []; // [{ id, y }] where each category label sits in the flyout
let activeCat = '';
const flyout = () => (app.ws ? app.ws.getFlyout() : null);
function flyoutScroll() { const f = flyout(); return f ? -(f.getWorkspace().scrollY || 0) / (f.getWorkspace().scale || 1) : 0; } // in the flyout's own units, like the label positions
function scrollFlyoutTo(y) {
  const f = flyout(); if (!f) return;
  const fw = f.getWorkspace();
  const px = Math.max(0, y) * (fw.scale || 1);
  try { fw.scrollbar.setY(px); } catch (e) { fw.scroll(fw.scrollX, -px); }
}
function collectLabels() {
  const f = flyout(); labelYs = [];
  if (!f) return;
  const btns = (f.buttons_ || []).filter((b) => b.isLabel && b.isLabel());
  for (const c of CATS) {
    const b = btns.find((x) => x.getButtonText && x.getButtonText() === c.name);
    if (b) labelYs.push({ id: c.id, y: b.getPosition().y });
  }
}
function refreshPalette(force) {
  const f = flyout();
  if (!f || !app.ws) return;
  const { items, sig } = paletteItems(app.ws);
  if (!force && sig === paletteSigNow) return;
  paletteSigNow = sig;
  const keep = flyoutScroll();
  f.show(items);
  collectLabels();
  scrollFlyoutTo(keep);
  syncPaletteChecks();
  updateActiveCat();
}
function syncPaletteChecks() {
  const f = flyout(); if (!f) return;
  for (const b of f.getWorkspace().getAllBlocks(false)) if (b.bl_syncMon) b.bl_syncMon();
}
function updateActiveCat() {
  if (!labelYs.length) return;
  const y = flyoutScroll() + 24;
  let cur = labelYs[0].id;
  for (const l of labelYs) if (l.y <= y) cur = l.id;
  const f = flyout(); const fw = f && f.getWorkspace();
  if (fw && fw.getMetrics) { const m = fw.getMetrics(); if (m.viewTop + m.viewHeight >= m.contentTop + m.contentHeight - 2) cur = labelYs[labelYs.length - 1].id; }
  if (cur === activeCat) return;
  activeCat = cur;
  for (const b of $('#catCol').children) b.setAttribute('aria-pressed', String(b.dataset.cat === cur));
}
function scrollToCategory(id) {
  const l = labelYs.find((x) => x.id === id);
  if (!l) return;
  scrollFlyoutTo(l.y - 6);
  updateActiveCat();
}
function setupCategoryButtons() {
  const col = $('#catCol');
  col.textContent = '';
  CATS.forEach((c) => {
    col.append(el('button', { class: 'cat', type: 'button', 'aria-pressed': 'false', 'data-cat': c.id, onclick: () => scrollToCategory(c.id) },
      el('span', { class: 'dot', style: 'background:' + c.colour, text: c.icon }), c.name));
  });
  setInterval(() => { if (!document.hidden && app.tab === 'code') updateActiveCat(); }, 150);
}

// ----- variables, lists, monitors -----
function monitorIndex(kind, name) { return app.project.monitors.findIndex((m) => m.k === kind && m.name === name); }
function setMonitor(kind, name, on, patch) {
  const list = app.project.monitors;
  const i = monitorIndex(kind, name);
  if (on && i < 0) list.push({ k: kind, name, mode: 'normal', min: 0, max: 100, ...(patch || {}) });
  else if (on && patch) Object.assign(list[i], patch);
  else if (!on && i >= 0) list.splice(i, 1);
  app.project.monitors = cleanMonitors(list);
  app.project.metaAt = Date.now();
  const I = mainPlayer.interp;
  if (I) { const m = app.project.monitors.find((x) => x.k === kind && x.name === name); I.setMonitor(kind, name, !!m, m && m.mode, m && m.min, m && m.max); }
  scheduleSave();
}
setMonitorApi({ get: (k, n) => !!app.project && monitorIndex(k, n) >= 0, set: (k, n, on) => setMonitor(k, n, on) });
function monitorMenu(m, cx, cy) {
  const mode = (name) => ({ label: { normal: 'normal readout', large: 'large readout', slider: 'slider' }[name], checked: m.mode === name, id: name, onclick: () => setMonitor('var', m.name, true, { mode: name }) });
  const range = (min, max) => ({ label: `slider range ${min} to ${max}`, id: 'range' + max, checked: m.mode === 'slider' && m.min === min && m.max === max, onclick: () => setMonitor('var', m.name, true, { mode: 'slider', min, max }) });
  openMenu({ x: cx, y: cy }, [mode('normal'), mode('large'), mode('slider'), { sep: true }, range(0, 10), range(0, 100), range(-100, 100), { sep: true }, { label: 'hide', id: 'hide', onclick: () => { setMonitor('var', m.name, false); syncPaletteChecks(); } }], 'Variable readout');
}
// keep a registry of the variables and lists so every sprite and the stage shows the same ones
function onVarEvent(e) {
  const ws = app.ws; const p = app.project;
  if (e.type === B.Events.VAR_CREATE) {
    if (!p.variables.some((v) => v.name === e.varName && v.type === (e.varType === 'list' ? 'list' : ''))) p.variables.push({ id: e.varId, name: e.varName, type: e.varType === 'list' ? 'list' : '' });
  } else if (e.type === B.Events.VAR_RENAME) {
    for (const v of p.variables) if (v.id === e.varId) v.name = e.newName;
    for (const t of [...p.sprites, p.stage]) for (const v of (t.code && t.code.variables) || []) if (v.id === e.varId) v.name = e.newName;
    for (const m of p.monitors) if (m.name === e.oldName) m.name = e.newName;
  } else if (e.type === B.Events.VAR_DELETE) {
    p.variables = p.variables.filter((v) => v.id !== e.varId);
    for (const t of [...p.sprites, p.stage]) if (t.code && t.code.variables) t.code.variables = t.code.variables.filter((v) => v.id !== e.varId);
    p.monitors = p.monitors.filter((m) => m.name !== e.varName);
  } else return;
  void ws;
  p.metaAt = Date.now();
  scheduleSave();
}
async function makeVariable(kind) {
  const list = kind === 'list';
  B.dialog.prompt(list ? 'New list name' : 'New variable name', '', (txt) => {
    const name = txt == null ? '' : String(txt).trim().slice(0, 40);
    if (!name) return;
    const type = list ? 'list' : '';
    if (app.ws.getVariable(name, type)) { B.dialog.alert('A ' + (list ? 'list' : 'variable') + ' called "' + name + '" is already here.'); return; }
    app.ws.createVariable(name, type);
    refreshPalette(false);
  });
}

// ----- My Blocks -----
let blockParams = [];
function renderBlockParams() {
  const box = $('#blockParams');
  box.textContent = '';
  blockParams.forEach((p, i) => {
    const nm = el('input', { class: 'text-input', type: 'text', maxlength: '20', value: p.name, 'aria-label': 'Input name' });
    nm.addEventListener('input', () => { p.name = nm.value; });
    box.append(el('div', { class: 'param-row' }, el('span', { class: 'param-kind', text: p.type === 'text' ? 'text' : p.type === 'bool' ? 'yes/no ⬡' : 'number' }), nm,
      el('button', { class: 'btn icon-btn', type: 'button', 'aria-label': 'Remove input', onclick: () => { blockParams.splice(i, 1); renderBlockParams(); } }, icon('trash', 18))));
  });
}
function addBlockParam(type) {
  if (blockParams.length >= 6) return;
  blockParams.push({ name: (type === 'text' ? 'word ' : type === 'bool' ? 'condition ' : 'number ') + (blockParams.length + 1), type });
  renderBlockParams();
}
function makeMyBlock() {
  blockParams = []; renderBlockParams();
  $('#blockName').value = ''; $('#blockWarp').checked = false;
  showDialog($('#blockDlg'));
  setTimeout(() => $('#blockName').focus(), 0);
}
function finishMyBlock() {
  const spec = blockSpec($('#blockName').value || 'my block', blockParams, $('#blockWarp').checked);
  if (!spec.name) return;
  const taken = new Set(definesIn(app.ws).map((d) => d.name));
  let name = spec.name;
  for (let k = 2; taken.has(name); k++) name = (spec.name + ' ' + k).slice(0, 30);
  spec.name = name;
  const m = app.ws.getMetrics();
  const sc = app.ws.scale || 1;
  const x = Math.round((m.viewLeft - m.contentLeft) / sc + 30 + (taken.size % 5) * 18); // inside the visible part of the workspace
  const y = Math.round((m.viewTop - m.contentTop) / sc + 30 + (taken.size % 5) * 18);
  B.Events.setGroup(true);
  try { B.serialization.blocks.append({ type: 'bl_define', x: Math.max(20, x), y: Math.max(20, y), extraState: spec }, app.ws); } finally { B.Events.setGroup(false); }
  closeDialog($('#blockDlg'));
  refreshPalette(false);
}
$('#addNumParam').addEventListener('click', () => addBlockParam('number'));
$('#addBoolParam').addEventListener('click', () => addBlockParam('bool'));
$('#addTextParam').addEventListener('click', () => addBlockParam('text'));
$('#blockCancel').addEventListener('click', () => closeDialog($('#blockDlg')));
$('#blockForm').addEventListener('submit', (e) => { e.preventDefault(); finishMyBlock(); });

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
    comments: true, collapse: true, disable: true,
    zoom: { controls: true, wheel: false, startScale: 1.2, maxScale: 2, minScale: 0.5, scaleSpeed: 1.2 },
    move: { scrollbars: true, drag: true, wheel: true },
    grid: { spacing: 28, length: 2, colour: 'rgba(128,138,150,.25)', snap: false },
  });
  // the palette is drawn a bit smaller than the code area so the blocks you build keep most of the room
  try { const fl = app.ws.getFlyout(); if (fl) fl.getFlyoutScale = () => FLYOUT_SCALE; } catch (e) { /* default size */ }
  window.__blocklabWs = app.ws; // handy for tests and debugging
  app.ws.registerButtonCallback('BL_MAKE_VAR', () => makeVariable('var'));
  app.ws.registerButtonCallback('BL_MAKE_LIST', () => makeVariable('list'));
  app.ws.registerButtonCallback('BL_MAKE_BLOCK', () => makeMyBlock());
  setupCategoryButtons();
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { try { B.svgResize(app.ws); } catch (e) { /* ignore */ } }).observe($('#blocklyDiv'));
  app.ws.addChangeListener((e) => {
    if (app.loading) return;
    if (e.type === B.Events.VAR_CREATE || e.type === B.Events.VAR_RENAME || e.type === B.Events.VAR_DELETE) { onVarEvent(e); refreshPalette(false); }
    else if (!e.isUiEvent && (e.type === B.Events.BLOCK_CREATE || e.type === B.Events.BLOCK_DELETE || e.type === B.Events.BLOCK_CHANGE)) refreshPalette(false);
    if (e.type === B.Events.CLICK && e.blockId && !app.readOnly) { runClicked(e.blockId); return; }
    if (e.isUiEvent) return;
    scheduleSave();
    scheduleLine();
    if (mainPlayer.running) { syncCode(); try { mainPlayer.interp.refreshScripts(); } catch (err) { /* keep running with the old blocks */ } }
    clearTimeout(mythBtnTimer); mythBtnTimer = setTimeout(refreshMythBtn, 300);
  });
  refreshPalette(true);
}
// clicking a stack of blocks runs it (just that stack), like clicking a block in Scratch
function runClicked(id) {
  const b = app.ws.getBlockById(id);
  if (!b || b.isInFlyout) return;
  const root = b.getRootBlock();
  if (!root || root.disabled) return;
  syncCode();
  let top; try { top = B.serialization.blocks.save(root); } catch (e) { return; }
  if (!top) return;
  mainPlayer.runStack(app.project, app.target(), top);
}
const FLYOUT_SCALE = 0.85;
function loadCode() {
  if (!app.ws) return;
  app.loading = true;
  B.Events.disable(); // clearing and loading must not look like the child deleting variables
  try {
    app.ws.clear();
    const code = app.target().code;
    if (code) { try { B.serialization.workspaces.load(code, app.ws); } catch (e) { app.ws.clear(); } }
    // every sprite and the stage shows the project's variables and lists
    for (const v of app.project.variables || []) {
      if (!app.ws.getVariableById(v.id) && !app.ws.getVariable(v.name, v.type)) { try { app.ws.createVariable(v.name, v.type, v.id); } catch (e) { /* skip a clashing one */ } }
    }
  } finally { B.Events.enable(); app.loading = false; }
  refreshPalette(true);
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
  const lineFor = (t, mine) => (mine && app.ws ? lineCodeFromWorkspace(app.ws) : lineCodeFromJson(t.code));
  p.sprites.forEach((s, i) => parts.push(`// ${s.name}`, lineFor(s, !app.stageSel && i === app.selected) || '// (no blocks yet)', ''));
  parts.push('// Stage (backdrops: ' + p.stage.costumes.map((c) => c.name).join(', ') + ')', lineFor(p.stage, app.stageSel) || '// (no blocks yet)', '');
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
const soundsTab = createSoundsTab($('#panel-sounds'), app);
const TABS = ['code', 'sprites', 'sounds'];
function showTab(name) {
  if (app.tab === 'code') syncCode();
  if (app.tab === 'sounds' && name !== 'sounds') soundsTab.leave();
  app.tab = name;
  for (const b of document.querySelectorAll('.tab')) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const t of TABS) $('#panel-' + t).hidden = t !== name;
  $('#catCol').style.visibility = name === 'code' ? '' : 'hidden';
  $('#lineBtn').hidden = name !== 'code';
  if (name === 'code') { renderSpriteBar(); if (app.ws) { loadCode(); } }
  if (name === 'sprites') spritesTab.refresh();
  if (name === 'sounds') soundsTab.refresh();
  saveNow();
  if (collab) collab.onTab();
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
document.querySelectorAll('.tab').forEach((b, i, all) => b.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); showTab(n.dataset.tab);
  }
}));
$('#stageChip').addEventListener('click', () => { if (!app.stageSel) selectSprite(-1); });

// ---------- stage controls ----------
$('#playBtn').addEventListener('click', (e) => { syncCode(); mainPlayer.load(app.project); mainPlayer.play(); if (e.detail) e.currentTarget.blur(); });
$('#stopBtn').addEventListener('click', (e) => { mainPlayer.stop(); if (e.detail) e.currentTarget.blur(); });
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

// small and large stage
$('#stageSmall').append(icon('small', 20)); $('#stageLarge').append(icon('large', 20));
function setStageSize(small) {
  document.querySelector('.main').classList.toggle('small-stage', small);
  $('#stageSmall').setAttribute('aria-pressed', String(small)); $('#stageLarge').setAttribute('aria-pressed', String(!small));
  lsSet('blocklab.stage', small ? 'small' : 'large');
  setTimeout(() => { if (app.ws) try { B.svgResize(app.ws); } catch (e) { /* ignore */ } }, 0);
}
$('#stageSmall').addEventListener('click', () => setStageSize(true));
$('#stageLarge').addEventListener('click', () => setStageSize(false));

// turbo mode (Edit menu): scripts get many more steps every frame. Normal speed is the default.
function setTurbo(on) { mainPlayer.turbo = on; previewPlayer.turbo = on; lsSet('blocklab.turbo', on ? '1' : '0'); }

// Test in real Mythcraft (the game side is built separately)
const mythTest = createMythTest({
  buildCode: () => { syncCode(); return encodeMod(extractMod(app.project, { sprites: 'always' }).mod); },
  note: (t) => note(t),
  onSend: () => sendToClaude(),
});
$('#mythTest').addEventListener('click', () => { if (!$('#mythTest').disabled) mythTest.open(); });
$('#mythSend').addEventListener('click', () => sendToClaude());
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
  if (KEYMAP[e.key] && active.running) e.preventDefault(); // a running game owns space and the arrows: a focused button (like the green flag) must not also "click"
  if (!e.repeat) active.keyDown(k);
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : null);
  if (k && KEYMAP[e.key] && (mainPlayer.running || previewPlayer.running) && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) e.preventDefault(); // (a button clicks when space is let go)
  if (k) { mainPlayer.keyUp(k); previewPlayer.keyUp(k); }
});

// ---------- header buttons ----------
$('#copyClaude').addEventListener('click', () => copyOrShow(buildClaudeText(), 'Copied! Now paste it to Claude.'));
// 📨 Send to Claude: only on a click. If sending is not possible the text is copied instead.
let sending = false;
async function sendToClaude() {
  if (sending) return;
  sending = true;
  try {
    const text = buildClaudeText();
    const r = await sendProject(text, async () => (window.claude && typeof window.claude.use === 'function' ? window.claude.use('mcp') : null));
    if (r.ok) note('📨 Sent! Claude got your code.');
    else copyOrShow(text, "Couldn't send, so it's copied. Paste it to Claude.");
  } finally { sending = false; }
}
$('#sendClaude').addEventListener('click', () => sendToClaude());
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

// ---------- title, File and Edit menus, projects dialog ----------
const projDlg = $('#projectsDlg');
function openProjects(focusImport) {
  saveNow(); renderProjects(); $('#importMsg').textContent = '';
  showDialog(projDlg);
  if (focusImport) setTimeout(() => $('#importBox').focus(), 0);
}
$('#titleInput').addEventListener('change', () => {
  app.project.name = $('#titleInput').value.trim().slice(0, 40) || 'My Game';
  $('#titleInput').value = app.project.name; scheduleSave();
});
$('#titleInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
function newProjectNow() {
  if (app.collabOn) { note('Turn off Code together to start a different project.'); return; }
  saveNow();
  const p = newProject('New game ' + (loadAll().length + 1));
  const id = makeProjectId();
  setProject(p, id); saveNow(); closeDialog(projDlg); showTab('code');
}
async function saveNowMenu() {
  saveNow();
  if (collab && collab.active) { collab.flush(); note('Saved for everyone in Code together.'); } else note('Saved on this device.');
}
$('#fileMenu').addEventListener('click', (e) => openMenu(e.currentTarget, [
  { label: 'New project', id: 'new', onclick: newProjectNow },
  { label: 'Load from your saved projects…', id: 'load', onclick: () => openProjects(false) },
  { label: 'Save now', id: 'save', onclick: saveNowMenu },
  { sep: true },
  { label: 'Export share code (copy)', id: 'export', onclick: async () => { saveNow(); copyOrShow(await exportCode(app.project), 'Copied the share code!'); } },
  { label: 'Import share code…', id: 'import', onclick: () => openProjects(true) },
], 'File'));
$('#editMenu').addEventListener('click', (e) => openMenu(e.currentTarget, [
  { label: 'Turbo mode', id: 'turbo', checked: mainPlayer.turbo, onclick: () => setTurbo(!mainPlayer.turbo) },
  { sep: true },
  { label: 'Undo blocks', id: 'undo', disabled: app.tab !== 'code', onclick: () => { if (app.ws) app.ws.undo(false); } },
  { label: 'Redo blocks', id: 'redo', disabled: app.tab !== 'code', onclick: () => { if (app.ws) app.ws.undo(true); } },
], 'Edit'));
$('#newProj').addEventListener('click', newProjectNow);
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
  if (lsGet('blocklab.stage') === 'small') setStageSize(true);
  if (lsGet('blocklab.turbo') === '1') setTurbo(true);
  saveNow();
  app.player = mainPlayer; app.worldView = worldView;
  window.__blocklab = app; // handy for tests and debugging
  // Code together: after the first paint; it only shows up when the page can reach room, db and user
  collab = createCollab(app, {
    setProject, saveLocal, leave: leaveShared, syncCode, setReadOnly, renderSpriteBar, remoteApplied, note, showDialog, closeDialog,
  });
  collab.init().catch(() => {});
})();
