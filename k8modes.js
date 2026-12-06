// K8 Magic and powers: two game modes for modes.js / minigames.js: the Magic Carpet Race (single player, golden rings in the sky,
// the carpet is the Magic Carpet pet) and the Wizard Duel (multiplayer 1 against 1, spells only, best of 3).
// minigames.js hands each of them the same `env` as the other small games, plus `env.k8` (see modes.js): { carpet(), kit(), onCast(fn) }.
import { B } from './blocks.js';
import * as L from './k8logic.js';

export const K8_MINI = [
  { id: 'carpetrace', name: 'Magic Carpet Race', mp: false, desc: 'Fly your Magic Carpet through 8 golden rings in the sky, in order. Press R: a carpet appears, hop on it (right-click) and race! Best time is saved.' },
  { id: 'wizardduel', name: 'Wizard Duel', mp: true, desc: 'Multiplayer: two wizards, spells only! Each round has 10 duel hearts. Press R to start. Right-click casts your scrolls. Best of 3 wins.' },
];
export const K8_IDS = K8_MINI.map(m => m.id);

// The duel arena: a round stone floor with a pillar in each corner, east of spawn.
export const arenaLayout = spawn => ({ cx: spawn.x + 40, cz: spawn.z + 10, half: 9, y: spawn.y - 1 });
export const arenaSpots = A => [{ x: A.cx + 0.5 - 6, y: A.y + 1, z: A.cz + 0.5 }, { x: A.cx + 0.5 + 6, y: A.y + 1, z: A.cz + 0.5 }];

export function createK8Game(play, env) {
  const g = { play, state: 'idle', t0: 0, msg: '', msgT: 0, extra: {} };
  const say = t => { g.msg = t; g.msgT = 6; };
  const duel = play === 'wizardduel';
  const foe = () => env.players()[0] || null;
  const mySide = () => { const f = foe(); return !f || String(env.me()) < String(f.peer) ? 0 : 1; };

  // ---- the carpet race ----
  function startCarpet() {
    const course = g.extra.course = L.carpetCourse(env.spawn);
    course.forEach((c, i) => { for (const [x, y, z] of L.gateRing(c, i)) env.put(x, y, z, i === 0 ? B.GOLD_BLOCK : B.GLOWSTONE); });
    say('Rings are up in the sky, north of spawn. Press R to start.');
  }
  function updateCarpet() {
    const e = g.extra, gate = e.course[e.i];
    if (!gate) return;
    const p = env.pos();
    if (L.gateReached(gate, { x: p.x, y: p.y + 1, z: p.z })) {
      e.i++;
      if (e.i >= e.course.length) {
        const ms = env.now() - g.t0;
        g.state = 'idle';
        const best = env.st.bestCarpet == null || ms < env.st.bestCarpet;
        if (best) env.st.bestCarpet = ms;
        env.chat(`🧞 Carpet race done in ${env.fmtTime(ms)}${best ? ' (a new best!)' : ''}`);
        env.giveCoins(10, 'carpet race');
        env.trophy('carpetrace');
      } else say(`Ring ${e.i} of ${e.course.length}! Next one...`);
    }
  }

  // ---- the wizard duel ----
  function startDuelArena() {
    const A = g.extra.A = arenaLayout(env.spawn);
    env.flatten(A.cx - A.half - 1, A.cz - A.half - 1, A.cx + A.half + 1, A.cz + A.half + 1, A.y, B.STONE_BRICKS);
    for (const [dx, dz] of [[-A.half, -A.half], [A.half, -A.half], [-A.half, A.half], [A.half, A.half]]) for (let y = 1; y <= 4; y++) env.put(A.cx + dx, A.y + y, A.cz + dz, y === 4 ? B.GLOWSTONE : B.STONE_BRICKS);
    g.extra.d = L.newDuel();
    say('The arena is east of spawn. Two wizards, press R to start the duel!');
  }
  function beginRound() {
    const A = g.extra.A, s = arenaSpots(A)[mySide()];
    g.extra.d = { ...g.extra.d, hp: L.DUEL_HP, foeHp: L.DUEL_HP, shieldT: 0 };
    g.state = 'play';
    env.k8.kit();                                          // four scrolls to cast with
    env.tp(s.x, s.y, s.z);
    say(`Round ${g.extra.d.round}! Right-click casts your scrolls.`);
  }
  function endRound(result) {
    const d = L.duelNext(g.extra.d, result);
    g.extra.d = d;
    g.state = d.over ? 'idle' : 'wait';
    g.extra.waitT = 3;
    if (d.over) {
      const won = d.wins > d.foeWins;
      env.chat(won ? `🧙 You won the duel ${d.wins} to ${d.foeWins}!` : `🧙 The duel is over: ${d.wins} to ${d.foeWins}.`);
      if (won) { env.giveCoins(10, 'wizard duel'); env.trophy('wizardduel'); env.st.duelWins = (env.st.duelWins || 0) + 1; }
      g.extra.d = L.newDuel();
    } else say(result === 'win' ? 'You won the round! Next round in 3...' : 'You lost the round. Next round in 3...');
  }
  // my spell was cast: aim it at the other wizard (a shield protects me)
  function onCast(c) {
    if (g.state !== 'play') return;
    const d = g.extra.d;
    if (c.shape === 'shield') { d.shieldT = L.DUEL_SHIELD_SECONDS; say('Shield up!'); return; }
    const f = foe();
    if (!f || !Number.isFinite(f.x)) return;
    const dmg = L.duelDamage(c.element, c.shape, c.level);
    const to = { x: f.x - c.eye.x, y: f.y + 0.9 - c.eye.y, z: f.z - c.eye.z };
    const dist = Math.hypot(to.x, to.y, to.z) || 1;
    let hit;
    if (c.shape === 'ring') hit = dist <= 4;
    else {                                                   // the other wizard must be close to the line of the spell
      const along = to.x * c.dir.x + to.y * c.dir.y + to.z * c.dir.z;
      const off = Math.sqrt(Math.max(0, dist * dist - along * along));
      hit = along > 0 && along < 34 && off < (c.shape === 'wave' ? 2 : 1.3);
    }
    if (!hit) return;
    d.foeHp = Math.max(0, d.foeHp - dmg);
    env.send({ k: 'mg', g: play, sub: 'hit', dmg });
    if (d.foeHp <= 0) { env.send({ k: 'mg', g: play, sub: 'lost' }); endRound('win'); }
  }

  const api = {
    g,
    needsStart: () => g.state === 'idle',
    start() {
      if (duel) { startDuelArena(); env.k8.onCast(onCast); } else startCarpet();
    },
    startRound(fromNet = false, t = env.now()) {
      if (!api.needsStart()) return;
      g.t0 = t;
      if (duel) {
        g.extra.d = L.newDuel();
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        beginRound();
      } else {
        g.state = 'run'; g.extra.i = 0;
        env.k8.carpet();
        say('Hop on the carpet next to you (right-click it) and fly through the golden rings in order!');
      }
    },
    handle(d, peer) {
      if (d.g !== play || !duel) return;
      if (d.sub === 'hit' && g.state === 'play' && Number.isFinite(d.dmg)) {
        g.extra.d = L.duelTake(g.extra.d, Math.max(1, Math.min(8, d.dmg)));
        if (g.extra.d.hp <= 0) { env.send({ k: 'mg', g: play, sub: 'lost' }); endRound('lose'); }
      } else if (d.sub === 'lost' && g.state === 'play') {
        if (g.extra.d.hp > 0) { g.extra.d.foeHp = 0; endRound('win'); }       // the other wizard fell: I win the round
      } else if (!d.sub && Number.isFinite(d.t) && api.needsStart()) api.startRound(true, d.t);
    },
    onKill() {}, onStat() {},
    update(dt) {
      g.msgT = Math.max(0, g.msgT - dt);
      if (!duel) { if (g.state === 'run') updateCarpet(); return; }
      const d = g.extra.d;
      if (d && d.shieldT > 0) d.shieldT = Math.max(0, d.shieldT - dt);
      if (g.state === 'wait' && (g.extra.waitT -= dt) <= 0) beginRound();
    },
    hud() {
      const lines = [];
      if (duel) {
        const d = g.extra.d;
        lines.push(g.state === 'play' || g.state === 'wait' ? `🧙 Duel round ${d.round}/${L.DUEL_ROUNDS} · you ${d.hp} · them ${d.foeHp} · wins ${d.wins}-${d.foeWins}${d.shieldT > 0 ? ' · 🛡️' : ''}` : '🧙 Wizard Duel: press R to start');
      } else {
        const e = g.extra;
        lines.push(g.state === 'run' ? `🧞 Carpet race · ring ${e.i + 1}/${e.course.length} · ${env.fmtTime(env.now() - g.t0)}` : `🧞 Carpet Race: press R to start${env.st.bestCarpet != null ? ` · best ${env.fmtTime(env.st.bestCarpet)}` : ''}`);
      }
      if (g.msgT > 0) lines.push(g.msg);
      return lines;
    },
    questRows: () => [],
  };
  return api;
}
