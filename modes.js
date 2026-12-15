// Game modes: Treasure Hunt, Race, Hide and Seek, Building Contest and Snowball Fight, plus the coin
// counter, the shop screen, daily challenges and the trophy room (the numbers are in shop.js).
// main.js gives this file a `ctx` of game hooks (see init) and calls the functions marked "called by main".
// Everything that has to match between players (track, arena, treasure spots, plots) is built from the
// world seed and spawn point only, so every player's game makes the same thing without sending blocks.
import * as THREE from 'three';
import { B } from './blocks.js';
import { I, itemName, itemIcon } from './items.js';
import { getBlock, setBlock, surfaceY, biomeAt, BIOME_NAMES, SEA, H, isSolid } from './world.js';
import * as S from './shop.js';
import * as TBL from './teambattle.js';
import { createVoteUI } from './captainvoteui.js';
import { createTeamPick } from './teampickui.js';
import * as TG from './teamgames.js';
import { makeFlag } from './flagmesh.js';
import { FI } from './fightitems.js';
import * as UP from './upgrades.js';
import * as MGL from './minigames.js';
import * as K9G from './k9game.js';
import { K9_MODES, K9_MODE_IDS } from './k9modes.js';
import * as TRG from './trustgame.js';
import * as HK from './hunterkit.js';
import * as CL from './mclike.js';
import * as BAL from './balance.js';
import * as K8 from './k8.js';                // Magic Carpet Race and Wizard Duel need a few magic hooks (k8modes.js)
import { HIT_CAP, HI, SLOW_MUL, MAX_SLOW } from './hunteritems.js';
import { BLOCKS } from './blocks.js';
import { loadGold } from './storelogic.js';
import { renderStore } from './storeui.js';

// ---------- the modes ----------
export const PLAYS = [
  { id: 'normal', name: 'Normal', mp: false, desc: 'Just play. Coins, daily challenges and trophies are on in every mode.' },
  { id: 'treasure', name: 'Treasure Hunt', mp: false, desc: '5 hidden treasure chests near spawn. Follow the clues to find them all!' },
  { id: 'race', name: 'Race', mp: false, desc: 'A race track by spawn: 3 laps, checkpoints in order, best time saved.' },
  { id: 'seek', name: 'Hide and Seek', mp: true, desc: 'Multiplayer: one seeker counts to 30, then tags the hiders. Tagged hiders become seekers.' },
  { id: 'contest', name: 'Building Contest', mp: false, desc: 'Build on your own 16 x 16 plot, then everyone votes with the 1-5 keys.' },
  { id: 'snow', name: 'Snowball Fight', mp: true, desc: 'Multiplayer: red against blue in a snow fort arena. First team to 20 hits wins.' },
  { id: 'team', name: 'Team Battle', mp: true, desc: 'Multiplayer: Red against Blue, any team sizes. Peace time first to build bases and traps, then fight. Most points wins.' },
];
// Modes you can pick: the multiplayer-only ones are left out of Singleplayer.
PLAYS.push({ id: 'trust', name: 'Who Can You Trust?', mp: true, desc: 'Multiplayer: lightbulb robots on a spaceship. Allies do jobs, Foes secretly kill, Death Stalkers and Deafling are hiding too. Report bodies, meet, vote! Robot AIs fill empty seats.' });
PLAYS.push(...K9_MODES);                       // K9 games: Football, Basketball, Golf, Bowling, Obstacle Course, Racing, Fishing, Dive, Fireworks, Talent Show (k9game.js)
PLAYS.push(...MGL.MINI);                       // Parkour, TNT Run, Spleef, King of the Hill, Zombie Waves, Boss Rush, Scavenger Hunt, Story (minigames.js)
export const playsFor = multiplayer => PLAYS.filter(p => multiplayer || !p.mp);
export const CONTEST_MINUTES = [5, 10, 15];
export const PLAY_IDS = PLAYS.map(p => p.id);

// ---------- small helpers (also used by the tests) ----------
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
// North is -z and east is +x, like the player's view at yaw 0.
export function compass(dx, dz) {
  const a = Math.atan2(dx, -dz);
  return DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}
const rnd = (...n) => S.hash01(...n);

// ---------- treasure spots and clues ----------
export const TREASURES = 5;
const KINDS = ['ground', 'tree', 'buried', 'cave', 'buried'];

// Can a chest of this kind go in this column? Returns where, or null.
function columnSpot(kind, x, z) {
  const sy = surfaceY(x, z), top = getBlock(x, sy, z);
  if (sy <= SEA) return null;
  if (kind === 'tree') return top === B.LEAVES ? { x, y: sy + 1, z, sy } : null;
  if (top === B.LEAVES || top === B.CACTUS || top === B.WOOD) return null;
  if (kind === 'ground') return getBlock(x, sy + 1, z) === 0 ? { x, y: sy + 1, z, sy } : null;
  if (kind === 'buried') return sy >= 9 ? { x, y: sy - 3, z, sy } : null;
  for (let y = sy - 4; y > 5; y--) {                       // cave: an air pocket with a floor
    if (getBlock(x, y, z) === 0 && getBlock(x, y + 1, z) === 0 && isSolid(x, y - 1, z)) return { x, y, z, sy };
  }
  return null;
}

// Look around (x, z) for a column that suits this kind. Trees: the tallest one close by.
function findSpot(kind, tx, tz) {
  if (kind === 'tree') {
    let best = null;
    for (let dx = -36; dx <= 36; dx += 2) for (let dz = -36; dz <= 36; dz += 2) {
      const s = columnSpot('tree', Math.round(tx + dx), Math.round(tz + dz));
      if (s && (!best || s.y > best.y)) best = s;
    }
    return best;
  }
  for (let r = 0; r <= 36; r += 3) {
    for (let a = 0; a < 8; a++) {
      const s = columnSpot(kind, Math.round(tx + Math.cos(a * Math.PI / 4) * r), Math.round(tz + Math.sin(a * Math.PI / 4) * r));
      if (s) return s;
    }
  }
  return null;
}

// What the clue says about a spot: its biome, whether water is close, whether it is high or low.
function describeSpot(s) {
  let water = false;
  for (let dx = -8; dx <= 8 && !water; dx += 2) for (let dz = -8; dz <= 8 && !water; dz += 2) {
    for (let y = SEA - 1; y <= SEA; y++) if (getBlock(s.x + dx, y, s.z + dz) === B.WATER) water = true;
  }
  return { biome: BIOME_NAMES[biomeAt(s.x, s.z)], water, high: s.sy >= 30, low: s.sy <= SEA + 3 };
}

// The 5 treasure spots for a world, the same every time for the same seed and spawn point, all within 150 blocks.
export function treasureSpots(seed, spawn) {
  const out = [];
  const base = rnd(seed, 1) * Math.PI * 2, shift = Math.floor(rnd(seed, 2) * KINDS.length);
  for (let i = 0; i < TREASURES; i++) {
    const kind = KINDS[(i + shift) % KINDS.length];
    const a = base + i * Math.PI * 2 / TREASURES + (rnd(seed, 10 + i) - 0.5) * 0.5;
    const d = 45 + rnd(seed, 20 + i) * 85;                     // 45 to 130 blocks, so a spot can wander ~20 and stay within 150
    const tx = spawn.x + Math.cos(a) * d, tz = spawn.z + Math.sin(a) * d;
    let spot = findSpot(kind, tx, tz), type = kind;
    if (!spot) { type = 'ground'; spot = findSpot('ground', tx, tz); }
    if (!spot) { type = 'buried'; spot = findSpot('buried', tx, tz); }
    if (!spot) {                                               // nothing but sea: a chest on the sea floor
      const x = Math.round(tx), z = Math.round(tz), sy = surfaceY(x, z);
      type = 'ground';
      spot = { x, y: sy + 1, z, sy };
    }
    out.push({ ...spot, type, land: describeSpot(spot) });
  }
  return out;
}

// One clue, given from `from` (the spawn point for the first clue, else the last chest).
export function clueText(spot, from, first) {
  const dx = spot.x - from.x, dz = spot.z - from.z;
  const d = Math.hypot(dx, dz), dist = Math.max(10, Math.round(d / 10) * 10);
  const band = d < 40 ? 'a short walk' : d < 80 ? 'a fair walk' : d < 120 ? 'a long walk' : 'a very long walk';
  const lead = {
    ground: 'Look out in the open',
    tree: first ? 'Look for the tallest tree' : 'Look in the top of a tall tree',
    buried: 'Dig for treasure',
    cave: 'Explore underground',
  }[spot.type] || 'Look around';
  const how = { ground: '', tree: ' Look up!', buried: ' It is buried: dig down!', cave: ' Dig down into a cave!' }[spot.type] || '';
  const l = spot.land;
  const bits = [`in the ${l.biome}`];
  if (l.water) bits.push('near water');
  if (l.high) bits.push('on high ground'); else if (l.low) bits.push('close to sea level');
  return `${lead} ${compass(dx, dz)} of ${first ? 'spawn' : 'the last chest'}: ${band}, about ${dist} blocks. It is ${bits.join(', ')}.${how}`;
}

// ---------- race track ----------
export const LAPS = 3;
// Where the track goes: a rectangle loop east of spawn. The finish line is in the middle of the south side
// and runners go east (counter-clockwise from above). Checkpoints are at the middle of the other 3 sides.
export function raceLayout(spawn) {
  const hx = 18, hz = 12;
  const cx = spawn.x + 30, cz = spawn.z;
  // axis = the way the arch's bar runs: on the east and west sides the track runs north-south, so the bar runs along x
  const cps = [
    { x: cx + hx, z: cz, axis: 'x', name: 'Checkpoint 1' },     // east side
    { x: cx, z: cz - hz, axis: 'z', name: 'Checkpoint 2' },     // north side
    { x: cx - hx, z: cz, axis: 'x', name: 'Checkpoint 3' },     // west side
  ];
  return { cx, cz, hx, hz, y0: spawn.y - 1, cps, finish: { x: cx, z: cz + hz, axis: 'z', name: 'Finish' } };
}

// The middle line of the track, in running order, starting at the finish line. It is a closed loop.
export function racePath(L) {
  const out = [];
  for (let x = L.cx; x < L.cx + L.hx; x++) out.push([x, L.cz + L.hz]);           // east along the south side
  for (let z = L.cz + L.hz; z > L.cz - L.hz; z--) out.push([L.cx + L.hx, z]);    // north along the east side
  for (let x = L.cx + L.hx; x > L.cx - L.hx; x--) out.push([x, L.cz - L.hz]);    // west along the north side
  for (let z = L.cz - L.hz; z < L.cz + L.hz; z++) out.push([L.cx - L.hx, z]);    // south along the west side
  for (let x = L.cx - L.hx; x < L.cx; x++) out.push([x, L.cz + L.hz]);           // east back to the line
  return out;
}

// The block the track has at x, z (0 = not on the track): 3 wide, red and blue stripes in the middle, yellow edges.
export function trackBlock(L, x, z) {
  const ex = Math.abs(x - L.cx), ez = Math.abs(z - L.cz);
  const d = Math.max(ex - L.hx, ez - L.hz);
  if (Math.abs(d) > 1 || ex > L.hx + 1 || ez > L.hz + 1) return 0;
  // the finish line: a black and white check across the track, 2 deep
  if ((x === L.cx || x === L.cx + 1) && z >= L.cz + L.hz - 1 && z <= L.cz + L.hz + 1) return (x + z) % 2 === 0 ? B.BLACK_BLOCK : B.SNOW;
  if (Math.abs(d) === 1) return B.YELLOW_BLOCK;
  return Math.floor((x + z) / 3) % 2 === 0 ? B.RED_BLOCK : B.BLUE_BLOCK;
}

// An arch over the track: [x, y, z, block] for 2 pillars and a bar, centred on the point.
export function archBlocks(L, a) {
  const out = [];
  const finish = a.name === 'Finish';
  const side = [-2, 2];
  for (const s of side) for (let h = 1; h <= 4; h++) {
    out.push(a.axis === 'x' ? [a.x + s, L.y0 + h, a.z, finish ? B.BLACK_BLOCK : B.YELLOW_BLOCK] : [a.x, L.y0 + h, a.z + s, finish ? B.BLACK_BLOCK : B.YELLOW_BLOCK]);
  }
  for (let s = -2; s <= 2; s++) {
    const id = finish ? (s % 2 === 0 ? B.SNOW : B.BLACK_BLOCK) : B.YELLOW_BLOCK;
    out.push(a.axis === 'x' ? [a.x + s, L.y0 + 5, a.z, id] : [a.x, L.y0 + 5, a.z + s, id]);
  }
  return out;
}

// ---------- building plots and the snow arena ----------
export const PLOT = 16, PLOT_GAP = 4;
// Plot number `i` (0, 1, 2, ...): a 16 x 16 square, in a row going east, south of spawn.
export const plotRect = (spawn, i) => ({ x0: spawn.x + 6 + i * (PLOT + PLOT_GAP), z0: spawn.z + 26, y0: spawn.y - 1, i });
export const SNOW_GOAL = 20;
// The snow arena: 48 x 24, a fort at each end (red west, blue east), west of spawn.
export function arenaLayout(spawn) {
  const cx = spawn.x - 40, cz = spawn.z;
  return { cx, cz, hx: 24, hz: 12, y0: spawn.y - 1, red: { x: cx - 20, z: cz }, blue: { x: cx + 20, z: cz } };
}

// ---------- world editing helpers ----------
const put = (x, y, z, id) => { if (y >= 0 && y < H && getBlock(x, y, z) !== id) setBlock(x, y, z, id); };

// Level a rectangle: ground at y0 (top block `top`), air above, solid underneath.
function flatten(x0, z0, x1, z1, y0, top = B.GRASS) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    for (let y = Math.min(H - 1, y0 + 24); y > y0; y--) put(x, y, z, 0);
    put(x, y0, z, top);
    for (let y = y0 - 1; y > Math.max(0, y0 - 14); y--) {
      const id = getBlock(x, y, z);
      if (isSolid(x, y, z) && id !== B.LEAVES) break;
      put(x, y, z, B.DIRT);
    }
  }
}

function buildTrack(L) {
  flatten(L.cx - L.hx - 4, L.cz - L.hz - 4, L.cx + L.hx + 4, L.cz + L.hz + 4, L.y0);
  for (let x = L.cx - L.hx - 1; x <= L.cx + L.hx + 1; x++) for (let z = L.cz - L.hz - 1; z <= L.cz + L.hz + 1; z++) {
    const id = trackBlock(L, x, z);
    if (id) put(x, L.y0, z, id);
  }
  for (const a of [...L.cps, L.finish]) for (const [x, y, z, id] of archBlocks(L, a)) put(x, y, z, id);
}

function buildPlot(r) {
  flatten(r.x0, r.z0, r.x0 + PLOT - 1, r.z0 + PLOT - 1, r.y0);
  for (let k = 0; k < PLOT; k++) for (const [x, z] of [[r.x0 + k, r.z0], [r.x0 + k, r.z0 + PLOT - 1], [r.x0, r.z0 + k], [r.x0 + PLOT - 1, r.z0 + k]]) put(x, r.y0, z, B.STONE_BRICKS);
}

function buildArena(A) {
  flatten(A.cx - A.hx - 2, A.cz - A.hz - 2, A.cx + A.hx + 2, A.cz + A.hz + 2, A.y0, B.SNOW);
  const wall = (x, z, h) => { for (let y = 1; y <= h; y++) put(x, A.y0 + y, z, B.SNOW); };
  for (let x = A.cx - A.hx; x <= A.cx + A.hx; x++) { wall(x, A.cz - A.hz, 2); wall(x, A.cz + A.hz, 2); }
  for (let z = A.cz - A.hz; z <= A.cz + A.hz; z++) { wall(A.cx - A.hx, z, 2); wall(A.cx + A.hx, z, 2); }
  for (const [fort, dir, id] of [[A.red, 1, B.RED_BLOCK], [A.blue, -1, B.BLUE_BLOCK]]) {
    for (let dz = -5; dz <= 5; dz++) wall(fort.x - dir * 3, fort.z + dz, 3);        // back wall
    for (let k = -2; k <= 2; k++) { wall(fort.x + k * dir, fort.z - 5, 3); wall(fort.x + k * dir, fort.z + 5, 3); }   // side walls
    for (let k = -1; k <= 1; k++) wall(fort.x + 4 * dir, fort.z + k * 4, 1 + (k === 0 ? 1 : 0));   // low front cover
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(fort.x + dx, A.y0, fort.z + dz, id);
  }
  for (const [mx, mz] of [[-6, -6], [6, 6], [-6, 6], [6, -6], [0, 0], [0, 7], [0, -7]]) {   // snow mounds in the middle
    for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) wall(A.cx + mx + dx, A.cz + mz + dz, 2);
  }
}

// ---------- state ----------
let ctx = null;              // game hooks from main.js
let play = 'normal';         // the mode being played
let st = null;               // this world's saved numbers (shop.js)
let seed = 0, mp = false, worldId = '', spawn = null, meta = null;
let dirty = false, saveT = 0;
let popText = '', popT = 0;  // "+5" next to the coin counter
let T = null, R = null, HS = null, BC = null, SB = null, TM = null, MG = null, TR = null;
const classicOn = () => !!meta && meta.cl === true;       // Classic Minecraft rules (mclike.js)
let LO = HK.defaultChoice(), loGiven = false;   // the Hunter Loadout picks, and whether this round's gear was handed out
let U = UP.newUpgrades(), upDay = 0;       // Team Battle upgrades (players only) and the last day points were given for   // one per mode: only the one in use is set
const projectiles = [], particles = [];
let throwCd = 0;

const el = id => (typeof document === 'undefined' ? null : document.getElementById(id));
const setText = (id, t) => { const e = el(id); if (e && e.textContent !== t) e.textContent = t; };
const now = () => Date.now();
const me = () => (mp ? (ctx.myPeer() || 'me') : 'me');
const nameOfPeer = peer => {
  if (peer === me()) return ctx.name();
  const p = ctx.players().find(x => x.peer === peer);
  return p ? p.name : 'Someone';
};
const markDirty = () => { dirty = true; };
function send(msg) { if (mp) ctx.send(msg); }

// ---------- called by main: set up and tear down ----------
// `c`: { scene, toast, chat, addItem, countItem, consumeHeld, pos, eye, look, yaw, tp, setView, setFlying, gamemode,
//        setMode, softHit, heal, changeBlock, rebuild, active, mobRay, hitMob, sendHit, name, myPeer, players, send, spawn }
export function init(c) { ctx = c; }

export function start(m, multiplayer) {
  meta = m;
  play = PLAY_IDS.includes(m.play) ? m.play : 'normal';
  if (!multiplayer && PLAYS.find(p => p.id === play).mp) play = 'normal';
  mp = !!multiplayer;
  worldId = m.id;
  seed = m.seed;
  st = S.loadState(worldId);
  spawn = (!mp && st.spawn) || ctx.spawn();
  if (!mp) st.spawn = { x: spawn.x, y: spawn.y, z: spawn.z };
  clearFlagFx();
  if (TR) TR.destroy();
  if (teamPick) teamPick.hide();
  picking = false;
  T = R = HS = BC = SB = TM = MG = TR = null;
  projectiles.length = 0; particles.length = 0;
  throwCd = 0;
  st.built = st.built || {};
  ({ treasure: startTreasure, race: startRace, seek: startSeek, contest: startContest, snow: startSnow, team: startTeam, trust: startTrust }[play] || (MGL.MINI_IDS.includes(play) || K9_MODE_IDS.includes(play) ? startMini : () => {}))();
  markDirty();
  save();
}

export function stop() {
  save();
  for (const p of projectiles) ctx.scene.remove(p.mesh);
  for (const p of particles) ctx.scene.remove(p.mesh);
  projectiles.length = 0; particles.length = 0;
  if (BC && BC.prevMode) ctx.setMode(BC.prevMode);
  clearFlagFx();
  if (voteScreen) voteScreen.render(null);
  if (teamPick) teamPick.hide();
  picking = false;
  if (TR) TR.destroy();
  T = R = HS = BC = SB = TM = MG = TR = null;
  play = 'normal';
  for (const id of ['modeBig', 'modeDark']) { const e = el(id); if (e) e.hidden = true; }
  setText('hudMode', '');
  const sp = el('shopPanel'); if (sp) sp.hidden = true;
  st = null;
}

function save() {
  if (st && worldId) S.saveState(worldId, st);
  dirty = false;
}

// ---------- coins ----------
export function giveCoins(n, why) {
  if (!st || n <= 0) return;
  st.coins += n;
  popText = `+${n}`; popT = 2.5;
  markDirty();
  if (why) ctx.chat(`🪙 +${n} coins: ${why}`);
}
export const coins = () => (st ? st.coins : 0);
export const hasCoins = () => !!st;
// Pay `n` coins. Returns false (and takes nothing) when you do not have that many.
export function spendCoins(n) {
  if (!st || !(n > 0) || !(st.coins >= n)) return false;
  st.coins -= n;
  markDirty();
  save();
  return true;
}

// ---------- the small game modes (minigames.js) ----------
function startMini() {
  MG = (K9_MODE_IDS.includes(play) ? K9G.create : MGL.create)(play, {
    put, flatten, surfaceY, getBlock, hash01: S.hash01, seed, spawn, st, mp, now, me, fmtTime: S.fmtTime,
    tp: (x, y, z) => ctx.tp(x, y, z), pos: () => ctx.pos(), dead: () => ctx.dead(),
    chat: t => ctx.chat(t), toast: (a, b) => ctx.toast(a, b),
    giveCoins: (n, why) => giveCoins(n, why),
    trophy: key => { S.awardTrophy('wins', key); markDirty(); },
    send, players: () => ctx.players(), countItem: id => ctx.countItem(id), addItem: id => ctx.addItem(id),
    spawnMob: (key, x, y, z) => ctx.spawnMob(key, x, y, z), mobCount: key => ctx.mobCount(key),
    k8: { carpet: () => K8.carpet(), kit: () => K8.duelKit(), onCast: fn => K8.setCastListener(fn) },
  });
  MG.start();
  ctx.rebuild();
}

// ---------- Who Can You Trust? (trustgame.js, rules in trustsim.js) ----------
function startTrust() {
  TR = TRG.create({
    scene: ctx.scene, me, name: () => ctx.name(), players: () => ctx.players(), send, toast: (a, b) => ctx.toast(a, b), chat: t => ctx.chat(t),
    tp: (x, y, z) => ctx.tp(x, y, z), pos: () => ctx.pos(), spawn, put, flatten, rebuild: () => ctx.rebuild(), now,
    rightHeld: () => ctx.rightHeld(), setSelfLook: l => ctx.setSelfLook(l), rng: Math.random, keyOf: c => (ctx.keyOf ? ctx.keyOf(c) : c.replace(/^Key/, '')),
  }, { n: meta.tn, foes: meta.tf, roles: meta.tr });
  TR.askHost();                                    // somebody may be playing already: ask them what is going on
}
export const trust = () => TR;
// Keys, right-click and so on for main.js: true when this mode used them.
export const trustKey = code => !!TR && TR.key(code);
export const trustKeyUp = code => { if (TR) TR.keyUp(code); };
export const trustRight = () => !!TR && TR.rightClick();
export const trustFlies = () => !!TR && TR.flies();
export const noclip = () => !!TR && TR.noclip();
export const chatMuted = () => !!TR && TR.active();                  // no free-text chat during the round
export const trustHides = peer => !!TR && TR.hides(peer);
export const controlLines = () => (TR && TR.active() ? TRG.KEY_LINES : null);

// ---------- Team Battle ----------
// The rules are in teambattle.js; this wires them to the room and the game.
// With "My team" on Auto you first pick a team on a big screen (teampickui.js); the battle (and the Captain vote) starts after that.
let teamPick = null, picking = false;
function startTeam() {
  if (meta.team === 'r' || meta.team === 'b') { joinTeam(meta.team); return; }
  if (!teamPick) teamPick = createTeamPick();
  picking = true;
  teamPick.show(want => { picking = false; if (play === 'team' && !TM) joinTeam(want); });
}
function teamCounts() {
  const c = { r: 0, b: 0 };
  for (const p of ctx.players()) if (!p.isMe && (p.tm === 'r' || p.tm === 'b')) c[p.tm]++;
  return c;
}
function joinTeam(want) {
  TM = TBL.createTeamBattle({
    now, me, name: () => ctx.name(), players: () => ctx.players(), send,
    chat: t => ctx.chat(t), toast: (a, b) => ctx.toast(a, b),
    clearItems: () => ctx.clearItems(),
    setRole: r => ctx.setRole(r),
    resetMe: () => { ctx.resetMe(); U = UP.newUpgrades(); upDay = 0; loGiven = false; slowT = 0; },       // a new round: upgrades start over
    roleSetup: () => ctx.roleSetup(),
    eliminate: why => ctx.eliminate(why),
    voteUi: voteUi(), pos: () => ctx.pos(),
    g: ctfWorld,
    onWin: w => {
      if (TM.team() !== w || TM.isOut()) return;
      giveCoins(30, 'your team won the Team Battle');
      S.awardTrophy('wins', 'team');
    },
  });
  TM.start({ gd: meta.tgd, pd: meta.tpd, want, hf: meta.thf, bt: meta.tbt, min: meta.cm });
}
// The Captain vote screen (captainvoteui.js): one for the whole page, made the first time a Team Battle starts.
let voteScreen = null;
function voteUi() {
  if (!voteScreen) voteScreen = createVoteUI({ vote: peer => { if (TM) TM.vote(peer); }, color: peer => (ctx.lookColor ? ctx.lookColor(peer) : '#888') });
  return voteScreen;
}
const gm = () => (TM && TM.game()) || null;            // Capture the Flag or Hide and Seek (teams), null in Survive
const survive = () => !!TM && TM.type() === 'survive';
// ----- Capture the Flag: the world side (teamgames.js decides what happens) -----
let flagFx = { r: null, b: null };
function clearFlagFx() { for (const t of ['r', 'b']) { if (flagFx[t]) ctx.scene.remove(flagFx[t]); flagFx[t] = null; } }
// How flat and dry the ground is around x, z: the highest and lowest surface of a 9 x 9 square (every 2 blocks).
function probeSite(x, z) {
  let lo = Infinity, hi = -Infinity;
  for (let dx = -4; dx <= 4; dx += 2) for (let dz = -4; dz <= 4; dz += 2) { const y = surfaceY(x + dx, z + dz); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return { land: lo > SEA, range: hi - lo };
}
// Pick both flag sites from the seed, level the ground and build the pedestals (every window builds the same ones).
function buildCtfSites() {
  const at = TG.pickSites(seed, spawn, probeSite), out = {};
  for (const t of ['r', 'b']) {
    const { x, z } = at[t], y0 = Math.max(surfaceY(x, z), SEA + 1);
    flatten(x - 4, z - 4, x + 4, z + 4, y0);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(x + dx, y0 + 1, z + dz, dx === 0 && dz === 0 ? (t === 'r' ? B.RED_BLOCK : B.BLUE_BLOCK) : B.STONE_BRICKS);
    out[t] = { x: x + 0.5, z: z + 0.5, y: y0 + 2 };
  }
  ctx.rebuild();
  return out;
}
// Show each flag where it stands (at home or dropped); a carried flag is on the carrier's back instead.
function showFlags(s) {
  for (const t of ['r', 'b']) {
    if (!flagFx[t]) { flagFx[t] = makeFlag(t); ctx.scene.add(flagFx[t]); }
    const f = s.flags[t];
    flagFx[t].visible = !f.by;
    flagFx[t].position.set(f.x, f.y, f.z);
  }
}
const ctfWorld = {
  sites: buildCtfSites, fx: showFlags, pos: () => ctx.pos(), dead: () => ctx.dead(), tp: (x, y, z) => ctx.tp(x, y, z),
  groundY: (x, z) => surfaceY(Math.floor(x), Math.floor(z)) + 1,
  topUp: list => { for (const [id, n] of list) for (let k = 0; k < n; k++) ctx.addItem(id); },
  count: id => ctx.countItem(id), ids: () => ({ ...ctx.ids(), BOW: FI.BOW }),
};
export const teamBattle = () => TM;
export const snowFightOn = () => !!SB && SB.state === 'play';       // K2 turrets do 1 damage in a Snowball Fight
export const isCaptain = () => !!TM && TM.isCaptain();
// The Captain vote screen is up: the game waits (main.js ignores keys, movement and mining).
export const voteBlocking = () => !!st && (picking || (!!TM && TM.voteBlocking()));        // the team pick screen blocks the same way
export const scoreLines = () => (TM ? TM.scoreLines() : []);
// Peace time (or before the start): players may pick another character.
export const canRepick = () => !!TM && ['lobby', 'peace'].includes(TM.phase());
// ----- upgrades: Team Battle players start as Babies and grow (see upgrades.js). Hunters are Ultra Hunters instead. -----
const eff = () => (survive() && TM.started() && TM.role() === 'player' ? UP.effects(U) : null);
export const maxHealth = () => { const e = eff(); return e ? e.maxHp : 20; };
export const speedMul = () => { const e = eff(); return (e ? e.speedMul : 1) * (gearSpecial().speedMul || 1) * (slowT > 0 ? SLOW_MUL : 1) * (gm() && gm().speedMul ? gm().speedMul() : 1); };
export const canSprint = () => { const e = eff(); return e ? e.canSprint : true; };
export const damageMul = () => { const e = eff(); return e ? e.damageMul : 1; };
export const knockMul = () => { const e = eff(); return (e ? e.knockMul : 1) * (gearSpecial().knockMul || 1); };
export const takeMul = () => { const e = eff(); return e ? e.takeMul : 1; };
export const armorSlots = () => { const e = eff(); return e ? e.armorSlots : 4; };
export const jumpMul = () => { const e = eff(); return e ? e.jumpMul : 1; };
export const legendHit = () => { const e = eff(); return e && e.legend ? e.meleeDamage : 0; };
export const regen = () => { const e = eff(); return e ? e.regen : 0; };
export const bodySize = () => { const e = eff(); return e ? e.size : 1; };
export const classic = classicOn;
export const upgradesOn = () => survive() && !classicOn();
function addPoints(base) {
  if (eff() && !TM.isOut() && TM.phase() !== 'over') UP.earn(U, base);
}
// Presence for other players: stage (size, Baby badge), Stealth level.
function upgradePresence(out) {
  const e = eff();
  if (!e) return;
  out.sg = e.stage;
  if (e.stealth) out.su = e.stealth;
  if (e.hideTag) out.hd = 1;
}
// The Light-Speed Bow hit a player. True when Team Battle handled it (the damage is capped like every hit).
export function shootPlayer(peer, dmg) {
  if (!ctx || !st || play !== 'team' || !TM) return false;
  if (TM.mayHit(peer)) ctx.sendHit(peer, Math.min(HIT_CAP, dmg));
  return true;
}
// ----- Hunter Loadout: hunters pick their gear in peace time; it is handed out when peace time ends -----
// The special of the armour set this hunter wears (Shadow, Storm, Frost), once the gear has been handed out.
const gearSpecial = () => (TM && TM.role() === 'hunter' && loGiven && !classicOn() ? HK.specialOf(LO.armor) : {});
let slowT = 0;                                  // seconds of slowness left (Frost armour, Ice Bow)
export const slowed = () => slowT > 0;
const sendSlow = (peer, secs) => { if (peer) send({ k: 'sl', to: peer, t: secs }); };
export const slowPeer = sendSlow;
export const quietMul = () => gearSpecial().visible || 1;
// Weapon numbers for what a hunter holds (hunterkit.js); other players and modes use the normal ones.
const gearOn = () => !!TM && play === 'team' && TM.role() === 'hunter';
const heldStats = () => (classicOn() && CL.classicWeaponStats(ctx.heldId(), ctx.ids(), BAL)) || HK.weaponStats(ctx.heldId());
export const swingCd = base => (gearOn() ? heldStats().cd : base);
export const reachBonus = () => (gearOn() ? heldStats().reach : 0);
// Scythe: one swing hits every enemy in front of you in a 90 degree arc (3.5 blocks). True when it hit someone.
export function scytheSweep() {
  if (!gearOn() || ctx.heldId() !== HI.SCYTHE) return false;
  const w = HK.weaponStats(HI.SCYTHE), me0 = ctx.pos(), look = ctx.look();
  let hit = false;
  for (const o of ctx.players()) {
    if (o.isMe || !Number.isFinite(o.x) || Math.abs(o.y - me0.y) > 2.5 || !TM.mayHit(o.peer)) continue;
    if (!HK.inSweep(look, o.x - me0.x, o.z - me0.z, w.sweep, w.arc)) continue;
    ctx.sendHit(o.peer, Math.min(HIT_CAP, w.dmg));
    hit = true;
  }
  return hit;
}
// Radar Compass in hand: a line pointing at the nearest other player (any team) as an arrow, a compass letter and the distance.
export function radarHint(id) {
  if (id !== HI.RADAR_COMPASS || !ctx) return '';
  const p = ctx.pos(), look = ctx.look();
  let best = null, bd = Infinity;
  for (const o of ctx.players()) {
    if (o.isMe || !Number.isFinite(o.x) || o.ot) continue;
    const d = Math.hypot(o.x - p.x, o.z - p.z);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return '🧭 Radar: nobody else around';
  return `🧭 ${best.name} is ${HK.arrowFor(look, best.x - p.x, best.z - p.z)} ${Math.round(bd)} blocks away`;
}
export const canLoadout = () => !!TM && TM.role() === 'hunter' && !loGiven && !TM.isOut();
export const fireImmune = () => !!TM && TM.started() && TM.role() === 'hunter' && loGiven && LO.armor === 'dragon' && !classicOn();
function updateLoadout() {
  if (!TM.started() || TM.role() !== 'hunter' || TM.isOut() || loGiven || TM.phase() !== 'battle') return;
  loGiven = true;
  ctx.giveKit(classicOn() ? CL.classicKit(LO, ctx.ids()) : HK.kitFor(LO, ctx.ids()));
  closeLoadout();
  ctx.toast('🎯 Hunter gear!', 'Peace time is over. Your loadout is in your inventory.');
}
export function openLoadout() {
  const panel = el('loadPanel');
  if (!panel || !canLoadout()) return;
  try { document.exitPointerLock(); } catch (e) { /* not locked */ }
  renderLoadout();
  panel.hidden = false;
}
export function closeLoadout() { const p = el('loadPanel'); if (p) p.hidden = true; }
function renderLoadout() {
  const box = el('loadList'), info = el('loadInfo');
  if (!box) return;
  box.innerHTML = '';
  const show = o => { if (info) info.textContent = o ? `${o.name}: ${o.desc}` : 'Pick one in each column. Move the mouse over an option to read about it. Netherite tools and 16 steaks are always included. You get everything when peace time ends.'; };
  if (classicOn()) LO = CL.cleanClassicChoice(LO);
  for (const slot of classicOn() ? CL.CLASSIC_SLOTS : HK.SLOTS) {
    const col = document.createElement('div');
    col.className = 'col';
    const h = document.createElement('div');
    h.className = 'note';
    h.textContent = slot.name;
    col.appendChild(h);
    for (const o of slot.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = LO[slot.id] === o.id ? 'on' : '';
      b.textContent = `${LO[slot.id] === o.id ? '✔ ' : ''}${o.name}`;
      b.title = o.desc;
      b.addEventListener('mouseenter', () => show(o));
      b.addEventListener('mouseleave', () => show(null));
      b.addEventListener('click', ev => { ev.stopPropagation(); LO[slot.id] = o.id; renderLoadout(); show(o); });
      col.appendChild(b);
    }
    box.appendChild(col);
  }
  show(null);
}
// ----- peace time rules (peace.js, Survive): enemies can't see or track each other, no following -----
export const peaceHides = peer => (!!TM && TM.peaceHides(peer)) || trustHides(peer);
export const peaceMove = (prev, now, dim) => (TM && dim === 'overworld' ? TM.peaceMove(prev, now, dim) : null);
export const spectating = () => !!TM && TM.isOut();
// Capture the Flag: after a defeat you are back at your team spawn after 5 seconds (not hardcore) with the basic kit.
export const respawnSeconds = () => (gm() && gm().type === 'ctf' && TM.started() && TM.phase() !== 'over' ? TG.RESPAWN_S : 0);
export const teamSpawn = () => (gm() && gm().respawnAt ? gm().respawnAt() : null);
export const onRespawn = () => { if (gm() && gm().topUp && TM.started()) gm().topUp(); };
// Is this player (a row of players()) on the other team? Used for arrows, tracking and the hit rules of every Team Battle type.
export const isEnemy = o => !!TM && TM.team() && (o.tm === 'r' || o.tm === 'b') && o.tm !== TM.team();
// Defeated: true when that makes the player a spectator (Team Battle is always hardcore once it has started).
export const onDeath = () => !!TM && TM.died();
export function tagPrefix(peer) {
  if (!TM) return '';
  const p = peer === me() ? null : ctx.players().find(x => x.peer === peer);
  const baby = peer === me() ? (eff() && eff().baby) : !!(p && p.sg === 0 && p.role === 'player');
  return (baby ? '🍼 ' : '') + TM.tagPrefix(peer);
}
// "Red" / "Blue" with 👑 / ⭐ for a row of the player list.
export function teamLabel(row) {
  if (!TM || (row.tm !== 'r' && row.tm !== 'b')) return '';
  const tp = TM.tagPrefix(row.peer).trim();
  const job = tp ? `${tp} ${tp === '👑' ? 'Captain' : 'Deputy'}` : '';
  return `${TBL.TEAMS[row.tm].name}${survive() ? (row.role === 'hunter' ? ' Hunter' : ' Player') : ''}${row.ot ? ' (out)' : ''} ${job}`.trim();
}
// Chat commands: /captain <name>, /deputy <name> (the Captain hands a job over), /banish <name> (the Captain puts a teammate out for the round), /ping (the Captain pings the team), /t <message> (team chat). Returns lines to show, or null if not ours.
export function chatCommand(text) {
  const m = /^\/(captain|deputy|banish|ping|t|team)\b\s*(.*)$/i.exec(text);
  if (!m) return null;
  if (TR) return ['Team chat is off in Who Can You Trust? Use the buttons in meetings.'];
  if (!TM) return ['Team commands only work in a Team Battle.'];
  const cmd = m[1].toLowerCase();
  if (cmd === 'captain' || cmd === 'deputy') return [TM.setRole(cmd, m[2])];
  if (cmd === 'banish') return [TM.banish(m[2])];
  if (cmd === 'ping') return [TM.ping()];
  if (TM.isOut()) return ["You're out, so you can't use team chat. Normal chat still works."];
  if (!m[2].trim()) return ['Use /t <message> to talk to your team only.'];
  ctx.teamChat(m[2].trim());
  return [`<${ctx.name()}> [team] ${m[2].trim()}`];
}

// ---------- Treasure Hunt ----------
function startTreasure() {
  if (!st.treasure || !Array.isArray(st.treasure.spots) || st.treasure.spots.length !== TREASURES) {
    st.treasure = { spots: treasureSpots(seed, spawn), found: [], started: false };
  }
  T = st.treasure;
  T.spots.forEach((s, i) => { if (!T.found.includes(i)) put(s.x, s.y, s.z, B.TREASURE_CHEST); });
  ctx.rebuild();
  if (!T.started) {
    T.started = true;
    ctx.addItem(I.CLUE_SCROLL);
    ctx.toast('🗺️ Treasure Hunt!', `Clue 1: ${currentClue()} (Right-click the Clue Scroll to read it again.)`);
  }
}
const nextTreasure = () => T.spots.findIndex((s, i) => !T.found.includes(i));
function currentClue() {
  const i = nextTreasure();
  if (i < 0) return 'You found them all!';
  return clueText(T.spots[i], i === 0 ? spawn : T.spots[i - 1], i === 0);
}

// Loot for chest `i`: some coins and a few things, the same for the same chest.
function treasureLoot(i) {
  const r = n => rnd(seed, 300 + i, n);
  const loot = [[I.IRON_INGOT, 2 + Math.floor(r(1) * 4)], [I.APPLE, 2], [B.GLOWSTONE, 4]];
  if (r(2) < 0.7) loot.push([I.DIAMOND, 1 + Math.floor(r(3) * 2)]);
  if (r(4) < 0.4) loot.push([I.ENDER_PEARL, 1]);
  return loot;
}

function openTreasure(x, y, z) {
  const i = T ? T.spots.findIndex(s => s.x === x && s.y === y && s.z === z) : -1;
  ctx.changeBlock(x, y, z, B.CHEST);
  ctx.rebuild();
  const loot = i >= 0 ? treasureLoot(i) : [[I.APPLE, 1]];
  for (const [id, n] of loot) for (let k = 0; k < n; k++) ctx.addItem(id);
  giveCoins(i >= 0 ? 10 + i * 2 : 5);
  const what = loot.map(([id, n]) => `${n} ${itemName(id)}`).join(', ');
  if (i < 0) { ctx.toast('🧰 Treasure!', `Found ${what}.`); return; }
  markFound(i, true);
  ctx.toast(`🧰 Treasure ${T.found.length} of ${TREASURES}!`, `Found ${what}. ${T.found.length < TREASURES ? `Next clue: ${currentClue()}` : ''}`);
  if (T.found.length < TREASURES && ctx.countItem(I.CLUE_SCROLL) === 0) ctx.addItem(I.CLUE_SCROLL);
}

// A chest was opened (by us, or by a friend: finding treasure is a team effort).
function markFound(i, mine) {
  if (!T || T.found.includes(i)) return;
  T.found.push(i);
  markDirty();
  if (mine) send({ k: 'tr', i });
  if (T.found.length === TREASURES) {
    const t = ctx.pos();
    celebrate(t.x, t.y + 1, t.z);
    giveCoins(50, 'found all 5 treasures!');
    award('wins', 'treasure');
    ctx.toast('🎉 You found all 5 treasures!', 'Treasure Hunt complete! You earned a trophy and 50 coins.');
    ctx.chat('🏆 All 5 treasures found!');
  }
}

// Fireworks-ish: coloured specks that fly up and fall.
const SPARK_COLORS = [0xff4040, 0xffd23a, 0x40c8ff, 0x6cff6c, 0xff7cf0];
function burst(x, y, z, n = 60) {
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: SPARK_COLORS[i % SPARK_COLORS.length] }));
    mesh.position.set(x, y, z);
    ctx.scene.add(mesh);
    const a = Math.random() * Math.PI * 2, up = 4 + Math.random() * 6, out = 1 + Math.random() * 4;
    particles.push({ mesh, vel: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), life: 1.6 + Math.random() * 0.6 });
  }
}
function celebrate(x, y, z) {
  burst(x, y + 3, z);
  setTimeout(() => { if (ctx && st) burst(x + 3, y + 5, z); }, 500);
  setTimeout(() => { if (ctx && st) burst(x - 3, y + 4, z + 2); }, 1000);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vel.y -= 12 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.life -= dt;
    if (p.life <= 0) { ctx.scene.remove(p.mesh); particles.splice(i, 1); }
  }
}

// ---------- Race ----------
function startRace() {
  R = { L: raceLayout(spawn), state: 'idle', auto: !mp, idle: 0, lap: 0, cp: 0, lapStart: 0, t0: 0, goAt: 0, laps: [], order: [], hint: 0, msg: '', msgT: 0 };
  if (mp || !st.built.race) { buildTrack(R.L); st.built.race = true; ctx.rebuild(); }
  placeOnTrack(0);
  ctx.toast('🏁 Race!', mp ? 'Press Q to start the race for everyone. 3 laps, checkpoints in order.' : 'The race starts in a moment. 3 laps, checkpoints in order. Press R to restart.');
}

function placeOnTrack(slotNo) {
  const L = R.L;
  ctx.tp(L.cx - 2 - Math.floor(slotNo / 3) * 2 + 0.5, L.y0 + 1.01, L.cz + L.hz + (slotNo % 3) - 1 + 0.5);
  ctx.setView(-Math.PI / 2, 0);          // face east, the way the race goes
}

// Every player gets a starting spot by order of their name in the room.
const slotNo = () => {
  const ids = mp ? ctx.players().map(p => p.peer).sort() : ['me'];
  return Math.max(0, ids.indexOf(me()));
};

function beginRace(goAt) {
  if (!R || R.state === 'count' || R.state === 'run') return;
  const t = now();
  R.goAt = goAt > t - 1000 && goAt < t + 6000 ? goAt : t + 3000;
  R.state = 'count'; R.lap = 0; R.cp = 0; R.laps = []; R.order = [];
  placeOnTrack(slotNo());
}

function showBig(text, color = '#ffffff') {
  const e = el('modeBig');
  if (!e) return;
  e.hidden = !text;
  if (text && e.textContent !== text) e.textContent = text;
  e.style.color = color;
}

const near = (p, c, r) => Math.abs(p.x - (c.x + 0.5)) <= r && Math.abs(p.z - (c.z + 0.5)) <= r;

function updateRace(dt) {
  const L = R.L, p = ctx.pos();
  R.msgT = Math.max(0, R.msgT - dt);
  if (R.state === 'idle') {
    R.idle = ctx.active() ? R.idle + dt : 0;
    if (R.auto && R.idle > 1.5) { R.auto = false; beginRace(now() + 3000); }   // alone: start by itself
    return;
  }
  if (R.state === 'count') {
    const left = R.goAt - now();
    if (left > 0) { showBig(String(Math.ceil(left / 1000)), '#ffdd55'); return; }
    R.state = 'run'; R.t0 = R.lapStart = R.goAt; R.lap = 1; R.cp = 0;
    showBig('GO!', '#55ff55');
    setTimeout(() => { if (R && R.state === 'run') showBig(''); }, 900);
    return;
  }
  if (R.state !== 'run') return;
  if (p.y < L.y0 - 3 || p.y > L.y0 + 12) return;
  if (R.cp < L.cps.length) {
    if (near(p, L.cps[R.cp], 2.5)) { R.cp++; R.msg = `Checkpoint ${R.cp} of ${L.cps.length}!`; R.msgT = 2; }
    else {
      const wrong = L.cps.some((c, j) => j > R.cp && near(p, c, 2.5)) || (R.cp === 0 && near(p, L.finish, 2.5) && now() - R.t0 > 4000);
      R.hint = wrong ? R.hint + dt : 0;
      if (R.hint > 0.6) { R.hint = -2; R.msg = `Go through checkpoint ${R.cp + 1} first!`; R.msgT = 2.5; }
    }
  } else if (near(p, L.finish, 2.5)) {
    const t = now();
    R.laps.push(t - R.lapStart);
    R.lapStart = t; R.cp = 0;
    if (R.lap >= LAPS) finishRace(t - R.t0);
    else { R.lap++; R.msg = `Lap ${R.lap} of ${LAPS}!`; R.msgT = 2.5; }
  }
}

function finishRace(ms) {
  R.state = 'idle';
  const better = st.bestRace === null || ms < st.bestRace;
  if (better) st.bestRace = ms;
  S.recordRaceTime(ms);
  send({ k: 'rf', ms: Math.round(ms) });
  raceResult(me(), ms);
  ctx.toast('🏁 Finished!', `3 laps in ${S.fmtTime(ms)}.${better ? ' New best time!' : ` Your best is ${S.fmtTime(st.bestRace)}.`}`);
  markDirty();
}

// Someone finished (us or a friend): show the order in chat. Finishing gives coins; coming first gives more.
function raceResult(peer, ms) {
  if (!R || R.order.some(o => o.peer === peer)) return;
  R.order.push({ peer, ms });
  const place = R.order.length;
  ctx.chat(`🏁 ${place}. ${nameOfPeer(peer)}: ${S.fmtTime(ms)}`);
  if (peer !== me()) return;
  award('wins', 'race');
  giveCoins(20 + (mp ? (place === 1 ? 30 : 0) : 0), mp && place === 1 ? 'you won the race!' : 'finished the race');
}

// ---------- Hide and Seek ----------
const HIDE_MS = 30000, ROUND_MS = 300000;
function startSeek() {
  HS = { state: 'lobby', t0: 0, seekers: new Set(), hiders: new Set(), tags: {}, scores: {}, checkT: 0 };
  ctx.toast('🙈 Hide and Seek', 'Press Q to start a round. One seeker is picked. The seeker counts to 30 while everyone hides.');
}

function beginSeek(seeker, t0) {
  if (!HS || (HS.state !== 'lobby')) return;
  const ids = ctx.players().map(p => p.peer);
  if (!ids.includes(seeker)) ids.push(seeker);
  HS.seekers = new Set([seeker]);
  HS.hiders = new Set(ids.filter(id => id !== seeker));
  HS.tags = {};
  const t = now();
  HS.t0 = t0 > t - 3000 && t0 < t + 3000 ? t0 : t;
  HS.state = 'hide';
  const iAm = HS.seekers.has(me());
  ctx.chat(`🙈 ${nameOfPeer(seeker)} is the seeker! Hiders have 30 seconds.`);
  if (iAm) ctx.toast('🔍 You are the seeker!', 'Your screen is dark while the others hide. Then hit hiders to tag them.');
  else ctx.toast('🙈 Hide!', 'You have 30 seconds to hide. Your name tag is hidden. Do not get tagged!');
}

function updateSeek(dt) {
  if (HS.state === 'lobby') return;
  const t = now();
  if (HS.state === 'hide' && t >= HS.t0 + HIDE_MS) {
    HS.state = 'seek';
    ctx.toast('👀 Ready or not!', HS.seekers.has(me()) ? 'Go find them! Hit a hider to tag them.' : 'The seeker is coming!');
  }
  HS.checkT += dt;
  if (HS.checkT > 1 && HS.state === 'seek') {                  // drop players who left
    HS.checkT = 0;
    const here = new Set(ctx.players().map(p => p.peer));
    for (const id of [...HS.hiders]) if (!here.has(id)) HS.hiders.delete(id);
    for (const id of [...HS.seekers]) if (!here.has(id)) HS.seekers.delete(id);
  }
  if (HS.state === 'seek' && (t >= HS.t0 + HIDE_MS + ROUND_MS || HS.hiders.size === 0 || HS.seekers.size === 0)) endSeek();
}

function endSeek() {
  const all = HS.hiders.size === 0;
  HS.state = 'lobby';
  const won = HS.hiders.has(me());
  const secs = Math.round((now() - HS.t0 - HIDE_MS) / 1000);
  ctx.chat(all ? `🔍 Seekers found everyone in ${secs} seconds!` : '⏰ Time is up! The hiders win!');
  for (const id of HS.hiders) HS.scores[nameOfPeer(id)] = (HS.scores[nameOfPeer(id)] || 0) + 1;
  for (const [id, n] of Object.entries(HS.tags)) HS.scores[nameOfPeer(id)] = (HS.scores[nameOfPeer(id)] || 0) + n;
  const lines = Object.entries(HS.scores).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n}: ${v}`);
  ctx.chat(`📊 Scores: ${lines.join(', ') || 'none yet'}`);
  if (won) { award('wins', 'seek'); giveCoins(20, 'you stayed hidden!'); }
  else if (HS.tags[me()]) giveCoins(5 * HS.tags[me()], 'tagged hiders');
  HS.seekers = new Set(); HS.hiders = new Set();
  markDirty();
}

// A hider was tagged by a seeker.
function tagged(who, by) {
  if (!HS || HS.state !== 'seek' || !HS.hiders.has(who) || !HS.seekers.has(by)) return;
  HS.hiders.delete(who);
  HS.seekers.add(who);
  HS.tags[by] = (HS.tags[by] || 0) + 1;
  ctx.chat(`🔍 ${nameOfPeer(by)} found ${nameOfPeer(who)}! ${HS.hiders.size} hider${HS.hiders.size === 1 ? '' : 's'} left.`);
  if (who === me()) ctx.toast('🔍 You were found!', 'Now you are a seeker. Find the other hiders!');
}

// ---------- Building Contest ----------
const VIEW_MS = 15000;
function startContest() {
  BC = { state: 'idle', auto: !mp, idle: 0, mins: meta.cm || 10, endAt: 0, plots: [], votes: {}, prevMode: null, mineIdx: 0 };
  ctx.toast('🏗️ Building Contest', mp ? 'Press Q to start the contest. Everyone gets a plot.' : `Build anything on your plot in ${BC.mins} minutes. It starts in a moment. Press R to restart.`);
}

// Build Battle themes: each contest round has one, the same for every player.
export const THEMES = ['a castle', 'a spaceship', 'a farm', 'a pirate ship', 'a treehouse', 'a dragon', 'a robot', 'a pizza shop', 'an underwater home', 'a volcano', 'a snowman village', 'a haunted house'];
const themeFor = (seed0, round) => THEMES[Math.floor(S.hash01(seed0, round, 269) * THEMES.length)];

function beginContest(mins, t0) {
  if (!BC || BC.state === 'build' || BC.state === 'view') return;
  BC.mins = CONTEST_MINUTES.includes(mins) ? mins : 10;
  const ids = mp ? ctx.players().map(p => p.peer).sort() : ['me'];
  BC.plots = ids.slice(0, 12).map((peer, i) => ({ peer, ...plotRect(spawn, i) }));
  BC.votes = {};
  const t = now();
  BC.endAt = (t0 > t - 5000 && t0 < t + 5000 ? t0 : t) + BC.mins * 60000;
  BC.state = 'build';
  BC.round = (BC.round || 0) + 1;
  BC.theme = themeFor(seed, BC.round);
  for (const p of BC.plots) buildPlot(p);
  ctx.rebuild();
  BC.mineIdx = Math.max(0, BC.plots.findIndex(p => p.peer === me()));
  BC.prevMode = ctx.gamemode();
  ctx.setMode('creative');
  const m = BC.plots[BC.mineIdx];
  if (m) { ctx.tp(m.x0 + 8, m.y0 + 1.01, m.z0 + 8); ctx.setView(0, 0); }
  ctx.toast('🏗️ Build!', `Theme: ${BC.theme}! You have ${BC.mins} minutes. Build on your 16 x 16 plot (the stone brick square). Fly with a double jump.`);
}

const mine = () => (BC && BC.plots[BC.mineIdx]) || null;
// While building you can only change blocks above the floor of your own plot.
// Other systems (K10 land claims) can say no too: each hook gets (x, y, z) and returns false to stop the change.
export const editHooks = [];
export function canEdit(x, y, z) {
  for (const h of editHooks) if (!h(x, y, z)) return false;
  if (TR) return TR.canEdit();                                  // the spaceship is not for breaking
  if (!BC || BC.state === 'idle') return true;
  if (BC.state !== 'build') return false;
  const p = mine();
  return !!p && x >= p.x0 && x < p.x0 + PLOT && z >= p.z0 && z < p.z0 + PLOT && y > p.y0 && y <= p.y0 + 30;
}

function updateContest(dt) {
  const t = now();
  if (BC.state === 'idle') {
    BC.idle = ctx.active() ? BC.idle + dt : 0;
    if (BC.auto && BC.idle > 1.5) { BC.auto = false; beginContest(BC.mins, now()); }
    return;
  }
  if (BC.state === 'build' && t >= BC.endAt) { BC.state = 'view'; BC.viewIdx = -1; ctx.setFlying(true); }
  if (BC.state !== 'view') return;
  const idx = Math.floor((t - BC.endAt) / VIEW_MS);
  if (idx >= BC.plots.length) { endContest(); return; }
  if (idx !== BC.viewIdx) {
    BC.viewIdx = idx;
    const p = BC.plots[idx];
    ctx.tp(p.x0 + 8, p.y0 + 9, p.z0 - 9);
    ctx.setView(Math.PI, -0.4);
    ctx.setFlying(true);
    if (mp) ctx.toast(`⭐ ${nameOfPeer(p.peer)}'s build`, p.peer === me() ? 'This is yours!' : 'Press 1 to 5 to give it stars.');
  }
}

export function vote(stars) {
  const p = BC.plots[BC.viewIdx];
  if (!p || p.peer === me()) { ctx.chat('You cannot vote for your own build.'); return; }
  castVote(p.peer, me(), stars);
  send({ k: 'bv', o: p.peer, n: stars });
  ctx.chat(`You gave ${nameOfPeer(p.peer)} ${stars} star${stars === 1 ? '' : 's'}.`);
}
function castVote(owner, voter, n) {
  if (!BC || !(n >= 1 && n <= 5)) return;
  (BC.votes[owner] || (BC.votes[owner] = {}))[voter] = Math.round(n);
}

function endContest() {
  BC.state = 'idle';
  ctx.setFlying(false);
  if (BC.prevMode) { ctx.setMode(BC.prevMode); BC.prevMode = null; }
  ctx.tp(spawn.x + 0.5, spawn.y, spawn.z + 0.5);
  if (!mp) {
    ctx.toast('🎉 Great build!', 'Time is up! Take a screenshot of your build to show your friends. You earned 25 coins.');
    giveCoins(25);
    award('wins', 'contest');
    return;
  }
  const rows = BC.plots.map(p => {
    const v = Object.values(BC.votes[p.peer] || {});
    return { name: nameOfPeer(p.peer), peer: p.peer, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, n: v.length };
  }).sort((a, b) => b.avg - a.avg);
  ctx.chat('🏆 Contest results:');
  rows.forEach((r, i) => ctx.chat(`${i + 1}. ${r.name}: ${r.avg.toFixed(1)} stars (${r.n} vote${r.n === 1 ? '' : 's'})`));
  if (rows.length && rows[0].avg > 0 && rows.filter(r => r.avg === rows[0].avg).some(r => r.peer === me())) {
    award('wins', 'contest');
    giveCoins(50, 'you won the building contest!');
  }
}

// ---------- Snowball Fight ----------
function startSnow() {
  SB = { state: 'idle', teams: {}, score: { r: 0, b: 0 }, A: arenaLayout(spawn) };
  if (mp || !st.built.arena) { buildArena(SB.A); st.built.arena = true; ctx.rebuild(); }
  for (let k = ctx.countItem(I.SNOWBALL); k < 16; k++) ctx.addItem(I.SNOWBALL);
  ctx.toast('❄️ Snowball Fight', 'Press Q to start a round. Right-click to throw snowballs. First team to 20 hits wins!');
}

function beginSnow() {
  if (!SB || SB.state === 'play') return;
  const ids = ctx.players().map(p => p.peer).sort();
  if (!ids.includes(me())) ids.push(me());
  SB.teams = {};
  ids.forEach((id, i) => { SB.teams[id] = i % 2 === 0 ? 'r' : 'b'; });
  SB.score = { r: 0, b: 0 };
  SB.state = 'play';
  const team = SB.teams[me()];
  const f = team === 'r' ? SB.A.red : SB.A.blue;
  ctx.tp(f.x + 0.5, SB.A.y0 + 1.01, f.z + 0.5);
  ctx.setView(team === 'r' ? -Math.PI / 2 : Math.PI / 2, 0);
  for (let k = ctx.countItem(I.SNOWBALL); k < 16; k++) ctx.addItem(I.SNOWBALL);
  ctx.toast(`❄️ You are on the ${team === 'r' ? 'RED' : 'BLUE'} team!`, 'Hit the other team with snowballs. First to 20 hits wins!');
}

const myTeam = () => (SB && SB.state === 'play' ? SB.teams[me()] : '');
function snowScore(team) {
  if (!SB || SB.state !== 'play' || SB.score[team] === undefined) return;
  SB.score[team]++;
  if (SB.score[team] >= SNOW_GOAL) endSnow(team);
}
function endSnow(team) {
  SB.state = 'idle';
  ctx.chat(`🏆 ${team === 'r' ? 'RED' : 'BLUE'} team wins ${SB.score.r} to ${SB.score.b}!`);
  if (SB.teams[me()] === team) {
    award('wins', 'snow');
    giveCoins(30, 'your team won the snowball fight!');
  }
}

// ---------- snowballs ----------
function makeSnowball(pos, vel, mineOwned) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  mesh.position.copy(pos);
  ctx.scene.add(mesh);
  projectiles.push({ mesh, pos: pos.clone(), vel: vel.clone(), life: 4, mine: mineOwned });
}

function throwSnowball() {
  const o = ctx.eye(), d = ctx.look();
  const vel = d.clone().multiplyScalar(22);
  vel.y += 1.5;
  const start = o.clone().addScaledVector(d, 0.5);
  makeSnowball(start, vel, true);
  send({ k: 'st', p: [start.x, start.y, start.z].map(v => Math.round(v * 10) / 10), v: [vel.x, vel.y, vel.z].map(v => Math.round(v * 10) / 10) });
}

function hitRemote(p) {
  for (const o of ctx.players()) {
    if (o.isMe || ![o.x, o.y, o.z].every(Number.isFinite)) continue;
    if (Math.abs(p.x - o.x) < 0.55 && Math.abs(p.z - o.z) < 0.55 && p.y > o.y - 0.1 && p.y < o.y + 1.9) return o;
  }
  return null;
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const s = projectiles[i];
    s.vel.y -= 12 * dt;
    s.life -= dt;
    const steps = Math.max(1, Math.ceil(s.vel.length() * dt / 0.4));
    let gone = s.life <= 0;
    for (let k = 0; k < steps && !gone; k++) {
      const from = s.pos.clone();
      s.pos.addScaledVector(s.vel, dt / steps);
      if (isSolid(Math.floor(s.pos.x), Math.floor(s.pos.y), Math.floor(s.pos.z))) { gone = true; break; }
      if (!s.mine) continue;
      const dir = s.pos.clone().sub(from), len = dir.length();
      const hit = len > 0 ? ctx.mobRay(from, dir.normalize(), len) : null;
      if (hit) { ctx.hitMob(hit.mob, 1, from); gone = true; break; }
      const who = myTeam() ? hitRemote(s.pos) : null;
      if (who) {                                                 // only the other team counts, and only in a round
        if (who.tm && who.tm !== myTeam()) { ctx.sendHit(who.peer, 2); send({ k: 'sh', t: myTeam() }); snowScore(myTeam()); }
        gone = true;
      }
    }
    s.mesh.position.copy(s.pos);
    if (gone) { ctx.scene.remove(s.mesh); projectiles.splice(i, 1); }
  }
}

// ---------- called by main: right clicks ----------
// Right click on a block. Returns true when we used it.
export function useBlock(hit) {
  if (!ctx || !st || !hit || getBlock(hit.x, hit.y, hit.z) !== B.TREASURE_CHEST) return false;
  openTreasure(hit.x, hit.y, hit.z);
  return true;
}

// Right click holding something we handle: a snowball, an apple or a clue scroll. Returns true when used.
export function useItem(id) {
  if (!ctx || !st) return false;
  if (id === I.CLUE_SCROLL) {
    ctx.toast('📜 Clue', T ? currentClue() : 'This scroll belongs to a Treasure Hunt.');
    return true;
  }
  if (id === I.APPLE) {
    ctx.heal(8);
    ctx.consumeHeld();
    return true;
  }
  if (id === I.SNOWBALL) {
    if (throwCd > 0 || frozen()) return true;
    throwCd = 0.35;
    throwSnowball();
    if (!(SB && SB.state === 'play') && ctx.gamemode() !== 'creative') ctx.consumeHeld();   // fights have all the snowballs you want
    return true;
  }
  return false;
}

// ---------- called by main: keys ----------
export function key(code) {
  if (!ctx || !st) return false;
  if (code === 'KeyB') { openShop(); return true; }
  if (code === 'KeyU' && upgradesOn()) { openUpgrades(); return true; }
  if (code === 'KeyL' && survive()) { openLoadout(); return true; }
  if ((code === 'KeyR' || code === 'KeyQ') && needsStart()) { startRound(); return true; }
  return false;
}
// Digits 1-5 vote while viewing a plot. Returns true when used (so the hotbar slot does not change).
export const sendGm = m => send(m);
export function digit(n) {
  if (MG && MG.digit && MG.digit(n)) return true;          // Cooking Competition and K9 contest votes
  if (!BC || BC.state !== 'view' || !mp || n > 5) return false;
  vote(n);
  return true;
}

export const needsStart = () => !!st && ((!!TR && TR.needsStart()) || play === 'race' || play === 'seek' || play === 'contest' || play === 'snow' || (play === 'team' && !!TM && !TM.started() && TM.mayStart()) || (!!MG && MG.needsStart()));
// True while a game mode other than Normal is on (undoing blocks would break its rules).
export const gameRunning = () => !!st && play !== 'normal';
export const modeName = () => PLAYS.find(p => p.id === play).name;

// Start a round of the mode being played (for everyone in the room).
export function startRound() {
  if (!st) return;
  const t = now();
  if (play === 'race') { send({ k: 'rs', t: t + 3000 }); beginRace(t + 3000); }
  else if (play === 'contest') { send({ k: 'bc', m: BC.mins, t }); beginContest(BC.mins, t); }
  else if (play === 'snow') { send({ k: 'sb', t }); beginSnow(); }
  else if (play === 'team' && TM) TM.startBattle();
  else if (TR) TR.startRound();
  else if (MG) MG.startRound();
  else if (play === 'seek' && HS.state === 'lobby') {
    const ids = ctx.players().map(p => p.peer);
    if (!ids.includes(me())) ids.push(me());
    const seeker = ids[Math.floor(Math.random() * ids.length)];
    send({ k: 'hs', s: seeker, t });
    beginSeek(seeker, t);
  }
}

// ---------- called by main: hits between players ----------
// We hit another player. Returns true when this mode handled it (the normal hit rules are skipped).
export function attackPlayer(target) {
  if (!ctx || !st) return false;
  if (play === 'seek' && HS) {
    if (HS.state === 'seek' && HS.seekers.has(me()) && HS.hiders.has(target.peer)) ctx.sendHit(target.peer, 0.1);
    return true;
  }
  if (play === 'snow' || play === 'trust') return true;          // snowballs only, no fist fights; Who Can You Trust? has the Q key
  if (play === 'team' && gm() && gm().type === 'hs') {           // Hide and Seek (teams): a seeker's hit is a tag, nothing more
    if (TM.mayHit(target.peer)) ctx.sendHit(target.peer, 0.1);
    return true;
  }
  if (play === 'team' && TM) {                                   // no friendly fire, no fighting in peace time
    const lh = legendHit();                                      // a Legend's fist is the one hit above the 9 damage cap
    if (TM.mayHit(target.peer)) {
      const w = gearOn() ? heldStats() : null;
      const smash = w && w.smash && ctx.smashBonus() > 0 ? w.smash : 0;
      const dmg = w ? (w.dmg + smash) * ctx.pvpMul(!smash) : ctx.pvpDamage();       // Strength and a falling crit (balance.js) count too
      ctx.sendHit(target.peer, lh || Math.min(HIT_CAP, dmg));
      if (w && w.knock) send({ k: 'kb', to: target.peer, f: w.knock });         // War Hammer: a big push
    }
    return true;
  }
  return false;
}

// Another player hit us. Returns true when this mode handled it (no normal damage).
export function onPvpHit(dmg, from, name, peer) {
  if (!ctx || !st) return false;
  if (play === 'team' && gearSpecial().slowAttackers) sendSlow(peer, gearSpecial().slowAttackers);     // Frost armour
  if (play === 'seek' && HS) {
    if (HS.state === 'seek' && HS.seekers.has(peer) && HS.hiders.has(me())) {
      send({ k: 'tg', w: me(), b: peer });
      tagged(me(), peer);
    }
    return true;
  }
  if (play === 'trust') return true;                             // nobody hits anybody with fists
  if (play === 'snow') {
    if (SB && SB.state === 'play' && SB.teams[peer] && SB.teams[peer] !== SB.teams[me()]) ctx.softHit(from);   // 1 heart, never the last one
    return true;
  }
  if (play === 'team' && gm() && gm().onHit) return gm().onHit(peer);     // Hide and Seek (teams): a tag, never damage
  if (play === 'team' && TM) return TM.blocksHit(peer);          // true = the hit is ignored
  return false;
}

// We saw that `by` defeated the player `peer`: a point if that was us and they were on the other team.
export function onDied(by, peer) {
  if (TM && by && by === ctx.name()) TM.kill(peer);
}

// A trophy: remember it, and say so when it brought Mythcraft Gold (the premium coin of the mod store).
function award(kind, key) {
  const n = S.awardTrophy(kind, key);
  if (S.lastGold() > 0 && ctx) ctx.chat(`🥇 +${S.lastGold()} Mythcraft Gold! You have ${loadGold()}.`);
  return n;
}

// ---------- called by main: things that happened ----------
export function onKill(key) {
  if (!st) return;
  if (MG) MG.onKill(key);
  if (TM) addPoints(S.TROPHY_BOSSES.some(b => b[0] === key) ? UP.POINTS.boss : UP.POINTS.mob);
  if (ctx.gamemode() !== 'creative') {
    const n = S.coinsForKill(key);
    if (n > 0) giveCoins(n);
    if (S.TROPHY_BOSSES.some(b => b[0] === key)) {
      const first = !S.loadTrophies().boss[key];
      award('boss', key);
      if (first) ctx.chat(`🏆 New trophy: ${S.TROPHY_BOSSES.find(b => b[0] === key)[1]}!`);
    }
  }
}

// Treasure found (a structure's loot chest, buried treasure or a vault was opened): upgrade points in Team Battle.
export function onTreasure() {
  if (st && TM) addPoints(UP.POINTS.treasure);
}

export function onStat(stat, amount) {
  if (!st) return;
  if (TM && stat === 'trial') addPoints(UP.POINTS.trial * amount);
  if (MG) MG.onStat(stat, amount);
  const ch = S.dailyProgress(st, seed, stat, amount);
  markDirty();
  if (ch) {
    ctx.toast('📅 Daily challenge done!', `${ch.text}. You earned ${ch.coins} coins.`);
    giveCoins(ch.coins);
  }
}

export function onNewDay() {
  if (!st) return;
  const day = S.nextDay(st);
  markDirty();
  const ch = S.dailyChallenge(seed, day);
  ctx.chat(`☀️ Day ${day}. Today's challenge: ${ch.text} (${ch.coins} coins)`);
}

// Breaking snow gives snowballs too.
export function onMined(id) {
  if (!st) return;
  if (TM) { const n = UP.orePoints(BLOCKS[id] && BLOCKS[id].name); if (n) addPoints(n); }
  if (id === B.SNOW) { ctx.addItem(I.SNOWBALL); ctx.addItem(I.SNOWBALL); }
}

// ---------- called by main: messages from other players (room topic "gm") ----------
export function onGame(d, peer) {
  if (!st || !d || typeof d.k !== 'string') return;
  switch (d.k) {
    case 'tr': if (T && Number.isInteger(d.i) && d.i >= 0 && d.i < TREASURES) markFound(d.i, false); break;     // (Team Battle roles used 'tr' too, which never arrived: they use 'ch' now)
    case 'rs': if (play === 'race' && Number.isFinite(d.t)) beginRace(d.t); break;
    case 'rf': if (play === 'race' && Number.isFinite(d.ms)) raceResult(peer, d.ms); break;
    case 'hs': if (play === 'seek' && typeof d.s === 'string') beginSeek(d.s, Number(d.t)); break;
    case 'tg': if (play === 'seek' && typeof d.w === 'string') tagged(d.w, peer); break;
    case 'bc': if (play === 'contest' && Number.isFinite(d.t)) beginContest(d.m, d.t); break;
    case 'bv': if (BC && typeof d.o === 'string') castVote(d.o, peer, d.n); break;
    case 'cv': case 'cr': case 'cq': case 'ch': case 'cp':             // the Captain vote (captainvote.js)
    case 'tb': case 'tk': case 'tq': case 'ts': case 'cd': case 'dd': case 'rn': case 'fp': case 'fd': case 'fr': case 'fc': case 'hg': if (TM) TM.handle(d, peer); break;
    case 'sl': if (play === 'team' && d.to === me() && Number.isFinite(d.t)) slowT = Math.max(slowT, Math.min(MAX_SLOW, d.t)); break;
    case 'kb': if (play === 'team' && d.to === me() && Number.isFinite(d.f)) ctx.knock(peer, Math.min(24, Math.max(0, d.f))); break;
    case 'mg': if (MG) MG.handle(d, peer); break;
    case 'k9b': K9G.remote(d); break;                  // a friend built a sports arena (k9game.js)
    case 'wt': if (TR) TR.handle(d, peer); break;
    case 'sb': if (play === 'snow') beginSnow(); break;
    case 'sh': if (SB && (d.t === 'r' || d.t === 'b')) snowScore(d.t); break;
    case 'st':
      if (Array.isArray(d.p) && Array.isArray(d.v) && d.p.length === 3 && d.v.length === 3 && [...d.p, ...d.v].every(Number.isFinite)) {
        if (projectiles.length < 60) makeSnowball(new THREE.Vector3(...d.p), new THREE.Vector3(...d.v), false);
      }
      break;
    default: break;
  }
}

// Extra things to tell other players about us: our team, and whether our name tag is hidden.
export function presenceExtra() {
  const out = {};
  if (SB && SB.state === 'play' && SB.teams[me()]) out.tm = SB.teams[me()];
  if (TM && TM.team()) { out.tm = TM.team(); out.jt = TM.joinedAt(); if (TM.isOut()) out.ot = 1; if (TM.roleCode()) out.cr = TM.roleCode(); upgradePresence(out); }
  if (TR) Object.assign(out, TR.presence());                              // a lightbulb robot in its colour
  if (HS && HS.state !== 'lobby' && HS.hiders.has(me())) out.hd = 1;
  if (gm() && gm().hiding && gm().hiding()) out.hd = 1;                   // Hide and Seek (teams): hiders have no name tag
  if (gm() && gm().carrying && gm().carrying()) out.cf = gm().carrying();   // Capture the Flag: the flag on my back
  const sp = gearSpecial();
  if (sp.hideTag) out.hd = 1;                  // Shadow armour: no name tag, and half as easy to see (qt)
  if (sp.visible) out.qt = 1;
  return out;
}

// True while the player must stand still: the race countdown, the seeker's 30 seconds, viewing builds.
export function frozen() {
  if (!st) return false;
  if (picking || (TM && TM.voteBlocking())) return true;   // picking a team, the Captain vote
  if (R && R.state === 'count') return true;
  if (HS && HS.state === 'hide' && HS.seekers.has(me())) return true;
  if (gm() && gm().frozen && gm().frozen()) return true;
  if (BC && BC.state === 'view') return true;
  if (TR && TR.frozen()) return true;                      // a meeting
  return false;
}

// ---------- called by main every frame ----------
export function update(dt) {
  if (!ctx || !st) return;
  throwCd = Math.max(0, throwCd - dt);
  popT = Math.max(0, popT - dt);
  updateParticles(dt);
  updateProjectiles(dt);
  if (R) updateRace(dt);
  if (HS) updateSeek(dt);
  if (BC) updateContest(dt);
  if (picking && teamPick) teamPick.counts(teamCounts());
  if (TM) { TM.update(dt); updateUpgradeDays(); updateLoadout(); slowT = Math.max(0, slowT - dt); }
  if (MG) MG.update(dt);
  if (TR) TR.update(dt);
  saveT += dt;
  if (dirty && saveT > 3) { saveT = 0; save(); }
  paintHud();
}

function mmss(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// The lines under the player's name: day, coins and whatever the mode needs.
export function hudLines() {
  const lines = [`📅 Day ${st.day}   🪙 ${st.coins}${popT > 0 ? ` (${popText})` : ''}`];
  const t = now();
  if (T) lines.push(`💎 Treasures ${T.found.length}/${TREASURES}  ·  Facing ${DIRS[((Math.round(-ctx.yaw() / (Math.PI / 4)) % 8) + 8) % 8]}`);
  if (R) {
    if (R.state === 'run') {
      lines.push(`🏁 Lap ${R.lap}/${LAPS} · Checkpoint ${R.cp}/${R.L.cps.length} · ${S.fmtTime(t - R.t0)}`);
      if (R.msgT > 0) lines.push(R.msg);
    } else {
      lines.push(`🏁 Race${R.state === 'count' ? ': get ready!' : ': press Q to start'}${st.bestRace !== null ? ` · best ${S.fmtTime(st.bestRace)}` : ''}`);
    }
  }
  if (MG) lines.push(...MG.hud());
  if (TR) lines.push(...TR.hud());
  if (TM) {
    lines.push(...TM.hud());
    const e = eff();
    if (e && !TM.isOut()) lines.push(`${e.baby ? '🍼 Baby' : '🌱 ' + e.stageName} · max ${e.maxHp / 2} hearts · 🆙 ${UP.fmtPts(U.pts)} points (press U to upgrade)`);
    else if (TM.started() && TM.role() === 'hunter' && !TM.isOut()) lines.push('🎯 Ultra Hunter: no powers, half damage, strong armour');
  }
  if (HS) lines.push(seekLine(t));
  if (BC) lines.push(contestLine(t));
  if (SB) lines.push(SB.state === 'play' ? `❄️ ${SB.teams[me()] === 'r' ? 'RED' : 'BLUE'} team · Red ${SB.score.r} - Blue ${SB.score.b} (first to ${SNOW_GOAL})` : '❄️ Snowball Fight: press Q to start');
  return lines;
}
function seekLine(t) {
  if (HS.state === 'lobby') return '🙈 Hide and Seek: press Q to start a round';
  const role = HS.seekers.has(me()) ? '🔍 Seeker' : '🙈 Hider';
  if (HS.state === 'hide') return `${role} · ${HS.seekers.has(me()) ? 'counting' : 'hide!'} ${Math.ceil((HS.t0 + HIDE_MS - t) / 1000)}s`;
  return `${role} · ${HS.hiders.size} hider${HS.hiders.size === 1 ? '' : 's'} left · ${mmss(HS.t0 + HIDE_MS + ROUND_MS - t)}`;
}
function contestLine(t) {
  if (BC.state === 'idle') return '🏗️ Building Contest: press Q to start';
  if (BC.state === 'build') return `🏗️ Build ${BC.theme}! ${mmss(BC.endAt - t)} left`;
  const idx = Math.max(0, BC.viewIdx);
  const p = BC.plots[idx];
  return p ? `⭐ Viewing ${nameOfPeer(p.peer)}'s build (${idx + 1}/${BC.plots.length})${mp ? ' · press 1-5 to vote' : ''}` : '';
}

// The daily challenge and the treasure clue, for the quest list: [{ title, text, done }].
export function questRows() {
  if (!st) return [];
  const rows = [];
  const ch = S.dailyChallenge(seed, st.dc.day);
  rows.push({ title: `📅 Day ${st.day}: ${ch.text}`, text: st.dc.done ? `Done! +${ch.coins} coins` : `${Math.floor(st.dc.n)}/${ch.goal} · ${ch.coins} coins`, done: st.dc.done });
  if (MG) rows.push(...MG.questRows());
  if (T && T.found.length < TREASURES) rows.push({ title: `🗺️ Clue ${T.found.length + 1} of ${TREASURES}`, text: currentClue(), done: false });
  return rows;
}

function paintHud() {
  if (TR) TR.ui.paintControls(TR.active(), TRG.KEY_LINES);       // list the mode's keys in the controls box
  setText('hudMode', hudLines().join('\n'));
  const sg = el('startGame');                                     // the Start Game pop-up: tap or click it instead of pressing Q or R
  const idle = play === 'race' ? !!R && R.state === 'idle' : play === 'seek' ? !!HS && HS.state === 'lobby' : play === 'contest' ? !!BC && BC.state === 'idle' : play === 'snow' ? !!SB && SB.state === 'idle' : true;
  if (sg) { const on = needsStart() && idle && !(ctx && ctx.dead && ctx.dead()); sg.style.display = on ? '' : 'none'; if (on) sg.textContent = `▶ Start ${modeName()}`; }
  // big text in the middle: the race countdown (set above), and the seeker's dark screen
  const dark = el('modeDark');
  if (dark) {
    const seeking = (HS && HS.state === 'hide' && HS.seekers.has(me())) || !!(gm() && gm().frozen && gm().frozen());
    dark.hidden = !seeking;
    if (gm() && gm().blindText && gm().blindText()) dark.textContent = gm().blindText();
    else if (seeking) dark.textContent = `You are the seeker! The hiders are hiding... ${Math.max(0, Math.ceil((HS.t0 + HIDE_MS - now()) / 1000))}`;
  }
}

// ---------- shop ----------
const iconOf = id => itemIcon(id).toDataURL();

export function openShop() {
  if (!st) return;
  const panel = el('shopPanel');
  if (!panel) return;
  try { document.exitPointerLock(); } catch (e) { /* not locked */ }
  const title = panel.querySelector('h2');
  if (title) title.textContent = 'Coin Shop';           // the goblin's gem shop borrows this panel and changes the title
  renderShop();
  panel.hidden = false;
}
export function closeShop() { const p = el('shopPanel'); if (p) p.hidden = true; }

// Buy shop item `index`: pay, then put it in the inventory. Gives the coins back if the bag is full.
export function buyItem(index) {
  const it = S.SHOP_ITEMS[index];
  const r = S.buy(st.coins, index);
  if (!r.ok) return r.reason;
  let given = 0;
  for (let k = 0; k < it.n; k++) if (ctx.addItem(it.id)) given++;
  if (given < it.n) {                                            // not everything fit: pay only for what did
    const paid = Math.ceil(it.price * given / it.n);
    st.coins = st.coins - paid;
    markDirty();
    return given ? `Your bag is nearly full: you got ${given} for ${paid} coins.` : 'Your bag is full.';
  }
  st.coins = r.coins;
  markDirty();
  save();
  return `Bought ${it.n} ${itemName(it.id)}!`;
}

function renderShop() {
  setText('shopCoins', `🪙 ${st.coins} coins`);
  const list = el('shopList');
  list.innerHTML = '';
  S.SHOP_ITEMS.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = '<img alt=""><span></span><button type="button"></button>';
    row.children[0].src = iconOf(it.id);
    row.children[1].textContent = `${it.n > 1 ? it.n + ' x ' : ''}${itemName(it.id)}`;
    const btn = row.children[2];
    btn.textContent = `${it.price} 🪙`;
    btn.disabled = st.coins < it.price;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      setText('shopMsg', buyItem(i));
      renderShop();
    });
    list.appendChild(row);
  });
  // the Coin Store: Mythcraft Gold, the daily rare item, surprise chests and the mods (storeui.js)
  renderStore(list, {
    coins: () => st.coins,
    spend: n => { st.coins = Math.max(0, st.coins - n); markDirty(); save(); },
    addItem: id => ctx.addItem(id),
    freeAll: () => ctx.gamemode() === 'creative' || !!(ctx.cheats && ctx.cheats()),
    msg: t => setText('shopMsg', t),
    rerender: renderShop,
  });
}

// ---------- trophy room ----------
// Fill the Trophies screen: a card for every boss and every mode win, grey when locked.
export function renderTrophies(list, best) {
  const t = S.loadTrophies();
  list.innerHTML = '';
  const card = (icon, name, count) => {
    const d = document.createElement('div');
    d.className = 'trophy' + (count ? ' got' : '');
    d.innerHTML = '<b></b><span></span>';
    d.children[0].textContent = count ? `🏆 ${name}` : `🔒 ${name}`;
    d.children[1].textContent = count ? (count > 1 ? `${icon} x${count}` : `${icon} Won!`) : 'Locked';
    list.appendChild(d);
  };
  for (const [key, name] of S.TROPHY_BOSSES) card('⚔️', `${name} defeated`, t.boss[key] || 0);
  for (const [key, name] of S.TROPHY_WINS) card('🎖️', name, t.wins[key] || 0);
  best.textContent = t.bestRace === null ? 'Best race time: none yet' : `Best race time: ${S.fmtTime(t.bestRace)}`;
}

// ---------- Team Battle upgrades ----------
// Every in-game day (4 minutes) since the round started gives Upgrade Points to players who are still in.
function updateUpgradeDays() {
  if (!survive() || !TM.started() || TM.role() !== 'player' || TM.isOut()) return;
  const day = Math.min(TBL.GOAL_CHOICES.includes(TM.state.gd) ? TM.state.gd : 7, Math.floor(TM.elapsed() / TBL.DAY_MS));
  while (upDay < day) { upDay++; addPoints(UP.POINTS.day); ctx.chat(`🆙 Day ${upDay} survived: +${UP.POINTS.day} upgrade points. Press U to spend them.`); }
}

export function openUpgrades() {
  const panel = el('upPanel');
  if (!panel || !survive()) return;
  try { document.exitPointerLock(); } catch (e) { /* not locked */ }
  renderUpgrades();
  panel.hidden = false;
}
export function closeUpgrades() { const p = el('upPanel'); if (p) p.hidden = true; }

function renderUpgrades() {
  const list = el('upList');
  if (!list) return;
  list.innerHTML = '';
  const e = eff();
  setText('upPoints', !TM.started() ? 'The battle has not started yet.' : TM.role() === 'hunter' ? 'Hunters are Ultra Hunters and do not use upgrades.' : `🆙 ${UP.fmtPts(U.pts)} points · you are a ${e.stageName}`);
  if (!e) return;
  for (const t of UP.TRACKS) {
    const lv = UP.levelOf(U, t.id), cost = UP.costOf(U, t.id);
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = '<span></span><span></span><button type="button"></button>';
    row.children[0].textContent = t.icon;
    row.children[1].textContent = `${t.name} ${'■'.repeat(lv)}${'□'.repeat(UP.maxLevel(t.id) - lv)}  ${t.desc}`;
    const btn = row.children[2];
    btn.textContent = cost === null ? 'MAX' : `${cost} pts`;
    btn.disabled = cost === null || U.pts < cost || TM.isOut();
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const r = UP.buy(U, t.id);
      if (r.ok && t.id === 'evo') ctx.heal(999);             // growing up heals you to the new maximum
      setText('upMsg', r.ok ? `${t.name} is now level ${UP.levelOf(U, t.id)}!` : r.reason);
      renderUpgrades();
    });
    list.appendChild(row);
  }
}
