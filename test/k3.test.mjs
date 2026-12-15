// K3 Weapons and armour tests (Node only): ids, caps, recipes, set bonuses, boomerang and jetpack rules.
// items.js and recipes.js pull in world code, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/k3.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k3 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { I, itemName, isValidId, toolOf } = await import('../items.js');
const { findRecipe, RECIPES } = await import('../recipes.js');
const K = await import('../k3items.js');
const L = await import('../k3logic.js');
const BAL = await import('../balance.js');
const F = await import('../fighting.js');
const { UNSTACKABLE } = await import('../magic.js');
const { K3_RECIPES } = await import('../k3recipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const ids = Object.values(K.K3_I);
const worn = (...list) => list.map(id => ({ id, count: 1 }));

// ---- ids ----
check('34 items, contiguous from 1313', ids.length === 34 && ids.every((id, i) => id === K.FIRST_ITEM + i) && K.FIRST_ITEM === 1313);
check('all valid, named, and in I', ids.every(id => isValidId(id) && itemName(id) !== 'Unknown') && I.BOOMERANG === K.K3_I.BOOMERANG && I.SUPERHERO_CAPE === K.K3_I.SUPERHERO_CAPE);
check('no id clashes with older items', new Set(Object.values(I)).size === Object.values(I).length);

// ---- caps: nothing beats the Netherite Sword; specials are capped and have cooldowns ----
const maxMelee = Math.max(...K.K3_MELEE.map(id => BAL.weaponDamage(id, toolOf(id))));
check('melee weapons do at most 8 (Netherite Sword)', maxMelee <= BAL.SWORD_DMG.netherite, `max ${maxMelee}`);
check('lance charged at full speed is still at most 8', L.lanceDamage(true, 1000) <= 8 && L.lanceDamage(false, 1000) === 5 && L.lanceDamage(true, 0) === 5);
check('thrown and shot damage is small and capped', [L.BOOMERANG.dmg, L.SLINGSHOT.dmg, L.SNOW_CANNON.dmg, L.NINJA.dmg, L.LSPEAR.dmg, L.HAMMER.dmg].every(d => d <= L.SPECIAL_DMG_CAP) && L.LSPEAR.dmg <= 8);
check('water gun does no damage', L.WATER_GUN.push > 0 && !('dmg' in L.WATER_GUN));
check('specials have cooldowns', L.LSPEAR.cd >= L.MIN_SPECIAL_CD && L.HAMMER.cd >= L.MIN_SPECIAL_CD && L.BOOMERANG.cd >= L.MIN_SPECIAL_CD && L.SNOW_CANNON.cd >= L.MIN_SPECIAL_CD);
check('ice sword slow is short and only half speed', L.ICE_SWORD.slow <= BAL.POWER_CAPS.freeze && L.ICE_SWORD.mul >= 0.5);
check('hammer is slower than a sword and not the War Hammer', BAL.swingCooldown(K.K3_I.SHOCKWAVE_HAMMER, toolOf(K.K3_I.SHOCKWAVE_HAMMER)) > 1 && K.K3_I.SHOCKWAVE_HAMMER !== I.WAR_HAMMER);
check('melee ones are swords for Sharpness; whip reaches a bit further', K.K3_MELEE.every(id => toolOf(id).kind === 'sword') && K.K3_WEAPONS[K.K3_I.WHIP].reach === 0.5);
check('ranged weapons wear out (except the Water Gun and stars)', [K.K3_I.BOOMERANG, K.K3_I.SLINGSHOT, K.K3_I.SNOWBALL_CANNON, K.K3_I.LIGHTNING_SPEAR].every(id => F.maxDurability(id) > 0) && F.maxDurability(K.K3_I.WATER_GUN) === 0);
check('only Ninja Stars stack', ids.filter(id => !K.K3_ARMOUR[id]).every(id => UNSTACKABLE.has(id) === (id !== K.K3_I.NINJA_STAR)) && K.NINJA_STACK === 16);

// ---- armour ----
const ironSet = [2, 6, 5, 2].reduce((a, b) => a + b);
const sets = {};
for (const [id, a] of Object.entries(K.K3_ARMOUR)) { (sets[a.set] = sets[a.set] || []).push(F.armorOf(+id)); }
check('every piece is armour in the right slot with durability', Object.entries(K.K3_ARMOUR).every(([id, a]) => { const o = F.armorOf(+id); return o && o.slot === a.slot && o.points === a.points && o.maxDur > 0 && F.maxDurability(+id) === o.maxDur; }));
check('no set has more armour than iron', Object.values(sets).every(l => l.reduce((n, o) => n + o.points, 0) <= ironSet), JSON.stringify(Object.fromEntries(Object.entries(sets).map(([k, l]) => [k, l.reduce((n, o) => n + o.points, 0)]))));
check('set sizes match the table', Object.entries(sets).every(([k, l]) => l.length === K.SET_SIZE[k]));
check('armour is one to a slot', K.K3_ARMOUR_IDS.every(id => UNSTACKABLE.has(id)));
check('armour points add up in fighting.js', F.armorPoints(worn(K.K3_I.KNIGHT_HELMET, K.K3_I.KNIGHT_CHESTPLATE)) === 7);
check('knight resists knockback, capped', F.knockResist(worn(K.K3_I.KNIGHT_HELMET, K.K3_I.KNIGHT_CHESTPLATE, K.K3_I.KNIGHT_LEGGINGS, K.K3_I.KNIGHT_BOOTS)) > 0.3 && F.knockResist(worn(K.K3_I.KNIGHT_HELMET)) < 0.1);

// ---- set bonuses ----
const none = L.bonuses([]);
check('nothing worn: no bonuses', !none.slowFall && none.spellCdMul === 1 && none.boatMul === 1 && none.meleeMul === 1 && none.swingMul === 1 && !none.invisible && !none.waterBreath && none.swimMul === 1 && !none.spaceSuit && !none.jetpack);
check('cape: slow fall', L.bonuses(worn(K.K3_I.SUPERHERO_CAPE)).slowFall && L.slowFallVel(-30) === -L.SLOW_FALL_SPEED && L.slowFallVel(-2) === -2);
check('wizard hat and robe: spell cooldown x0.85 (half the set, half the bonus)', Math.abs(L.bonuses(worn(K.K3_I.WIZARD_HAT, K.K3_I.WIZARD_ROBE)).spellCdMul - 0.85) < 1e-9 && L.bonuses(worn(K.K3_I.WIZARD_HAT)).spellCdMul > 0.9);
check('pirate hat: faster boats', L.bonuses(worn(K.K3_I.PIRATE_HAT)).boatMul > 1 && L.bonuses(worn(K.K3_I.PIRATE_HAT)).boatMul <= 1.3);
check('viking helmet: +5% melee', L.bonuses(worn(K.K3_I.VIKING_HELMET)).meleeMul === 1.05);
check('samurai: faster swing, full set 15%', Math.abs(L.bonuses(worn(...[0, 1, 2, 3].map(i => K.K3_I.SAMURAI_HELMET + i))).swingMul - 0.85) < 1e-9);
const invis = [K.K3_I.INVIS_HOOD, K.K3_I.INVIS_COAT, K.K3_I.INVIS_TROUSERS, K.K3_I.INVIS_SHOES];
check('invisibility needs the full set; mobs still see you within 6', L.bonuses(worn(...invis)).invisible && !L.bonuses(worn(...invis.slice(0, 3))).invisible && L.INVIS_RANGE === 6);
check('diving: water breathing needs helmet and suit; each piece swims faster', L.bonuses(worn(K.K3_I.DIVING_HELMET, K.K3_I.DIVING_SUIT)).waterBreath && !L.bonuses(worn(K.K3_I.DIVING_HELMET)).waterBreath
  && Math.abs(L.bonuses(worn(K.K3_I.DIVING_HELMET, K.K3_I.DIVING_SUIT, K.K3_I.DIVING_FLIPPERS)).swimMul - 1.3) < 1e-9);
const space = L.bonuses(worn(K.K3_I.SPACE_HELMET, K.K3_I.SPACE_SUIT));
check('space suit: only helps on the Moon and Mars', space.spaceSuit && L.spaceWalkMul(space, 'moon') > 1 && L.spaceWalkMul(space, 'mars') > 1 && L.spaceJumpMul(space, 'overworld') === 1 && L.spaceWalkMul(none, 'moon') === 1);

// ---- jetpack ----
let st = { fuel: L.JET.fuel }, t = 0;
while (st.fuel > 0 && t < 20) { st = { ...st, ...L.jetStep(st.fuel, 0.1, { jump: true, sneak: false, onGround: false }) }; t += 0.1; }
check('jetpack fuel lasts about 5 seconds of thrust', t >= 4.9 && t <= 5.2, `${t.toFixed(1)}s`);
check('no fuel, no thrust; the ground refills it', L.jetStep(0, 0.1, { jump: true, onGround: false }).vy === null && L.jetStep(0, 1, { onGround: true }).fuel > 1);
check('sneak hovers and costs less', L.jetStep(5, 1, { sneak: true, onGround: false }).vy === 0 && L.jetStep(5, 1, { sneak: true, onGround: false }).fuel > L.jetStep(5, 1, { jump: true, onGround: false }).fuel);

// ---- boomerang, fan, push ----
const turn = L.boomerangOutTime();
check('boomerang goes out, then comes home', L.boomerangDist(turn).dist === L.BOOMERANG.range && L.boomerangDist(0).dist === 0 && L.boomerangDist(turn + 0.3).dist < L.BOOMERANG.range
  && L.boomerangDist(turn + 10).dist === 0 && L.boomerangDist(0.2).out && !L.boomerangDist(turn + 0.1).out);
const f = L.fan({ x: 0, y: 0.2, z: 1 }, 3, 0.1);
check('snowball volley: 3 in a fan, middle straight', f.length === 3 && Math.abs(f[1].x) < 1e-9 && f[0].x < 0 && f[2].x > 0 && f.every(v => Math.abs(Math.hypot(v.x, v.z) - 1) < 1e-9));
const push = L.pushVec(5, 0, 0, 0, 4), pull = L.pullVec(5, 0, 0, 0, 5);
check('push goes away, whip pull goes toward you', push.kx === 4 && pull.kx === -5);

// ---- recipes ----
const gridOf = (rec, size = 3) => {
  const cells = Array(size * size).fill(0);
  rec.pattern.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells[y * size + x] = rec.key[ch]; }));
  return cells;
};
for (const rec of K3_RECIPES.filter(r => r.pattern)) {
  const out = findRecipe(gridOf(rec), 3, 'crafting');
  check(`recipe for ${itemName(rec.out[0])}`, out && out.out[0] === rec.out[0] && out.out[1] === rec.out[1]);
}
check('every K3 item has a recipe, and they are all in the main list (Recipe Book)', ids.every(id => K3_RECIPES.some(r => r.out[0] === id)) && K3_RECIPES.every(r => RECIPES.includes(r)));
check('ninja stars come 4 at a time', K3_RECIPES.find(r => r.out[0] === K.K3_I.NINJA_STAR).out[1] === 4);
check('ice sword is an iron sword and an ice wand', findRecipe([I.IRON_SWORD, I.ICE_WAND, 0, 0, 0, 0, 0, 0, 0], 3, 'crafting')?.out[0] === K.K3_I.ICE_SWORD);
check('jetpack armour reuses the Jetpack', findRecipe([I.JETPACK, I.IRON_CHESTPLATE, 0, 0, 0, 0, 0, 0, 0], 3, 'crafting')?.out[0] === K.K3_I.JETPACK_ARMOUR);

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
