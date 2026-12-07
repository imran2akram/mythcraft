// Team Battle jobs: each team member picks one when the battle starts. Pure rules (no imports), tested by test/realsword.test.mjs.
// Jobs ride on presence (field `jb`), so there are no new room topics. At most 1 Doctor and 1 Spy per team: if two players
// pick the same one, the earlier joiner keeps it and the other becomes an Attacker. The Captain stays as it is.

export const JOB_IDS = ['builder', 'trapper', 'attacker', 'spy', 'doctor'];
export const JOBS = {
  builder:  { icon: '🧱', name: 'Builder',  info: 'Places blocks 2 times faster (hold right click) and starts with extra building blocks.' },
  trapper:  { icon: '🪤', name: 'Trapper',  info: 'Starts with a few traps. Traps you place do not hurt your team.' },
  attacker: { icon: '⚔️', name: 'Attacker', info: 'Melee hits 1.2 times harder (within the damage caps).' },
  spy:      { icon: '🕵️', name: 'Spy',      info: 'A short invisibility burst every 60 seconds, then you see enemy name tags for 5 seconds.' },
  doctor:   { icon: '🩺', name: 'Doctor',   info: 'Carries Doctor Potions. Heals Downed and Knocked out teammates and brings lost limbs back.' },
};
export const LIMITED = ['doctor', 'spy'];            // at most one per team
export const cleanJob = j => (JOB_IDS.includes(j) ? j : '');
export const FALLBACK = 'attacker';
export const jobLabel = j => (JOBS[j] ? `${JOBS[j].icon} ${JOBS[j].name}` : 'no job');

// members: [{ peer, jt, job }] of one team. Returns { peer: job }, the jobs after the limits (empty job stays empty).
export function resolveJobs(members) {
  const sorted = [...members].sort((a, b) => (a.jt - b.jt) || String(a.peer).localeCompare(String(b.peer)));
  const taken = new Set(), out = {};
  for (const m of sorted) {
    let j = cleanJob(m.job);
    if (j && LIMITED.includes(j)) { if (taken.has(j)) j = FALLBACK; else taken.add(j); }
    out[m.peer] = j;
  }
  return out;
}
// Can this job still be picked on the team (not taken by someone else)?
export function jobFree(job, members, me) {
  if (!LIMITED.includes(job)) return true;
  const r = resolveJobs(members);
  return !Object.keys(r).some(p => p !== me && r[p] === job);
}

// ---------- numbers ----------
export const BUILD_REPEAT = 0.2;                     // a Builder who holds right click places a block this often (seconds)
export const ATTACK_MUL = 1.2;
// An Attacker's melee: 1.2 times, but never above the cap (and never lower than the plain hit).
export const attackDamage = (base, cap) => Math.max(base, Math.min(base * ATTACK_MUL, cap));
// What a job starts with: [item or block name, count]. main.js looks the names up in B and I.
export const KITS = {
  builder: [['PLANKS', 64], ['COBBLE', 64], ['GLASS', 16]],
  trapper: [['TRAP_SPIKES', 4], ['NET_TRAP', 3], ['ARROW_WALL', 2], ['FLAME_JET', 2]],
  attacker: [],
  spy: [],
  doctor: [['DOCTOR_POTION', 5]],
};

// ---------- the Spy ----------
export const SPY_COOLDOWN = 60, SPY_INVIS = 6, SPY_SEE = 5;
export const newSpy = () => ({ cd: 0, inv: 0, see: 0 });
export function spyTick(s, dt) {
  s.cd = Math.max(0, s.cd - dt);
  if (s.inv > 0) { s.inv -= dt; if (s.inv <= 0) { s.inv = 0; s.see = SPY_SEE; } }
  else s.see = Math.max(0, s.see - dt);
}
// Press the key: a burst of invisibility, if it is ready.
export function spyUse(s) {
  if (s.cd > 0 || s.inv > 0) return false;
  s.cd = SPY_COOLDOWN; s.inv = SPY_INVIS; s.see = 0;
  return true;
}
export const spySees = s => s.see > 0;

// ---------- Trapper ----------
// A trap placed by a team member (gm message { k: 'tp', x, y, z }): validated position or null.
export function cleanTrapMsg(d) {
  if (!d || d.k !== 'tp') return null;
  const x = d.x, y = d.y, z = d.z;
  if (![x, y, z].every(Number.isInteger) || Math.abs(x) > 1e5 || y < -64 || y > 512 || Math.abs(z) > 1e5) return null;
  return { x, y, z };
}
// Is a hurt from `from` ({ x, z }) a trap of my team? `traps`: Map of "x,z" columns to team. Checks the 3 by 3 columns around.
export function teamTrapNear(traps, from, myTeam) {
  if (!myTeam || !from) return false;
  const fx = Math.floor(from.x), fz = Math.floor(from.z);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (traps.get(`${fx + dx},${fz + dz}`) === myTeam) return true;
  return false;
}
