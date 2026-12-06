// Block Lab: the Sprites tab (sprite list + pixel editor + costumes).
import { el } from './dom.js';
import { PALETTE, blankCostume, resample, costumeCanvas, touchCostume } from './spritedata.js';

export function createSpritesTab(root, app) {
  let tool = 'pencil';
  let color = 9;
  let costumeIdx = 0;
  let undo = [];
  let drawing = false;
  let lastCell = null;
  let confirmDelete = false;

  const spriteList = el('div', { class: 'sprite-list', role: 'list' });
  const nameInput = el('input', { class: 'text-input', type: 'text', maxlength: '24', 'aria-label': 'Sprite name' });
  const delBtn = el('button', { class: 'btn danger', type: 'button' });
  const canvas = el('canvas', { class: 'pixel-canvas', width: '512', height: '512', 'aria-label': 'Pixel editor' });
  const palette = el('div', { class: 'palette', role: 'radiogroup', 'aria-label': 'Colours' });
  const costumeStrip = el('div', { class: 'costume-strip' });
  const toolBtns = {};
  const sizeBtns = {};
  const ctx = canvas.getContext('2d');

  const locked = () => !!app.readOnly; // somebody else is coding this sprite (Code together)
  const sprite = () => app.project.sprites[app.selected];
  const costume = () => { const s = sprite(); costumeIdx = Math.max(0, Math.min(costumeIdx, s.costumes.length - 1)); return s.costumes[costumeIdx]; };

  function setTool(t) { tool = t; for (const k of Object.keys(toolBtns)) toolBtns[k].setAttribute('aria-pressed', String(k === t)); }
  setTool('pencil');

  const mkTool = (id, label) => { toolBtns[id] = el('button', { class: 'btn tool', type: 'button', onclick: () => setTool(id) }, label); return toolBtns[id]; };
  const undoBtn = el('button', { class: 'btn tool', type: 'button', onclick: doUndo }, '↩ Undo');
  for (const s of [16, 32]) sizeBtns[s] = el('button', { class: 'btn tool', type: 'button', onclick: () => setSize(s) }, `${s}×${s}`);

  palette.append(...PALETTE.map((c, i) => (i === 0 ? null : el('button', {
    class: 'swatch', type: 'button', role: 'radio', 'aria-label': 'colour ' + i, 'data-i': i,
    style: `background:${c}`, onclick: () => { color = i; if (tool === 'eraser') setTool('pencil'); renderPalette(); },
  }))).filter(Boolean));

  root.append(
    el('div', { class: 'sprites-layout' },
      el('section', { class: 'card sprite-col' },
        el('h2', { text: 'Sprites' }), spriteList,
        el('button', { class: 'btn primary', type: 'button', onclick: () => { app.addSprite(); } }, '➕ New sprite')),
      el('section', { class: 'card editor-col' },
        el('div', { class: 'row' }, el('label', { class: 'lbl', for: 'spriteName' }, 'Name'), nameInput, delBtn),
        el('div', { class: 'row wrap' }, mkTool('pencil', '✏️ Pencil'), mkTool('fill', '🪣 Fill'), mkTool('eraser', '🧽 Eraser'), undoBtn,
          el('span', { class: 'spacer' }), sizeBtns[16], sizeBtns[32]),
        el('div', { class: 'canvas-wrap' }, canvas),
        palette,
        el('h3', { text: 'Costumes' }), costumeStrip,
        el('div', { class: 'row wrap' },
          el('button', { class: 'btn', type: 'button', onclick: addCostume }, '➕ New costume'),
          el('button', { class: 'btn', type: 'button', onclick: dupCostume }, '📄 Duplicate'),
          el('button', { class: 'btn', type: 'button', id: 'delCostume', onclick: delCostume }, '🗑 Delete costume')))));
  nameInput.id = 'spriteName';
  nameInput.addEventListener('change', () => { if (!locked()) app.renameSprite(app.selected, nameInput.value); });
  delBtn.addEventListener('click', () => {
    if (app.project.sprites.length <= 1 || locked()) return;
    if (!confirmDelete) { confirmDelete = true; renderMisc(); return; }
    confirmDelete = false;
    app.deleteSprite(app.selected);
  });

  function renderMisc() {
    delBtn.textContent = confirmDelete ? 'Really delete?' : '🗑 Delete';
    delBtn.disabled = app.project.sprites.length <= 1;
    root.querySelector('#delCostume').disabled = sprite().costumes.length <= 1;
    for (const s of [16, 32]) sizeBtns[s].setAttribute('aria-pressed', String(costume().size === s));
  }
  function renderPalette() {
    for (const b of palette.children) b.setAttribute('aria-checked', String(Number(b.dataset.i) === color));
  }
  function thumb(c, px) {
    const cv = el('canvas', { width: px, height: px, class: 'thumb' });
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(costumeCanvas(c), 0, 0, px, px);
    return cv;
  }
  function renderSprites() {
    spriteList.textContent = '';
    app.project.sprites.forEach((s, i) => {
      spriteList.append(el('button', {
        class: 'sprite-card', type: 'button', role: 'listitem', 'aria-current': String(i === app.selected),
        onclick: () => { confirmDelete = false; costumeIdx = 0; undo = []; app.select(i); },
      }, thumb(s.costumes[0], 48), el('span', { text: s.name }), app.badge ? app.badge(s.id) : null));
    });
  }
  function renderCostumes() {
    costumeStrip.textContent = '';
    sprite().costumes.forEach((c, i) => {
      costumeStrip.append(el('button', {
        class: 'costume', type: 'button', 'aria-label': 'costume ' + (i + 1), 'aria-current': String(i === costumeIdx),
        onclick: () => { costumeIdx = i; undo = []; refreshAll(); },
      }, thumb(c, 40), el('span', { text: String(i + 1) })));
    });
  }
  function drawCanvas() {
    const c = costume(); const n = c.size; const cell = 512 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = c.px[y * n + x];
      ctx.fillStyle = v ? PALETTE[v] : ((x + y) % 2 ? '#8b93a0' : '#9aa2ae');
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= n; i++) { ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, 512); ctx.moveTo(0, i * cell); ctx.lineTo(512, i * cell); }
    ctx.stroke();
  }
  function refreshAll() {
    if (!app.project.sprites[app.selected]) return;
    nameInput.value = sprite().name;
    renderSprites(); renderCostumes(); renderPalette(); renderMisc(); drawCanvas();
  }

  function cellAt(e) {
    const r = canvas.getBoundingClientRect(); const n = costume().size;
    const x = Math.floor(((e.clientX - r.left) / r.width) * n); const y = Math.floor(((e.clientY - r.top) / r.height) * n);
    return x >= 0 && y >= 0 && x < n && y < n ? { x, y } : null;
  }
  function pushUndo() { const c = costume(); undo.push({ size: c.size, px: c.px.slice() }); if (undo.length > 30) undo.shift(); }
  function doUndo() {
    if (locked()) return;
    const u = undo.pop(); if (!u) return;
    const c = costume(); c.size = u.size; c.px = u.px; touchCostume(c); app.changed(); refreshAll();
  }
  function paint(x, y) {
    const c = costume(); c.px[y * c.size + x] = tool === 'eraser' ? 0 : color;
  }
  function line(a, b) {
    let { x: x0, y: y0 } = a; const { x: x1, y: y1 } = b;
    const dx = Math.abs(x1 - x0); const dy = -Math.abs(y1 - y0); const sx = x0 < x1 ? 1 : -1; const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      paint(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function fill(x, y) {
    const c = costume(); const n = c.size; const target = c.px[y * n + x]; const rep = color;
    if (target === rep) return;
    const stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop();
      if (cx < 0 || cy < 0 || cx >= n || cy >= n || c.px[cy * n + cx] !== target) continue;
      c.px[cy * n + cx] = rep;
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  }
  function edited() { touchCostume(costume()); drawCanvas(); app.changed(); }

  canvas.addEventListener('pointerdown', (e) => {
    if (locked()) return;
    const cell = cellAt(e); if (!cell) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pushUndo();
    if (tool === 'fill') { fill(cell.x, cell.y); edited(); refreshThumbs(); return; }
    drawing = true; lastCell = cell; paint(cell.x, cell.y); edited();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const cell = cellAt(e); if (!cell) return;
    if (lastCell && (cell.x !== lastCell.x || cell.y !== lastCell.y)) { line(lastCell, cell); lastCell = cell; edited(); }
  });
  const end = () => { if (drawing) { drawing = false; lastCell = null; refreshThumbs(); } };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  function refreshThumbs() { renderSprites(); renderCostumes(); }

  function setSize(s) {
    if (locked()) return;
    const c = costume(); if (c.size === s) return;
    pushUndo();
    c.px = resample(c.px, c.size, s); c.size = s; touchCostume(c); app.changed(); refreshAll();
  }
  function addCostume() {
    if (locked()) return;
    const s = sprite(); if (s.costumes.length >= 30) return;
    s.costumes.push(blankCostume(costume().size, 'costume ' + (s.costumes.length + 1)));
    costumeIdx = s.costumes.length - 1; undo = []; app.changed(); refreshAll();
  }
  function dupCostume() {
    if (locked()) return;
    const s = sprite(); if (s.costumes.length >= 30) return;
    const c = costume();
    s.costumes.splice(costumeIdx + 1, 0, { name: c.name + ' copy', size: c.size, px: c.px.slice() });
    costumeIdx += 1; undo = []; app.changed(); refreshAll();
  }
  function delCostume() {
    if (locked()) return;
    const s = sprite(); if (s.costumes.length <= 1) return;
    s.costumes.splice(costumeIdx, 1); costumeIdx = Math.max(0, costumeIdx - 1); undo = []; app.changed(); refreshAll();
  }

  return { refresh() { confirmDelete = false; refreshAll(); }, resetCostume() { costumeIdx = 0; undo = []; } };
}
