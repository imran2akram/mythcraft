// Carry a build: the selection outline, the name prompt, and the see-through preview when you put it back.
// Only pictures here (never in the world data). The rules are in carrylogic.js. main.js gives us `ctx`.
import * as THREE from 'three';
import * as L from './carrylogic.js';
import { CARRY_I } from './carryitems.js';

export function createCarry(scene, ctx) {
  let on = false;                                   // Select is on
  let sel = L.newSelection();
  let selDim = null;
  let corner = null;                                // the last tapped block: the start of an area pick
  let hold = 0, holdDone = false;                   // how long the mouse has been down (for the long press)
  let selOutline = null;
  let preview = null;                               // { rot } while the ghost is shown
  let rotated = { src: null, turns: -1, blocks: [] };

  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)).getAttribute('position');
  function outline(list, color) {
    const pos = new Float32Array(list.length * edgeGeo.count * 3);
    list.forEach(([x, y, z], i) => {
      for (let k = 0; k < edgeGeo.count; k++) {
        const o = (i * edgeGeo.count + k) * 3;
        pos[o] = x + 0.5 + edgeGeo.getX(k); pos[o + 1] = y + 0.5 + edgeGeo.getY(k); pos[o + 2] = z + 0.5 + edgeGeo.getZ(k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.95, fog: false }));
    m.frustumCulled = false; m.renderOrder = 5;
    return m;
  }
  function dropObj(o) { if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } }
  function paintSelection() {
    dropObj(selOutline);
    selOutline = sel.size ? outline([...sel.values()], 0xffa020) : null;
    if (selOutline) scene.add(selOutline);
  }

  // The preview: blue see-through boxes, red where something is in the way.
  const cube = new THREE.BoxGeometry(1.002, 1.002, 1.002);
  const fill = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false }), L.MAX_BLOCKS);
  fill.frustumCulled = false; fill.visible = false; fill.count = 0; scene.add(fill);
  let pLines = null, lastKey = '';
  const mtx = new THREE.Matrix4(), blue = new THREE.Color(0x66ccff), red = new THREE.Color(0xff3030);
  function hidePreview() { fill.visible = false; dropObj(pLines); pLines = null; lastKey = ''; }
  function showPreview(cells, blocked) {
    const bad = new Set(blocked.map(b => L.key(b[0], b[1], b[2])));
    const k = `${cells[0][0]},${cells[0][1]},${cells[0][2]}:${cells.length}:${bad.size}:${preview.rot}`;
    if (k === lastKey) { fill.visible = true; return; }
    lastKey = k;
    cells.forEach(([x, y, z], i) => {
      mtx.makeTranslation(x + 0.5, y + 0.5, z + 0.5);
      fill.setMatrixAt(i, mtx);
      fill.setColorAt(i, bad.has(L.key(x, y, z)) ? red : blue);
    });
    fill.count = cells.length; fill.visible = true;
    fill.instanceMatrix.needsUpdate = true;
    if (fill.instanceColor) fill.instanceColor.needsUpdate = true;
    dropObj(pLines);
    pLines = outline(blocked.length ? blocked : cells, blocked.length ? 0xff4040 : 0xcfeaff);
    scene.add(pLines);
  }

  // ---- selecting ----
  function toggleSelect() {
    on = !on;
    if (!on) { corner = null; ctx.toast('📦 Select off', `${sel.size} block${sel.size === 1 ? '' : 's'} still picked. Press Choose to carry them.`); }
    else ctx.toast('📦 Select on', 'Tap blocks to pick them. Tap again to unpick. Tap one corner, then hold another to pick a whole box.');
    return on;
  }
  function sameDim() {
    if (selDim !== null && selDim !== ctx.dimension() && sel.size) { sel = L.newSelection(); paintSelection(); }
    selDim = ctx.dimension();
  }
  function say(r) {
    if (r === 'full') ctx.toast('📦 Too many blocks', `A carried build holds up to ${L.MAX_BLOCKS} blocks.`);
    else if (r === 'forbidden') ctx.toast('📦 Can not carry that', 'Bedrock, portals, water and lava stay where they are.');
  }
  function tap(hit) {
    sameDim();
    const id = ctx.getBlock(hit.x, hit.y, hit.z);
    const r = L.toggle(sel, hit.x, hit.y, hit.z, id);
    if (r === 'added') corner = [hit.x, hit.y, hit.z]; else if (r === 'removed') corner = null; else say(r);
    paintSelection();
  }
  function longPress(hit) {
    sameDim();
    if (!corner) { tap(hit); return; }
    const r = L.addBox(sel, corner, [hit.x, hit.y, hit.z], ctx.getBlock);
    if (r.tooBig) ctx.toast('📦 Box too big', 'Pick a smaller area.');
    else if (r.full) ctx.toast('📦 Too many blocks', `Picked the first ${L.MAX_BLOCKS}. That is the most you can carry.`);
    else if (r.skipped) ctx.toast('📦 Box picked', `${r.added} added. ${r.skipped} could not be carried (bedrock, portals, water...).`);
    corner = [hit.x, hit.y, hit.z];
    paintSelection();
  }
  // Called every frame while Select is on and you aim at a block. `left` = button down, `queued` = a new press, `long` = touch long press.
  function frame(dt, hit, left, queued, long) {
    if (queued) { tap(hit); hold = 0; holdDone = false; }
    if (left && !holdDone) { hold += dt * 1000; if (hold >= L.HOLD_MS) { holdDone = true; longPress(hit); } }
    else if (!left) { hold = 0; holdDone = false; }
    if (long) longPress(hit);
  }

  // ---- choose: name it, then carry it ----
  function choose() {
    sameDim();
    if (!sel.size) { ctx.toast('📦 Nothing picked', 'Press Select and tap some blocks first.'); return; }
    ctx.prompt('📦 Name your build', 'You have to label it. Up to 24 letters, numbers and spaces.', '', text => {
      if (!L.cleanName(text)) { ctx.toast('📦 Pick a name', 'Use 1 to 24 letters, numbers or spaces.'); choose(); return; }
      finish(text);
    });
  }
  function finish(name) {
    const creative = !L.removesBlocks(ctx.gamemode());
    const r = L.encode(sel, name, (x, y, z) => ({ id: ctx.getBlock(x, y, z), data: ctx.getData(x, y, z) }));
    if (!r) { ctx.toast('📦 Nothing to carry', 'Those blocks are gone.'); return; }
    if (!ctx.hasRoom()) { ctx.toast('📦 Bag is full', 'Make space for one item, then press Choose again.'); return; }
    if (!creative && r.positions.some(([x, y, z]) => !ctx.canEdit(x, y, z))) { ctx.toast('📦 Not here', 'You can not take blocks from this spot.'); return; }
    ctx.addItem(CARRY_I.CARRY_BUILD, { carry: r.carry });
    if (!creative) {
      for (const [x, y, z] of r.positions.slice().sort((a, b) => b[1] - a[1])) ctx.changeBlock(x, y, z, 0);   // top first
      ctx.rebuild();
    }
    ctx.toast(`${L.carryLabel(r.carry)}`, creative ? 'Copied into your bag. The world is unchanged.' : 'It is in your bag now. Hold it and right click to put it down.');
    sel = L.newSelection(); corner = null; on = false; paintSelection();
  }

  // ---- placing it back ----
  const turned = c => {
    if (rotated.src !== c.blocks || rotated.turns !== preview.rot) rotated = { src: c.blocks, turns: preview.rot, blocks: L.rotate(c.blocks, preview.rot) };
    return rotated.blocks;
  };
  function target(hit, c) {
    if (!hit) return null;
    const [ox, oy, oz] = L.cornerFor(turned(c), hit.x + hit.nx, hit.y + hit.ny, hit.z + hit.nz);
    return L.cellsAt(turned(c), ox, oy, oz);
  }
  const check = cells => L.checkPlace(cells, ctx.getBlock, (x, y, z) => ctx.inBounds(x, y, z) && ctx.canEdit(x, y, z));
  // Right click while holding the item: first click shows the ghost, the second puts the build down. Sneak + click cancels.
  function useHeld(stack, hit, sneak) {
    const c = L.cleanCarry(stack && stack.carry);
    if (!c) { ctx.toast('📦 Empty parcel', 'This one holds nothing.'); return true; }
    if (!preview) { preview = { rot: 0 }; ctx.toast(L.carryLabel(c), 'Aim where it goes and right click again. Turn: . key (or the Turn button). Sneak + right click cancels.'); return true; }
    if (sneak) { cancel(); ctx.toast('📦 Put away', 'No build placed.'); return true; }
    const cells = target(hit, c);
    if (!cells) return true;
    const ck = check(cells);
    if (!ck.ok) { ctx.toast('📦 Something is in the way', `${ck.blocked.length} spot${ck.blocked.length === 1 ? '' : 's'} shown in red.`); return true; }
    if (cells.some(([x, y, z, id]) => ctx.blocksPlayer(x, y, z, id))) { ctx.toast('📦 You are in the way', 'Step back and try again.'); return true; }
    for (const [x, y, z, id, d] of cells.slice().sort((a, b) => a[1] - b[1])) ctx.changeBlock(x, y, z, id, d ? JSON.parse(JSON.stringify(d)) : undefined);   // bottom first
    ctx.rebuild();
    if (L.usesUpItem(ctx.gamemode())) ctx.consume();
    ctx.toast(`${L.carryLabel(c)} placed`, L.usesUpItem(ctx.gamemode()) ? 'The parcel is used up.' : 'Creative: you keep the parcel.');
    cancel();
    return true;
  }
  function cancel() { preview = null; hidePreview(); }
  function turn() { if (preview) preview.rot = (preview.rot + 1) % 4; else ctx.toast('📦 Turn', 'Hold a carried build and right click first.'); }
  // Every frame: keep the ghost on whatever you aim at, and drop it when you put the item away.
  function update(held, hit) {
    if (!preview) return;
    const c = held && held.id === CARRY_I.CARRY_BUILD ? L.cleanCarry(held.carry) : null;
    if (!c) { cancel(); return; }
    const cells = target(hit, c);
    if (!cells) { hidePreview(); return; }
    showPreview(cells, check(cells).blocked);
  }
  function lines() { return on || sel.size ? [`Select ${on ? 'ON' : 'off'}: ${sel.size} block${sel.size === 1 ? '' : 's'} picked`] : []; }
  function reset() { sel = L.newSelection(); corner = null; on = false; paintSelection(); cancel(); }
  return { selecting: () => on, toggleSelect, frame, choose, useHeld, turn, update, lines, reset, count: () => sel.size, previewing: () => !!preview };
}
