// Overmon trainers, Keepers, "where to get", arena reward and trading (rules only). Place checks need THREE_MODULE (skipped without it).
const L = await import('../overmonlogic.js');
const K = await import('../overmonkeeper.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const fresh = () => { const st = L.newState(); L.chooseStarter(st, 'flarret'); return st; };

// ---- trainers and perks ----
check('six trainers with unique ids', K.TRAINERS.length === 6 && new Set(K.TRAINERS.map(t => t.id)).size === 6);
check('names: letters and digits only, 12 at most', K.cleanName('  <b>Bob</b> ') === 'bBobb' && K.cleanName('x'.repeat(30)).length === 12 && K.cleanName('<>&"') === '' && K.cleanName(null) === '');
const st0 = L.newState();
check('no trainer: no perks', K.atkMul(st0) === 1 && K.healMul(st0) === 1 && K.catchBonus(st0) === 0 && K.mineMul(st0) === 1 && K.spawnMul(st0) === 1 && K.spawnSkip(st0) === 0.25 && K.askMul(st0) === 1);
check('bad trainer id refused', K.chooseTrainer(L.newState(), 'pikachu') === null);
for (const [id, f] of [['explorer', s => K.spawnMul(s) < 1 && K.spawnSkip(s) < 0.25], ['battler', s => K.atkMul(s) === 1.1], ['healer', s => K.healMul(s) > 1], ['collector', s => K.catchBonus(s) > 0 && K.askMul(s) < 1],
  ['builder', s => K.mineMul(s) < 1], ['swimmer', s => K.withSwimmer(s, ['bloom']).includes('tide') && !K.withSwimmer(s, ['stone']).includes('tide')]]) {
  const s = L.newState(), t = K.chooseTrainer(s, id, 'Zed');
  check(`perk: ${id}`, t && t.name === 'Zed' && f(s) && [...K.TRAINERS].filter(o => o.id !== id).every(o => { const q = L.newState(); K.chooseTrainer(q, o.id); return !f(q) || o.id === id; }));
}
const sn = L.newState(); K.chooseTrainer(sn, 'healer', '');
check('empty name uses the trainer name, and the trainer cannot be changed', sn.trainer.name === 'Linden' && K.chooseTrainer(sn, 'battler', 'x') === null && sn.trainer.id === 'healer');
check('catch chance gets the Collector bonus and stays in range', L.catchChance(1, 0.5, 3, 0.08) > L.catchChance(1, 0.5, 3) && L.catchChance(1, 1, 1, 5) <= 0.96);

// ---- Keeper decisions ----
let st = fresh();
check('before a starter the Keeper sends you to choose one', K.askKeeper(L.newState(), 'lab:1,1', 1, [], Math.random).why === 'start');
check('skill: squad levels + power levels; arena wins and extra box Overmon do not count; first gift needs 8', K.progress(st) === 4 && K.need(st) === 8 && (() => { st.wins = 9; const p = K.progress(st); st.wins = 0; return p === 4; })());
let r = K.askKeeper(st, 'lab:1,1', 1, ['ember'], Math.random);
check('not ready: tells exactly what to do', !r.ok && r.why === 'progress' && r.missing === 4 && /Overmon Skill is 4 and I need 8/.test(r.text) && st.team.length === 1);
L.addMon(st, 'zaplet', 3); L.addMon(st, 'pebblor', 3);
r = K.askKeeper(st, 'lab:1,1', 1, ['ember'], seq(0.5, 0.1, 0.5, 0.5));
check('ready: gives one Overmon of the town\'s element, near your squad level', r.ok && r.mon && st.team.length === 4 && L.SP[r.mon.sp].el === 'ember' && Math.abs(r.mon.lvl - L.squadTopLevel(st)) <= 2 && st.gifts === 1, JSON.stringify(r.mon));
check('the Keeper remembers what it gave', K.record(st, 'lab:1,1').gave.length === 1 && K.gaveText(st, 'lab:1,1').includes(L.SP[r.mon.sp].name));
r = K.askKeeper(st, 'lab:1,1', 1, ['ember'], Math.random);
check('cooldown: once per day per Keeper', !r.ok && r.why === 'cooldown' && st.gifts === 1);
r = K.askKeeper(st, 'lab:1,1', 2, ['ember'], Math.random);
check('next day it wants more skill (14 for the second gift)', !r.ok && r.why === 'progress' && K.need(st) === 14 && r.missing === 14 - K.progress(st));
for (let i = 0; i < 3; i++) L.addMon(st, 'flarret', 2);
check('box Overmon outside the squad do not add skill', K.progress(st) === 10);
st.powers.spark = 3; st.powers.mend = 3;
const other = K.askKeeper(st, 'v:50,50', 2, ['bloom'], seq(0.5, 0.1, 0.5, 0.5));
check('another Keeper has its own cooldown', other.ok && L.SP[other.mon.sp].el === 'bloom');
check('rare Overmon are not given to a low trainer level', (() => { const s = fresh(); L.addMon(s, 'zaplet', 3); L.addMon(s, 'pebblor', 3); for (let i = 0; i < 50; i++) { const sp = K.giftSpecies(s, ['tide'], Math.random); if (sp.rar === 3) return false; } return true; })());
check('a Collector needs less', (() => { const a = fresh(), b = fresh(); K.chooseTrainer(b, 'collector'); return K.need(b) < K.need(a) && K.need(b) >= 2; })());
check('a full box is refused', (() => { const s = fresh(); s.powers = { spark: 3, mend: 3 }; while (s.team.length < L.BOX_MAX) L.addMon(s, 'flarret', 2); return K.askKeeper(s, 'k', 1, [], Math.random).why === 'full'; })());
check('compass and hint', K.compass({ x: 0, z: 0 }, { x: 0, z: -10 }) === 'north' && K.compass({ x: 0, z: 0 }, { x: 10, z: 0 }) === 'east' && /about 100 blocks south/.test(K.keeperHint({ x: 0, z: 0 }, { x: 0, z: 100 })));

// ---- saves ----
const back = L.importState(JSON.parse(JSON.stringify({ ...L.exportState(st), ...K.exportExtra(st) })));
K.importExtra(back, JSON.parse(JSON.stringify({ ...L.exportState(st), ...K.exportExtra(st) })));
check('save round trip: trainer, gifts, keepers', JSON.stringify(K.exportExtra(back)) === JSON.stringify(K.exportExtra(st)) && back.gifts === 2 && Object.keys(back.keepers).length === 2);
const sx = K.importExtra(L.newState(), { trainer: { id: 'nope', name: 'x' }, gifts: 'abc', keepers: { 'bad key': { d: 1 }, '3,4': { d: -5, gave: [{ sp: 'zzz' }, { sp: 'flarret', lvl: 500, d: 2 }] }, 'lab:5,6': 7 } });
check('a damaged save is cleaned up', sx.trainer === null && sx.gifts === 0 && !sx.keepers['bad key'] && sx.keepers['3,4'].d === 0 && sx.keepers['3,4'].gave.length === 1 && sx.keepers['3,4'].gave[0].lvl === 99 && sx.keepers['lab:5,6'].d === 0);
check('old saves (no trainer) load', K.importExtra(L.importState({ started: true, team: [{ uid: 1, sp: 'flarret', lvl: 2 }] }), {}).trainer === null);

// ---- where to get ----
check('every species has somewhere to live', L.SPECIES.every(s => K.habitatBiomes(s.id).length || K.habitatExtra(s.id).length));
check('Flarret lives in the desert, Puddlup in the ocean', K.habitatBiomes('flarret').includes(L.BIO.DESERT) && K.habitatBiomes('puddlup').includes(L.BIO.OCEAN));
// ---- arena reward ----
check('arena chances 30/40/50%', [1, 2, 3].map(t => Math.round(K.arenaChance(t) * 100)).join() === '30,40,50');
check('arena reward: only when the roll is under the chance', (() => { const s = fresh(); return K.arenaReward(s, 1, () => 0.9) === null && s.team.length === 1; })() && (() => { const s = fresh(); const g = K.arenaReward(s, 1, seq(0.1, 0.5, 0.5)); return g && s.team.length === 2 && g.lvl >= 2; })());
check('tier 1 never gives a rare one', (() => { for (let i = 0; i < 80; i++) { const s = fresh(); const g = K.arenaReward(s, 1, () => 0.01 + (i % 7) * 0.001); if (g && L.SP[g.sp].rar === 3) return false; } return true; })());
// ---- trading ----
check('trade messages are validated', K.cleanTrade({ k: 'ovt_offer', id: 'abc123', to: 'p1', sp: 'flarret', lvl: 3 }) && !K.cleanTrade({ k: 'ovt_offer', id: 'a b', to: 'p1', sp: 'flarret', lvl: 3 }) && !K.cleanTrade({ k: 'ovt_offer', id: 'a1', to: 'p1', sp: 'mewtwo', lvl: 3 }) && !K.cleanTrade({ k: 'ovt_give', id: 'a1', to: 'p1', sp: 'flarret', lvl: 1000 }) && K.cleanTrade({ k: 'ovt_ans', id: 'a1', to: 'p1', ok: 1 }).ok === false && !K.cleanTrade(null));
check('you keep your last Overmon', (() => { const s = fresh(); return !K.canTradeAway(s, s.team[0].uid).ok && !K.tradeAway(s, s.team[0].uid); })());
check('trading moves an Overmon from one box to another', (() => { const a = fresh(), b = fresh(); const m = L.addMon(a, 'zaplet', 4); const had = a.team.length; if (!K.tradeAway(a, m.uid)) return false; const got = K.tradeReceive(b, 'zaplet', 4); return a.team.length === had - 1 && !a.squad.includes(m.uid) && got && b.team.length === 2 && got.lvl === 4; })());

// ---- places (need Three.js for blocks.js) ----
if (process.env.THREE_MODULE) {
  const { register } = await import('node:module'), { pathToFileURL } = await import('node:url');
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(process.env.THREE_MODULE).href)}, shortCircuit: true } : n(s, c); }`));
  const { createOvermonPlaces } = await import('../overmonplaces.js');
  const BL = (await import('../blocks.js')).B;
  const mkEnv = (sd, h = 26) => ({ seed: () => sd, col: () => ({ h, biome: 0 }), hash: (x, z, s) => { let a = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653); a = Math.imul(a ^ (a >>> 13), 1274126177); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; }, enabled: () => true, biome: { OCEAN: 6 }, spawn: () => ({ x: 48, z: 48 }) });
  for (const sd of [1, 42, 777]) {
    const pl = createOvermonPlaces(mkEnv(sd)), near = pl.within('overmon_lab', 48, 48, 60);
    check(`seed ${sd}: a lab is near spawn`, near.length >= 1 && near.every(l => l.keeper && l.keeper.y === l.y + 1));
  }
  const pl = createOvermonPlaces(mkEnv(42)), labs = pl.within('overmon_lab', 48, 48, 900);
  check('labs exist elsewhere too, and are the same every time', labs.length > 3 && JSON.stringify(createOvermonPlaces(mkEnv(42)).within('overmon_lab', 48, 48, 900)) === JSON.stringify(labs));
  const lab = pl.within('overmon_lab', 48, 48, 60)[0], put = (m => (x, y, z, id) => { if (y < 0 || y >= 48) throw new Error('out'); m.set(`${x},${y},${z}`, id); })(globalThis.__w = new Map());
  for (let cx = Math.floor((lab.x - 16) / 16); cx <= Math.floor((lab.x + 16) / 16); cx++) for (let cz = Math.floor((lab.z - 16) / 16); cz <= Math.floor((lab.z + 16) / 16); cz++) pl.writeChunk(cx * 16, cz * 16, 16, put);
  const w = globalThis.__w;
  check('the lab is built: quartz walls, red roof stripe, clear air where the Keeper stands', w.get(`${lab.x + 3},${lab.y + 1},${lab.z}`) === BL.QUARTZ_BLOCK && w.get(`${lab.x},${lab.y + 4},${lab.z}`) === BL.RED_BLOCK && w.get(`${lab.keeper.x},${lab.keeper.y},${lab.keeper.z}`) === 0 || w.get(`${lab.keeper.x},${lab.keeper.y},${lab.keeper.z}`) === undefined);
  const ST = await import('../structures.js');
  const sEnv = { seed: () => 42, col: () => ({ h: 26, biome: 0, top: BL.GRASS, sub: BL.DIRT }), enabled: () => true, hash: mkEnv(42).hash, nearKingdom: () => false };
  const structs = ST.createStructures(sEnv);
  const vs = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = structs.find('village', i * 384, j * 384); if (p && !vs.some(q => q.x === p.x && q.z === p.z)) vs.push(p); }
  const built = vs.map(p => structs.ensureBuilt(p));
  check('villages get a lab with a Keeper spot', built.length > 3 && built.filter(p => p.info.keeper).length >= built.length * 0.8, `(${built.filter(p => p.info.keeper).length}/${built.length})`);
} else console.log('place checks skipped: set THREE_MODULE to a local three.module.js');

console.log(failed ? `${failed} FAILED` : 'all Overmon keeper tests passed');
process.exit(failed ? 1 : 0);
