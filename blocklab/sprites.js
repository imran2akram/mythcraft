// Block Lab: the Costumes tab (Backdrops when the Stage is chosen): target list, pixel editor and costume strip.
// Tools: pencil, eraser, fill, line, rectangle, circle, text, select-and-move; flip; undo and redo.
import { el } from './dom.js';
import { icon } from './icons.js';
import { PALETTE, blankCostume, blankBackdrop, resample, costumeCanvas, touchCostume } from './spritedata.js';
import { CREATURES, creatureCostume, cleanLook } from './creatures.js';
import { line as drawLine, rect as drawRect, ellipse as drawEllipse, flip as flipPx, copyBox, clearBox, pasteBox, stampBits, put } from './shapes.js';

const TOOLS = [['pencil', 'Pencil'], ['eraser', 'Eraser'], ['fill', 'Fill'], ['line', 'Line'], ['rect', 'Rectangle'], ['circle', 'Circle'], ['text', 'Text'], ['select', 'Select and move']];

export function createSpritesTab(root, app) {
  let tool = 'pencil';
  let color = 9;
  let filled = false;
  let costumeIdx = 0;
  let undo = [];
  let redo = [];
  let drag = null; // the gesture in progress
  let sel = null; // { x, y, w, h } selected box
  let confirmDelete = false;

  const spriteList = el('div', { class: 'sprite-list', role: 'list' });
  const nameInput = el('input', { class: 'text-input', type: 'text', maxlength: '24', 'aria-label': 'Sprite name' });
  const delBtn = el('button', { class: 'btn danger', type: 'button' });
  const canvas = el('canvas', { class: 'pixel-canvas', width: '512', height: '512', 'aria-label': 'Pixel editor' });
  const palette = el('div', { class: 'palette', role: 'radiogroup', 'aria-label': 'Colours' });
  const costumeStrip = el('div', { class: 'costume-strip' });
  const heading = el('h3', { text: 'Costumes' });
  const lookGrid = el('div', { class: 'look-grid', role: 'radiogroup', 'aria-label': 'Look in Mythcraft' });
  const tint = el('input', { type: 'color', class: 'tint', id: 'lookTint', value: '#e5736a', 'aria-label': 'Sprite colour in Mythcraft' });
  const noTint = el('button', { class: 'btn small', type: 'button', id: 'lookNoTint', onclick: () => setLookColor('') }, 'No colour');
  const lookBox = el('div', { class: 'look-box' },
    el('h3', { text: 'Look in Mythcraft' }),
    el('p', { class: 'muted', text: 'Pick what this sprite is in the real game. Your own painting becomes a blocky figure in the same colours.' }),
    lookGrid,
    el('div', { class: 'row wrap' }, el('label', { class: 'lbl', for: 'lookTint', text: 'Colour' }), tint, noTint));
  tint.addEventListener('input', () => setLookColor(tint.value));
  const toolBtns = {};
  const sizeBtns = {};
  const ctx = canvas.getContext('2d');

  const locked = () => !!app.readOnly; // somebody else is coding this sprite (Code together)
  const target = () => app.target();
  const word = () => (app.stageSel ? 'backdrop' : 'costume');
  const items = () => target().costumes;
  const costume = () => { const s = items(); costumeIdx = Math.max(0, Math.min(costumeIdx, s.length - 1)); return s[costumeIdx]; };

  function setTool(t) {
    tool = t; sel = null;
    for (const k of Object.keys(toolBtns)) toolBtns[k].setAttribute('aria-pressed', String(k === t));
    drawCanvas();
  }
  const mkTool = (id, label) => {
    toolBtns[id] = el('button', { class: 'btn tool icon-btn', type: 'button', title: label, 'aria-label': label, 'aria-pressed': 'false', 'data-tool': id, onclick: () => setTool(id) }, icon(id, 22));
    return toolBtns[id];
  };
  const undoBtn = el('button', { class: 'btn tool icon-btn', type: 'button', title: 'Undo', 'aria-label': 'Undo', id: 'pxUndo', onclick: doUndo }, icon('undo', 22));
  const redoBtn = el('button', { class: 'btn tool icon-btn', type: 'button', title: 'Redo', 'aria-label': 'Redo', id: 'pxRedo', onclick: doRedo }, icon('redo', 22));
  const flipHBtn = el('button', { class: 'btn tool icon-btn', type: 'button', title: 'Flip left-right', 'aria-label': 'Flip left-right', id: 'pxFlipH', onclick: () => doFlip(true) }, icon('flipH', 22));
  const flipVBtn = el('button', { class: 'btn tool icon-btn', type: 'button', title: 'Flip up-down', 'aria-label': 'Flip up-down', id: 'pxFlipV', onclick: () => doFlip(false) }, icon('flipV', 22));
  const fillBtn = el('button', { class: 'btn tool', type: 'button', id: 'pxFilled', 'aria-pressed': 'false', title: 'Filled shapes', onclick: () => { filled = !filled; fillBtn.setAttribute('aria-pressed', String(filled)); } }, 'Filled');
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
        el('div', { class: 'row wrap tools' }, ...TOOLS.map(([id, label]) => mkTool(id, label)), fillBtn, flipHBtn, flipVBtn, undoBtn, redoBtn,
          el('span', { class: 'spacer' }), sizeBtns[16], sizeBtns[32]),
        el('div', { class: 'canvas-wrap' }, canvas),
        palette,
        heading, costumeStrip,
        el('div', { class: 'row wrap' },
          el('button', { class: 'btn', type: 'button', id: 'addCostume', onclick: addCostume }, '➕ New'),
          el('button', { class: 'btn', type: 'button', onclick: dupCostume }, '📄 Duplicate'),
          el('button', { class: 'btn', type: 'button', id: 'delCostume', onclick: delCostume }, '🗑 Delete')),
        lookBox)));
  nameInput.id = 'spriteName';
  setTool('pencil');
  nameInput.addEventListener('change', () => { if (!locked() && !app.stageSel) app.renameSprite(app.selected, nameInput.value); });
  delBtn.addEventListener('click', () => {
    if (app.stageSel || app.project.sprites.length <= 1 || locked()) return;
    if (!confirmDelete) { confirmDelete = true; renderMisc(); return; }
    confirmDelete = false;
    app.deleteSprite(app.selected);
  });

  function renderMisc() {
    const stage = app.stageSel;
    delBtn.textContent = confirmDelete ? 'Really delete?' : '🗑 Delete';
    delBtn.hidden = stage;
    delBtn.disabled = app.project.sprites.length <= 1;
    nameInput.disabled = stage;
    heading.textContent = stage ? 'Backdrops' : 'Costumes';
    root.querySelector('#delCostume').disabled = items().length <= 1;
    for (const s of [16, 32]) sizeBtns[s].setAttribute('aria-pressed', String(costume().size === s));
    undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length;
    renderLook();
  }
  function setLookColor(c) {
    if (locked() || app.stageSel) return;
    const cur = cleanLook(target().look) || { kind: 'pixels' };
    const next = { ...cur }; if (c) next.color = c; else delete next.color;
    target().look = cleanLook(next); app.changed(); renderLook();
  }
  function pickCreature(c) {
    if (locked() || app.stageSel) return;
    const t = target();
    const color = (cleanLook(t.look) || {}).color;
    if (!c) t.look = color ? { kind: 'pixels', color } : null;
    else {
      t.look = { kind: 'mob', mob: c.mob, ...(color ? { color } : {}) };
      // the 2D stage should match: its picture becomes the first costume
      const i = t.costumes.findIndex((x) => x.name === c.label.toLowerCase());
      if (i < 0) { if (t.costumes.length < 30) t.costumes.unshift(creatureCostume(c)); } else if (i > 0) t.costumes.unshift(...t.costumes.splice(i, 1));
      costumeIdx = 0; undo = []; redo = []; sel = null;
    }
    app.changed(); refreshAll();
  }
  function renderLook() {
    lookBox.hidden = app.stageSel;
    if (app.stageSel) return;
    const t = target(); const look = cleanLook(t.look);
    lookGrid.textContent = '';
    const card = (label, art, on, fn, id) => el('button', { class: 'look-card', type: 'button', role: 'radio', 'aria-checked': String(on), 'data-look': id, title: label, onclick: fn },
      art ? thumb(art, 40) : el('span', { class: 'look-pen', text: '🎨' }), el('span', { text: label }));
    lookGrid.append(card('My painting', null, !(look && look.kind === 'mob'), () => pickCreature(null), 'pixels'));
    for (const c of CREATURES) lookGrid.append(card(c.label, creatureCostume(c), !!(look && look.kind === 'mob' && look.mob === c.mob), () => pickCreature(c), c.id));
    tint.value = (look && look.color) || '#e5736a';
    noTint.disabled = !(look && look.color);
    for (const b of lookGrid.children) b.disabled = locked();
    tint.disabled = locked(); 
  }
  function renderPalette() { for (const b of palette.children) b.setAttribute('aria-checked', String(Number(b.dataset.i) === color)); }
  function thumb(c, px, cls) {
    const cv = el('canvas', { width: px, height: px, class: 'thumb' + (cls ? ' ' + cls : '') });
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(costumeCanvas(c), 0, 0, px, px);
    return cv;
  }
  function renderSprites() {
    spriteList.textContent = '';
    spriteList.append(el('button', {
      class: 'sprite-card stage-card', type: 'button', role: 'listitem', 'aria-current': String(app.stageSel),
      onclick: () => { confirmDelete = false; costumeIdx = 0; undo = []; redo = []; app.selectStage(); },
    }, thumb(app.project.stage.costumes[0], 48), el('span', { text: 'Stage' }), app.badge ? app.badge('stage') : null));
    app.project.sprites.forEach((s, i) => {
      spriteList.append(el('button', {
        class: 'sprite-card', type: 'button', role: 'listitem', 'aria-current': String(!app.stageSel && i === app.selected),
        onclick: () => { confirmDelete = false; costumeIdx = 0; undo = []; redo = []; app.select(i); },
      }, thumb(s.costumes[0], 48), el('span', { text: s.name }), app.badge ? app.badge(s.id) : null));
    });
  }
  function renderCostumes() {
    costumeStrip.textContent = '';
    items().forEach((c, i) => {
      costumeStrip.append(el('button', {
        class: 'costume', type: 'button', 'aria-label': word() + ' ' + (i + 1), 'aria-current': String(i === costumeIdx),
        onclick: () => { costumeIdx = i; undo = []; redo = []; sel = null; refreshAll(); },
      }, thumb(c, 40), el('span', { text: String(i + 1) })));
    });
  }
  function drawCanvas() {
    if (!app.project || !target()) return;
    const c = costume(); const n = c.size; const cell = 512 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = c.px[y * n + x];
      ctx.fillStyle = v ? PALETTE[v] : ((x + y) % 2 ? '#8b93a0' : '#9aa2ae');
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= n; i++) { ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, 512); ctx.moveTo(0, i * cell); ctx.lineTo(512, i * cell); }
    ctx.stroke();
    if (sel) {
      ctx.save();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.strokeRect(sel.x * cell, sel.y * cell, sel.w * cell, sel.h * cell);
      ctx.setLineDash([8, 6]); ctx.strokeStyle = '#1b1f24'; ctx.strokeRect(sel.x * cell, sel.y * cell, sel.w * cell, sel.h * cell);
      ctx.restore();
    }
  }
  function refreshAll() {
    if (!app.project || !target()) return;
    nameInput.value = target().name;
    renderSprites(); renderCostumes(); renderPalette(); renderMisc(); drawCanvas();
  }

  // cells: `cellAt` is null outside the picture, `rawCell` may be outside (for moving a selection past the edge)
  const rawCell = (e) => {
    const r = canvas.getBoundingClientRect(); const n = costume().size;
    return { x: Math.floor(((e.clientX - r.left) / r.width) * n), y: Math.floor(((e.clientY - r.top) / r.height) * n) };
  };
  function cellAt(e) { const c = rawCell(e); const n = costume().size; return c.x >= 0 && c.y >= 0 && c.x < n && c.y < n ? c : null; }
  const clampCell = (c) => { const n = costume().size; return { x: Math.max(0, Math.min(n - 1, c.x)), y: Math.max(0, Math.min(n - 1, c.y)) }; };
  function pushUndo() { const c = costume(); undo.push({ size: c.size, px: c.px.slice() }); if (undo.length > 40) undo.shift(); redo = []; renderMisc(); }
  function restore(u) { const c = costume(); c.size = u.size; c.px = u.px.slice(); sel = null; touchCostume(c); app.changed(); refreshAll(); }
  function doUndo() {
    if (locked()) return;
    const u = undo.pop(); if (!u) return;
    const c = costume(); redo.push({ size: c.size, px: c.px.slice() });
    restore(u);
  }
  function doRedo() {
    if (locked()) return;
    const u = redo.pop(); if (!u) return;
    const c = costume(); undo.push({ size: c.size, px: c.px.slice() });
    restore(u);
  }
  function doFlip(h) {
    if (locked()) return;
    pushUndo();
    const c = costume();
    c.px = flipPx(c.px, c.size, h, sel);
    edited(); refreshThumbs();
  }
  function fill(x, y) {
    const c = costume(); const n = c.size; const target0 = c.px[y * n + x]; const rep = color;
    if (target0 === rep) return;
    const stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop();
      if (cx < 0 || cy < 0 || cx >= n || cy >= n || c.px[cy * n + cx] !== target0) continue;
      c.px[cy * n + cx] = rep;
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  }
  function edited() { touchCostume(costume()); drawCanvas(); app.changed(); }
  // text is drawn on a small canvas and turned into pixels
  function textBits(text) {
    const n = costume().size; const size = n <= 16 ? 9 : 13;
    const cv = document.createElement('canvas'); const c = cv.getContext('2d');
    c.font = `bold ${size}px system-ui, sans-serif`;
    cv.width = Math.max(1, Math.ceil(c.measureText(text).width)); cv.height = size + 3;
    c.font = `bold ${size}px system-ui, sans-serif`; c.textBaseline = 'top'; c.fillStyle = '#000'; c.fillText(text, 0, 1);
    const d = c.getImageData(0, 0, cv.width, cv.height).data;
    const rows = [];
    for (let y = 0; y < cv.height; y++) { const r = []; for (let x = 0; x < cv.width; x++) r.push(d[(y * cv.width + x) * 4 + 3] > 120 ? 1 : 0); rows.push(r); }
    return rows;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (locked()) return;
    const raw = rawCell(e); const cell = cellAt(e);
    if (!cell && tool !== 'select') return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const c = costume(); const n = c.size;
    if (tool === 'fill') { pushUndo(); fill(cell.x, cell.y); edited(); refreshThumbs(); return; }
    if (tool === 'text') {
      const at = cell;
      app.askText('Type your text', '').then((txt) => {
        if (!txt) return;
        pushUndo();
        const cc = costume();
        stampBits(cc.px, cc.size, textBits(String(txt).slice(0, 20)), at.x, at.y, color);
        edited(); refreshThumbs();
      });
      return;
    }
    if (tool === 'select') {
      const p = clampCell(raw);
      if (sel && p.x >= sel.x && p.y >= sel.y && p.x < sel.x + sel.w && p.y < sel.y + sel.h) {
        pushUndo();
        const base = c.px.slice(); const buf = copyBox(base, n, sel); clearBox(base, n, sel);
        drag = { mode: 'move', start: raw, base, buf, box: { ...sel } };
      } else { sel = null; drag = { mode: 'select', start: p }; }
      drawCanvas();
      return;
    }
    pushUndo();
    if (tool === 'pencil' || tool === 'eraser') {
      drag = { mode: 'free', last: cell };
      put(c.px, n, cell.x, cell.y, tool === 'eraser' ? 0 : color); edited();
    } else drag = { mode: 'shape', start: cell, base: c.px.slice() };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const c = costume(); const n = c.size; const col = tool === 'eraser' ? 0 : color;
    if (drag.mode === 'free') {
      const cell = cellAt(e); if (!cell) return;
      if (cell.x !== drag.last.x || cell.y !== drag.last.y) { drawLine(c.px, n, drag.last.x, drag.last.y, cell.x, cell.y, col); drag.last = cell; edited(); }
    } else if (drag.mode === 'shape') {
      const p = clampCell(rawCell(e)); const a = drag.start;
      c.px = drag.base.slice();
      if (tool === 'line') drawLine(c.px, n, a.x, a.y, p.x, p.y, color);
      else if (tool === 'rect') drawRect(c.px, n, a.x, a.y, p.x, p.y, color, filled);
      else drawEllipse(c.px, n, a.x, a.y, p.x, p.y, color, filled);
      edited();
    } else if (drag.mode === 'select') {
      const p = clampCell(rawCell(e)); const a = drag.start;
      sel = { x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(a.x - p.x) + 1, h: Math.abs(a.y - p.y) + 1 };
      drawCanvas();
    } else if (drag.mode === 'move') {
      const p = rawCell(e); const dx = p.x - drag.start.x; const dy = p.y - drag.start.y;
      c.px = drag.base.slice();
      pasteBox(c.px, n, drag.buf, drag.box.w, drag.box.h, drag.box.x + dx, drag.box.y + dy);
      sel = { x: drag.box.x + dx, y: drag.box.y + dy, w: drag.box.w, h: drag.box.h };
      edited();
    }
  });
  const end = () => { if (drag) { drag = null; refreshThumbs(); renderMisc(); } };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  root.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); }
    else if ((k === 'delete' || k === 'backspace') && sel && !locked()) { e.preventDefault(); pushUndo(); const c = costume(); clearBox(c.px, c.size, sel); edited(); refreshThumbs(); }
  });
  function refreshThumbs() { renderSprites(); renderCostumes(); }

  function setSize(s) {
    if (locked()) return;
    const c = costume(); if (c.size === s) return;
    pushUndo(); sel = null;
    c.px = resample(c.px, c.size, s); c.size = s; touchCostume(c); app.changed(); refreshAll();
  }
  function addCostume() {
    if (locked()) return;
    const list = items(); if (list.length >= 30) return;
    list.push(app.stageSel ? blankBackdrop('backdrop ' + (list.length + 1)) : blankCostume(costume().size, 'costume ' + (list.length + 1)));
    costumeIdx = list.length - 1; undo = []; redo = []; sel = null; app.changed(); refreshAll();
  }
  function dupCostume() {
    if (locked()) return;
    const list = items(); if (list.length >= 30) return;
    const c = costume();
    list.splice(costumeIdx + 1, 0, { name: c.name + ' copy', size: c.size, px: c.px.slice() });
    costumeIdx += 1; undo = []; redo = []; sel = null; app.changed(); refreshAll();
  }
  function delCostume() {
    if (locked()) return;
    const list = items(); if (list.length <= 1) return;
    list.splice(costumeIdx, 1); costumeIdx = Math.max(0, costumeIdx - 1); undo = []; redo = []; sel = null; app.changed(); refreshAll();
  }

  return { refresh() { confirmDelete = false; refreshAll(); }, resetCostume() { costumeIdx = 0; undo = []; redo = []; sel = null; } };
}
