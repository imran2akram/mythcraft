// Tools and workstations in the game: right-click things (jukebox, anvil, grindstone, lectern, ender chest, brush, shears,
// name tags, leads, bundles, horns, compasses), the Brush's 2 seconds, the crossbow loading, the spyglass zoom and
// the little compass and clock line on the screen. Rules and numbers are in tools.js.
// main.js gives this file what it needs in `c` (see createTools) and calls use(), update(), hud() and so on.
import { B, BLOCKS } from './blocks.js';
import { I, itemName } from './items.js';
import { TI } from './toolitems.js';
import * as T from './tools.js';
import * as F from './fighting.js';

export function createTools(c) {
  let brush = { key: '', t: 0 };
  let crossT = 0, crossMsg = false, hornCd = 0;
  let death = null;                         // [x, y, z, dimension] of the last time you died
  const jukes = new Map();                  // "x,y,z" -> { disc, sound, until } for the ones playing right now
  const keyOf = (x, y, z) => `${x},${y},${z}`;
  const held = () => c.inv()[c.slot()] || null;
  const creative = () => c.gamemode() === 'creative';

  // Levels cost: free in Creative. Returns true when paid.
  function pay(n) {
    if (creative()) return true;
    if (c.level() < n) { c.toast('✨ Not enough levels', `This needs ${n} level${n > 1 ? 's' : ''}. Fight monsters and mine ores.`); return false; }
    c.spendLevels(n);
    return true;
  }
  function takeFromInv(id, notIndex = -1) {
    const inv = c.inv();
    const i = inv.findIndex((s, k) => k !== notIndex && s && s.id === id);
    if (i < 0) return false;
    if (--inv[i].count <= 0) inv[i] = null;
    return true;
  }
  const breakHeld = () => { c.inv()[c.slot()] = null; c.toast('💥 It broke!', 'Craft a new one.'); };
  const wearHeld = n => { const s = held(); if (s && !creative() && F.wear(s, n)) breakHeld(); };
  const askName = () => {
    try { document.exitPointerLock(); return T.cleanName(window.prompt('Name:', '')); } catch (e) { return ''; }
  };

  // ---------- compass, clock ----------
  const spawnXZ = () => { const s = c.spawn(); return s ? [s.x, s.z] : null; };
  function compassLine(id) {
    const p = c.pos();
    if (c.dimension() !== 'overworld') return '🧭 The compass spins around and around...';
    if (id === TI.RECOVERY_COMPASS) return death && death[3] === 'overworld' ? T.compassText(p.x, p.z, c.yaw(), [death[0], death[2]], 'Last fall') : '🧭 Nothing to recover yet.';
    return T.compassText(p.x, p.z, c.yaw(), spawnXZ(), 'Spawn');
  }
  function hud() {
    const h = held();
    if (!h) return '';
    if (h.id === TI.COMPASS || h.id === TI.RECOVERY_COMPASS) return compassLine(h.id);
    if (h.id === TI.CLOCK) return T.clockText(c.dayTime(), c.day());
    if (h.id === TI.CROSSBOW) return T.isLoaded(h) ? '🏹 Crossbow loaded: right-click to shoot' : `🏹 Hold right click to load${crossT > 0 ? ` ${Math.round(Math.min(1, crossT / T.CROSS_LOAD) * 100)}%` : ''}`;
    if (h.id === TI.BUNDLE) return `🎒 Bundle ${T.bundleCount(h)}/${T.BUNDLE_MAX}  (right-click: next slot goes in, or comes out)`;
    return '';
  }
  const zooming = () => { const h = held(); return !!h && h.id === TI.SPYGLASS && c.mouseRight() && c.active() && !c.screen(); };

  // ---------- jukebox ----------
  function stopJuke(k) {
    const j = jukes.get(k);
    if (j && j.sound) j.sound.stop();
    jukes.delete(k);
  }
  function startJuke(x, y, z, disc) {
    const k = keyOf(x, y, z);
    stopJuke(k);
    const sound = T.playDisc(disc);
    jukes.set(k, { disc, sound, until: performance.now() / 1000 + (sound ? sound.length : T.tuneLength(T.TUNES[disc])) });
    c.toast(`🎵 Now playing`, T.TUNES[disc].name);
  }
  function useJukebox(x, y, z) {
    const d = c.getData(x, y, z);
    const h = held();
    if (d && d.d) {                                 // take the disc out
      stopJuke(keyOf(x, y, z));
      c.addItem(d.d);
      c.setData(x, y, z, null);
      c.toast('📀 Disc out', itemName(d.d));
      return true;
    }
    if (h && T.isDisc(h.id)) {
      c.setData(x, y, z, { d: h.id });
      startJuke(x, y, z, h.id);
      c.consume();
      return true;
    }
    c.toast('🎵 Jukebox', 'Right-click it holding a Music Disc.');
    return true;
  }

  // ---------- anvil and grindstone ----------
  function useAnvil() {
    const inv = c.inv(), slot = c.slot(), h = held();
    if (c.openAnvil && !(h && h.id === TI.NAME_TAG)) { c.openAnvil(); return true; }      // the Anvil screen (mcui.js): two slots, a name box, the cost in levels
    if (!h) { c.toast('⚒️ Anvil', 'Hold a damaged tool or armour to mend it. Hold a Name Tag to rename the item in the next slot.'); return true; }
    if (h.id === TI.NAME_TAG) {
      const t = inv[slot + 1];
      if (!t) { c.toast('🏷️ Name Tag', 'Put the item to rename in the next slot.'); return true; }
      const name = askName();
      if (!name) return true;
      if (!pay(1)) return true;
      t.name = name;
      c.consume();
      c.toast('🏷️ Renamed', `It is called ${name} now.`);
      return true;
    }
    if (!F.hasDurability(h.id, h)) { c.toast('⚒️ Anvil', 'It mends armour, bows, shields, crossbows, maces, shears and brushes.'); return true; }
    const other = inv.findIndex((s, k) => k !== slot && s && s.id === h.id && s.mat === h.mat);
    if (other >= 0) {                               // two of the same: join them
      if (!pay(T.ANVIL_COST)) return true;
      inv[slot] = T.combine(h, inv[other]);
      inv[other] = null;
      c.toast('⚒️ Joined!', `${itemName(h.id)} is stronger now.`);
      return true;
    }
    const max = F.maxDurability(h.id, h);
    if (F.durOf(h) >= max) { c.toast('⚒️ Anvil', 'This is already like new.'); return true; }
    const mat = T.repairMaterial(h.id);
    if (!inv.some(s => s && s.id === mat)) { c.toast('⚒️ Need a material', `Bring ${itemName(mat)} to mend it, or a second ${itemName(h.id)} to join.`); return true; }
    if (!pay(T.ANVIL_COST)) return true;
    takeFromInv(mat);
    T.repairWith(h);
    c.toast('⚒️ Mended!', `${itemName(h.id)}: ${F.durOf(h)} of ${max}.`);
    return true;
  }
  function useGrindstone() {
    const h = held();
    if (!h || !T.enchantCount(h)) { c.toast('⚙️ Grindstone', 'Hold an enchanted item to take the magic off. You get experience.'); return true; }
    const xp = T.grind(h);
    c.addXp(xp);
    c.toast('⚙️ Magic removed', `+${xp} experience.`);
    return true;
  }

  // ---------- lectern ----------
  function useLectern(x, y, z) {
    const d = c.getData(x, y, z), h = held();
    if (!d || !d.b) {
      if (h && T.isBook(h.id)) { c.setData(x, y, z, { b: h.id, p: 0 }); c.consume(); c.toast('📖 Lectern', 'Right-click to read. Shift + right-click takes the book back.'); }
      else c.toast('📖 Lectern', 'Right-click it holding a book.');
      return true;
    }
    if (c.sneak()) { c.addItem(d.b); c.setData(x, y, z, null); c.toast('📖 Book back', itemName(d.b)); return true; }
    const page = T.lecternPage(d.b, d.p, d.b === I.JOKE_BOOK ? c.joke() : '');
    c.setData(x, y, z, { ...d, p: (d.p + 1) % page.pages });
    c.toast(`📖 ${itemName(d.b)}`, page.text);
    return true;
  }

  // ---------- bundle ----------
  function useBundle() {
    const inv = c.inv(), slot = c.slot(), h = held();
    const next = slot + 1 < 9 ? slot + 1 : slot - 1;
    const t = inv[next];
    if (t) {
      const n = T.bundleAdd(h, t);
      if (!n) { c.toast('🎒 Bundle', T.bundleCount(h) >= T.BUNDLE_MAX ? 'The bundle is full.' : 'That does not fit in a bundle.'); return true; }
      t.count -= n;
      if (t.count <= 0) inv[next] = null;
      return true;
    }
    const out = T.bundleTake(h);
    if (!out) { c.toast('🎒 Bundle', 'It is empty. Put an item in the next slot, then right-click.'); return true; }
    inv[next] = { ...out };
    return true;
  }

  // ---------- crossbow ----------
  function useCrossbow() {
    const h = held();
    if (!T.isLoaded(h)) return true;                // (it loads while you hold right click: see update)
    delete h.loaded;
    c.shoot(T.CROSS_SPEED, T.crossDamage(h, Math.random()));
    wearHeld(1);
    return true;
  }

  // ---------- shears ----------
  function useShears() {
    const m = c.raycastMob();
    if (!m || m.mob.key !== 'sheep') return true;
    const sheep = m.mob, now = performance.now() / 1000;
    if (sheep.shearedAt && now - sheep.shearedAt < T.SHEAR_REGROW) { c.toast('🐑 Baaa', 'It has no wool right now. Wait a bit.'); return true; }
    sheep.shearedAt = now;
    const n = T.SHEEP_WOOL[0] + Math.floor(Math.random() * (T.SHEEP_WOOL[1] - T.SHEEP_WOOL[0] + 1));
    for (let i = 0; i < n; i++) c.addItem(B.WOOL);
    c.toast('✂️ Sheared!', `${n} Wool.`);
    wearHeld(1);
    return true;
  }

  // ---------- name tags and leads ----------
  function useNameTag() {
    const m = c.raycastMob();
    const name = askName();
    if (!name) return true;
    if (c.petTool('nametag', name)) return true;
    if (m) {                                        // a farm animal
      if (m.mob.nameText === name) return true;
      m.mob.nameText = name;
      c.tagMob(m.mob, name);
      c.consume();
      c.toast('🏷️ Named!', `It is called ${name} now.`);
      return true;
    }
    c.toast('🏷️ Name Tag', 'Aim at an animal to name it. Use it on an Anvil to name an item.');
    return true;
  }

  // ---------- the brush ----------
  function brushTarget() {
    const h = held();
    if (!h || h.id !== TI.BRUSH || !c.mouseRight() || !c.active() || c.screen()) return null;
    const hit = c.raycast();
    return hit && T.isSuspicious(c.getBlock(hit.x, hit.y, hit.z)) ? hit : null;
  }

  // ---------- right click ----------
  // `hit` is the block you aim at (or null). Returns true when something here took the click.
  function use(hit) {
    const h = held();
    const id = h ? h.id : 0;
    if (id === TI.SPYGLASS) return true;
    if ((id === TI.COMPASS || id === TI.RECOVERY_COMPASS || id === TI.CLOCK || id === TI.GOAT_HORN) && hit) return false;   // (chests and doors still open)
    if (id === TI.COMPASS || id === TI.RECOVERY_COMPASS) { c.toast('🧭', compassLine(id)); return true; }
    if (id === TI.CLOCK) { c.toast('🕒', T.clockText(c.dayTime(), c.day())); return true; }
    if (id === TI.GOAT_HORN) {
      if (hornCd > 0) return true;
      hornCd = 6; T.playHorn(); c.toast('📯 Toot!', 'A loud horn.');
      return true;
    }
    if (id === TI.BUNDLE) return useBundle();
    if (id === TI.CROSSBOW) return useCrossbow();
    if (id === TI.BRUSH) return !hit || T.isSuspicious(c.getBlock(hit.x, hit.y, hit.z));
    if (id === TI.SHEARS) return useShears();
    if (id === TI.LEAD) { if (!c.petTool('lead')) c.toast('🪢 Lead', 'Aim at an animal and right-click.'); return true; }
    if (id === TI.NAME_TAG && !(hit && c.getBlock(hit.x, hit.y, hit.z) === B.ANVIL)) return useNameTag();
    if (!hit) return false;
    const b = c.getBlock(hit.x, hit.y, hit.z);
    switch (b) {
      case B.JUKEBOX: return useJukebox(hit.x, hit.y, hit.z);
      case B.ANVIL: return useAnvil();
      case B.GRINDSTONE: return useGrindstone();
      case B.LECTERN: return useLectern(hit.x, hit.y, hit.z);
      case B.ENDER_CHEST: return askEnder();
      default: return false;
    }
  }

  // Opening any Ender Chest asks "Password?": the storage is the one for what is typed (the code on the block is ignored).
  let lastEnder = '';
  try { lastEnder = T.validCode(localStorage.getItem('mythcraft.enderLast')); } catch (e) { /* no storage: only remembered until the page closes */ }
  function askEnder() {
    const open = text => {
      const code = T.validCode(text);
      if (!code) { c.toast('🟣 Ender Chest', 'The password is 1 to 12 letters or numbers.'); return; }
      lastEnder = code;
      try { localStorage.setItem('mythcraft.enderLast', code); } catch (e) { /* fine */ }
      c.openContainer(T.enderSlots(code), T.enderTitle(code));
    };
    if (c.prompt) c.prompt('🟣 Ender Chest', 'Password? (1 to 12 letters or numbers). The same password opens the same storage from any Ender Chest.', '', open, lastEnder || undefined);
    return true;
  }
  function placed() { }       // nothing to set up: every Ender Chest asks for its password when it is opened

  // What a broken block gives back (the disc in a jukebox, the book on a lectern). Also stops the music.
  function brokenDrops(id, x, y, z) {
    if (id === B.ENDER_CHEST) { c.setData(x, y, z, null); return []; }
    if (id !== B.JUKEBOX && id !== B.LECTERN) return [];
    const d = c.getData(x, y, z);
    if (id === B.JUKEBOX) stopJuke(keyOf(x, y, z));
    c.setData(x, y, z, null);
    return d ? [d.d || d.b].filter(Boolean) : [];
  }

  // ---------- every frame ----------
  function update(dt) {
    hornCd = Math.max(0, hornCd - dt);
    const h = held();
    // crossbow: hold right click to load
    if (h && h.id === TI.CROSSBOW && !T.isLoaded(h) && c.mouseRight() && c.active() && !c.screen()) {
      crossT += dt;
      if (crossT >= T.CROSS_LOAD) {
        crossT = 0;
        if (creative() || takeFromInv(I.ARROW)) { h.loaded = true; c.toast('🏹 Loaded!', 'Right-click to shoot.'); }
        else if (!crossMsg) { crossMsg = true; c.toast('🏹 No arrows', 'A Fletching Table makes arrows.'); }
      }
    } else { crossT = 0; if (!c.mouseRight()) crossMsg = false; }
    // brush: 2 seconds on a suspicious block
    const hit = brushTarget();
    if (hit) {
      const k = keyOf(hit.x, hit.y, hit.z);
      if (brush.key !== k) brush = { key: k, t: 0 };
      brush.t += dt;
      c.setLook(`🪥 Brushing ${Math.round(Math.min(1, brush.t / T.BRUSH_TIME) * 100)}%`);
      if (brush.t >= T.BRUSH_TIME) {
        const b = c.getBlock(hit.x, hit.y, hit.z);
        const loot = T.brushLoot(b, Math.random(), Math.random());
        c.changeBlock(hit.x, hit.y, hit.z, T.cleanBlock(b));
        for (const [id, n] of loot) for (let i = 0; i < n; i++) c.addItem(id);
        c.toast('🏺 You found something!', loot.map(([id, n]) => `${n} ${itemName(id)}`).join(', '));
        c.puff(hit.x + 0.5, hit.y + 0.9, hit.z + 0.5);
        wearHeld(1);
        brush = { key: '', t: 0 };
        c.rebuild();
      }
    } else brush = { key: '', t: 0 };
    // jukeboxes: stop when you wander off or the song ends, and when the block is gone
    if (jukes.size) {
      const p = c.pos(), now = performance.now() / 1000;
      for (const [k, j] of [...jukes]) {
        const [x, y, z] = k.split(',').map(Number);
        const gone = c.dimension() === 'overworld' && c.getBlock(x, y, z) !== B.JUKEBOX;
        if (gone || now >= j.until || Math.hypot(p.x - x, p.z - z) > 40) stopJuke(k);
      }
    }
  }

  // ---------- saving ----------
  function died(x, y, z, dim) { death = [Math.round(x), Math.round(y), Math.round(z), dim]; }
  const exportState = () => ({ death, ender: T.exportEnder() });
  function importState(s, valid) {
    for (const k of [...jukes.keys()]) stopJuke(k);
    death = s && Array.isArray(s.death) && s.death.slice(0, 3).every(Number.isFinite) && typeof s.death[3] === 'string' ? s.death : null;
    T.importEnder(s && s.ender, valid);
    brush = { key: '', t: 0 }; crossT = 0;
  }
  return { use, update, hud, zooming, brokenDrops, placed, brushTarget, died, exportState, importState, stopAll: () => { for (const k of [...jukes.keys()]) stopJuke(k); } };
}
