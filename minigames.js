// Small game modes built on the same ideas as the first ones (rounds with R, coins, trophies): Parkour, TNT Run,
// Spleef, King of the Hill, Zombie Waves, Boss Rush, Scavenger Hunt and the Story. The layouts are made from the
// world spawn only, so every player's game builds the same arena without sending blocks. No Three.js in here;
// modes.js gives each game an `env` of hooks (see create). The pure helpers at the top are used by the tests.

import { B } from './blocks.js';
import { I } from './items.js';
import { COOK_MODE, createCookComp } from './k6cook.js';
import { K8_MINI, createK8Game, K8_IDS } from './k8modes.js';      // Magic Carpet Race and Wizard Duel (k8modes.js)

// ---------- the list (modes.js adds these to its PLAYS) ----------
export const MINI = [
  { id: 'parkour', name: 'Parkour', mp: false, desc: 'A jumping course north of spawn with checkpoints. Press Q to start the timer; fall and you go back to the last checkpoint.' },
  { id: 'tntrun', name: 'TNT Run', mp: false, desc: 'Run on a sand floor: every block you step on disappears. Press Q to start; fall and your time is saved.' },
  { id: 'spleef', name: 'Spleef', mp: true, desc: 'Multiplayer: break the snow floor under the other players. The last one standing wins.' },
  { id: 'koth', name: 'King of the Hill', mp: true, desc: 'Multiplayer: stand on top of the hill to score points for 3 minutes. Push the others off!' },
  { id: 'waves', name: 'Zombie Waves', mp: false, desc: 'Waves of zombies, a bigger one each time. Press Q to start. How many waves can you beat?' },
  { id: 'bossrush', name: 'Boss Rush', mp: false, desc: 'Five tough creatures in a row. Press Q to call the first one.' },
  { id: 'scavenger', name: 'Scavenger Hunt', mp: false, desc: 'Find and collect everything on your list. The list is the same for the same world.' },
  { id: 'story', name: 'Story Mode', mp: false, desc: 'A short adventure of 7 quests, from chopping wood to beating a boss.' },
  ...K8_MINI,
];
MINI.push(COOK_MODE);                           // Cooking Competition (k6cook.js)
export const MINI_IDS = MINI.map(m => m.id);

// ---------- layouts ----------
// Parkour: platforms in a line going north from the start; each is 2 x 2 and a jump away. Every 4th is a checkpoint.
export function parkourLayout(spawn) {
  const sx = spawn.x, sz = spawn.z - 30, y0 = spawn.y - 1;
  const start = { x: sx, y: y0, z: sz };
  const plats = [];
  const sway = [0, 2, 3, 1, -1, -3, -2, 0, 2, 3, 1, -1, -2, 0];
  for (let i = 0; i < sway.length; i++) {
    plats.push({ x: sx + sway[i], y: y0 + Math.floor((i + 1) / 2), z: sz - 4 * (i + 1), cp: (i + 1) % 4 === 0 });
  }
  const last = plats[plats.length - 1];
  const finish = { x: last.x, y: last.y + 1, z: last.z - 5 };
  return { start, plats, finish };
}

// The floor for TNT Run and Spleef: 20 x 20, high above the ground, north-west of spawn.
export function floorLayout(spawn) {
  return { cx: spawn.x - 6, cz: spawn.z - 70, half: 10, y: spawn.y + 10 };
}
export const floorBlocks = (L, id) => {
  const out = [];
  for (let x = L.cx - L.half; x < L.cx + L.half; x++) for (let z = L.cz - L.half; z < L.cz + L.half; z++) out.push([x, L.y, z, id]);
  return out;
};

// King of the Hill: a round mound of stone bricks; the top is the scoring spot.
export function hillLayout(spawn) {
  return { cx: spawn.x + 30, cz: spawn.z - 45, r: 7, y0: spawn.y - 1, top: spawn.y - 1 + 5 };
}
export function hillBlocks(L) {
  const out = [];
  for (let dx = -L.r; dx <= L.r; dx++) for (let dz = -L.r; dz <= L.r; dz++) {
    const d = Math.hypot(dx, dz);
    if (d > L.r) continue;
    const h = Math.max(0, Math.round(5 - d * 0.75));        // 5 at the top, 0 at the edge
    for (let y = 0; y <= h; y++) out.push([L.cx + dx, L.y0 + y, L.cz + dz, y === h ? B.STONE_BRICKS : B.COBBLE]);
  }
  return out;
}
export const onHill = (L, p) => Math.hypot(p.x - (L.cx + 0.5), p.z - (L.cz + 0.5)) <= 2.6 && p.y >= L.top - 0.5 && p.y <= L.top + 3;
export const KOTH_MS = 180000;

// Scavenger Hunt: 5 things from a pool, chosen from the world seed.
const POOL = [
  { id: B.WOOD, n: 8, text: 'wood' }, { id: B.COBBLE, n: 12, text: 'cobblestone' }, { id: B.SAND, n: 10, text: 'sand' },
  { id: B.DIRT, n: 16, text: 'dirt' }, { id: B.LEAVES, n: 6, text: 'leaves' }, { id: B.COAL, n: 4, text: 'coal ore' },
  { id: B.GRAVEL, n: 8, text: 'gravel' }, { id: B.SNOW, n: 6, text: 'snow' }, { id: B.PLANKS, n: 12, text: 'planks' },
  { id: I.APPLE, n: 1, text: 'an apple' }, { id: B.STONE, n: 10, text: 'stone' }, { id: B.GLASS, n: 4, text: 'glass' },
];
export function scavengerList(seed, hash01) {
  const ids = POOL.map((_, i) => i);
  const out = [];
  for (let k = 0; k < 5; k++) {
    const j = Math.floor(hash01(seed, k, 274) * ids.length);
    out.push(POOL[ids.splice(j, 1)[0]]);
  }
  return out;
}

// Zombies in a wave, and the creatures of the Boss Rush.
export const waveSize = n => 2 + 2 * n;
export const BOSS_ORDER = ['basilisk', 'griffin', 'wendigo', 'dragon', 'hydra'];

// The Story: 7 quests in a chain. `stat` is one stat name or a list; progress counts what happens after the quest starts.
export const QUESTS = [
  { title: 'Gather wood', text: 'Chop 5 wood to start your adventure.', stat: `mine:${B.WOOD}`, goal: 5, coins: 5 },
  { title: 'Dig deep', text: 'Mine 15 stone.', stat: `mine:${B.STONE}`, goal: 15, coins: 8 },
  { title: 'Build a shelter', text: 'Place 25 blocks to make a safe home.', stat: 'place', goal: 25, coins: 10 },
  { title: 'Survive the night', text: 'Defeat 6 monsters.', stat: 'kill:*', goal: 6, coins: 12 },
  { title: 'Explorer', text: 'Walk 400 blocks to find the old places.', stat: 'walk', goal: 400, coins: 12 },
  { title: 'The Trial', text: 'Finish a Trial at a Trial Spawner.', stat: 'trial', goal: 1, coins: 20 },
  { title: 'Boss fight', text: 'Defeat a Hydra, a Kraken or a dragon.', stat: ['kill:hydra', 'kill:kraken', 'kill:dragon', 'kill:ender_dragon'], goal: 1, coins: 40 },
];
export const questMatches = (q, stat) => (Array.isArray(q.stat) ? q.stat.includes(stat) : q.stat === stat);
// Count `amount` of `stat` towards the story saved in `s` ({ i, n }). Returns the quest that was just finished, or null.
export function storyProgress(s, stat, amount) {
  const q = QUESTS[s.i];
  if (!q || !questMatches(q, stat)) return null;
  s.n += amount;
  if (s.n < q.goal) return null;
  s.i++; s.n = 0;
  return q;
}

// ---------- one game ----------
// env: { put(x,y,z,id), surfaceY(x,z), hash01(...), seed, spawn, st (this world's saved numbers), mp,
//        tp(x,y,z), pos(), dead(), chat(t), toast(a,b), giveCoins(n,why), trophy(key), send(msg), me(), players(), now(),
//        countItem(id), spawnMob(key,x,y,z), mobCount(key), fmtTime(ms), flatten(x0,z0,x1,z1,y,top) }
export function create(play, env) {
  if (play === 'cook') return createCookComp(env);      // Cooking Competition (k6cook.js)
  if (K8_IDS.includes(play)) return createK8Game(play, env);
  const g = { play, state: 'idle', t0: 0, msg: '', msgT: 0, extra: {} };
  const say = t => { g.msg = t; g.msgT = 6; };
  const api = {
    g,
    needsStart: () => ['parkour', 'tntrun', 'spleef', 'koth', 'waves', 'bossrush'].includes(play) && g.state !== 'play' && g.state !== 'run',

    // ---- set up ----
    start() {
      const sp = env.spawn;
      if (play === 'parkour') {
        const L = g.extra.L = parkourLayout(sp);
        env.flatten(L.start.x - 3, L.start.z - 3, L.start.x + 3, L.start.z + 3, L.start.y, B.STONE_BRICKS);
        for (const p of L.plats) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) env.put(p.x + dx, p.y, p.z + dz, p.cp ? B.GOLD_BLOCK : B.STONE_BRICKS);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) env.put(L.finish.x + dx, L.finish.y, L.finish.z + dz, B.GOLD_BLOCK);
        g.extra.cp = null;
      } else if (play === 'tntrun' || play === 'spleef') {
        const L = g.extra.L = floorLayout(sp);
        g.extra.id = play === 'tntrun' ? B.SAND : B.SNOW;
        for (const [x, y, z, id] of floorBlocks(L, g.extra.id)) env.put(x, y, z, id);
        g.extra.gone = new Map();
      } else if (play === 'koth') {
        const L = g.extra.L = hillLayout(sp);
        env.flatten(L.cx - L.r - 2, L.cz - L.r - 2, L.cx + L.r + 2, L.cz + L.r + 2, L.y0);
        for (const [x, y, z, id] of hillBlocks(L)) env.put(x, y, z, id);
        g.extra.scores = {};
      } else if (play === 'scavenger') {
        if (!Array.isArray(env.st.hunt) || env.st.hunt.length !== 5) env.st.hunt = scavengerList(env.seed, env.hash01).map(p => ({ ...p, done: false }));
        g.extra.list = env.st.hunt;
        env.toast('🔍 Scavenger Hunt!', 'Collect everything on the list (it shows in the quest list). Finish them all for coins!');
      } else if (play === 'story') {
        if (!env.st.story || typeof env.st.story.i !== 'number') env.st.story = { i: 0, n: 0 };
        g.extra.s = env.st.story;
        if (g.extra.s.i === 0 && g.extra.s.n === 0) env.toast('📖 Story Mode', `Quest 1 of ${QUESTS.length}: ${QUESTS[0].title}. ${QUESTS[0].text}`);
      }
    },

    // ---- rounds (R) ----
    startRound(fromNet = false, t = env.now()) {
      if (!api.needsStart()) return;
      g.t0 = t;
      if (play === 'parkour') {
        g.state = 'run'; g.extra.cp = null;
        env.tp(g.extra.L.start.x + 0.5, g.extra.L.start.y + 1, g.extra.L.start.z + 0.5);
        say('Go! Jump north along the platforms.');
      } else if (play === 'tntrun' || play === 'spleef') {
        const L = g.extra.L;
        for (const [x, y, z, id] of floorBlocks(L, g.extra.id)) env.put(x, y, z, id);   // a fresh floor
        g.extra.gone.clear();
        g.state = 'play';
        g.extra.alive = new Set([env.me(), ...env.players().map(p => p.peer)]);
        g.extra.lost = false;
        env.tp(L.cx + 0.5 + (env.me() === 'me' ? 0 : (hashN(env.me()) % 7) - 3), L.y + 1, L.cz + 0.5);
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        say(play === 'tntrun' ? 'Run! Every block you step on falls away.' : 'Break the snow under the others!');
      } else if (play === 'koth') {
        g.state = 'play'; g.extra.scores = {}; g.extra.mine = 0; g.extra.tick = 0; g.extra.sent = 0;
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        say('Get on top of the hill and stay there!');
      } else if (play === 'waves') {
        g.state = 'play'; g.extra.wave = 0; g.extra.next = 0.5;
        say('Zombie waves are coming!');
      } else if (play === 'bossrush') {
        g.state = 'play'; g.extra.i = -1; g.extra.next = 0.5; g.extra.waiting = false;
        say('Boss Rush! Five creatures, one after the other.');
      }
    },

    // ---- messages (topic "gm", kind "mg") ----
    handle(d, peer) {
      if (d.g !== play) return;
      if (d.sub === 'lost' && g.extra.alive) { g.extra.alive.delete(peer); checkSpleef(); }
      else if (d.sub === 'score' && play === 'koth' && Number.isFinite(d.s)) g.extra.scores[peer] = d.s;
      else if (!d.sub && Number.isFinite(d.t) && api.needsStart()) api.startRound(true, d.t);
    },

    onKill(key) {
      if (play === 'waves' || play === 'bossrush') {/* counted in update from the mobs that are left */}
      if (play === 'bossrush' && g.state === 'play' && g.extra.i >= 0 && key === BOSS_ORDER[g.extra.i]) { g.extra.waiting = false; g.extra.next = 3; }
    },
    onStat(stat, amount) {
      if (play !== 'story') return;
      const q = storyProgress(g.extra.s, stat, amount);
      if (q) {
        env.giveCoins(q.coins, `quest done: ${q.title}`);
        const nq = QUESTS[g.extra.s.i];
        if (nq) env.toast(`📖 Quest ${g.extra.s.i + 1} of ${QUESTS.length}`, `${nq.title}: ${nq.text}`);
        else { env.toast('📖 The end!', 'You finished the whole story. Great adventure!'); env.trophy('story'); }
      }
    },

    // ---- every frame ----
    update(dt) {
      g.msgT = Math.max(0, g.msgT - dt);
      const p = env.pos();
      if (play === 'parkour' && g.state === 'run') updateParkour(p);
      else if ((play === 'tntrun' || play === 'spleef') && g.state === 'play') updateFloor(p);
      else if (play === 'koth' && g.state === 'play') updateKoth(dt, p);
      else if (play === 'waves' && g.state === 'play') updateWaves(dt, p);
      else if (play === 'bossrush' && g.state === 'play') updateBossRush(dt, p);
      else if (play === 'scavenger') updateScavenger(dt);
    },

    // ---- text ----
    hud() {
      const e = g.extra;
      const lines = [];
      if (play === 'parkour') lines.push(g.state === 'run' ? `🧗 Parkour · ${env.fmtTime(env.now() - g.t0)} · checkpoint ${e.cp === null ? 'start' : e.cp + 1}` : `🧗 Parkour: press Q to start${env.st.bestParkour != null ? ` · best ${env.fmtTime(env.st.bestParkour)}` : ''}`);
      if (play === 'tntrun') lines.push(g.state === 'play' ? `🏃 TNT Run · ${env.fmtTime(env.now() - g.t0)}` : `🏃 TNT Run: press Q to start${env.st.bestTnt != null ? ` · best ${env.fmtTime(env.st.bestTnt)}` : ''}`);
      if (play === 'spleef') lines.push(g.state === 'play' ? `❄️ Spleef · ${e.alive ? e.alive.size : 1} left${e.lost ? ' · you are out!' : ''}` : '❄️ Spleef: press Q to start');
      if (play === 'koth') lines.push(g.state === 'play' ? `👑 King of the Hill · you ${e.mine} points${bestOther()} · ${mmss(KOTH_MS - (env.now() - g.t0))}` : '👑 King of the Hill: press Q to start');
      if (play === 'waves') lines.push(g.state === 'play' ? `🧟 Wave ${e.wave} · ${env.mobCount('zombie')} zombies left` : `🧟 Zombie Waves: press Q to start${env.st.bestWave ? ` · best wave ${env.st.bestWave}` : ''}`);
      if (play === 'bossrush') lines.push(g.state === 'play' ? `👹 Boss Rush ${Math.max(1, e.i + 1)}/${BOSS_ORDER.length}` : `👹 Boss Rush: press Q to start${env.st.bestBoss ? ` · best ${env.st.bestBoss}/${BOSS_ORDER.length}` : ''}`);
      if (play === 'scavenger') lines.push(`🔍 Scavenger Hunt ${e.list.filter(x => x.done).length}/5`);
      if (play === 'story') lines.push(QUESTS[e.s.i] ? `📖 Quest ${e.s.i + 1}/${QUESTS.length}: ${QUESTS[e.s.i].title}` : '📖 Story complete!');
      if (g.msgT > 0) lines.push(g.msg);
      return lines;
    },
    questRows() {
      const e = g.extra;
      if (play === 'scavenger') return e.list.map(x => ({ title: `🔍 ${x.n} ${x.text}`, text: x.done ? 'Found!' : `${Math.min(x.n, env.countItem(x.id))}/${x.n}`, done: x.done }));
      if (play === 'story' && QUESTS[e.s.i]) { const q = QUESTS[e.s.i]; return [{ title: `📖 ${q.title}`, text: `${q.text} (${Math.floor(e.s.n)}/${q.goal})`, done: false }]; }
      return [];
    },
  };

  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const hashN = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const bestOther = () => { const v = Object.values(g.extra.scores); return v.length ? ` · best other ${Math.max(...v)}` : ''; };
  const homeSpot = () => env.tp(env.spawn.x + 0.5, env.spawn.y + 1, env.spawn.z + 0.5);

  function updateParkour(p) {
    const L = g.extra.L;
    L.plats.forEach((pl, i) => { if (pl.cp && Math.hypot(p.x - pl.x - 1, p.z - pl.z - 1) < 2 && Math.abs(p.y - pl.y - 1) < 2 && g.extra.cp !== i) { g.extra.cp = i; say('Checkpoint!'); } });
    const cp = g.extra.cp === null ? L.start : { x: L.plats[g.extra.cp].x + 0.5, y: L.plats[g.extra.cp].y, z: L.plats[g.extra.cp].z + 0.5 };
    if (p.y < Math.min(cp.y, L.start.y) - 3) { env.tp(cp.x + 0.5, cp.y + 2, cp.z + 0.5); say('Oops! Back to the checkpoint.'); return; }
    if (Math.hypot(p.x - L.finish.x - 0.5, p.z - L.finish.z - 0.5) < 2.5 && p.y >= L.finish.y) {
      const ms = env.now() - g.t0;
      g.state = 'idle';
      const first = env.st.bestParkour == null || ms < env.st.bestParkour;
      if (first) env.st.bestParkour = ms;
      env.chat(`🧗 Parkour done in ${env.fmtTime(ms)}${first ? ' (a new best!)' : ''}`);
      env.giveCoins(10, 'parkour finished');
      env.trophy('parkour');
    }
  }
  function updateFloor(p) {
    const L = g.extra.L;
    if (play === 'tntrun') {                                    // the block you stand on falls away a moment later
      const x = Math.floor(p.x), z = Math.floor(p.z);
      if (Math.abs(p.y - (L.y + 1)) < 1.2 && env.getBlock(x, L.y, z) === g.extra.id) g.extra.gone.set(`${x},${z}`, env.now() + 450);
      for (const [k, at] of g.extra.gone) if (env.now() >= at) { const [gx, gz] = k.split(',').map(Number); env.put(gx, L.y, gz, 0); g.extra.gone.delete(k); }
    }
    if (p.y < L.y - 1.5 && !g.extra.lost) {
      g.extra.lost = true;
      const ms = env.now() - g.t0;
      if (play === 'tntrun') {
        g.state = 'idle';
        const best = env.st.bestTnt == null || ms > env.st.bestTnt;
        if (best) env.st.bestTnt = ms;
        env.chat(`🏃 You lasted ${env.fmtTime(ms)}${best ? ' (a new best!)' : ''}`);
        env.giveCoins(Math.min(15, Math.floor(ms / 10000) + 1), 'TNT Run');
        if (ms >= 60000) env.trophy('tntrun');
        homeSpot();
      } else {
        g.extra.alive.delete(env.me());
        if (env.mp) env.send({ k: 'mg', g: play, sub: 'lost' });
        env.chat('❄️ You fell! You are out of this round.');
        homeSpot();
        checkSpleef();
      }
    }
  }
  function checkSpleef() {
    if (play !== 'spleef' || g.state !== 'play') return;
    const left = [...g.extra.alive].filter(id => id === env.me() || env.players().some(p => p.peer === id));
    if (left.length <= 1 && (left.length === 0 || env.players().length > 0 || g.extra.lost)) {
      g.state = 'idle';
      if (left[0] === env.me() && !g.extra.lost) { env.chat('❄️ You are the last one standing: you win Spleef!'); env.giveCoins(15, 'Spleef win'); env.trophy('spleef'); }
      else env.chat('❄️ Spleef is over.');
    }
  }
  function updateKoth(dt, p) {
    const L = g.extra.L;
    g.extra.tick += dt;
    if (g.extra.tick >= 1) { g.extra.tick -= 1; if (onHill(L, p)) g.extra.mine++; }
    if (env.mp && env.now() - g.extra.sent > 3000) { g.extra.sent = env.now(); env.send({ k: 'mg', g: play, sub: 'score', s: g.extra.mine }); }
    if (env.now() - g.t0 >= KOTH_MS) {
      g.state = 'idle';
      const others = Math.max(0, ...Object.values(g.extra.scores));
      env.chat(`👑 King of the Hill is over! You scored ${g.extra.mine}${others ? `, the best other player ${others}` : ''}.`);
      if (g.extra.mine > others) { env.giveCoins(20, 'King of the Hill win'); env.trophy('koth'); }
    }
  }
  function ringSpot(r, k, n) {
    const p = env.pos(), a = (k / n) * Math.PI * 2;
    const x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
    return [x + 0.5, env.surfaceY(x, z) + 1, z + 0.5];
  }
  function updateWaves(dt) {
    if (env.dead()) { endWaves(); return; }
    g.extra.next -= dt;
    if (g.extra.next > 0 || env.mobCount('zombie') > 0) return;
    if (g.extra.wave > 0) env.giveCoins(2 + g.extra.wave, `wave ${g.extra.wave} beaten`);
    g.extra.wave++;
    const n = waveSize(g.extra.wave);
    for (let k = 0; k < n; k++) env.spawnMob('zombie', ...ringSpot(11, k, n));
    g.extra.next = 5;
    say(`Wave ${g.extra.wave}: ${n} zombies!`);
  }
  function endWaves() {
    g.state = 'idle';
    const w = Math.max(0, g.extra.wave - 1);
    if (w > (env.st.bestWave || 0)) env.st.bestWave = w;
    env.chat(`🧟 You beat ${w} wave${w === 1 ? '' : 's'}.`);
    if (w >= 5) env.trophy('waves');
  }
  function updateBossRush(dt) {
    if (env.dead()) { g.state = 'idle'; const n = Math.max(0, g.extra.i); if (n > (env.st.bestBoss || 0)) env.st.bestBoss = n; env.chat(`👹 Boss Rush over: you beat ${n}.`); return; }
    g.extra.next -= dt;
    if (g.extra.next > 0 || g.extra.waiting) return;
    g.extra.i++;
    if (g.extra.i >= BOSS_ORDER.length) {
      g.state = 'idle';
      env.st.bestBoss = BOSS_ORDER.length;
      env.chat('👹 You beat the whole Boss Rush!');
      env.giveCoins(40, 'Boss Rush');
      env.trophy('bossrush');
      return;
    }
    env.spawnMob(BOSS_ORDER[g.extra.i], ...ringSpot(12, 0, 1));
    g.extra.waiting = true;
    say(`Here comes number ${g.extra.i + 1}!`);
  }
  let scanT = 0;
  function updateScavenger(dt) {
    scanT -= dt;
    if (scanT > 0) return;
    scanT = 0.7;
    const list = g.extra.list;
    for (const x of list) if (!x.done && env.countItem(x.id) >= x.n) { x.done = true; env.chat(`🔍 Found ${x.n} ${x.text}!`); }
    if (list.every(x => x.done) && !env.st.huntDone) {
      env.st.huntDone = true;
      env.giveCoins(25, 'Scavenger Hunt');
      env.trophy('scavenger');
      env.toast('🔍 You found everything!', 'Scavenger Hunt complete.');
    }
  }
  return api;
}
