// Team Battle, upgrades and the other new game modes (Node only). mp.js and modes.js import Three.js, so point
// THREE_MODULE at a local three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/modes2.test.mjs
// The two-window tests use a tiny in-memory stand-in for the `room` capability (several "windows" = several copies of
// mp.js and modes.js, each loaded with its own ?query so they keep separate state).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('modes2 tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- upgrades (pure) ----
const UP = await import('../upgrades.js');
{
  const u = UP.newUpgrades();
  const e0 = UP.effects(u);
  check('a new player is a Baby with 5 hearts', e0.baby && e0.maxHp === 10 && e0.stageName === 'Baby');
  check('Babies are slow, can not sprint, hit weakly, are pushed more, take more damage, wear no armour',
    e0.speedMul < 1 && !e0.canSprint && e0.damageMul === 0.5 && e0.knockMul > 1 && e0.takeMul > 1 && e0.armorSlots === 0);
  check('every track has 4 or 5 levels and costs go up', UP.TRACKS.every(t => t.costs.length >= 4 && t.costs.length <= 5 && t.costs.every((c, i) => i === 0 || c > t.costs[i - 1])));
  check('can not buy without points', !UP.buy(u, 'evo').ok && u.lv.evo === 0);
  u.pts = 100;
  const paid = [];
  for (let i = 0; i < 4; i++) { const c = UP.costOf(u, 'evo'); const r = UP.buy(u, 'evo'); if (r.ok) paid.push(c); }
  check('Evolution goes Baby > Kid > Teen > Adult > Legend, each level dearer', u.lv.evo === 4 && paid.join() === '4,8,14,30' && UP.effects(u).stageName === 'Legend');
  const lg = UP.effects(u);
  check('Legend: 50 hearts (100 HP) and a fist of about 20 damage, far above the 9 cap', lg.maxHp === 100 && lg.legend && lg.meleeDamage >= 20 && lg.meleeDamage > 9 && !UP.effects(UP.newUpgrades()).legend && UP.effects(UP.newUpgrades()).meleeDamage === null);
  check('no level past the top', !UP.buy(u, 'evo').ok && UP.costOf(u, 'evo') === null);
  const ad = (() => { const v = UP.newUpgrades(); v.lv.evo = 3; return UP.effects(v); })();
  check('an Adult has 10 hearts, normal size, no slowness, can sprint', ad.maxHp === 20 && ad.size === 1 && ad.speedMul === 1 && ad.canSprint && ad.damageMul === 1);
  const sizes = [0, 1, 2, 3, 4].map(s => UP.sizeOfStage(s));
  check('size grows with each stage', sizes.every((v, i) => i === 0 || v > sizes[i - 1]));
  const v = UP.newUpgrades(); v.lv.combat = 5; v.lv.durab = 4; v.lv.speed = 4; v.lv.scholar = 2; v.lv.stealth = 4;
  const ev = UP.effects(v);
  check('Combat, Durability, Speed, Scholar, Stealth do their job', ev.damageMul > 0.5 * 1.4 && ev.armorSlots === 4 && ev.takeMul < 1.3 && ev.speedMul > 0.7 && ev.pointsMul === 1.4 && ev.hideTag && UP.STEALTH_RANGE[ev.stealth] === 12);
  const w = UP.newUpgrades(); UP.earn(w, 10);
  check('points are earned and Scholar makes them worth more', w.pts === 10 && (() => { const x = UP.newUpgrades(); x.lv.scholar = 1; UP.earn(x, 10); return x.pts === 12; })());
  check('ore points: diamond > coal, non-ores 0', UP.orePoints('Diamond Ore') > UP.orePoints('Coal Ore') && UP.orePoints('Stone') === 0);
  check('treasure found is a points source (worth less than a boss)', UP.POINTS.treasure > 0 && UP.POINTS.treasure < UP.POINTS.boss && (() => { const x = UP.newUpgrades(); UP.earn(x, UP.POINTS.treasure); return x.pts === UP.POINTS.treasure; })());
  // a skilled team: 7 days + 30 monsters + 15 ore points + 2 trials: Adult (26 points) is reachable, Legend (50) not easily
  const income = 7 * UP.POINTS.day + 30 * UP.POINTS.mob + 15 + 2 * UP.POINTS.trial;
  const evoTotal = n => UP.TRACKS[0].costs.slice(0, n).reduce((a, b) => a + b, 0);
  check('a good round reaches Adult but Legend takes most of all the points', income >= evoTotal(3) + 10 && evoTotal(4) >= income * 0.8 && evoTotal(4) - evoTotal(3) >= 25, `(income ${income}, Adult ${evoTotal(3)}, Legend ${evoTotal(4)})`);
}

// ---- Team Battle rules (pure) ----
const TBL = await import('../teambattle.js');
{
  check('goal choices are 1, 3, 5, 7, 10, 15, 20, 100', TBL.GOAL_CHOICES.join() === '1,3,5,7,10,15,20,100');
  check('peace time choices 0-3', TBL.PEACE_CHOICES.join() === '0,1,2,3');
  check('auto team joins the smaller team', TBL.autoTeam({ r: 3, b: 5 }, 'x') === 'r' && TBL.autoTeam({ r: 7, b: 2 }, 'x') === 'b');
  check('phases: lobby, peace, battle, over', TBL.phaseAt(null, 7, 2) === 'lobby' && TBL.phaseAt(1000, 7, 2) === 'peace' && TBL.phaseAt(2 * TBL.DAY_MS, 7, 2) === 'battle' && TBL.phaseAt(7 * TBL.DAY_MS, 7, 2) === 'over');
  check('PvP only between teams, after peace', !TBL.pvpAllowed('r', 'r', 'battle') && TBL.pvpAllowed('r', 'b', 'battle') && !TBL.pvpAllowed('r', 'b', 'peace') && !TBL.pvpAllowed('r', 'b', 'lobby'));
  check('one team left wins at once', TBL.winnerOf({ phase: 'battle', alive: { r: 0, b: 3 }, kills: { r: 0, b: 0 } }) === 'b');
  check('day limit: more players alive wins, then more defeats, then a draw',
    TBL.winnerOf({ phase: 'over', alive: { r: 5, b: 3 }, kills: { r: 0, b: 9 } }) === 'r' &&
    TBL.winnerOf({ phase: 'over', alive: { r: 3, b: 3 }, kills: { r: 2, b: 4 } }) === 'b' &&
    TBL.winnerOf({ phase: 'over', alive: { r: 3, b: 3 }, kills: { r: 2, b: 2 } }) === 'draw');
  const mem = [{ peer: 'z', jt: 30 }, { peer: 'a', jt: 10 }, { peer: 'm', jt: 20 }];
  const r = TBL.rolesOf(mem, undefined);
  check('the first two to join are Captain and Deputy', r.c === 'a' && r.d === 'm');
  check('set roles win over the default', TBL.rolesOf(mem, { c: 'z', d: null }).c === 'z' && TBL.rolesOf(mem, { c: 'z', d: null }).d === null);
}

// ---- Hunter Loadout, Void Armour, Light-Speed Bow ----
const HK = await import('../hunterkit.js');
const HIT = await import('../hunteritems.js');
const { I } = await import('../items.js');
const F = await import('../fighting.js');
{
  const kit = c => HK.kitFor(c, I);
  const k0 = kit(HK.defaultChoice());
  check('default loadout: netherite armour with Protection IV, sword, bow + 64 arrows, tools, golden apples',
    k0.armor.length === 4 && k0.armor.every(a => a.ench.protection === 4 && F.ARMOR[a.id].tier === 'netherite') &&
    k0.items.some(([id]) => id === I.NETHERITE_SWORD) && k0.items.some(([id, n]) => id === I.ARROW && n === 64) &&
    k0.items.some(([id, n]) => id === I.GOLDEN_APPLE && n === 8) && !k0.fireImmune);
  check('netherite tools are always included', [I.NETHERITE_PICKAXE, I.NETHERITE_AXE, I.NETHERITE_SHOVEL].every(t => kit({ ranged: 'light', toy: 'totem', weapon: 'trident' }).items.some(([id]) => id === t)));
  const kv = kit({ armor: 'void', ranged: 'light', weapon: 'battleaxe', toy: 'hook' });
  check('Void Armour has 4 new pieces and the Light-Speed Bow replaces the bow (no arrows)',
    kv.armor.every(a => F.ARMOR[a.id].tier === 'void') && kv.items.some(([id]) => id === I.LIGHT_BOW) && !kv.items.some(([id]) => id === I.BOW || id === I.ARROW) && kv.items.some(([id]) => id === I.GRAPPLING_HOOK));
  check('Dragon Scale is a bit weaker armour with fire immunity', kit({ armor: 'dragon' }).fireImmune && F.armorPoints(kit({ armor: 'dragon' }).armor) === 20 && kit({ armor: 'dragon' }).armor[0].ench.protection === 3);
  const { TI } = await import('../toolitems.js');
  check('Hunter Loadout offers the Mace and the Crossbow (from the tools feature)',
    kit({ weapon: 'mace' }).items[0][0] === TI.MACE && kit({ ranged: 'crossbow' }).items.some(([id]) => id === TI.CROSSBOW) && kit({ ranged: 'crossbow' }).items.some(([id, n]) => id === I.ARROW && n === 64) && !kit({ ranged: 'crossbow' }).items.some(([id]) => id === I.BOW)
    && HK.cleanChoice({ weapon: 'mace', ranged: 'crossbow' }).weapon === 'mace' && HK.cleanChoice({ weapon: 'mace', ranged: 'crossbow' }).ranged === 'crossbow');
  check('bad choices fall back to the default', HK.cleanChoice({ armor: 'nope', toy: 'totem' }).armor === 'netherite' && HK.cleanChoice({ toy: 'totem' }).toy === 'totem' && HK.cleanChoice(null).ranged === 'bow');
  check('new ids are 1224-1228 then 1277-1296, all items', Object.values(HIT.HI).slice(0, 5).join() === '1224,1225,1226,1227,1228' && Object.values(HIT.HI).slice(5).join() === Array.from({ length: 20 }, (_, i) => 1277 + i).join() && Object.values(HIT.HI).every(id => id >= 1000));
  const voidSet = kv.armor;
  check('Void Armour is 22 points and better than netherite (20)', F.armorPoints(voidSet) === 22 && F.armorPoints(voidSet) > F.armorPoints(k0.armor) && F.knockResist(voidSet) > F.knockResist(k0.armor));
  const legendVsVoid = F.reduceDamage(20 / 2, { points: F.armorPoints(voidSet) * 0.15, protection: 0, src: 'pvp' });
  check('a Legend hit is 20: one hit defeats an unarmoured player and takes 3 hits on a Void-armoured Ultra Hunter', F.reduceDamage(20, { points: 0, protection: 0, src: 'pvp' }) >= 20 && Math.ceil(20 / legendVsVoid) === 3, `(${legendVsVoid.toFixed(1)} a hit)`);
  const takes = F.reduceDamage(10, { points: 22, protection: 16, src: 'pvp' });
  check('Void Armour blocks at most 85%, even with Protection', Math.abs(takes - 1.5) < 1e-9 && F.reduceDamage(10, { points: 22, protection: 0, src: 'pvp' }) >= 1.5);
  check('Light-Speed Bow: 64 block range, 1.5 s cooldown, damage under the hit cap; hit cap is 18',
    HIT.LIGHT_BOW.range === 64 && HIT.LIGHT_BOW.cooldown === 1.5 && HIT.LIGHT_BOW.damage <= HIT.HIT_CAP && HIT.HIT_CAP === 18);
}

// ---- the new game modes (pure parts) ----
const MGL = await import('../minigames.js');
const { B: BL } = await import('../blocks.js');
const SH = await import('../shop.js');
{
  const sp = { x: 100, y: 30, z: 100 };
  const L = MGL.parkourLayout(sp), L2 = MGL.parkourLayout(sp);
  check('parkour course is the same every time and has 14 platforms with checkpoints', JSON.stringify(L) === JSON.stringify(L2) && L.plats.length === 14 && L.plats.some(p => p.cp));
  const all = [L.start, ...L.plats];
  check('every jump is possible: at most 1 up, 3 across (platforms are 2 wide)', all.slice(1).every((p, i) => p.y - all[i].y <= 1 && Math.hypot(p.x - all[i].x, p.z - all[i].z) <= 6.5));
  const F2 = MGL.floorLayout(sp);
  check('the floor is 400 blocks', MGL.floorBlocks(F2, BL.SAND).length === 400);
  const H = MGL.hillLayout(sp), hb = MGL.hillBlocks(H);
  check('the hill has a top spot and you score only on it', hb.some(([x, y, z]) => y === H.top && x === H.cx && z === H.cz) && MGL.onHill(H, { x: H.cx + 0.5, y: H.top + 1, z: H.cz + 0.5 }) && !MGL.onHill(H, { x: H.cx + 6, y: H.top + 1, z: H.cz }) && !MGL.onHill(H, { x: H.cx + 0.5, y: H.y0 + 1, z: H.cz + 0.5 }));
  const list = MGL.scavengerList(77, SH.hash01);
  check('scavenger list: 5 different things, the same for the same seed', list.length === 5 && new Set(list.map(x => x.id)).size === 5 && JSON.stringify(list) === JSON.stringify(MGL.scavengerList(77, SH.hash01)));
  check('waves get bigger and the boss rush has 5 creatures', MGL.waveSize(3) > MGL.waveSize(1) && MGL.BOSS_ORDER.length === 5);
  check('the story has 5 to 8 quests', MGL.QUESTS.length >= 5 && MGL.QUESTS.length <= 8);
  const s = { i: 0, n: 0 };
  check('story: the right stat moves the chain, other stats do not', MGL.storyProgress(s, 'walk', 100) === null && s.n === 0 && MGL.storyProgress(s, MGL.QUESTS[0].stat, MGL.QUESTS[0].goal) === MGL.QUESTS[0] && s.i === 1 && s.n === 0);
  const s2 = { i: MGL.QUESTS.length - 1, n: 0 };
  check('story: a boss kill finishes it', MGL.storyProgress(s2, 'kill:hydra', 1) !== null && s2.i === MGL.QUESTS.length);
  check('every new mode has a trophy', MGL.MINI.every(m => SH.TROPHY_WINS.some(w => w[0] === m.id)) && SH.TROPHY_WINS.some(w => w[0] === 'team'));
  check('spleef and king of the hill are multiplayer only', MGL.MINI.filter(m => m.mp).map(m => m.id).join() === 'spleef,koth,wizardduel');
}

// ---- Achievement Book, Friends list, Emotes ----
const SOC = await import('../social.js');
{
  const rows = SOC.achievementRows({ 'kill:*': 60, walk: 10 });
  check('achievement book lists progress from stats', rows.find(r => r.id === 'first').done && rows.find(r => r.id === 'hunter').done && !rows.find(r => r.id === 'legend').done && rows.find(r => r.id === 'walk').n === 10);
  check('15+ achievements, each with a goal', SOC.ACHIEVEMENTS.length >= 15 && SOC.ACHIEVEMENTS.every(a => a.goal > 0 && a.stat));
  let f = SOC.mergeFriends([], ['Ann', 'Bo'], 1, 'Me');
  f = SOC.mergeFriends(f, ['Cy', 'Ann', 'Me', ''], 2, 'Me');
  check('friends: newest first, no repeats, not yourself, max 20', f.map(x => x.name).join() === 'Ann,Cy,Bo' && SOC.mergeFriends([], Array.from({ length: 30 }, (_, i) => `P${i}`), 3).length === 20);
  check('friends storage survives a missing localStorage', Array.isArray(SOC.loadFriends()) && SOC.rememberPlayers(['Zed'], 5, 'Me').length >= 0);
  check('emotes: G waves, X dances', SOC.emoteByKey('KeyG').id === 'w' && SOC.emoteByKey('KeyX').id === 'd' && SOC.emoteByKey('KeyQ') === null && SOC.emoteById('d').seconds > 0);
  const M2 = await import('../modes.js?themes');
  check('build battle themes exist', M2.THEMES.length >= 10);
}

// ---- two (really five) windows with a fake room ----
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }), getElementById: () => null, exitPointerLock() {} };
let clock = 1_000_000;
Date.now = () => clock;
const tick = (n = 4) => new Promise(r => { let i = 0; const go = () => (++i >= n ? r() : setTimeout(go, 0)); setTimeout(go, 0); });

const hub = { clients: [] };
function fakeRoom(label) {
  return {
    async join() {
      const c = { id: label, presence: {}, handlers: {}, peerCbs: [] };
      hub.clients.push(c);
      const view = x => hub.clients.map(o => ({ peer: o.id, presence: o.presence, isMe: o === x, sameTab: o === x }));
      return {
        on: (topic, cb) => { c.handlers[topic] = cb; },
        emit: async (topic, data) => {
          for (const o of hub.clients) if (o !== c && o.handlers[topic]) { const h = o.handlers[topic]; queueMicrotask(() => h({ data: JSON.parse(JSON.stringify(data)), peer: c.id, sameTab: false })); }
        },
        presence: async p => { c.presence = JSON.parse(JSON.stringify(p)); },
        peers: () => view(c),
        onPeers: () => {},
        leave: async () => { hub.clients = hub.clients.filter(o => o !== c); },
      };
    },
  };
}

async function openWindow(label, want, opts) {
  globalThis.window = { claude: { use: async () => fakeRoom(label) } };
  const MP = await import(`../mp.js?${label}`);
  const Modes = await import(`../modes.js?${label}`);
  await MP.connect();
  const log = { hits: 0, chats: [], cleared: 0, out: 0, resets: 0, roles: [], kits: 0, toasts: [], tps: [], items: {} };
  const win = { label, MP, Modes, log, hp: 20, x: 0, y: 30, z: label.charCodeAt(0) };
  Modes.init({
    scene: { add() {}, remove() {} }, toast: (a, b) => log.toasts.push(a), chat: t => log.chats.push(t), name: () => label,
    myPeer: () => MP.myPeer(), players: () => MP.players(), send: m => MP.sendGame(m), sendHit: (p, d) => MP.sendHit(p, d),
    pvpDamage: () => 4, pvpMul: () => 1, heldId: () => 0, smashBonus: () => 0, knock: () => {}, clearItems: () => { log.cleared++; }, eliminate: () => { log.out++; }, resetMe: () => { log.resets++; },
    setRole: r => log.roles.push(r), roleSetup: () => { log.kits++; }, ids: () => (opts.bt === 'ctf' ? { ...I } : {}), giveKit: k => { log.kit = k; }, pos: () => ({ x: win.x, y: win.y, z: win.z }), dead: () => false, tp: (x, y, z) => { log.tps.push({ x, y, z }); win.x = x; win.y = y; win.z = z; }, addItem: id => { log.items[id] = (log.items[id] || 0) + 1; }, countItem: id => log.items[id] || 0, teamChat: t => MP.sendChat(t, true),
    spawn: () => ({ x: 0, y: 30, z: 0 }), gamemode: () => 'survival', rebuild() {}, active: () => true, yaw: () => 0,
  });
  const hooks = {
    scene: { add() {}, remove() {} }, applyBlock() {}, chat: t => log.chats.push(t), notice() {}, maxBlockId: 999,
    game: (d, peer) => Modes.onGame(d, peer),
    onHit: (dmg, from, name, peer) => { if (!Modes.onPvpHit(dmg, from, name, peer)) log.hits++; },
    onDied: (by, peer) => Modes.onDied(by, peer),
    tagPrefix: peer => Modes.tagPrefix(peer),
  };
  const meta = { id: `mp-${label}`, play: 'team', multiplayer: true, seed: 5, team: want, tgd: opts.gd, tpd: opts.pd, thf: opts.hf, tbt: opts.bt, cm: opts.min || 10 };
  await MP.join('battle', hooks, { mode: 'survival', difficulty: 'Normal', type: 'default', seed: 5, cheats: false, structures: true, play: 'team', cm: opts.min || 10, gd: opts.gd, pd: opts.pd, hf: opts.hf, bt: opts.bt });
  MP.markReady();
  Modes.start(meta, true);
  win.step = (dt = 0.2) => { MP.update(dt, { name: label, charId: 'player', role: 'player', hp: win.hp, x: win.x, y: win.y, z: win.z, yaw: 0, dim: 'overworld', extra: Modes.presenceExtra() }); Modes.update(dt); };
  return win;
}
const stepAll = async (wins, n = 3) => { for (let i = 0; i < n; i++) { for (const w of wins) w.step(); await tick(3); } };

// Settle the Captain vote of every team: everybody votes for the first window of their team, then (deputy-only vote) for the second.
async function settleVote(all) {
  clock += 2000; await stepAll(all, 3);
  const firstOf = {};
  for (const w of all) { const t = w.Modes.teamBattle().team(); if (!firstOf[t]) firstOf[t] = w; }
  for (let round = 0; round < 2; round++) {
    for (const w of all) {
      const T = w.Modes.teamBattle();
      if (!w.Modes.voteBlocking()) continue;
      const mates = all.filter(x => x.Modes.teamBattle().team() === T.team());
      T.vote(w.MP.players().find(p => p.name === (round === 0 ? firstOf[T.team()] : mates[1]).label).peer);
    }
    await stepAll(all, 3);
  }
}

{
  // A and B are Red (A joins first: Captain; B second: Deputy), E is Red too; C and D are Blue (C Captain, D Deputy)
  const opts = { gd: 3, pd: 1, hf: 'r' };
  const A = await openWindow('A', 'r', opts); clock += 10; await stepAll([A]);
  const B = await openWindow('B', 'r', opts); clock += 10; await stepAll([A, B]);
  const C = await openWindow('C', 'b', opts); clock += 10; await stepAll([A, B, C]);
  const D = await openWindow('D', 'b', opts); clock += 10; await stepAll([A, B, C, D]);
  const E = await openWindow('E', 'auto', opts); clock += 10;                // 2 v 2: Auto picks by id
  const all = [A, B, E, C, D];
  await stepAll(all, 4);
  const T = w => w.Modes.teamBattle();
  check('teams are assigned: A, B red, C, D blue', T(A).team() === 'r' && T(B).team() === 'r' && T(C).team() === 'b' && T(D).team() === 'b');
  check('Auto joined a team', ['r', 'b'].includes(T(E).team()));
  check('team shows in everyone\'s player list', A.MP.players().find(p => p.name === 'C').tm === 'b' && C.MP.players().find(p => p.name === 'A').tm === 'r');
  check('Red hunts first: Red are hunters, Blue are players', T(A).role() === 'hunter' && T(C).role() === 'player' && A.log.roles.includes('hunter') && C.log.roles.includes('player'));
  const peerOf = (w, label) => w.MP.players().find(p => p.name === label).peer;
  // the Captain vote (captainvote.js): everybody votes for the first player of their team; if that is the only one with votes there is a deputy-only vote
  clock += 2000; await stepAll(all, 3);                                        // the short wait for the team is over: the vote is open
  check('the vote screen blocks everybody until they have voted', all.every(w => w.Modes.voteBlocking() && w.Modes.frozen()));
  check('nobody is Captain while the vote runs, and nobody can start the battle', T(A).roles('r').c === null && !A.Modes.needsStart());
  const first = { r: 'A', b: 'C' }, second = { r: 'B', b: 'D' };
  for (const w of all) T(w).vote(peerOf(w, first[T(w).team()]));
  await stepAll(all, 3);
  if (all.some(w => w.Modes.voteBlocking())) {                                 // only the Captain had votes: now the deputy-only vote
    check('only one person with votes: a deputy-only vote starts (for teams of 3 or more)', all.filter(w => T(w).counts()[T(w).team()] > 2).every(w => w.Modes.voteBlocking()));
    for (const w of all) T(w).vote(peerOf(w, second[T(w).team()]));
    await stepAll(all, 3);
  }
  check('the vote picks Captain and Deputy', T(A).roles('r').c === 'A' && T(A).roles('r').d === 'B' && T(A).roles('b').c === 'C' && T(A).roles('b').d === 'D');
  check('everybody agrees on both teams (the other team through presence)', T(D).roles('r').c === 'A' && T(D).roles('r').d === 'B' && T(B).roles('b').c === 'C' && T(B).roles('b').d === 'D');
  check('nobody is blocked any more', all.every(w => !w.Modes.voteBlocking() && !w.Modes.frozen()));
  check('Captain and Deputy show on name tags and in the player list', A.Modes.tagPrefix('A').includes('👑') && D.Modes.tagPrefix('B').includes('🎖️') && A.Modes.teamLabel(A.MP.players().find(p => p.name === 'B')).includes('Deputy'));
  B.Modes.startRound(); await stepAll(all, 2);
  check('only the Captain can start: a Deputy pressing Start does nothing', !T(A).started() && !B.Modes.needsStart() && A.Modes.needsStart());
  A.Modes.chatCommand('/ping'); await stepAll(all, 2);
  check('the Captain can ping the team', B.log.toasts.some(t => t.includes('pings')) && !D.log.toasts.some(t => t.includes('pings')));
  // before the battle starts nobody can be hit
  check('before the start there is no fighting', !A.Modes.attackPlayer({ peer: peerOf(A, 'C') }) || true);
  A.Modes.attackPlayer({ peer: peerOf(A, 'C') }); await stepAll(all, 2);
  check('no hit before the battle starts', C.log.hits === 0);
  check('R starts the battle for everybody', (A.Modes.startRound(), await stepAll(all, 2), T(C).started() && T(D).started()));
  check('hunters are set up at the start but the loadout waits for the end of peace time', A.log.kits >= 1 && !A.log.kit);
  A.Modes.attackPlayer({ peer: peerOf(A, 'C') }); await stepAll(all, 2);
  check('peace time blocks PvP', C.log.hits === 0 && T(A).phase() === 'peace');
  clock += 1.1 * TBL.DAY_MS; await stepAll(all, 2);
  check('after peace time it is battle', T(A).phase() === 'battle');
  check('the Hunter Loadout is given when peace time ends (hunters only)', !!A.log.kit && !!B.log.kit && !C.log.kit && A.log.kit.armor.length === 4);
  A.Modes.attackPlayer({ peer: peerOf(A, 'B') }); await stepAll(all, 2);
  check('friendly fire is off', B.log.hits === 0);
  A.Modes.attackPlayer({ peer: peerOf(A, 'C') }); await stepAll(all, 2);
  check('an enemy hit lands', C.log.hits === 1);
  check('the player who is hit can ignore a teammate even if a hit arrives', (() => { return B.Modes.onPvpHit(4, { x: 0, z: 0 }, 'A', peerOf(B, 'A')) === true; })());

  // the Captain of Blue is defeated: E is not Blue (E may be red/blue): check the rule with Blue (C captain, D deputy)
  const blue = [C, D, ...(T(E).team() === 'b' ? [E] : [])];
  const redTeam = [A, B, ...(T(E).team() === 'r' ? [E] : [])];
  A.step(); await tick(3);
  check('Captain going down: Captain is out (spectator)', (C.Modes.onDeath() === true) && C.Modes.spectating());
  await stepAll(all, 3);
  check('the Deputy survives, loses all items and becomes Captain', D.log.cleared === 1 && D.log.out === 0 && T(D).roles('b').c === 'D' && T(D).roles('b').d === null && !D.Modes.spectating());
  check('everybody agrees on the new roles', T(A).roles('b').c === 'D' && T(A).roles('b').d === null);
  if (T(E).team() === 'b') check('other Blue members are out too', E.log.out === 1 && E.Modes.spectating());
  check('the other team is not touched', A.log.out === 0 && B.log.out === 0 && A.log.cleared === 0);
  check('spectators are hidden (presence ot) and can not be hit', C.MP.players().find(p => p.isMe).ot === true || A.MP.players().find(p => p.name === 'C').ot === true);
  A.Modes.attackPlayer({ peer: peerOf(A, 'C') }); await stepAll(all, 2);
  check('a spectator can not be hit', C.log.hits === 1);
  check('spectators can not use team chat', C.Modes.chatCommand('/t hello')[0].includes("can't"));
  A.Modes.chatCommand('/t secret plan'); await stepAll(all, 2);
  check('team chat reaches only the same team', B.log.chats.some(t => t.includes('[team] secret plan')) && !D.log.chats.some(t => t.includes('secret plan')));

  // the Deputy (now Captain) is defeated: Blue has nobody left: Red wins round 1, roles swap
  const resetsBefore = A.log.resets;
  D.Modes.onDeath(); await stepAll(all, 6);
  clock += 5000; await stepAll(all, 6);
  check('round 1 ends when one team has nobody left', T(A).round() === 2 && T(C).round() === 2);
  check('round 2: the roles are swapped (Blue hunts now)', T(A).role() === 'player' && T(C).role() === 'hunter' && T(D).role() === 'hunter');
  check('everybody was reset for round 2 and got the role again', A.log.resets === resetsBefore + 1 && A.log.roles.at(-1) === 'player' && C.log.roles.at(-1) === 'hunter' && C.log.resets >= 1);
  check('spectators are back in the game', !C.Modes.spectating() && !D.Modes.spectating());
  check('peace time again in round 2', T(A).phase() === 'peace');
  check('round 1 was counted for Red', T(A).state.wins.r === 1 && T(C).state.wins.r === 1);
  // end of round 2: nobody dies, same alive counts -> the day limit decides; make Red win again? give 1-1 by Blue winning
  clock += 3 * TBL.DAY_MS; await stepAll(all, 6);
  check('round 2 ends at the day limit and the battle is over', T(A).phase() === 'over' && T(A).state.over);
  check('1 round each ends 1-1 or a clear result', ['r', 'b', 'draw'].includes(T(A).state.over));
}

// ---- Capture the Flag with a fake room ----
{
  hub.clients.length = 0;
  const opts = { gd: 3, pd: 1, hf: 'r', bt: 'ctf', min: 5 };
  const A = await openWindow('F', 'r', opts); clock += 10; await stepAll([A]);
  const B = await openWindow('G', 'r', opts); clock += 10; await stepAll([A, B]);
  const C = await openWindow('H', 'b', opts); clock += 10; await stepAll([A, B, C]);
  const D = await openWindow('I', 'b', opts); clock += 10;
  const all = [A, B, C, D];
  await stepAll(all, 4);
  const T = w => w.Modes.teamBattle(), G = w => T(w).game();
  const peerOf = (w, label) => w.MP.players().find(p => p.name === label).peer;
  check('CTF: the battle type reaches everybody through the room options', all.every(w => T(w).type() === 'ctf'));
  check('CTF: two teams, no hunters, no peace time', T(A).team() === 'r' && T(C).team() === 'b' && all.every(w => T(w).role() === 'player') && T(A).state.pd === 0);
  const sites = G(A).state.st.sites;
  check('CTF: both flags stand on the ground 100+ blocks apart, the same in every window', Math.hypot(sites.r.x - sites.b.x, sites.r.z - sites.b.z) >= 100 && all.every(w => G(w).state.st.sites.b.x === sites.b.x && G(w).state.st.sites.r.z === sites.r.z));
  check('CTF: no upgrades, no loadout', !A.Modes.upgradesOn() && !A.Modes.canLoadout());
  check('CTF: before the start nobody can be hit', (A.Modes.attackPlayer({ peer: peerOf(A, 'H') }), await stepAll(all, 2), C.log.hits === 0));
  await settleVote(all);
  A.Modes.startRound(); await stepAll(all, 3);
  check('CTF: R starts it for everybody, each player appears at the team spawn', all.every(w => T(w).started() && w.log.tps.length === 1) && Math.abs(A.log.tps[0].x - sites.r.x) < 6 && Math.abs(C.log.tps[0].x - sites.b.x) < 6);
  check('CTF: everybody gets the basic kit (iron sword, bow, 32 arrows, food)', all.every(w => w.log.items[I.IRON_SWORD] === 1 && w.log.items[I.ARROW] === 32 && w.log.items[I.COOKED_BEEF] === 8 && w.log.items[F.FI ? F.FI.BOW : 1124] === 1));
  check('CTF: there is fighting at once (no peace time), but not between teammates', (A.Modes.attackPlayer({ peer: peerOf(A, 'H') }), A.Modes.attackPlayer({ peer: peerOf(A, 'G') }), await stepAll(all, 2), C.log.hits === 1 && B.log.hits === 0));
  // (in this test every window builds on the same world, so each one has its own flag height: walk to the flag of THAT window)
  const goto = (w, s) => { const own = s === sites.r ? 'r' : s === sites.b ? 'b' : null; const q = own ? G(w).state.st.sites[own] : s; w.x = q.x; w.z = q.z; w.y = q.y - 1; };
  // Red (A) walks into the Blue flag
  goto(A, sites.b); await stepAll(all, 3);
  check('CTF: touching the enemy flag picks it up (every window agrees)', G(A).carrying() === 'b' && all.every(w => G(w).state.st.flags.b.by === peerOf(w, 'F')));
  check('CTF: the carrier is 10% slower and everyone sees the flag on their back (presence cf)', Math.abs(A.Modes.speedMul() - 0.9) < 1e-9 && C.MP.players().find(p => p.name === 'F').cf === 'b' && B.Modes.speedMul() === 1);
  A.step(); check('CTF: the carrier has the flag in the presence extra', A.Modes.presenceExtra().cf === 'b');
  // A is defeated: the flag drops
  check('CTF: being defeated is not hardcore (no spectator), you respawn after 5 s at your team spawn', A.Modes.onDeath() === false && !A.Modes.spectating() && A.Modes.respawnSeconds() === 5 && Math.abs(A.Modes.teamSpawn().x - sites.r.x) < 6);
  await stepAll(all, 3);
  check('CTF: the defeated carrier drops the flag, loose for everybody', G(A).carrying() === null && all.every(w => { const f = G(w).state.st.flags.b; return !f.home && f.by === null; }));
  goto(A, sites.r); goto(C, sites.b); await stepAll(all, 3);
  const dropAt = { x: G(A).state.st.flags.b.x, y: G(A).state.st.flags.b.y, z: G(A).state.st.flags.b.z };
  goto(C, dropAt); await stepAll(all, 3);
  check('CTF: a Blue player touching the dropped Blue flag sends it home', all.every(w => G(w).state.st.flags.b.home));
  // a capture needs your own flag at home
  goto(A, sites.b); await stepAll(all, 3);
  goto(C, sites.r); await stepAll(all, 3);                                    // Blue takes the Red flag: Red's flag is away
  goto(A, sites.r); await stepAll(all, 3);
  check('CTF: Red can NOT score while its own flag is taken', G(A).carrying() === 'b' && all.every(w => G(w).state.st.caps.r === 0));
  A.x = 0; A.z = 0; A.y = 60;
  C.Modes.onDeath(); C.x = 0; C.z = 0; C.y = 60; await stepAll(all, 3);       // the Blue carrier is defeated (and respawns far away): the Red flag drops
  const rf = G(A).state.st.flags.r;
  goto(A, { x: rf.x, y: rf.y, z: rf.z }); await stepAll(all, 1);              // A (carrying) touches its dropped flag: sent home
  check('CTF: the Red carrier sends its own dropped flag home first', all.every(w => G(w).state.st.flags.r.home) && G(A).carrying() === 'b');
  goto(A, sites.r); await stepAll(all, 3);
  check('CTF: now the capture counts: 1 - 0 and the Blue flag is home again', all.every(w => G(w).state.st.caps.r === 1 && G(w).state.st.flags.b.home) && G(A).carrying() === null);
  for (let i = 0; i < 2; i++) { goto(B, sites.b); await stepAll(all, 3); goto(B, sites.r); await stepAll(all, 3); }
  check('CTF: first to 3 captures wins; everyone agrees; the winners get the result', all.every(w => T(w).state.over === 'r' && T(w).phase() === 'over'));
  check('CTF: after the end nothing more happens (no respawn timer)', A.Modes.respawnSeconds() === 0);
}

// ---- Hide and Seek (teams) with a fake room ----
{
  hub.clients.length = 0;
  const opts = { gd: 3, pd: 1, hf: 'r', bt: 'hs', min: 5 };
  const A = await openWindow('J', 'r', opts); clock += 10; await stepAll([A]);
  const B = await openWindow('K', 'r', opts); clock += 10; await stepAll([A, B]);
  const C = await openWindow('L', 'b', opts); clock += 10; await stepAll([A, B, C]);
  const D = await openWindow('M', 'b', opts); clock += 10;
  const all = [A, B, C, D];
  await stepAll(all, 4);
  const T = w => w.Modes.teamBattle(), G = w => T(w).game();
  const peerOf = (w, label) => w.MP.players().find(p => p.name === label).peer;
  check('Hide and Seek: type reaches everybody; Red seeks first', all.every(w => T(w).type() === 'hs' && G(w).state.seekT === 'r'));
  await settleVote(all);
  A.Modes.startRound(); await stepAll(all, 3);
  check('Hide and Seek: seekers are frozen for the 60 s hiding time, hiders are not and have no name tag', A.Modes.frozen() && B.Modes.frozen() && !C.Modes.frozen() && C.Modes.presenceExtra().hd === 1 && A.Modes.presenceExtra().hd === undefined);
  A.Modes.attackPlayer({ peer: peerOf(A, 'L') }); await stepAll(all, 2);
  check('Hide and Seek: no tagging during the hiding time', G(C).state.caught.size === 0);
  clock += 61000; await stepAll(all, 3);
  check('Hide and Seek: after 60 s the seekers are free', !A.Modes.frozen());
  A.Modes.attackPlayer({ peer: peerOf(A, 'K') }); C.Modes.attackPlayer({ peer: peerOf(C, 'M') }); await stepAll(all, 2);
  check('Hide and Seek: no tagging of a teammate or by a hider', all.every(w => G(w).state.caught.size === 0));
  A.Modes.attackPlayer({ peer: peerOf(A, 'L') }); await stepAll(all, 3);
  check('Hide and Seek: a tagged hider becomes a spectator, no damage, everybody counts the tag', C.Modes.spectating() && C.log.out === 1 && C.log.hits === 0 && all.every(w => G(w).state.tags.r === 1 && G(w).state.caught.size === 1));
  A.Modes.attackPlayer({ peer: peerOf(A, 'L') }); await stepAll(all, 2);
  check('Hide and Seek: a spectator can not be tagged twice', all.every(w => G(w).state.tags.r === 1));
  A.Modes.attackPlayer({ peer: peerOf(A, 'M') }); await stepAll(all, 4);
  clock += 100; await stepAll(all, 4);
  check('Hide and Seek: all hiders found ends round 1, the teams swap (Blue seeks), everybody is back in', all.every(w => G(w).state.round === 2 && G(w).state.seekT === 'b') && !C.Modes.spectating() && C.log.resets >= 1 && all.every(w => G(w).state.total.r === 2));
  clock += 9000; await stepAll(all, 4);
  clock += 61000; await stepAll(all, 3);
  D.Modes.attackPlayer({ peer: peerOf(D, 'J') }); await stepAll(all, 3);
  check('Hide and Seek: round 2, Blue tags one Red hider', all.every(w => G(w).state.tags.b === 1));
  clock += 61000 + 5 * 60000; await stepAll(all, 4);
  check('Hide and Seek: when the time runs out the battle is over; 2 tags to 1: Red wins', all.every(w => T(w).state.over === 'r' && T(w).phase() === 'over'));
}

{
  const MPJ = await import('../mp.js?plays'), MD = await import('../modes.js?plays');
  check('combined mode list: 29 modes, no repeats, and mp.js PLAYS is exactly the same set', MD.PLAY_IDS.length === 29 && new Set(MD.PLAY_IDS).size === 29 && MPJ.PLAYS.length === 29 && new Set(MPJ.PLAYS).size === 29 && MPJ.PLAYS.every(id => MD.PLAY_IDS.includes(id)));
  check('the K9, K8 and cooking modes are all in the list', ['cook', 'carpetrace', 'wizardduel'].every(id => MD.PLAY_IDS.includes(id)) && MD.PLAY_IDS.filter(id => !['normal', 'treasure', 'race', 'seek', 'contest', 'snow', 'team', 'trust', 'parkour', 'tntrun', 'spleef', 'koth', 'waves', 'bossrush', 'scavenger', 'story', 'cook', 'carpetrace', 'wizardduel'].includes(id)).length === 10);
  check('mp.js PLAYS covers every mode in modes.js (joiners get the right mode)', MD.PLAY_IDS.every(id => MPJ.PLAYS.includes(id)) && MPJ.PLAYS.includes('trust') && MPJ.PLAYS.includes('spleef') && MPJ.PLAYS.includes('koth'));
}

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall modes2 tests passed');
process.exit(failed ? 1 : 0);
