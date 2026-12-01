// The outer End in the running game: the End Gateway, End City and Ship chests, Shulkers appearing in End Cities,
// Chorus Fruit, the Elytra and Firework Rockets, and Shulker Boxes that keep their contents. main.js creates one of
// these with `createEndExtras(ctx)` and calls a few small hooks; the rules themselves are in endextras.js and endgen.js.
import { B } from './blocks.js';
import { I, isValidId } from './items.js';
import { getBlock, getData, setData, dimension, standableAt, endOuterSpot, endMainSpot, endCitiesNear, findEndCity } from './world.js';
import {
  hasElytra, newGlide, glideStep, glideCrashDamage, GLIDE_LAND_SPEED, ROCKET_SECONDS, chorusTarget,
  packBox, unpackBox, emptySlots, endCityLoot, endShipLoot,
} from './endextras.js';

const NEAR_CITY = 64;                 // Shulkers appear for cities this close
const GATE_FAR = 150;                 // beyond this from the middle of the End you are on the outer islands

// ctx: { player, keys, inv, scene(), gamemode(), peaceful(), toast, addItem, consumeSelected, heldId(), lookDir(),
//        damage(n), chestRoll(x,y,z,n), takeLoot(x,y,z,loot,title), tpFar(x,y,z), fxBurst(...), spawnMob(key,pos,opts), mobAt(...) }
export function createEndExtras(ctx) {
  let glide = null;               // { vx, vy, vz, acc, boost, pre } while gliding
  let spaceWas = false;
  let gateLocked = false;
  let shulkerT = 0;
  const deadSites = new Set();    // Shulkers beaten this session stay beaten

  const body = () => ctx.player.body;
  const at = (dy) => getBlock(Math.floor(body().pos.x), Math.floor(body().pos.y + dy), Math.floor(body().pos.z));

  // ---------- the End Gateway ----------
  const inGateway = () => at(0.1) === B.END_GATEWAY || at(1) === B.END_GATEWAY;

  function useGateway() {
    const p = body().pos;
    const toOuter = Math.hypot(p.x, p.z) < GATE_FAR;
    const spot = toOuter ? endOuterSpot() : endMainSpot();
    gateLocked = true;
    if (!spot) return;
    ctx.tpFar(spot.x, spot.y, spot.z);
    glide = null;
    ctx.toast(toOuter ? '🌌 The outer islands' : '🌌 Back on the main island',
      toOuter ? 'Far from the main island. Look for purpur towers. Step into the gateway to go back.' : 'Welcome back.');
  }

  // ---------- Shulkers: they come with the End City ----------
  function spawnShulkers() {
    const p = body().pos;
    for (const city of endCitiesNear(p.x, p.z, 2)) {
      if (city.d > NEAR_CITY) continue;
      for (const [x, y, z] of city.shulkers) {
        const site = `${Math.floor(x)},${y},${Math.floor(z)}`;
        if (deadSites.has(site) || ctx.mobAt('shulker', x, y, z)) continue;
        ctx.spawnMob('shulker', { x, y, z }, { site });
      }
    }
  }
  const siteDead = site => { deadSites.add(site); };

  // ---------- gliding ----------
  function updateGlide(dt) {
    const b = body(), p = ctx.player;
    const blocked = p.flying || p.dead || ctx.busy();
    const space = !!ctx.keys.Space;
    if (!glide) {
      if (space && !spaceWas && !blocked && !b.onGround && b.vel.y < -1 && hasElytra(ctx.inv) && !ctx.inWater()) {
        glide = newGlide(b.vel.x, b.vel.y, b.vel.z);
        const look = ctx.lookDir(), hl = Math.hypot(look.x, look.z) || 1;
        if (Math.hypot(b.vel.x, b.vel.z) < 4) { glide.vx += look.x / hl * 4; glide.vz += look.z / hl * 4; }   // a little push to start
        ctx.toast('🪽 Gliding!', 'Look down to go faster, look up to slow down. Shift folds the wings. Right click a Firework Rocket to speed up.');
      }
    } else if (blocked || b.onGround || ctx.inWater() || ctx.keys.ShiftLeft || ctx.keys.ShiftRight || !hasElytra(ctx.inv)) {
      stopGlide();
    }
    spaceWas = space;
  }
  function stopGlide() {
    if (!glide) return;
    glide = null;
    ctx.player.fallPeak = body().pos.y;           // a slow landing never hurts
  }

  // Set the player's velocity for this frame (call instead of the walking code while gliding).
  function glideMove(dt) {
    const b = body();
    glide.vx = b.vel.x; glide.vy = b.vel.y; glide.vz = b.vel.z;        // collisions may have stopped us
    glideStep(glide, ctx.lookDir(), dt);
    b.vel.set(glide.vx, glide.vy, glide.vz);
    glide.pre = { vy: glide.vy, hs: Math.hypot(glide.vx, glide.vz) };
    ctx.player.fallPeak = b.pos.y;
  }

  // After the body moved: landing or hitting a wall too fast hurts; a slow touchdown ends the glide with no damage.
  function afterMove() {
    if (!glide || !glide.pre) return;
    const b = body();
    const hitWall = (b.bumpX || b.bumpZ) && glide.pre.hs > GLIDE_LAND_SPEED;
    if (b.onGround || hitWall) {
      const speed = b.onGround ? Math.max(-glide.pre.vy, 0) : glide.pre.hs;
      const dmg = glideCrashDamage(speed);
      stopGlide();
      if (dmg > 0) { ctx.damage(dmg); ctx.toast('💥 Ouch!', 'You landed too fast. Pull up (look up) before you land.'); }
    }
  }

  // ---------- items ----------
  // Chorus Fruit: teleport up to 8 blocks to a safe spot. A Firework Rocket: a boost while gliding.
  function useItem(held) {
    if (held === I.CHORUS_FRUIT) {
      const spot = chorusTarget(body().pos, Math.random, standableAt);
      if (!spot) { ctx.toast('🍇 No room', 'There is no safe place close by. Try somewhere else.'); return true; }
      ctx.fxBurst(body().pos.x, body().pos.y + 0.9, body().pos.z, 12, 0xb88ac4, 3, 0.8);
      body().pos.set(spot.x, spot.y, spot.z);
      body().vel.set(0, 0, 0);
      ctx.player.fallPeak = spot.y;
      ctx.fxBurst(spot.x, spot.y + 0.9, spot.z, 12, 0xb88ac4, 3, 0.8);
      if (ctx.gamemode() !== 'creative') { ctx.consumeSelected(); ctx.player.hunger.food = Math.min(20, ctx.player.hunger.food + 2); }
      return true;
    }
    if (held === I.FIREWORK_ROCKET) {
      if (!glide) { ctx.toast('🚀 Firework Rocket', hasElytra(ctx.inv) ? 'Jump while falling to glide, then use the rocket.' : 'Rockets give gliding speed. You need an Elytra in your hotbar.'); return true; }
      glide.boost = ROCKET_SECONDS;
      ctx.fxBurst(body().pos.x, body().pos.y + 0.5, body().pos.z, 10, 0xff8a3a, 3, 0.6);
      if (ctx.gamemode() !== 'creative') ctx.consumeSelected();
      return true;
    }
    return false;
  }

  // Right click a block: End City and Ship chests give their loot. Returns true if handled.
  function useBlock(hit, id) {
    if (id !== B.END_CITY_CHEST && id !== B.END_SHIP_CHEST) return false;
    const r = n => ctx.chestRoll(hit.x, hit.y, hit.z, n);
    if (id === B.END_SHIP_CHEST) ctx.takeLoot(hit.x, hit.y, hit.z, endShipLoot(r), '🚀 End Ship treasure!');
    else ctx.takeLoot(hit.x, hit.y, hit.z, endCityLoot(r), '🏰 End City treasure!');
    return true;
  }

  // ---------- Shulker Boxes ----------
  // Breaking: take what is inside (and empty the box so nothing spills). Returns the contents to keep on the item.
  function boxContents(x, y, z) {
    const d = getData(x, y, z);
    if (!d || !d.slots) return null;
    const box = packBox(d.slots, isValidId);
    emptySlots(d.slots);
    return box;
  }
  // Placing: put the kept contents back.
  function boxRestore(x, y, z, stack) {
    if (stack && stack.box) setData(x, y, z, { slots: unpackBox(stack.box, isValidId) });
  }

  return {
    siteDead, useItem, useBlock, boxContents, boxRestore, afterMove, glideMove,
    gliding: () => !!glide,
    // Once a frame, before the player's movement.
    update(dt) {
      if (ctx.player.dead) { glide = null; return; }
      updateGlide(dt);
      if (dimension() !== 'end') { gateLocked = false; return; }
      if (inGateway()) { if (!gateLocked) useGateway(); } else gateLocked = false;
      shulkerT -= dt;
      if (shulkerT <= 0) { shulkerT = 1.5; spawnShulkers(); }
    },
    stop: () => { glide = null; },
    hudLine: () => (glide ? `🪽 Gliding ${Math.round(Math.hypot(glide.vx, glide.vz))} blocks/s${glide.boost > 0 ? ' 🚀' : ''}` : ''),
    // /locate end_city: the nearest End City from here, or null.
    locateCity() {
      const p = dimension() === 'end' ? body().pos : { x: 0, z: 0 }, c = findEndCity(p.x, p.z);
      return c && { x: c.x, y: c.y + 1, z: c.z, ship: c.ship };
    },
  };
}
