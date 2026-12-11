// Damage and balance tests (Node only): weapon table, axe < sword < battle axe, armour formula, power caps, the Legend exception.
// Point THREE_MODULE at a local three.module.js (version 0.160.0).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('balance tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { I, TOOLS, toolOf, isValidId } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const BAL = await import('../balance.js');
const F = await import('../fighting.js');
const TL = await import('../tools.js');
const { POWERS } = await import('../powers.js');
const { NEW_POWERS } = await import('../characters.js');
const { NEW_POWERS2 } = await import('../chars2.js');
const U = await import('../upgrades.js');
const K = await import('../hunterkit.js');
const { TI } = await import('../toolitems.js');
const { CI } = await import('../creatureitems.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const dmg = id => BAL.weaponDamage(id, toolOf(id));

// ---- weapons ----
check('fist is 1', BAL.weaponDamage(0, null) === 1);
const swords = [I.WOOD_SWORD, BAL.BAL_I.GOLD_SWORD, I.STONE_SWORD, I.IRON_SWORD, I.DIAMOND_SWORD, I.NETHERITE_SWORD];
check('swords are 4 4 5 6 7 8', swords.map(dmg).join() === '4,4,5,6,7,8', swords.map(dmg).join());
const axes = [I.WOOD_AXE, BAL.BAL_I.GOLD_AXE, I.STONE_AXE, I.IRON_AXE, I.DIAMOND_AXE, I.NETHERITE_AXE];
check('axes are 3 3 4 5 6 7', axes.map(dmg).join() === '3,3,4,5,6,7', axes.map(dmg).join());
const B_ = BAL.BAL_I;
const battle = [B_.BATTLE_AXE_WOOD, B_.BATTLE_AXE_STONE, B_.BATTLE_AXE_IRON, B_.BATTLE_AXE_GOLD, B_.BATTLE_AXE_DIAMOND, B_.BATTLE_AXE_NETHERITE];
check('Battle Axes are 5 6 7 5 8 9', battle.map(dmg).join() === '5,6,7,5,8,9', battle.map(dmg).join());
check('axe < sword < battle axe in every material', swords.every((s, i) => dmg(axes[i]) < dmg(s) && dmg(s) <= dmg([battle[0], battle[3], battle[1], battle[2], battle[4], battle[5]][i])));
check('Trident 9 melee, 8 thrown', dmg(CI.TRIDENT) === 9 && BAL.TRIDENT_THROWN === 8);
check('Mace is 6 and a smash adds more', dmg(TI.MACE) === 6 && TL.maceBonus(6) > 0);
check('Battle Axes swing slower than swords', BAL.swingCooldown(B_.BATTLE_AXE_IRON, toolOf(B_.BATTLE_AXE_IRON)) > BAL.swingCooldown(I.IRON_SWORD, toolOf(I.IRON_SWORD)));
check('falling hits are critical x1.5, standing hits are not', BAL.critMul(false, -5) === 1.5 && BAL.critMul(true, 0) === 1 && BAL.critMul(false, 3) === 1);
check('bow goes from 1 to 9 with the draw', near(F.arrowDamage(0, null), 1) && near(F.arrowDamage(1, null), 9) && F.arrowDamage(0.5, null) > 1 && F.arrowDamage(0.5, null) < 9);
check('crossbow is 6 to 9', near(TL.crossDamage(null, 0), 6) && near(TL.crossDamage(null, 1), 9));
check('arrows between players are capped at 9', F.ARROW_PVP_CAP === 9);
check('new items are valid, unstackable tools', Object.values(B_).every(id => isValidId(id) && TOOLS[id]));
check('Battle Axes are enchantable weapons', battle.every(id => F.itemKinds(id).includes('weapon')));
const r = rows => { const x = findRecipe(rows.flat().map(c => c || 0), rows.length, 'crafting'); return x && x.out[0]; };
const { B } = await import('../blocks.js');
check('Battle Axe recipe: an axe with extra material', r([[B.PLANKS, B.PLANKS, B.PLANKS], [B.PLANKS, I.STICK, B.PLANKS], [0, I.STICK, 0]]) === B_.BATTLE_AXE_WOOD
  && r([[I.DIAMOND, I.DIAMOND, I.DIAMOND], [I.DIAMOND, I.STICK, I.DIAMOND], [0, I.STICK, 0]]) === B_.BATTLE_AXE_DIAMOND);
check('Gold Sword and Axe recipes', r([[I.GOLD_INGOT, 0, 0], [I.GOLD_INGOT, 0, 0], [I.STICK, 0, 0]]) === B_.GOLD_SWORD);
check('the hunter loadout axe is the Netherite Battle Axe', K.optionOf('weapon', 'battleaxe').name === 'Netherite Battle Axe'
  && K.kitFor({ weapon: 'battleaxe' }, I).items[0][0] === B_.BATTLE_AXE_NETHERITE && K.cleanChoice({ weapon: 'axe' }).weapon === 'battleaxe'
  && K.WEAPON_STATS[B_.BATTLE_AXE_NETHERITE].dmg === BAL.BATTLE_DMG.netherite);

// ---- armour ----
// Minecraft: dmg * (1 - min(20, max(def/5, def - dmg/(2 + tough/4))) / 25)
check('no armour: no change', BAL.armourFactor(7, 0, 0) === 1);
check('full iron (15 points), 7 damage: formula sample', near(7 * BAL.armourFactor(7, 15, 0), 7 * (1 - Math.max(3, 15 - 7 / 2) / 25)));
check('full diamond, 10 damage = 3', near(F.reduceDamage(10, { points: 20, toughness: 8 }), 3));
check('full netherite (toughness 12), 10 damage = 2.8', near(F.reduceDamage(10, { points: 20, toughness: 12 }), 10 * (1 - (20 - 10 / 5) / 25)));
check('a small hit hits the def/5 floor', near(BAL.armourFactor(1, 20, 12), 1 - 19.8 / 25));
check('toughness adds up from the worn pieces', F.armorToughness([I.DIAMOND_HELMET, I.NETHERITE_CHESTPLATE, null, I.IRON_BOOTS].map(id => id && { id })) === 5);
check('Protection takes 4% a level, 80% is the most', near(F.reduceDamage(10, { points: 0, protection: 4 }), 8.4)
  && near(F.reduceDamage(10, { points: 20, toughness: 12, protection: 16 }), 2) && near(F.reduceDamage(40, { points: 20, toughness: 12, protection: 16 }), 8));
check('Void Armour keeps its 85% cap', near(F.reduceDamage(10, { points: 22, toughness: 12, protection: 16 }), 1.5));
check('falls ignore armour', F.reduceDamage(6, { points: 20, toughness: 12, src: 'fall' }) === 6);

// ---- mobs ----

// ---- mobs (Minecraft Normal) ----
const { MOBS } = await import('../mobs.js');
check('zombie 3, spider 2, skeleton arrow 2 to 4', MOBS.zombie.dmg === 3 && MOBS.spider.dmg === 2 && MOBS.skeleton.bow.dmg >= 2 && MOBS.skeleton.bow.dmg <= 4);

// ---- powers ----
const all = { ...NEW_POWERS, ...NEW_POWERS2 };
const parts = Object.entries(all).flatMap(([k, p]) => p.fx.map(f => [k, p, f]));
check('every character power hits for 10 or less', parts.every(([, , f]) => (f.dmg || 0) <= 10 && (f.pdmg || 0) <= 10), parts.filter(([, , f]) => f.dmg > 10).map(x => x[0]).join());
check('damaging powers wait at least 3 seconds', Object.entries(all).every(([, p]) => !BAL.dealsDamage(p.fx) || p.cd >= 3), Object.entries(all).filter(([, p]) => BAL.dealsDamage(p.fx) && p.cd < 3).map(x => x[0]).join());
check('areas are 6 blocks or smaller', parts.every(([, , f]) => (f.r || 0) <= 6), parts.filter(([, , f]) => f.r > 6).map(x => x[0]).join());
check('freezes and slows last 4 seconds or less', parts.every(([, , f]) => !f.slow || f.slow[0] <= 4) && parts.every(([, , f]) => !f.fear || f.fear <= 4));
check('buffs are x1.5 or less', parts.every(([, , f]) => f.kind !== 'buff' || ((f.speed || 0) <= 1.5 && (f.str || 0) <= 1.5)));
check('shields take at least half the damage', parts.every(([, , f]) => !f.shield || f.shield >= 0.5));
const capped = BAL.capFx({ kind: 'area', r: 12, dmg: 40, slow: [9, 0] });
check('capFx caps a wild power', capped.r === 6 && capped.dmg === 10 && capped.slow[0] === 4 && BAL.capFx({ kind: 'buff', str: 3, speed: 2 }).str === 1.5 && BAL.capFx({ kind: 'proj', speed: 30, dmg: 5 }).speed === 30);
check('every power has its data', Object.keys(POWERS).length > 40);

// ---- the Legend is the one exception ----
const leg = U.effects({ lv: { evo: 4 } });
check('Legend: 50 hearts and about 20 melee damage', leg.legend && leg.maxHp === 100 && leg.meleeDamage >= 20 && U.LEGEND_HIT === 20);
check('nothing else gets near the Legend hit', Math.max(...battle.map(dmg)) * BAL.CRIT_MUL < U.LEGEND_HIT);

console.log(failed ? `${failed} FAILED` : 'balance tests passed');
process.exit(failed ? 1 : 0);
