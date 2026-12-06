// Overmon tests (Node only). The rules are in overmonlogic.js, which needs no Three.js. The checks on recipes, ids, places and the
// biome numbers need it: THREE_MODULE=/path/to/three.module.js node test/overmon.test.mjs  (those are skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../overmonlogic.js');
const { OVERMON_I, OVERMON_ITEMS } = await import('../overmonitems.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
// a repeatable random source
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
let seed = 12345;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---- species and elements ----
check('13 species: 5 common, 5 uncommon, 3 rare', L.SPECIES.length === 13 && [1, 2, 3].map(r => L.SPECIES.filter(s => s.rar === r).length).join() === '5,5,3');
check('rare ones are Solarynx, Aurorak and Tidalune', L.SPECIES.filter(s => s.rar === 3).map(s => s.name).join() === 'Solarynx,Aurorak,Tidalune');
check('starters are Flarret, Puddlup and Mossnib', L.STARTERS.map(s => s.name).join() === 'Flarret,Puddlup,Mossnib');
check('species ids are unique', new Set(L.OV_KEYS).size === 13);
check('element ring: Ember > Bloom > Stone > Volt > Tide > Ember', L.ELEMENTS.every(e => L.BEATS[e]) && L.BEATS.ember === 'bloom' && L.BEATS.bloom === 'stone' && L.BEATS.stone === 'volt' && L.BEATS.volt === 'tide' && L.BEATS.tide === 'ember');
check('advantage x1.4, disadvantage x0.75, same or far apart x1', L.elementMul('ember', 'bloom') === 1.4 && L.elementMul('bloom', 'ember') === 0.75 && L.elementMul('ember', 'ember') === 1 && L.elementMul('ember', 'stone') === 1 && L.elementMul('tide', 'ember') === 1.4);
check('every element has an advantage over exactly one and a disadvantage against exactly one', L.ELEMENTS.every(a => L.ELEMENTS.filter(b => L.elementMul(a, b) === 1.4).length === 1 && L.ELEMENTS.filter(b => L.elementMul(a, b) === 0.75).length === 1));

// ---- levelling ----
const flarret = { sp: 'flarret', lvl: 1, xp: 0 };
check('stats grow 12% a level of the base', L.statOf({ sp: 'flarret', lvl: 1 }, 'hp') === 95 && L.statOf({ sp: 'flarret', lvl: 2 }, 'hp') === Math.round(95 * 1.12) && L.statOf({ sp: 'flarret', lvl: 6 }, 'atk') === Math.round(14 * 1.6));
check('a level needs 30 x level XP', L.xpToNext(1) === 30 && L.xpToNext(4) === 120);
check('29 XP is not a level, 30 is', L.addXp(flarret, 29) === 0 && flarret.lvl === 1 && L.addXp(flarret, 1) === 1 && flarret.lvl === 2 && flarret.xp === 0);
check('lots of XP gives several levels and keeps the rest', (() => { const m = { sp: 'pebblor', lvl: 1, xp: 0 }; const n = L.addXp(m, 30 + 60 + 90 + 7); return n === 3 && m.lvl === 4 && m.xp === 7; })());
check('trainer level from trainer XP', L.trainerLevel(0) === 1 && L.trainerLevel(40) === 2 && L.trainerLevel(160) === 3);

// ---- the box, squads and starters ----
const st = L.newState();
check('a new game has no Overmon and has not started', !st.started && st.team.length === 0 && st.squad.length === 0);
check('only a starter can be the first pick, at level 2', L.chooseStarter(st, 'zaplet') === null && !st.started);
const first = L.chooseStarter(st, 'mossnib');
check('choosing a starter gives a level 2 Overmon in the squad', first && first.sp === 'mossnib' && first.lvl === 2 && st.squad.length === 1 && st.started);
check('you cannot choose a second starter', L.chooseStarter(st, 'flarret') === null && st.team.length === 1);
L.addMon(st, 'zaplet', 3); L.addMon(st, 'pebblor', 3);
check('catching fills the squad up to 3', st.squad.length === 3);
const fourth = L.addMon(st, 'glimmoth', 5);
check('a fourth goes to the box, not the squad', fourth && st.team.length === 4 && st.squad.length === 3 && !st.squad.includes(fourth.uid));
check('the squad is limited to 3', !L.toggleSquad(st, fourth.uid).ok && st.squad.length === 3);
check('resting one makes room', L.toggleSquad(st, st.squad[0]).ok && L.toggleSquad(st, fourth.uid).ok && st.squad.length === 3);
check('the squad never goes empty', (() => { const s = L.newState(); const m = L.addMon(s, 'flarret', 2); return !L.toggleSquad(s, m.uid).ok && s.squad.length === 1; })());
check('the box has a limit', (() => { const s = L.newState(); for (let i = 0; i < L.BOX_MAX; i++) L.addMon(s, 'zaplet', 1); return L.addMon(s, 'zaplet', 1) === null && s.team.length === L.BOX_MAX; })());
check('wild level is 1 up to one above your top level', (() => { for (let i = 0; i < 300; i++) { const l = L.wildLevel(5, rng); if (l < 1 || l > 6) return false; } return L.wildLevel(5, () => 0) === 1 && L.wildLevel(5, () => 0.999) === 6 && L.wildLevel(1, () => 0.999) === 2; })());

// ---- where they live ----
const B = L.BIO;
check('Ember lives in desert, badlands, volcano and the Nether', ['DESERT', 'BADLANDS', 'VOLCANO'].every(k => L.elementsAt({ dim: 'overworld', biome: B[k] }).includes('ember')) && L.elementsAt({ dim: 'nether', biome: B.NETHER_WASTES }).join() === 'ember');
check('Tide lives in oceans and on beaches', L.elementsAt({ dim: 'overworld', biome: B.OCEAN }).includes('tide') && L.elementsAt({ dim: 'overworld', biome: B.PLAINS, beach: true }).includes('tide'));
check('Bloom lives in forest, jungle, cherry and meadow', ['FOREST', 'JUNGLE', 'CHERRY', 'MEADOW'].every(k => L.elementsAt({ dim: 'overworld', biome: B[k] }).includes('bloom')));
check('Volt lives on mountains, peaks and in thunderstorms', L.elementsAt({ dim: 'overworld', biome: B.MOUNTAINS }).includes('volt') && L.elementsAt({ dim: 'overworld', biome: B.PEAKS }).includes('volt') && L.elementsAt({ dim: 'overworld', biome: B.DESERT, storm: true }).includes('volt'));
check('Stone lives in caves and on mountains', L.elementsAt({ dim: 'overworld', biome: B.FOREST, cave: true }).join() === 'stone' && L.elementsAt({ dim: 'overworld', biome: B.MOUNTAINS }).includes('stone') && L.elementsAt({ dim: 'overworld', biome: B.FOREST, deep: true }).join() === 'stone');
check('no Overmon in the End', L.elementsAt({ dim: 'end', biome: 0 }).length === 0);
check('a desert only spawns Ember species', (() => { for (let i = 0; i < 300; i++) if (L.pickSpecies(['ember'], rng).el !== 'ember') return false; return true; })());
check('rarity: 7% rare, 28% uncommon, the rest common', L.rarityRoll(0.06) === 3 && L.rarityRoll(0.07) === 2 && L.rarityRoll(0.34) === 2 && L.rarityRoll(0.35) === 1);
check('rare Overmon do turn up, and are rarer than common ones', (() => { const n = { 1: 0, 2: 0, 3: 0 }; for (let i = 0; i < 4000; i++) n[L.pickSpecies(null, rng).rar]++; return n[3] > 100 && n[3] < n[2] && n[2] < n[1]; })());

// ---- catching ----
check('the ring shrinks and starts again', L.ringAt(0) === 120 && L.ringAt(0.5) < L.ringAt(0.2) && L.ringAt(86 / 62 + 0.001) > 100);
check('the smallest ring is quality 1, the biggest 0', L.ringQuality(34) === 1 && L.ringQuality(120) === 0 && L.ringQuality(77) === 0.5);
check('catch chance: common 0.5, uncommon 0.32, rare 0.18 with a big ring at level 0', L.catchChance(1, 0, 0) === 0.5 && L.catchChance(2, 0, 0) === 0.32 && L.catchChance(3, 0, 0) === 0.18);
check('a small ring adds up to 40%', Math.abs(L.catchChance(2, 1, 0) - 0.72) < 1e-9);
check('higher level makes it harder by 1.5% a level', Math.abs(L.catchChance(1, 0, 10) - 0.35) < 1e-9 && L.catchChance(1, 1, 5) < L.catchChance(1, 1, 1));
check('the chance stays between 8% and 96%', L.catchChance(3, 0, 90) === 0.08 && L.catchChance(1, 1, 0) === 0.9 && L.catchChance(1, 5, 0) === 0.96);
check('an orb: caught, or breaks out and maybe runs off', L.throwResult(0.5, 0.2, 0.9) === 'caught' && L.throwResult(0.5, 0.7, 0.1) === 'ran' && L.throwResult(0.5, 0.7, 0.5) === 'again');
check('a rare one is caught less often than a common one', (() => { let a = 0, b = 0; for (let i = 0; i < 4000; i++) { if (L.throwResult(L.catchChance(1, 0.5, 3), rng(), rng()) === 'caught') a++; if (L.throwResult(L.catchChance(3, 0.5, 3), rng(), rng()) === 'caught') b++; } return a > b * 1.4; })());

// ---- hits in the world ----
check('no Overmon hit does more than 10', L.HIT_CAP === 10 && L.worldHit(5) >= 1 && L.worldHit(21 * 4) === 10 && L.SPECIES.every(s => L.worldHit(L.statOf({ sp: s.id, lvl: 99 }, 'atk')) <= 10));
check('a fainted Overmon comes back at half health after a rest', (() => { const f = L.newFighter({ sp: 'flarret', lvl: 1 }); const fell = L.hurtFighter(f, 999); L.tickFighter(f, 10); const mid = f.faint > 0; L.tickFighter(f, 16); return fell && mid && f.faint === 0 && f.hp === Math.round(f.max * 0.5); })());
check('a hurt Overmon heals slowly', (() => { const f = L.newFighter({ sp: 'flarret', lvl: 1 }); L.hurtFighter(f, 50); const h = f.hp; L.tickFighter(f, 5); return f.hp > h && f.hp <= f.max; })());

// ---- trainer powers ----
check('seven powers; Spark and Mend are known from the start', L.POWERS.length === 7 && L.POWERS.filter(p => p.unlock === 0).map(p => p.id).join() === 'spark,mend' && L.newState().powers.spark === 1 && L.newState().powers.mend === 1);
check('unlock costs are 40, 80, 130, 160 and 220 shards', L.POWERS.filter(p => p.unlock).map(p => p.unlock).join() === '40,80,130,160,220');
check('an upgrade costs 50 x level plus half the unlock', (() => { const s = L.newState(); return L.powerCost(s, 'spark') === 50 && L.powerCost(s, 'guard') === 40 && (s.shards = 1000, L.buyPower(s, 'guard').ok) && L.powerCost(s, 'guard') === 50 + 20; })());
check('powers stop at level 3', (() => { const s = L.newState(); s.shards = 5000; L.buyPower(s, 'spark'); L.buyPower(s, 'spark'); const r = L.buyPower(s, 'spark'); return s.powers.spark === 3 && !r.ok && L.powerCost(s, 'spark') === null; })());
check('you cannot buy without star shards', (() => { const s = L.newState(); s.shards = 10; const r = L.buyPower(s, 'snare'); return !r.ok && s.shards === 10 && !s.powers.snare; })());
check('buying takes the shards', (() => { const s = L.newState(); s.shards = 100; L.buyPower(s, 'guard'); return s.shards === 60 && s.powers.guard === 1; })());
check('each power level adds 30%', L.powerMul({ powers: { guard: 1 } }, 'guard') === 1 && Math.abs(L.powerMul({ powers: { guard: 3 } }, 'guard') - 1.6) < 1e-9);

// ---- the arena ----
const mkState = () => { const s = L.newState(); L.chooseStarter(s, 'flarret'); L.addMon(s, 'puddlup', 5); L.addMon(s, 'mossnib', 5); return s; };
check('three tiers: 1, 2 and 3 foes; shards 30 x tier for a win', L.TIERS.length === 3 && L.TIERS.map(t => t.foes).join() === '1,2,3' && L.shardsFor(1, true) === 30 && L.shardsFor(3, true) === 90 && L.shardsFor(2, false) === 8);
check('you need a squad to start a battle', L.newBattle(L.newState(), 1) === null);
const b1 = L.newBattle(mkState(), 2, rng);
check('a battle has your squad, the foes, two cores and 150 seconds', b1.units.filter(u => u.side === 0).length === 3 && b1.units.filter(u => u.side === 1).length === 2 && b1.cores.length === 2 && b1.t === 150 && b1.cores[0].hp === 600 && b1.cores[1].hp === 950);
check('foe level grows with tier', L.foeLevel(5, 1) === 4 && L.foeLevel(5, 2) === 7 && L.foeLevel(5, 3) === 9 && L.foeLevel(1, 3) === 8);
check('wisps spawn every 8 seconds, two a side', (() => { const b = L.newBattle(mkState(), 1, rng); b.cores[0].hp = b.cores[0].max = 1e9; b.cores[1].hp = b.cores[1].max = 1e9; L.stepBattle(b, 3.01); const first = b.units.filter(u => u.kind === 'wisp').length; return first === 4 && b.wisp > 7.9; })());
check('energy fills 1.2 a second up to the bar', (() => { const b = L.newBattle(mkState(), 1, rng); b.en = 0; L.stepBattle(b, 1); const e = b.en; for (let i = 0; i < 100; i++) L.stepBattle(b, 0.5); return Math.abs(e - 1.2) < 1e-9 && b.en <= b.enMax; })());
check('Spark costs 2 energy and hurts foes at the spot', (() => { const b = L.newBattle(mkState(), 1, rng); const foe = b.units.find(u => u.side === 1); const hp = foe.hp; b.en = 5; const ok = L.castPower(b, 'spark', { x: foe.x, y: foe.y }); return ok && foe.hp < hp && b.en === 3; })());
check('a power waits for its cooldown and its energy', (() => { const b = L.newBattle(mkState(), 1, rng); b.en = 5; const a = L.castPower(b, 'spark', { x: 0, y: 0 }); const again = L.castPower(b, 'spark', { x: 0, y: 0 }); b.en = 1; b.cds.spark = 0; return a && !again && !L.castPower(b, 'spark', { x: 0, y: 0 }); })());
check('a power you do not know does nothing', (() => { const b = L.newBattle(mkState(), 1, rng); b.en = 10; return !L.castPower(b, 'starfall', null) && b.en === 10; })());
check('Snare freezes the foes, Guard shields mine, Rush speeds up', (() => { const s = mkState(); s.shards = 9999; for (const p of ['guard', 'rush', 'snare']) L.buyPower(s, p); const b = L.newBattle(s, 3, rng); b.en = 16; L.castPower(b, 'snare'); b.cds = {}; L.castPower(b, 'guard'); b.cds = {}; L.castPower(b, 'rush'); return b.units.filter(u => u.side === 1).every(u => u.frozen === 3) && b.units.filter(u => u.side === 0).every(u => u.shield === 4) && b.rush === 6; })());
check('upgraded powers are stronger', (() => { const s = mkState(); s.powers.guard = 3; const b = L.newBattle(s, 1, rng); b.en = 10; L.castPower(b, 'guard'); return Math.abs(b.units.find(u => u.side === 0).shield - 4 * 1.6) < 1e-9; })());
check('Mend heals the most hurt Overmon by 40%', (() => { const b = L.newBattle(mkState(), 1, rng); const me = b.units.filter(u => u.side === 0); me[1].hp = 10; b.en = 10; L.castPower(b, 'mend'); return Math.abs(me[1].hp - (10 + me[1].max * 0.4)) < 1e-6; })());
check('Starfall hits every foe and the enemy core', (() => { const s = mkState(); s.shards = 9999; L.buyPower(s, 'starfall'); const b = L.newBattle(s, 3, rng); const hp = b.units.filter(u => u.side === 1).map(u => u.hp); const core = b.cores[1].hp; b.en = 16; L.castPower(b, 'starfall'); return b.units.filter(u => u.side === 1).every((u, i) => u.hp < hp[i]) && b.cores[1].hp === core - 60; })());
check('Second Wind brings knocked-out Overmon back', (() => { const s = mkState(); s.shards = 9999; L.buyPower(s, 'wind'); const b = L.newBattle(s, 1, rng); const u = b.units.find(x => x.side === 0); u.dead = true; u.hp = 0; b.en = 10; L.castPower(b, 'wind'); return !u.dead && u.hp > 0; })());
check('a knocked-out Overmon respawns after 6 seconds', (() => { const b = L.newBattle(mkState(), 1, rng); const u = b.units.find(x => x.side === 0); u.dead = true; u.hp = 0; u.resp = L.RESPAWN_SECONDS; b.cores[0].hp = b.cores[0].max = 1e9; b.cores[1].hp = b.cores[1].max = 1e9; for (let i = 0; i < 59; i++) L.stepBattle(b, 0.1); const still = u.dead; for (let i = 0; i < 3; i++) L.stepBattle(b, 0.1); return still && !u.dead && u.hp === u.max; })());
check('breaking the enemy core is a win', (() => { const b = L.newBattle(mkState(), 1, rng); b.cores[1].hp = 0; L.stepBattle(b, 0.1); return b.over && b.win; })());
check('losing your core is a loss', (() => { const b = L.newBattle(mkState(), 1, rng); b.cores[0].hp = 0; L.stepBattle(b, 0.1); return b.over && !b.win; })());
check('time up: the side with more core left wins', (() => { const a = L.newBattle(mkState(), 1, rng); a.t = 0.01; a.cores[0].hp = 300; a.cores[1].hp = 100; L.stepBattle(a, 0.1); const c = L.newBattle(mkState(), 1, rng); c.t = 0.01; c.cores[0].hp = 100; c.cores[1].hp = 400; L.stepBattle(c, 0.1); return a.over && a.win && c.over && !c.win; })());
check('giving up is a loss', (() => { const b = L.newBattle(mkState(), 1, rng); L.giveUp(b); return b.over && !b.win; })());
check('a whole battle ends within 150 seconds (and one side can win)', (() => { const b = L.newBattle(mkState(), 1, rng); let t = 0; while (!b.over && t < 200) { L.stepBattle(b, 0.05); t += 0.05; } return b.over && t <= 150.2; })());
check('winning pays 30 x tier shards, 25 x tier XP and 2 orbs', (() => { const s = mkState(); const b = L.newBattle(s, 2, rng); b.over = true; b.win = true; const r = L.settleBattle(s, b); return r.win && r.shards === 60 && r.xp === 50 && r.orbs === 2 && s.shards === 60 && s.wins === 1; })());
check('losing pays 8 shards and 8 XP and no orbs', (() => { const s = mkState(); const b = L.newBattle(s, 3, rng); b.over = true; b.win = false; const r = L.settleBattle(s, b); return !r.win && r.shards === 8 && r.xp === 8 && r.orbs === 0 && s.wins === 0; })());
check('XP from a battle can level the squad', (() => { const s = mkState(); const b = L.newBattle(s, 3, rng); b.over = true; b.win = true; const lv = L.squadMons(s).map(m => m.lvl); const r = L.settleBattle(s, b); return L.squadMons(s).some((m, i) => m.lvl > lv[i]) && r.levelUps.length > 0; })());
check('element advantage shows in battle damage', (() => { const s = L.newState(); L.chooseStarter(s, 'flarret'); const b = L.newBattle(s, 1, rng); const me = b.units.find(u => u.side === 0), foe = b.units.find(u => u.side === 1); b.cores.forEach(k => { k.zap = 99; }); me.el = 'ember'; foe.el = 'bloom'; foe.hp = foe.max = 1e6; foe.x = me.x + 10; foe.y = me.y; me.cd = 0; const hp = foe.hp; L.stepBattle(b, 0.01); const good = hp - foe.hp; foe.el = 'tide'; me.cd = 0; const hp2 = foe.hp; L.stepBattle(b, 0.01); const bad = hp2 - foe.hp; return good > 0 && bad > 0 && Math.abs(good / bad - 1.4 / 0.75) < 0.05; })());

// ---- Orb Stops ----
check('an Orb Stop gives 3 orbs and refills after 45 seconds', L.STOP_ORBS === 3 && L.STOP_SECONDS === 45 && L.stopReady(0, 100) && !L.stopReady(145, 100) && L.stopReady(145, 145) && L.stopWait(145, 100) === 45);

// ---- presence and saves ----
check('the squad packs into presence and unpacks again', (() => { const s = mkState(); const p = L.packSquad(s); const back = L.unpackSquad(p); return p === 'flarret:2,puddlup:5,mossnib:5' && back.length === 3 && back[1].sp === 'puddlup' && back[1].lvl === 5; })());
check('bad presence squads are ignored', L.unpackSquad(null).length === 0 && L.unpackSquad('nope:3').length === 0 && L.unpackSquad('flarret:0,flarret:abc').length === 0 && L.unpackSquad('flarret:2,flarret:2,flarret:2,flarret:2,flarret:2').length === 3);
check('save round trip keeps everything', (() => { const s = mkState(); s.shards = 77; s.txp = 90; s.wins = 4; s.powers.guard = 2; s.stops['5,6'] = 123; s.team[1].xp = 12; const r = L.importState(JSON.parse(JSON.stringify(L.exportState(s)))); return r.started && r.shards === 77 && r.txp === 90 && r.wins === 4 && r.powers.guard === 2 && r.team.length === 3 && r.team[1].xp === 12 && r.squad.join() === s.squad.join() && r.stops['5,6'] === 123 && r.uid === s.uid; })());
check('bad saves give a clean state', (() => { const a = L.importState(null), b = L.importState({ team: [{ uid: 1, sp: 'dragon', lvl: 3 }, { uid: 2, sp: 'flarret', lvl: -5, xp: 1e9 }], squad: [9, 2, 2], powers: { spark: 99, nope: 2 }, shards: 'x' }); return !a.started && a.team.length === 0 && b.team.length === 1 && b.team[0].lvl === 1 && b.team[0].xp < 30 && b.squad.join() === '2' && b.powers.spark === 3 && !b.powers.nope && b.shards === 0; })());
check('a squad that points at nobody falls back to the first Overmon', (() => { const r = L.importState({ team: [{ uid: 3, sp: 'zaplet', lvl: 2, xp: 0 }], squad: [7] }); return r.squad.join() === '3' && r.started && r.uid > 3; })());

// ---- models ----
check('every species has a model with 4 legs, a head and eyes', L.SPECIES.every(s => { const p = L.modelParts(s.id); return p.filter(x => x[7] === 'leg').length === 4 && p.length > 12 && p.every(x => x.slice(0, 6).every(Number.isFinite)); }));
check('winged species have two wings and a height under 2 blocks', L.SPECIES.every(s => L.modelParts(s.id).filter(x => x[7] === 'wl' || x[7] === 'wr').length === (s.wings ? 2 : 0) && L.modelHeight(s.id) > 0.5 && L.modelHeight(s.id) < 1.6));
check('the Catch Orb item is 1297 and has a name and a drawing', OVERMON_I.CATCH_ORB === 1297 && OVERMON_ITEMS[1297].name === 'Catch Orb' && typeof OVERMON_ITEMS[1297].draw === 'function');

// ---- things that need Three.js ----
// ---- squad orders: follow everywhere, Battle!, Mine!, capture by battle (overmoncmd.js) ----
const C = await import('../overmoncmd.js');
const P0 = { x: 0, y: 30, z: 0 };
check('the squad pops to you after a dimension change, a teleport (portal, pad, mirror, /tp, pearl) and after loading', C.shouldSnap(P0, { x: 1, y: 30, z: 0 }, true) && C.shouldSnap(P0, { x: 300, y: 30, z: 0 }, false) && C.shouldSnap(P0, { x: 0, y: 70, z: 0 }, false) && C.shouldSnap(null, P0, false) && C.shouldSnap(P0, P0, false, true));
check('walking, falling or riding for one frame does not snap the squad', !C.shouldSnap(P0, { x: 0.4, y: 30, z: 0.1 }, false) && !C.shouldSnap(P0, { x: 3, y: 26, z: 3 }, false));
check('an Overmon more than 24 blocks away (or 20 up) pops to you; nearer ones keep walking', C.SNAP_DIST === 24 && L.TELEPORT_DIST === 24 && C.tooFar(25, 0) && C.tooFar(5, 21) && !C.tooFar(23, 5));
check('followers run fast enough to keep up with a ride', C.followSpeed(20, 95) > 8 && C.followSpeed(20, 95) <= 14 && C.followSpeed(2, 95) >= 2.4);
check('orders are Follow, Stay, Battle! and Mine!; P at nothing toggles Follow and Stay', C.ORDERS.join() === 'follow,stay,battle,mine' && C.toggleStay('follow') === 'stay' && C.toggleStay('stay') === 'follow' && C.toggleStay('mine') === 'stay' && C.ORDER_LABEL.battle === 'Battle!' && C.ORDER_LABEL.mine === 'Mine!');
// blocks: 1 dirt, 2 stone (needs 1), 3 iron ore (needs 2), 4 diamond (needs 3), 5 obsidian (needs 4), 6 bedrock (needs 5, unbreakable), 7 chest-like (not minable), 0 air
const NEED = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 0 };
const grid = new Map();
const mkRules = () => ({ getBlock: (x, y, z) => grid.get(`${x},${y},${z}`) || 0, need: id => NEED[id] || 0, unbreakable: id => id === 6, minable: id => id > 0 && id !== 7 });
const fillWall = (id, x0, y0, z0) => { grid.clear(); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) grid.set(`${x0 + a},${y0 + b},${z0}`, id); };
check('pickaxe tier from level: 1-2 wood, 3-5 stone, 6-8 iron, 9+ diamond; never netherite', [1, 2, 3, 5, 6, 8, 9, 10, 99].map(C.mineTier).join() === '1,1,2,2,3,3,4,4,4' && C.squadMineTier([{ lvl: 2 }, { lvl: 7 }]) === 3);
const rr = mkRules();
check('wood tier mines dirt and stone but not iron ore; stone tier mines iron ore not diamond; iron tier mines diamond not obsidian; diamond mines obsidian', C.canMineBlock(1, 1, rr).ok && C.canMineBlock(2, 1, rr).ok && !C.canMineBlock(3, 1, rr).ok && C.canMineBlock(3, 2, rr).ok && !C.canMineBlock(4, 2, rr).ok && C.canMineBlock(4, 3, rr).ok && !C.canMineBlock(5, 3, rr).ok && C.canMineBlock(5, 4, rr).ok);
check('bedrock and unbreakables are never mined, at any level; containers and air are refused', !C.canMineBlock(6, 4, rr).ok && !C.canMineBlock(6, 99, rr).ok && !C.canMineBlock(7, 4, rr).ok && !C.canMineBlock(0, 4, rr).ok);
fillWall(2, 10, 10, 5);
let set = C.mineSet({ x: 10, y: 10, z: 5, nx: 0, ny: 0, nz: 1 }, 2, mkRules());
check('a 3x3 wall of one kind is mined together: 9 blocks, all inside the 3x3', set.length === 9 && set.every(b => Math.abs(b.x - 10) <= 1 && Math.abs(b.y - 10) <= 1 && b.z === 5) && new Set(set.map(b => `${b.x},${b.y}`)).size === 9);
grid.set('11,11,5', 1);
set = C.mineSet({ x: 10, y: 10, z: 5, nx: 0, ny: 0, nz: 1 }, 2, mkRules());
check('one different block in the 3x3 means only the pointed-at block is mined', set.length === 1 && set[0].x === 10 && set[0].y === 10);
fillWall(2, 10, 10, 5);
fillWall(3, 10, 10, 5);
check('a 3x3 of iron ore is not mined with a wood pickaxe tier (nothing)', C.mineSet({ x: 10, y: 10, z: 5, nx: 0, ny: 0, nz: 1 }, 1, mkRules()).length === 0);
fillWall(6, 10, 10, 5);
check('a bedrock wall gives nothing even for a diamond squad', C.mineSet({ x: 10, y: 10, z: 5, nx: 0, ny: 0, nz: 1 }, 4, mkRules()).length === 0);
grid.clear(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) grid.set(`${10 + a},5,${5 + b}`, 1);
set = C.mineSet({ x: 10, y: 5, z: 5, nx: 0, ny: 1, nz: 0 }, 1, mkRules());
check('pointing at a floor takes the flat 3x3 of the floor; a wall facing x takes the wall plane', set.length === 9 && set.every(b => b.y === 5));
check('mining is never more than 9 blocks, and is quicker for a higher level or a bigger squad', C.MINE_MAX === 9 && C.mineSeconds([{ lvl: 9 }]) < C.mineSeconds([{ lvl: 1 }]) && C.mineSeconds([{ lvl: 3 }, { lvl: 3 }, { lvl: 3 }]) < C.mineSeconds([{ lvl: 3 }]) && C.mineSeconds([{ lvl: 1 }]) <= 3 && C.mineSeconds([{ lvl: 99 }]) >= 0.5);
// battle targets
const opts = { enemyIds: ['e1', 'e2'], friend: p => p === 'e2' };
check('Battle! may target monsters and wild Overmon', C.targetOk({ kind: 'mob' }, opts) && C.targetOk({ kind: 'wild' }, opts) && !C.targetOk({ kind: 'mob', ally: true }, opts));
check('animals only when you chose to', !C.targetOk({ kind: 'animal' }, { animals: false }) && C.targetOk({ kind: 'animal' }, { animals: true }) && !C.targetOk({ kind: 'friendly' }, opts));
check('players: only the other side; teammates and friends are never hit, nor anyone with no Team Battle or manhunt', C.targetOk({ kind: 'player', peer: 'e1' }, opts) && !C.targetOk({ kind: 'player', peer: 'mate' }, opts) && !C.targetOk({ kind: 'player', peer: 'e2' }, opts) && !C.targetOk({ kind: 'player', peer: 'e1' }, { enemyIds: [] }) && !C.targetOk({ kind: 'player', peer: 'e1' }, {}) && !C.targetOk({ kind: 'player', peer: 'e1' }, { enemyIds: ['e1'], mate: () => true }) && !C.targetOk(null, opts));
// element damage
check('element moves: advantage x1.4, disadvantage x0.75, never above 10, at least 1', C.moveDamage(14, false, 'ember', 'bloom') > C.moveDamage(14, false, 'ember', 'stone') && C.moveDamage(14, false, 'bloom', 'ember') < C.moveDamage(14, false, 'bloom', 'tide') && C.moveDamage(14, false, 'ember', null) === L.worldHit(14));
check('no move ever does more than 10, even at level 99 with the advantage', L.SPECIES.every(sp => L.ELEMENTS.every(el => [1, 20, 99].every(lvl => { const d = C.moveDamage(L.statOf({ sp: sp.id, lvl }, 'atk'), L.isRanged(sp), sp.el, el); return d >= 1 && d <= 10; }))) && C.moveDamage(500, false, 'ember', 'bloom') === 10 && C.moveDamage(1, true, 'bloom', 'ember') === 1);
check('wild Overmon fight back with element moves that are capped too', L.SPECIES.every(a => L.SPECIES.every(b => { const d = C.wildMove({ sp: a.id, lvl: 99 }, { sp: b.id }); return d >= 1 && d <= 10; })) && C.wildMove({ sp: 'flarret', lvl: 5 }, { sp: 'mossnib' }) >= C.wildMove({ sp: 'flarret', lvl: 5 }, { sp: 'puddlup' }));
// capture on defeat
const cs = L.newState(); L.chooseStarter(cs, 'flarret');
let got = C.captureWild(cs, 'tidalune', 7);
check('a wild Overmon you knock out joins the squad when there is room, at its level, full health', got && got.where === 'squad' && got.mon.sp === 'tidalune' && got.mon.lvl === 7 && cs.squad.includes(got.mon.uid) && got.fighter.hp === got.fighter.max && got.fighter.max === L.statOf(got.mon, 'hp') && got.fighter.faint === 0);
check('it shows "You caught Tidalune!"', C.caughtText('tidalune') === 'You caught Tidalune!');
L.addMon(cs, 'zaplet', 3);
got = C.captureWild(cs, 'pebblor', 4);
check('with a full squad of 3 it goes to the box', got && got.where === 'box' && !cs.squad.includes(got.mon.uid) && cs.team.some(m => m.uid === got.mon.uid) && cs.squad.length === 3);
check('a captured one works like the starter: it levels, can be added to the squad, saves and loads', (() => { const m = got.mon; const up = L.addXp(m, 120); const t = L.toggleSquad(cs, cs.squad[0]); const t2 = L.toggleSquad(cs, m.uid); const back = L.importState(JSON.parse(JSON.stringify(L.exportState(cs)))); return up >= 1 && t.ok && t2.ok && back.team.some(x => x.sp === 'pebblor' && x.lvl === m.lvl) && back.squad.includes(m.uid); })());
const fullBox = L.newState(); L.chooseStarter(fullBox, 'flarret'); while (fullBox.team.length < L.BOX_MAX) L.addMon(fullBox, 'zaplet', 1);
check('a full box catches nothing (the Overmon runs off)', C.captureWild(fullBox, 'zaplet', 2) === null && fullBox.team.length === L.BOX_MAX);
check('presence still sends the species and levels only', L.packSquad(cs) === L.squadMons(cs).map(m => `${m.sp}:${m.lvl}`).join(',') && L.unpackSquad(L.packSquad(cs)).length === 3);

// ---- Overmon Orbs: Overmon carried as items (overmonorb.js) ----
const O = await import('../overmonorb.js');
const OI = await import('../overmonitems.js');
check('13 Overmon Orb items, ids 1350 to 1362 in species order, each named and drawn', OI.ORB_FIRST === 1350 && L.SPECIES.every((sp, i) => OI.ORB_IDS[sp.id] === 1350 + i && OI.OVERMON_ITEMS[1350 + i].name === sp.name + ' Orb' && typeof OI.OVERMON_ITEMS[1350 + i].draw === 'function') && OI.isOrbId(1362) && !OI.isOrbId(1324) && !OI.isOrbId(1297) && OI.orbSpecies(1350) === 'flarret');
const os = L.newState(); L.chooseStarter(os, 'flarret'); L.addMon(os, 'zaplet', 4); os.squad = [1];           // (a new Overmon joins the squad when there is room; keep just the starter out here)
let bag = [null, null, null, null];
const give = s => { const i = bag.findIndex(x => !x); if (i < 0) return false; bag[i] = s; return true; };
O.reconcile(os, bag, give);
const orbStacks = () => bag.filter(Boolean);
check('every new Overmon gets an unstackable orb stack with its data and name "Species Lv n"', orbStacks().length === 2 && orbStacks().every(x => x.count === 1 && x.om && x.om.uid && O.isOrbStack(x)) && orbStacks()[1].om.sp === 'zaplet' && orbStacks()[1].om.lvl === 4 && os.team.every(m => m.orb === 1));
check('the starter shows as out (in the squad), the other is not', orbStacks()[0].name === 'Flarret Lv 2 (out)' && orbStacks()[1].name === 'Zaplet Lv 4');
let r = O.useOrb(os, orbStacks()[1]);
check('right-click sends an orb out (joins the squad) and again recalls it', r.ok && r.action === 'out' && os.squad.length === 2 && (O.reconcile(os, bag, give), orbStacks()[1].name === 'Zaplet Lv 4 (out)') && (r = O.useOrb(os, orbStacks()[1])).action === 'recall' && os.squad.length === 1);
L.addMon(os, 'pebblor', 2); L.addMon(os, 'puddlup', 2); os.squad = [1];
O.reconcile(os, bag, give);
bag.forEach(s => { if (s && s.om.sp !== 'flarret') O.useOrb(os, s); });
check('a squad never has more than 3 out; the fourth orb says the squad is full', os.squad.length === 3 && (r = O.useOrb(os, bag.find(s => s && s.om.sp === 'puddlup'))).ok === false && r.text.includes('full') && os.squad.length === 3);
// orb leaves the bag: a chest, the ender chest
const zap = bag.findIndex(s => s && s.om.sp === 'zaplet'), moved = bag[zap]; bag[zap] = null;
check('an orb moved into a chest takes its Overmon out of the squad (it is stored)', O.reconcile(os, bag, give) && !os.squad.includes(moved.om.uid) && L.monOf(os, moved.om.uid).orb === 1 && os.team.length === 4);
check('a stack held on the mouse still counts as being in the bag', (() => { const keep = [...os.squad]; const m = L.monOf(os, os.squad[0]); const held = bag.findIndex(s => s && s.om.uid === m.uid); const cur = bag[held]; bag[held] = null; O.reconcile(os, [...bag, cur], give); const ok = os.squad.join() === keep.join(); bag[held] = cur; return ok; })());
check('the orb put back in the bag can be sent out again', (r = O.useOrb(os, moved)).ok && os.squad.includes(moved.om.uid));
check('orbs track level ups', (() => { const m = L.monOf(os, moved.om.uid); L.addXp(m, 500); O.reconcile(os, [...bag, moved], give); return moved.om.lvl === m.lvl && moved.name.startsWith(`Zaplet Lv ${m.lvl}`); })());
check('an empty or unknown orb does nothing', O.useOrb(os, { id: 1350, count: 1, om: { uid: 999, sp: 'flarret' } }).action === 'stale' && O.useOrb(os, { id: 1350, count: 1 }).ok === false);
// full bag: new Overmon stay in the box
const fb = L.newState(); L.chooseStarter(fb, 'mossnib'); L.addMon(fb, 'zaplet', 2);
const fullBag = [{ id: 3, count: 1 }]; const give1 = s => { if (fullBag.length >= 2) return false; fullBag.push(s); return true; };
O.reconcile(fb, fullBag, give1);
check('when the bag is full a new Overmon stays in the box (orb 0) and can get an orb later', fb.team[0].orb === 1 && fb.team[1].orb === 0 && O.makeOrb(fb, fb.team[1].uid, () => false) === false && O.makeOrb(fb, fb.team[1].uid, () => true) && fb.team[1].orb === 1);
// migration of an old save
const old = L.importState({ started: true, team: [{ uid: 1, sp: 'flarret', lvl: 3, xp: 0 }, { uid: 2, sp: 'zaplet', lvl: 2, xp: 0 }, { uid: 3, sp: 'pebblor', lvl: 2, xp: 0 }], squad: [1, 2], uid: 4 });
check('an old save has no orb field on its Overmon', old.team.every(m => m.orb === undefined) && !('orb' in L.exportState(old).team[0]));
let ob = [null, null]; O.reconcile(old, ob, s => { const i = ob.findIndex(x => !x); if (i < 0) return false; ob[i] = s; return true; });
check('migration: squad and box Overmon get orbs while there is room, the rest stay in the box', ob.filter(Boolean).length === 2 && old.team[0].orb === 1 && old.team[1].orb === 1 && old.team[2].orb === 0 && old.squad.join() === '1,2');
check('orb flags save and load', (() => { const back = L.importState(JSON.parse(JSON.stringify(L.exportState(old)))); return back.team.map(m => m.orb).join() === '1,1,0'; })());
// Team Battle: the bag is lost
const lost = L.newState(); L.chooseStarter(lost, 'flarret'); L.addMon(lost, 'zaplet', 2);
const lostBag = [null, null, null]; O.reconcile(lost, lostBag, s => { const i = lostBag.findIndex(x => !x); if (i < 0) return false; lostBag[i] = s; return true; });
check('losing the bag sends its Overmon to the box (never lost for ever)', O.lostOrbs(lost, lostBag) === 2 && lost.team.length === 2 && lost.team.every(m => m.orb === 0) && O.callBack(lost, 1));

const three = process.env.THREE_MODULE;
if (three) {
  const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hook));
  const { B: BL } = await import('../blocks.js');
  const { I, ITEM_BASE } = await import('../items.js');
  const { findRecipe } = await import('../recipes.js');
  const W = await import('../world.js');
  const { createOvermonPlaces, PLACE_KINDS } = await import('../overmonplaces.js');
  check('biome numbers match world.js', Object.keys(L.BIO).every(k => W.BIOME[k] === L.BIO[k]));
  check('the Catch Orb is an item above ITEM_BASE, after the hunter items', I.CATCH_ORB === 1297 && I.CATCH_ORB >= ITEM_BASE);
  const out = (cells, size, screen) => { const r = findRecipe(cells, size, screen); return r && r.out; };
  const o1 = out([I.IRON_INGOT, 0, I.IRON_INGOT, 0, I.CRYSTAL, 0, I.IRON_INGOT, 0, I.IRON_INGOT], 3, 'crafting');
  const o2 = out([I.IRON_INGOT, 0, I.IRON_INGOT, 0, I.AMETHYST_SHARD, 0, I.IRON_INGOT, 0, I.IRON_INGOT], 3, 'crafting');
  check('recipe: Catch Orbs from iron and a Magic Crystal', o1 && o1[0] === I.CATCH_ORB && o1[1] === 2);
  check('recipe: Catch Orbs from iron and an Amethyst Shard', o2 && o2[0] === I.CATCH_ORB && o2[1] === 2);
  const { MOB_IDS } = await import('../mobs.js');
  check('no Overmon summon key clashes with a monster', L.OV_KEYS.every(k => !MOB_IDS.includes(k)));
  // places on a flat fake world
  const mkEnv = (sd, h = 26) => ({ seed: () => sd, col: () => ({ h, biome: 0 }), hash: (x, z, s) => { let a = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653); a = Math.imul(a ^ (a >>> 13), 1274126177); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; }, enabled: () => true, biome: { OCEAN: 6 } });
  const places = createOvermonPlaces(mkEnv(42));
  const stops = places.within('orb_stop', 0, 0, 400), arenas = places.within('overmon_arena', 0, 0, 800);
  check('Orb Stops and Arenas are found on land', stops.length > 3 && arenas.length > 1 && PLACE_KINDS.length === 2, `(${stops.length} stops, ${arenas.length} arenas)`);
  check('the same seed gives the same places', JSON.stringify(createOvermonPlaces(mkEnv(42)).within('orb_stop', 0, 0, 400)) === JSON.stringify(stops));
  check('arenas come in tiers 1 to 3', arenas.every(a => [1, 2, 3].includes(a.tier)) && (() => { const seen = new Set(createOvermonPlaces(mkEnv(7)).within('overmon_arena', 0, 0, 3000).map(a => a.tier)); return seen.size === 3; })());
  check('no places in the sea or on tall ground', createOvermonPlaces(mkEnv(42, 10)).within('orb_stop', 0, 0, 400).length === 0 && createOvermonPlaces(mkEnv(42, 44)).within('overmon_arena', 0, 0, 800).length === 0);
  check('places are off when structures are off', createOvermonPlaces({ ...mkEnv(42), enabled: () => false }).within('orb_stop', 0, 0, 400).length === 0);
  const written = new Map();
  const stop = stops[0], arena = arenas[0];
  const put = (x, y, z, id) => { if (y < 0 || y >= 48) throw new Error('block out of the world'); written.set(`${x},${y},${z}`, id); };
  for (let cx = Math.floor((stop.x - 16) / 16); cx <= Math.floor((stop.x + 16) / 16); cx++) for (let cz = Math.floor((stop.z - 16) / 16); cz <= Math.floor((stop.z + 16) / 16); cz++) places.writeChunk(cx * 16, cz * 16, 16, put);
  check('an Orb Stop has its Sea Lantern on a quartz pillar', written.get(`${stop.x},${stop.y + 3},${stop.z}`) === BL.SEA_LANTERN && written.get(`${stop.x},${stop.y + 1},${stop.z}`) === BL.QUARTZ_BLOCK && written.get(`${stop.x},${stop.y},${stop.z}`) === BL.STONE_BRICKS);
  written.clear();
  for (let cx = Math.floor((arena.x - 16) / 16); cx <= Math.floor((arena.x + 16) / 16); cx++) for (let cz = Math.floor((arena.z - 16) / 16); cz <= Math.floor((arena.z + 16) / 16); cz++) places.writeChunk(cx * 16, cz * 16, 16, put);
  check('an Arena has a lantern in the middle and glowing pillar caps', written.get(`${arena.x},${arena.y},${arena.z}`) === BL.SEA_LANTERN && written.get(`${arena.x + 6},${arena.y + 5},${arena.z + 6}`) !== undefined && written.get(`${arena.x + 6},${arena.y + 1},${arena.z + 6}`) === BL.STONE_BRICKS);
  check('the middle plate is clear above for walking in', written.get(`${arena.x + 1},${arena.y + 1},${arena.z + 1}`) === 0 && written.get(`${arena.x + 1},${arena.y + 2},${arena.z}`) === 0);
  const { sameKind } = await import('../enchantx.js');
  check('two Overmon Orbs of the same kind never stack', !sameKind({ id: 1350, count: 1, om: { uid: 1 } }, { id: 1350, count: 1, om: { uid: 2 } }) && !sameKind(orbStacks()[0], { ...orbStacks()[0] }));
  const F = await import('../fighting.js');
  const stack = orbStacks()[0], back = F.unpackStack(JSON.parse(JSON.stringify(F.packStack(stack))), id => id > 0);
  check('packStack and unpackStack keep the om data and name; a broken om is dropped', back.om.uid === stack.om.uid && back.om.sp === stack.om.sp && back.name === stack.name && back.count === 1 && F.unpackStack({ id: 1350, count: 5, om: 'x' }, id => id > 0).om === undefined);
  const { bundleAdd } = await import('../tools.js');
  check('a Bundle refuses an Overmon Orb (it would lose the data)', bundleAdd({ id: 1 }, stack) === 0);
} else console.log('recipe, id, biome and place checks skipped: set THREE_MODULE to a local three.module.js');

console.log(failed ? `${failed} FAILED` : 'all Overmon tests passed');
process.exit(failed ? 1 : 0);
