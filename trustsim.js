// Who Can You Trust?: the rules, ported from the family's own game (foes-and-allies: src/sim.js, roles.js, ships.js).
// No Three.js and no DOM in here: the host's window runs this referee, the tests run it too.
// Ship coordinates are in blocks on a flat plane: x goes east and y goes south (y is the world's z).
// Real players move with Mythcraft's own physics, so the referee is told where they are (setPos) and only
// moves the robot AIs. Roles, names and numbers are the original game's (times in seconds).

export const CFG = {
  SPEED: 4,                 // robot AI walking speed, blocks per second
  RADIUS: 0.35,
  KILL_RANGE: 3.2,
  KILL_COOLDOWN: 40,
  RECRUIT_COOLDOWN: 60,
  FIRST_COOLDOWN: 25,
  FIRST_RECRUIT_COOLDOWN: 45,
  AFTER_MEETING_COOLDOWN: 25,
  USE_RANGE: 3.4,
  REPORT_RANGE: 6,
  JOBS_EACH: 4,
  TYPE_KILLS: 2,
  HALF_DEAD_MAX: 20,
  HALF_DEAD_COOLDOWN: 20,
  SHIELD_TIME: 3,
  MEETING_MIN: 6,
  MEETING_MAX: 45,
  RESULT_TIME: 6,
  EMERGENCY_WAIT: 20,
  SUS_PER_MEETING: 2,
  SAY_PER_MEETING: 3,
};
export const MIN_PLAYERS = 4, MAX_PLAYERS = 15;
export const NAME_MAX = 10;

// ---------------------------------------------------------------- roles (roles.js)
export const ROLE_INFO = {
  ally: { name: 'Ally', emoji: '😇', color: '#4f8cff', desc: 'Do all your jobs and figure out who the Foes are!' },
  foe: { name: 'Foe', emoji: '😈', color: '#ff5a5a', desc: 'Sneak right up to robots and press KILL (Q). Do not get caught!' },
  deathstalker: {
    name: 'Death Stalker', emoji: '💀', color: '#b46bff',
    desc: 'T switches you between Ally and Foe. As a Foe, Z types a name to kill (2 times). V saves a life 1 time. H goes half-dead to sneak through walls!',
  },
  deafling: { name: 'Deafling', emoji: '🦻', color: '#ff9f1c', desc: 'You are on the Foe team! Your kill (Q) does not take a robot out. It turns it into a Foe too!' },
};
export const ROLE_IDS = Object.keys(ROLE_INFO);

// What the host picks on the multiplayer screen. `roles` is a string of letters: d = Death Stalker, e = Deafling.
export const SPECIAL_LETTERS = { d: 'deathstalker', e: 'deafling' };
export function cleanSetup(o = {}) {
  const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(Number(o.n)) || 8));
  const maxFoes = Math.max(1, Math.ceil(n / 2) - 1);          // the Foes must start as fewer than everyone else
  const foes = Math.max(1, Math.min(maxFoes, Math.floor(Number(o.foes)) || (n >= 10 ? 2 : 1)));
  const roles = [...new Set(String(o.roles ?? 'de').split(''))].filter(c => SPECIAL_LETTERS[c]).join('');
  return { n, foes, roles };
}

/** How many of each role a game gets. The Foe team is `foes` big: a Deafling (if on) takes one of its seats. */
export function roleCounts(setup) {
  const s = cleanSetup(setup);
  const deafling = s.roles.includes('e') && s.foes >= 2 ? 1 : 0;
  const deathstalker = s.roles.includes('d') ? (s.n >= 8 ? 2 : 1) : 0;
  return { foe: s.foes - deafling, deafling, deathstalker };
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** A shuffled list of n roles. It is always luck what you get! */
export function assignRoles(setup, rng = Math.random) {
  const n = cleanSetup(setup).n;
  const roles = [];
  for (const [role, count] of Object.entries(roleCounts(setup))) for (let i = 0; i < count; i++) roles.push(role);
  while (roles.length < n) roles.push('ally');
  return shuffle(roles.slice(0, n), rng);
}

// ---------------------------------------------------------------- names and colours
export const COLORS = ['ff5a5a', '4f8cff', '4fd16a', 'ffd54a', 'ff9f1c', 'b46bff', '29d3d3', 'ff7ac8', 'a0a0a0', '8b5a2b', 'e8e8e8', '7bd9a0', 'c4ff4f', '3a3aa0', 'ff4fd8'];
export const BOT_NAMES = ['Sparky', 'Zappy', 'Bolt', 'Glimmer', 'Flicker', 'Watt', 'Dimmer', 'Beamer', 'Glow', 'Lumi', 'Volt', 'Blinky', 'Gizmo', 'Ohm', 'Filament'];
/** A robot name: letters and numbers only, at most 10. */
export function cleanName(text, fallback = 'Robot') {
  const s = String(text ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, NAME_MAX);
  return s || fallback;
}
/** Make every name different (names are how Death Stalkers kill) by changing a number on the end. */
export function uniqueNames(names) {
  const seen = new Set();
  return names.map(raw => {
    let name = cleanName(raw), k = 1;
    while (seen.has(name.toLowerCase())) name = cleanName(raw).slice(0, NAME_MAX - String(++k).length) + k;
    seen.add(name.toLowerCase());
    return name;
  });
}
/** The look string for playermodel.js (characters.js parseLook): a lightbulb robot in this colour (rrggbb). */
export const robotLook = hex => `${hex} 8a8f99 5a5f6b hair:${hex} bulb:${hex}`;

// What a person can say in a meeting (no free text). {room} and {name} are filled in.
export const PHRASES = [
  'I was doing my jobs 🔧', 'I saw nothing, my bulb was flickering 💡', 'Beep boop. I am innocent. 🤖',
  'Let us skip this one 🤷', 'Who was near the body? 👀', 'I was in the {room} 📍',
];

// ---------------------------------------------------------------- the ship (ships.js: The Sparkplug)
export const TILE = 2;                       // blocks per tile: the original's tile grid, blown up for 3D
const SPARKPLUG = {
  name: 'The Sparkplug', w: 44, h: 30,
  rooms: [
    { name: 'Bridge', x: 17, y: 11, w: 10, h: 8, color: 'blue', hub: true,
      jobs: [[1, 1, 'Wipe the big window'], [8, 6, 'Press the blinky buttons']] },
    { name: 'Snack Bay', x: 2, y: 2, w: 10, h: 7, color: 'orange',
      jobs: [[1, 1, 'Toast the space toast'], [8, 5, 'Shake the smoothies']] },
    { name: 'Lab', x: 17, y: 2, w: 10, h: 6, color: 'green',
      jobs: [[1, 1, 'Mix the fizzy potions'], [8, 1, 'Feed the lab slime']] },
    { name: 'Engine Room', x: 32, y: 2, w: 10, h: 7, color: 'red',
      jobs: [[8, 1, 'Tighten the bolts'], [1, 5, 'Shovel the star fuel']] },
    { name: 'Space Garden', x: 2, y: 21, w: 10, h: 7, color: 'lime',
      jobs: [[1, 5, 'Water the moon plants'], [8, 1, 'Pick the space tomatoes']] },
    { name: 'Robot Repair', x: 17, y: 22, w: 10, h: 6, color: 'purple',
      jobs: [[1, 4, 'Fix the vacuum bot'], [8, 4, 'Oil the squeaky arm']] },
    { name: 'Charging Bunks', x: 32, y: 21, w: 10, h: 7, color: 'cyan',
      jobs: [[8, 5, 'Plug in the chargers'], [1, 1, 'Fluff the pillows']] },
  ],
  halls: [
    [21, 8, 2, 3], [21, 19, 2, 3], [6, 14, 11, 2], [6, 9, 2, 12], [27, 14, 11, 2], [36, 9, 2, 12],
    [12, 4, 5, 2], [27, 4, 5, 2], [12, 24, 5, 2], [27, 24, 5, 2],
  ],
};
export const TASKS = ['hold', 'levers', 'wires'];       // the three kinds of job (right-click for 3 s, levers in order, wires)

let shipCache = null;
/** The playable ship: tile grid, rooms, job stations, the meeting table. Sizes are in blocks. */
export function getShip() {
  if (shipCache) return shipCache;
  const raw = SPARKPLUG, { w, h } = raw;
  const tiles = new Uint8Array(w * h), roomAt = new Int8Array(w * h).fill(-1);
  const carve = (x0, y0, cw, ch, room) => {
    for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) { tiles[y * w + x] = 1; if (room >= 0) roomAt[y * w + x] = room; }
  };
  raw.halls.forEach(([x, y, cw, ch]) => carve(x, y, cw, ch, -1));
  raw.rooms.forEach((r, i) => carve(r.x, r.y, r.w, r.h, i));
  const stations = [];
  raw.rooms.forEach((r, i) => r.jobs.forEach(([dx, dy, name]) => {
    const tx = r.x + dx, ty = r.y + dy, id = stations.length;
    stations.push({ id, room: i, tx, ty, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, name, task: TASKS[id % TASKS.length] });
  }));
  const hub = raw.rooms.find(r => r.hub);
  const button = { x: (hub.x + hub.w / 2) * TILE, y: (hub.y + hub.h / 2) * TILE };      // the meeting table
  shipCache = { name: raw.name, w, h, tiles, roomAt, rooms: raw.rooms, halls: raw.halls, stations, button, wBlocks: w * TILE, hBlocks: h * TILE };
  return shipCache;
}

export const isFloorTile = (ship, tx, ty) => tx >= 0 && ty >= 0 && tx < ship.w && ty < ship.h && ship.tiles[ty * ship.w + tx] === 1;
export const isFloor = (ship, x, y) => isFloorTile(ship, Math.floor(x / TILE), Math.floor(y / TILE));
export function roomNameAt(ship, x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (!isFloorTile(ship, tx, ty)) return '';
  const r = ship.roomAt[ty * ship.w + tx];
  return r >= 0 ? ship.rooms[r].name : 'hallway';
}
/** The closest floor tile to a point (a ghost popping back into the real world). */
export function nearestFloor(ship, x, y) {
  const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
  let best = null, bestD = Infinity;
  for (let ty = 0; ty < ship.h; ty++) for (let tx = 0; tx < ship.w; tx++) {
    if (ship.tiles[ty * ship.w + tx] !== 1) continue;
    const d = (tx - cx) ** 2 + (ty - cy) ** 2;
    if (d < bestD) { bestD = d; best = { tx, ty }; }
  }
  return { tx: best.tx, ty: best.ty, x: (best.tx + 0.5) * TILE, y: (best.ty + 0.5) * TILE };
}

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Shortest walkable path between two tiles (breadth-first). Returns waypoints in blocks, not the start tile. Empty if none. */
export function findPath(ship, fromTx, fromTy, toTx, toTy) {
  if (!isFloorTile(ship, fromTx, fromTy) || !isFloorTile(ship, toTx, toTy)) return [];
  const { w } = ship, start = fromTy * w + fromTx, goal = toTy * w + toTx;
  if (start === goal) return [];
  const prev = new Int32Array(w * ship.h).fill(-1);
  prev[start] = start;
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi];
    if (cur === goal) break;
    const cx = cur % w, cy = (cur - cx) / w;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx, ny = cy + dy;
      if (!isFloorTile(ship, nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (!isFloorTile(ship, cx + dx, cy) || !isFloorTile(ship, cx, cy + dy))) continue;   // no cutting wall corners
      const ni = ny * w + nx;
      if (prev[ni] !== -1) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[goal] === -1) return [];
  const path = [];
  for (let cur = goal; cur !== start; cur = prev[cur]) { const x = cur % w; path.push({ x: (x + 0.5) * TILE, y: ((cur - x) / w + 0.5) * TILE }); }
  return path.reverse();
}

// ---------------------------------------------------------------- the three kinds of job (pure parts of the mini games)
/** Levers: flip these in this order. A list of 4 different lever numbers 0-3. */
export function leverOrder(rng) { return shuffle([0, 1, 2, 3], rng); }
/** One flip. `progress` is how many were right so far. Returns the new progress (0 = start again, order.length = done). */
export function flipLever(order, progress, lever) {
  if (order[progress] === lever) return progress + 1;
  return order[0] === lever ? 1 : 0;
}
/** Wires: the 4 colours on the left are shuffled on the right; wireTarget[i] is where left wire i must go. */
export function wirePuzzle(rng) { return shuffle([0, 1, 2, 3], rng); }
export const wiresDone = (target, joined) => target.every((t, i) => joined[i] === t);
/** Hold: how long to hold right-click, in seconds. */
export const HOLD_SECONDS = 3;

// ---------------------------------------------------------------- the game
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const near = (a, b, r) => dist2(a, b) <= r * r;
export const byId = (state, id) => state.players.find(p => p.id === id);
const byName = (state, name) => {
  const wanted = String(name ?? '').trim().toLowerCase();
  return state.players.find(p => p.name.toLowerCase() === wanted);
};
/** True if this player can kill up close right now (ignoring the cooldown). */
export const isKiller = p => p.alive && !p.halfDead && (p.foeTeam || (p.role === 'deathstalker' && p.form === 'foe'));

/**
 * players: [{ id, name, color, isBot }] (names made unique and clean by the caller: see uniqueNames)
 * setup: { n, foes, roles } (cleanSetup)    roles (optional): force the roles in player order.
 */
export function createGame({ players, setup, rng = Math.random, roles }) {
  const ship = getShip();
  const dealt = roles ?? assignRoles({ ...setup, n: players.length }, rng);
  const state = {
    ship, rng, setup: cleanSetup({ ...setup, n: players.length }),
    time: 0, phase: 'play',                // 'play' | 'meeting' | 'ended'
    players: [], bodies: [], nextBodyId: 1,
    outbox: new Map(),                     // player id -> events waiting for that (human) player
    witnessLog: [],                        // things the robot AIs might have seen
    meeting: null, meetingCount: 0, emergencyReadyAt: CFG.EMERGENCY_WAIT, winner: null,
  };
  players.forEach((pl, i) => {
    const role = dealt[i], foeTeam = role === 'foe' || role === 'deafling';
    state.players.push({
      id: pl.id, name: pl.name, color: pl.color, isBot: !!pl.isBot,
      role, startRole: role, foeTeam, recruited: false,
      alive: true, x: 0, y: 0, facing: 1, moving: false, input: { mx: 0, my: 0 },
      killReadyAt: role === 'deafling' ? CFG.FIRST_RECRUIT_COOLDOWN : CFG.FIRST_COOLDOWN,
      emergencyLeft: 1, shieldUntil: 0,
      jobs: foeTeam ? [] : pickJobs(ship, rng),
      form: 'ally', typeKillsLeft: role === 'deathstalker' ? CFG.TYPE_KILLS : 0, saveLeft: role === 'deathstalker' ? 1 : 0,
      halfDead: false, halfUntil: 0, halfReadyAt: 0, transformReadyAt: 0, timeAsAlly: 0, timeAsFoe: 0,
    });
    if (!pl.isBot) state.outbox.set(pl.id, []);
  });
  placeAtSpawn(state, true);
  return state;
}

function pickJobs(ship, rng) {
  const ids = shuffle(ship.stations.map(s => s.id), rng);
  return ids.slice(0, CFG.JOBS_EACH).map(station => ({ station, done: false }));
}

/** A ring around the meeting table. Humans are told to teleport there (an event); robot AIs just stand there. */
function placeAtSpawn(state, quiet) {
  const { button } = state.ship, n = state.players.length;
  state.players.forEach((p, i) => {
    const a = (i / n) * Math.PI * 2;
    p.x = button.x + Math.cos(a) * TILE * 2.2;
    p.y = button.y + Math.sin(a) * TILE * 2.2;
    p.input.mx = 0; p.input.my = 0; p.moving = false;
    if (!p.isBot) emit(state, p.id, { type: 'tp', x: p.x, y: p.y, quiet: !!quiet });
  });
}

// ---------------------------------------------------------------- events
function emit(state, to, ev) {
  if (to === 'all') for (const q of state.outbox.values()) q.push(ev);
  else state.outbox.get(to)?.push(ev);
}
// `big` toasts are shown as a big message in the middle of the screen (being attacked, being voted out).
const toast = (state, to, text, sfx, big) => emit(state, to, big ? { type: 'toast', text, sfx, big: 1 } : { type: 'toast', text, sfx });
const fx = (state, kind, x, y) => emit(state, 'all', { type: 'fx', kind, x, y });
export const announce = (state, text) => toast(state, 'all', text);
/** Take (and clear) the events waiting for one human player. */
export function drainEvents(state, pid) {
  const q = state.outbox.get(pid);
  return q && q.length ? q.splice(0, q.length) : [];
}

// ---------------------------------------------------------------- inputs
export function setInput(state, pid, mx, my) {
  const p = byId(state, pid);
  if (!p) return;
  mx = Number.isFinite(mx) ? mx : 0; my = Number.isFinite(my) ? my : 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  p.input.mx = mx; p.input.my = my;
}
/** Tell the referee where a real player is (they move with Mythcraft's physics, not ours). */
export function setPos(state, pid, x, y) {
  const p = byId(state, pid);
  if (!p || !Number.isFinite(x) || !Number.isFinite(y)) return;
  if (Math.hypot(x - p.x, y - p.y) > 0.01) p.facing = x >= p.x ? 1 : -1;
  p.moving = Math.hypot(x - p.x, y - p.y) > 0.02;
  p.x = x; p.y = y;
}

/** A player tries to do something. The referee checks it is allowed. */
export function act(state, pid, action) {
  const p = byId(state, pid);
  if (!p || !action || state.phase === 'ended') return;
  if (state.phase === 'meeting') {
    if (action.type === 'vote') vote(state, p, action.target);
    else if (action.type === 'sus') callSus(state, p, action.target);
    else if (action.type === 'say') say(state, p, action.i);
    return;
  }
  switch (action.type) {
    case 'kill': return closeKill(state, p);
    case 'report': return report(state, p);
    case 'emergency': return emergency(state, p);
    case 'job': return finishJob(state, p, action.station);
    case 'transform': return transform(state, p);
    case 'typeKill': return typeKill(state, p, action.name);
    case 'revive': return revive(state, p, action.name);
    case 'halfDead': return toggleHalfDead(state, p);
    default:
  }
}

// ---------------------------------------------------------------- killing
/** Who would this player get if they pressed KILL right now? */
export function killTargetFor(state, p) {
  if (!isKiller(p)) return null;
  let best = null, bestD = CFG.KILL_RANGE ** 2;
  for (const t of state.players) {
    if (t.id === p.id || !t.alive || t.halfDead) continue;
    if (p.foeTeam && t.foeTeam) continue;           // Foes never get their own team
    const d = dist2(p, t);
    if (d <= bestD) { bestD = d; best = t; }
  }
  return best;
}

function closeKill(state, p) {
  if (!isKiller(p) || state.time < p.killReadyAt) return;
  const t = killTargetFor(state, p);
  if (!t) return;
  if (p.role === 'deafling') { p.killReadyAt = state.time + CFG.RECRUIT_COOLDOWN; recruit(state, p, t); }
  else { p.killReadyAt = state.time + CFG.KILL_COOLDOWN; kill(state, p, t, false); }
}

function kill(state, killer, victim, remote) {
  state.witnessLog.push({ killer: killer.id, victim: victim.id, x: victim.x, y: victim.y, remote });
  if (state.time < victim.shieldUntil) {
    toast(state, killer.id, `😲 ${victim.name} did not go down!`);
    toast(state, victim.id, `😮 ${killer.name} tried to get you, but you were shielded! You are still alive.`, 'save', true);
    return;
  }
  if (victim.role === 'deathstalker' && victim.saveLeft > 0) {
    victim.saveLeft = 0;
    victim.shieldUntil = state.time + CFG.SHIELD_TIME;
    fx(state, 'shield', victim.x, victim.y);
    toast(state, victim.id, `💀❤️ ${killer.name} tried to get you, but your Death Stalker power SAVED you! You are still alive. (That was your one save.)`, 'save', true);
    toast(state, killer.id, `😲 ${victim.name} did not go down!`);
    return;
  }
  victim.alive = false;
  victim.halfDead = false;
  state.bodies.push({ id: state.nextBodyId++, playerId: victim.id, name: victim.name, color: victim.color, x: victim.x, y: victim.y, killerId: killer.id });
  fx(state, remote ? 'bolt' : 'zap', victim.x, victim.y);
  toast(state, victim.id, remote
    ? `⚡ ${killer.name} the Death Stalker typed your name! Your lightbulb went out. You are a ghost now 👻`
    : `💥 ${killer.name} got you! Your lightbulb went out. You are a ghost now 👻 (you can still do jobs!)`, 'die', true);
  toast(state, killer.id, `💥 You got ${victim.name}!`, 'kill');
  checkWin(state);
}

function recruit(state, deafling, target) {
  state.witnessLog.push({ killer: deafling.id, victim: target.id, x: target.x, y: target.y, remote: false });
  if (target.role === 'deathstalker' || state.time < target.shieldUntil) {
    fx(state, 'shield', target.x, target.y);
    toast(state, deafling.id, `🦻 It bounced right off ${target.name}! Weird...`);
    toast(state, target.id, `🦻 ${deafling.name} the Deafling tried to turn you into a Foe, but it bounced right off you! You are still on your team.`, 'save', true);
    return;
  }
  target.foeTeam = true; target.recruited = true; target.role = 'foe'; target.jobs = [];
  target.killReadyAt = state.time + CFG.KILL_COOLDOWN;
  fx(state, 'recruit', target.x, target.y);
  toast(state, target.id, `🦻 ${deafling.name} the Deafling got you! You are a FOE now 😈 Go get the Allies!`, 'recruit', true);
  toast(state, deafling.id, `🦻 ${target.name} is on your team now! 😈`, 'recruit');
  checkWin(state);
}

// ---------------------------------------------------------------- Death Stalker powers
const isLiveStalker = p => p.role === 'deathstalker' && p.alive;

function transform(state, p) {
  if (!isLiveStalker(p) || state.time < p.transformReadyAt) return;
  p.form = p.form === 'ally' ? 'foe' : 'ally';
  p.transformReadyAt = state.time + 1;
  if (p.form === 'foe') p.killReadyAt = Math.max(p.killReadyAt, state.time + 3);
  toast(state, p.id, p.form === 'foe' ? '😈 You turned into a FOE!' : '😇 You turned back into an ALLY!', 'transform');
}

function typeKill(state, p, name) {
  if (!isLiveStalker(p) || p.halfDead || p.form !== 'foe' || p.typeKillsLeft <= 0) return;
  const t = byName(state, name);
  if (!t || t.id === p.id) { toast(state, p.id, '🤷 There is no robot with that name! Check your spelling.'); return; }
  if (!t.alive) { toast(state, p.id, `👻 ${t.name} is already a ghost!`); return; }
  if (t.halfDead) { toast(state, p.id, `🌫️ You can't find ${t.name} anywhere...`); return; }
  p.typeKillsLeft--;
  kill(state, p, t, true);
}

function revive(state, p, name) {
  if (!isLiveStalker(p) || p.halfDead || p.saveLeft <= 0) return;
  const t = byName(state, name);
  if (!t) { toast(state, p.id, '🤷 There is no robot with that name! Check your spelling.'); return; }
  if (t.alive) { toast(state, p.id, `💡 ${t.name} is not a ghost!`); return; }
  p.saveLeft = 0;
  const bodyIndex = state.bodies.findIndex(b => b.playerId === t.id);
  if (bodyIndex >= 0) { t.x = state.bodies[bodyIndex].x; t.y = state.bodies[bodyIndex].y; state.bodies.splice(bodyIndex, 1); }
  else { t.x = state.ship.button.x; t.y = state.ship.button.y + TILE; }
  t.alive = true;
  t.shieldUntil = state.time + CFG.SHIELD_TIME;
  t.killReadyAt = Math.max(t.killReadyAt, state.time + CFG.FIRST_COOLDOWN);
  if (!t.isBot) emit(state, t.id, { type: 'tp', x: t.x, y: t.y });
  fx(state, 'revive', t.x, t.y);
  toast(state, 'all', `✨ WHOA! ${t.name} is back alive!`, 'revive');
  checkWin(state);
}

function toggleHalfDead(state, p) {
  if (!isLiveStalker(p)) return;
  if (p.halfDead) endHalfDead(state, p, true);
  else if (state.time >= p.halfReadyAt) {
    p.halfDead = true;
    p.halfUntil = state.time + CFG.HALF_DEAD_MAX;
    toast(state, p.id, '👻 You are HALF-DEAD! Nobody can see you and you can float through walls!', 'ghost');
  }
}

function endHalfDead(state, p, withCooldown) {
  p.halfDead = false;
  if (withCooldown) p.halfReadyAt = state.time + CFG.HALF_DEAD_COOLDOWN;
  if (!isFloor(state.ship, p.x, p.y)) {
    const spot = nearestFloor(state.ship, p.x, p.y);
    p.x = spot.x; p.y = spot.y;
    if (!p.isBot) emit(state, p.id, { type: 'tp', x: p.x, y: p.y });
  }
  fx(state, 'revive', p.x, p.y);
  toast(state, p.id, '💡 POP! You are back alive!', 'revive');
}

// ---------------------------------------------------------------- jobs
/** Job progress for the whole ship. Death Stalker jobs are a bonus that helps the Allies. */
export function jobProgress(state) {
  let total = 0, done = 0;
  for (const p of state.players) {
    if (p.foeTeam) continue;
    done += p.jobs.filter(j => j.done).length;
    if (p.role !== 'deathstalker') total += p.jobs.length;
  }
  return { done: Math.min(done, total), total };
}

// Ghosts can still do jobs (as in the original: "you can still do jobs!"); half-dead Death Stalkers can not.
function finishJob(state, p, stationId) {
  if (p.halfDead) return;
  const job = p.jobs.find(j => j.station === stationId && !j.done);
  const station = state.ship.stations[stationId];
  if (!job || !station || !near(p, station, CFG.USE_RANGE + 1)) return;
  job.done = true;
  toast(state, p.id, '✅ Job done!', 'job');
  checkWin(state);
}

// ---------------------------------------------------------------- meetings
function report(state, p) {
  if (!p.alive || p.halfDead) return;
  const body = state.bodies.find(b => near(p, b, CFG.REPORT_RANGE));
  if (body) startMeeting(state, p, 'body', body);
}

function emergency(state, p) {
  if (!p.alive || p.halfDead || p.emergencyLeft <= 0) return;
  if (state.time < state.emergencyReadyAt || !near(p, state.ship.button, CFG.USE_RANGE + 1)) return;
  p.emergencyLeft--;
  startMeeting(state, p, 'button', null);
}

function startMeeting(state, caller, kind, body) {
  state.phase = 'meeting';
  state.meetingCount++;
  for (const p of state.players) {
    if (p.halfDead) endHalfDead(state, p, false);
    p.input.mx = 0; p.input.my = 0; p.moving = false;
  }
  state.meeting = {
    n: state.meetingCount, kind, callerId: caller.id, victimId: body ? body.playerId : null,
    room: body ? roomNameAt(state.ship, body.x, body.y) : '',
    nearBody: body ? state.players.filter(p => p.alive && p.id !== caller.id && near(p, body, TILE * 4)).map(p => p.id) : [],
    startedAt: state.time, phase: 'vote',   // 'vote' | 'result'
    votes: {}, chat: [], susCalls: [], susCount: {}, sayCount: {}, accuse: {}, resultAt: 0, tally: null, ejected: null,
  };
  emit(state, 'all', { type: 'meeting', sfx: 'meeting' });
}

function vote(state, p, target) {
  const m = state.meeting;
  if (m.phase !== 'vote' || !p.alive || m.votes[p.id] !== undefined) return;
  if (target !== 'skip') { const t = byId(state, target); if (!t || !t.alive) return; }
  m.votes[p.id] = target;
}

function callSus(state, p, targetId) {
  const m = state.meeting, t = byId(state, targetId);
  if (m.phase !== 'vote' || !p.alive || !t || !t.alive || t.id === p.id) return;
  m.susCount[p.id] = (m.susCount[p.id] ?? 0) + 1;
  if (m.susCount[p.id] > CFG.SUS_PER_MEETING) return;
  m.susCalls.push({ from: p.id, target: t.id });
  m.chat.push({ from: p.id, name: p.name, color: p.color, text: `I think ${t.name} is SUS! 🤨` });
}

/** A real player picks a preset phrase (by number) to say in the meeting. */
function say(state, p, i) {
  const m = state.meeting;
  if (m.phase !== 'vote' || !p.alive || !Number.isInteger(i) || i < 0 || i >= PHRASES.length) return;
  m.sayCount[p.id] = (m.sayCount[p.id] ?? 0) + 1;
  if (m.sayCount[p.id] > CFG.SAY_PER_MEETING) return;
  m.chat.push({ from: p.id, name: p.name, color: p.color, text: PHRASES[i].replace('{room}', roomNameAt(state.ship, p.x, p.y) || 'hallway') });
}

/** Robot AIs talk in meetings through here. (Real players only get the preset buttons.) */
export function botSay(state, p, text) {
  if (state.phase !== 'meeting' || !p.alive) return;
  state.meeting.chat.push({ from: p.id, name: p.name, color: p.color, text });
}

function stepMeeting(state) {
  const m = state.meeting, elapsed = state.time - m.startedAt;
  if (m.phase === 'vote') {
    const everyoneVoted = state.players.every(p => !p.alive || m.votes[p.id] !== undefined);
    if ((everyoneVoted && elapsed >= CFG.MEETING_MIN) || elapsed >= CFG.MEETING_MAX) tally(state);
  } else if (state.time >= m.resultAt) endMeeting(state);
}

function tally(state) {
  const m = state.meeting, counts = {};
  for (const p of state.players) {
    if (!p.alive) continue;
    (counts[m.votes[p.id] ?? 'skip'] ??= []).push(p.name);
  }
  m.tally = counts;
  const skipVotes = counts.skip?.length ?? 0;
  const ranked = Object.entries(counts).filter(([t]) => t !== 'skip').sort((a, b) => b[1].length - a[1].length);
  const top = ranked[0], tied = ranked[1] && ranked[1][1].length === top[1].length;
  if (top && !tied && top[1].length > skipVotes) {
    const out = byId(state, top[0]);
    out.alive = false;
    m.ejected = { id: out.id, name: out.name, color: out.color, wasFoe: !!(out.foeTeam || (out.role === 'deathstalker' && out.form === 'foe')), role: out.role };
    toast(state, out.id, '🗳️ You were voted out! Your lightbulb goes out. You are a ghost now 👻', 'die', true);
  }
  m.phase = 'result';
  m.resultAt = state.time + CFG.RESULT_TIME;
}

function endMeeting(state) {
  state.meeting = null;
  state.bodies = [];
  state.phase = 'play';
  placeAtSpawn(state);
  for (const p of state.players) p.killReadyAt = state.time + CFG.AFTER_MEETING_COOLDOWN;
  state.emergencyReadyAt = state.time + CFG.EMERGENCY_WAIT;
  checkWin(state);
}

// ---------------------------------------------------------------- winning
/** Allies win by finishing all jobs or voting out every Foe; Foes win when Foes >= everyone else. */
export function checkWin(state) {
  if (state.phase === 'ended') return;
  const alive = state.players.filter(p => p.alive);
  const foes = alive.filter(p => p.foeTeam).length, others = alive.length - foes, jobs = jobProgress(state);
  if (foes === 0) win(state, 'allies', 'All the Foes are gone!');
  else if (foes >= others) win(state, 'foes', 'The Foes took over the ship!');
  else if (jobs.total > 0 && jobs.done >= jobs.total) win(state, 'allies', 'All the jobs are done!');
}

/** Which team a player is on at the end. Death Stalkers count as whatever they were for longest. */
export function finalTeam(p) {
  if (p.foeTeam) return 'foes';
  if (p.role === 'deathstalker') return p.timeAsFoe > p.timeAsAlly ? 'foes' : 'allies';
  return 'allies';
}

function win(state, team, reason) {
  state.phase = 'ended';
  state.winner = {
    team, reason,
    roster: state.players.map(p => ({
      id: p.id, name: p.name, color: p.color, isBot: p.isBot, role: p.startRole, recruited: p.recruited, alive: p.alive,
      team: finalTeam(p), won: finalTeam(p) === team,
    })),
  };
  emit(state, 'all', { type: 'ended' });
}

// ---------------------------------------------------------------- the clock
function blocked(ship, x, y) {
  const r = CFG.RADIUS;
  return !isFloor(ship, x - r, y - r) || !isFloor(ship, x + r, y - r) || !isFloor(ship, x - r, y + r) || !isFloor(ship, x + r, y + r);
}
/** Move one robot AI. Ghosts float through walls; everyone else bumps into them. */
export function moveBody(ship, body, mx, my, dt, ghostly) {
  const speed = CFG.SPEED * (ghostly ? 1.15 : 1);
  const nx = body.x + mx * speed * dt, ny = body.y + my * speed * dt;
  if (ghostly) { body.x = Math.max(0, Math.min(ship.wBlocks, nx)); body.y = Math.max(0, Math.min(ship.hBlocks, ny)); return; }
  if (!blocked(ship, nx, body.y)) body.x = nx;
  if (!blocked(ship, body.x, ny)) body.y = ny;
}

function movePlayer(state, p, dt) {
  if (!p.isBot) return;                                 // real players move with Mythcraft's physics (setPos)
  const { mx, my } = p.input;
  p.moving = Math.hypot(mx, my) > 0.05;
  if (!p.moving) return;
  if (mx < -0.05) p.facing = -1; else if (mx > 0.05) p.facing = 1;
  moveBody(state.ship, p, mx, my, dt, !p.alive || p.halfDead);
}

/** Move the whole game forward by dt seconds. */
export function step(state, dt) {
  if (state.phase === 'ended') return;
  state.time += dt;
  if (state.phase === 'meeting') { stepMeeting(state); return; }
  for (const p of state.players) {
    movePlayer(state, p, dt);
    if (isLiveStalker(p)) {
      if (p.form === 'foe') p.timeAsFoe += dt; else p.timeAsAlly += dt;
      if (p.halfDead && state.time >= p.halfUntil) endHalfDead(state, p, true);
    }
  }
}

// ---------------------------------------------------------------- what is sent to the players
/** What every player may know: who is a ghost or half-dead, bodies, job progress, the meeting. */
export function publicState(state) {
  const m = state.meeting, wait = t => Math.max(0, Math.round((t - state.time) * 10) / 10);
  return {
    ph: state.phase, jobs: jobProgress(state),
    al: state.players.map(p => (p.alive ? (p.halfDead ? 2 : 1) : 0)),
    bodies: state.bodies.map(b => [b.id, Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10, state.players.findIndex(p => p.id === b.playerId)]),
    meet: m ? {
      n: m.n, kind: m.kind, phase: m.phase, room: m.room, caller: byId(state, m.callerId).name,
      victim: m.victimId ? byId(state, m.victimId).name : '',
      left: m.phase === 'vote' ? wait(m.startedAt + CFG.MEETING_MAX) : wait(m.resultAt),
      chat: m.chat.slice(-6).map(c => [c.name, c.text]),
      voted: state.players.map(p => (m.votes[p.id] !== undefined ? 1 : 0)),
      tally: m.phase === 'result' ? m.tally : null,
      ejected: m.phase === 'result' && m.ejected ? { id: m.ejected.id, name: m.ejected.name, color: m.ejected.color, role: m.ejected.role, wasFoe: m.ejected.wasFoe } : null,
    } : null,
    winner: state.winner ? { team: state.winner.team, reason: state.winner.reason, roster: state.winner.roster.map(r => [r.name, r.color, r.role, r.recruited ? 1 : 0, r.won ? 1 : 0, r.alive ? 1 : 0]) } : null,
  };
}

/** What only this player knows: their role, jobs, cooldowns, Death Stalker powers, and their Foe mates. */
export function privateFor(state, pid) {
  const me = byId(state, pid), wait = t => Math.max(0, Math.round(t - state.time));
  if (!me) return null;
  return {
    role: me.role, form: me.form, foe: me.foeTeam ? 1 : 0, alive: me.alive ? 1 : 0, half: me.halfDead ? 1 : 0,
    kill: wait(me.killReadyAt), tk: me.typeKillsLeft, sv: me.saveLeft, hf: me.halfDead ? wait(me.halfUntil) : wait(me.halfReadyAt),
    em: me.emergencyLeft, emIn: wait(state.emergencyReadyAt),
    jobs: me.jobs.map(j => [j.station, j.done ? 1 : 0]),
    mates: me.foeTeam ? state.players.filter(p => p.foeTeam && p.id !== me.id).map(p => p.name) : [],
    ghosts: me.role === 'deathstalker' ? state.players.filter(p => !p.alive).map(p => p.name) : [],
    vote: state.meeting && state.meeting.votes[pid] !== undefined ? String(state.meeting.votes[pid]) : '',
  };
}
