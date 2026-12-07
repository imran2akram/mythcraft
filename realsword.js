// "Real Sword Fighting" world option: body parts, lost limbs, Wounded, and the Doctor rescue rules.
// Pure rules (no Three.js, no DOM, no imports), tested by test/realsword.test.mjs. Everything is blocky and cartoon-like:
// a lost limb pops off as a plain cube with a grey "poof", and "bleeding" is called Wounded (little hearts, never gore).
//
// A body is a plain object: { hp: { h, b, la, ra, ll, rl }, lost: ['ll', ...], wl, wa, status, st }.
//   part ids: h head, b body, la left arm, ra right arm, ll left leg, rl right leg
//   wl / wa: Wounded seconds left / seconds since the last Wounded tick
//   status: '' | 'down' (Downed, crawling, 30 s) | 'ko' (Knocked out, "brain-dead" in the code comments, 60 s); st: seconds left

export const PARTS = ['h', 'b', 'la', 'ra', 'll', 'rl'];
export const LIMBS = ['la', 'ra', 'll', 'rl'];
export const PART_NAME = { h: 'head', b: 'body', la: 'left arm', ra: 'right arm', ll: 'left leg', rl: 'right leg' };
export const NORMAL_HP = 20, MAX_HP = 100;            // 10 hearts normally, 50 hearts (100 hp) with the option on
export const PART_HP = { h: 30, b: 40, la: 20, ra: 20, ll: 20, rl: 20 };
export const HEAD_MUL = 1.5;
export const LIMB_LOSS_HP = 10;                       // hearts lost when a limb pops off (hp)
export const WOUND_HIT = 10, WOUND_LOSS = 20, WOUND_CAP = 30, WOUND_EVERY = 2;      // Wounded seconds
export const DOWN_SECS = 30, KO_SECS = 60, HEART_HIT_CHANCE = 0.15;
export const POTION_MAX = 5, POTION_EVERY = 60, POTION_RANGE = 3, HEAL_RANGE = 6;
export const CALL_SECS = 20;
export const ONLY_DOCTOR = 'Only a Doctor can use this';
export const ONLY_DOCTOR_HEAL = '🩺 Only a Doctor can heal you now';
export const NO_DOCTOR = 'No doctor on your team';

export const maxHp = on => (on ? MAX_HP : NORMAL_HP);
export const cleanPart = p => (PARTS.includes(p) ? p : '');

// `maxHp` of a small creature scales the limb hp and the hearts lost with a limb (a 20 hp zombie loses a leg before it dies).
// The player (maxHp 100 or more) always has the full numbers.
export function newBody(maxHp = 100) {
  const k = Math.min(1, maxHp / 100) ;
  const limb = Math.max(4, Math.round(PART_HP.ll * Math.max(0.3, k)));
  const b = { hp: { ...PART_HP }, lost: [], wl: 0, wa: 0, status: '', st: 0 };
  if (k < 1) { for (const p of LIMBS) b.hp[p] = limb; b.loss = Math.max(2, Math.round(LIMB_LOSS_HP * Math.max(0.2, k))); }
  return b;
}
export const isLost = (b, part) => b.lost.includes(part);

// ---------- which part was hit ----------
// fy: the hit point's height as a fraction of the target (0 feet, 1 top). lat: how far to the target's right side the hit
// is, in units of the target's half width (negative: its left).
export const LEG_TO = 0.38, HEAD_FROM = 0.74, ARM_LAT = 0.55;
export function pickPart(fy, lat = 0) {
  const y = Number.isFinite(fy) ? fy : 0.5, l = Number.isFinite(lat) ? lat : 0;
  if (y >= HEAD_FROM) return 'h';
  if (y < LEG_TO) return l >= 0 ? 'rl' : 'll';
  if (Math.abs(l) > ARM_LAT) return l > 0 ? 'ra' : 'la';
  return 'b';
}
// Sideways offset of a hit point from a target's centre, in half widths, to the target's right. `yaw` is the target's
// model rotation (its local +x, the right arm, points to (cos yaw, -sin yaw)).
export function sideOf(hx, hz, cx, cz, yaw, half = 0.3) {
  return ((hx - cx) * Math.cos(yaw) - (hz - cz) * Math.sin(yaw)) / (half || 0.3);
}
// A mob's blow on the player: small mobs mostly hit the legs. `r` gives numbers 0 to 1.
export function attackPart(mobHeight, r = Math.random) {
  const x = r(), leg = () => (r() < 0.5 ? 'll' : 'rl'), arm = () => (r() < 0.5 ? 'la' : 'ra');
  if (mobHeight < 1.0) return x < 0.85 ? leg() : 'b';
  if (mobHeight < 1.5) return x < 0.45 ? leg() : x < 0.85 ? 'b' : arm();
  return x < 0.15 ? leg() : x < 0.3 ? 'h' : x < 0.5 ? arm() : 'b';
}
// Is a mob model (a list of [w, h, d, x, y, z, colour] boxes) built head/body/arms/legs? Parts 0 to 5 are
// head, body, left arm, right arm, left leg, right leg in mobs.js `humanoid()`.
export function isHumanoidParts(parts) {
  if (!Array.isArray(parts) || parts.length < 6) return false;
  const [hd, bd, la, ra, ll, rl] = parts;
  return [hd, bd, la, ra, ll, rl].every(Array.isArray)
    && hd[4] > 1.4 && la[3] < 0 && ra[3] > 0 && ll[3] < 0 && rl[3] > 0 && ll[4] < 0.8 && rl[4] < 0.8 && la[4] > 0.9 && ra[4] > 0.9;
}
export const PART_MESH = { h: 0, b: 1, la: 2, ra: 3, ll: 4, rl: 5 };      // child index of each part in a mob's model group

// ---------- hits ----------
// Apply a hit of `dmg` (hearts damage before the head bonus) to a part. A hit on a limb that is already gone lands on the body.
// Returns { part, dmg (what the hearts lose), lost: [parts that came off], extra (more hp lost with a limb), headCrit }.
export function applyHit(b, part, dmg) {
  let p = cleanPart(part) || 'b';
  if (LIMBS.includes(p) && isLost(b, p)) p = 'b';
  const out = p === 'h' ? dmg * HEAD_MUL : dmg;
  const res = { part: p, dmg: out, lost: [], extra: 0, headCrit: false };
  const before = b.hp[p];
  b.hp[p] = Math.max(0, before - out);                 // a limb takes the same amount as the hearts do
  if (LIMBS.includes(p) && b.hp[p] <= 0) { b.lost.push(p); res.lost.push(p); res.extra = b.loss || LIMB_LOSS_HP; }
  if (p === 'h' && before > 0 && b.hp.h <= 0) res.headCrit = true;
  if (LIMBS.includes(p)) addWound(b, res.lost.length ? WOUND_LOSS : WOUND_HIT);       // a limb hit makes you Wounded
  return res;
}

// ---------- what a lost limb does ----------
export function penalties(b) {
  const legs = (isLost(b, 'll') ? 1 : 0) + (isLost(b, 'rl') ? 1 : 0);
  let speedMul = legs === 0 ? 1 : legs === 1 ? 0.5 : 0.25;
  if (b.status === 'down') speedMul = 0.15;            // crawling
  if (b.status === 'ko') speedMul = 0;
  return {
    speedMul,
    canSprint: legs === 0 && !b.status,
    canJump: legs < 2 && !b.status,
    meleeMul: isLost(b, 'ra') ? 0.5 : 1,
    canShield: !isLost(b, 'la'),                       // no shield or off-hand without the left arm
    canFight: !b.status,
  };
}
export const lostString = b => LIMBS.filter(p => isLost(b, p)).join('');
// A short string of lost parts from another player, e.g. 'llra': only the four limb codes, each once.
export function parseLost(s) {
  if (typeof s !== 'string' || s.length > 8) return [];
  const out = [];
  for (let i = 0; i + 1 < s.length; i += 2) {
    const c = s.slice(i, i + 2);
    if (!LIMBS.includes(c)) return [];
    if (!out.includes(c)) out.push(c);
  }
  return out;
}

// ---------- Wounded ----------
export function addWound(b, secs) { b.wl = Math.min(WOUND_CAP, (b.wl || 0) + secs); }
// Time passes: returns the hp lost this step (1 hp every 2 seconds while Wounded).
export function tickWound(b, dt) {
  if (!(b.wl > 0)) { b.wl = 0; b.wa = 0; return 0; }
  b.wl = Math.max(0, b.wl - dt);
  if (b.wl < 1e-9) b.wl = 0;                          // (no floating point crumbs)
  b.wa = (b.wa || 0) + dt;
  let hp = 0;
  while (b.wa >= WOUND_EVERY - 1e-9) { b.wa -= WOUND_EVERY; hp++; }
  if (b.wl <= 0) b.wa = 0;
  return hp;
}
export const isWounded = b => b.wl > 0;
// Food, Golden Apples and Regeneration never stop Wounded: it ends by itself, or a Doctor Potion ends it.
export function stopWound(b, source) {
  if (source !== 'doctor') return false;
  const was = b.wl > 0;
  b.wl = 0; b.wa = 0;
  return was;
}

// ---------- healing ----------
// While a limb is missing nothing heals you (food, natural regeneration, Golden Apple, Regeneration) except a Doctor Potion.
export const healsAllowed = b => b.lost.length === 0;
export const healAmount = (b, n) => (healsAllowed(b) ? n : 0);
// Only a Doctor Potion brings limbs back. Golden Apples, Totems, food and even dying and respawning do not.
export function restoreLimbs(b, source) {
  if (source !== 'doctor') return false;
  const had = b.lost.length > 0;
  b.lost = [];
  for (const p of LIMBS) b.hp[p] = PART_HP[p];
  return had;
}
// A new life: Downed, Knocked out and Wounded are cleared, but lost limbs stay lost (only a Doctor Potion restores them).
export function respawnBody(b) {
  const lost = b.lost.slice(), limbs = {};
  for (const p of LIMBS) limbs[p] = b.hp[p];
  Object.assign(b, newBody());
  b.lost = lost;
  for (const p of LIMBS) b.hp[p] = isLost(b, p) ? 0 : PART_HP[p];
  return b;
}
// Save and load the body with the player (world save). Loading checks everything and falls back to a whole body.
export function packBody(b) { return { lost: lostString(b), hp: { ...b.hp } }; }
export function loadBody(o) {
  const b = newBody();
  if (!o || typeof o !== 'object') return b;
  b.lost = parseLost(o.lost);
  for (const p of PARTS) {
    const v = o.hp && Number(o.hp[p]);
    if (Number.isFinite(v)) b.hp[p] = Math.max(0, Math.min(PART_HP[p], v));
  }
  for (const p of LIMBS) if (isLost(b, p)) b.hp[p] = 0;
  return b;
}
export const LONE_TIP = '🩺 Only a Doctor can fix this. Playing alone? A Doctor Potion can be crafted, but only a Doctor can use it.';

// ---------- Downed and Knocked out ----------
// A hit in the middle of the chest.
export const isCentreChest = (fy, lat) => fy >= 0.5 && fy < 0.7 && Math.abs(lat) < 0.35;
// Does a body hit make you Downed? Sometimes (15%), always when it is the hit that would defeat you.
export function heartHit(part, fy, lat, final, r = Math.random) {
  if (part !== 'b' || !isCentreChest(fy, lat)) return false;
  return !!final || r() < HEART_HIT_CHANCE;
}
export function goDown(b) { b.status = 'down'; b.st = DOWN_SECS; }
export function goKnockedOut(b) { b.status = 'ko'; b.st = KO_SECS; }
// Seconds pass. Returns true when the countdown ran out: you are defeated (normal death and respawn).
export function tickStatus(b, dt) {
  if (!b.status) return false;
  b.st -= dt;
  if (b.st > 0) return false;
  b.status = ''; b.st = 0;
  return true;
}
// Would this hit defeat you but is turned into Knocked out (a head hit that took the last head hp)?
export const knockedOutInstead = (res, willDie) => !!res.headCrit && !!willDie;

// ---------- Doctor ----------
export const isDoctor = job => job === 'doctor';
// Using a Doctor Potion on `target` ({ dist, team }). Returns { ok, why } with why one of 'job', 'range', 'none', ''.
export function canUsePotion({ job, potions, dist }) {
  if (!isDoctor(job)) return { ok: false, why: 'job' };
  if (!(potions > 0)) return { ok: false, why: 'none' };
  if (!(dist <= POTION_RANGE)) return { ok: false, why: 'range' };
  return { ok: true, why: '' };
}
// The potion heals the target body: clears Downed and Knocked out, restores all limbs and stops Wounded.
export function drinkDoctor(b) {
  const out = { limbs: b.lost.length, wound: b.wl > 0, status: b.status };
  restoreLimbs(b, 'doctor');
  stopWound(b, 'doctor');
  b.status = ''; b.st = 0;
  b.hp.h = PART_HP.h;                                 // a Knocked out head is whole again
  return out;
}
export const newStock = () => ({ n: POTION_MAX, t: 0 });
export function tickStock(s, dt) {
  if (s.n >= POTION_MAX) { s.n = POTION_MAX; s.t = 0; return; }
  s.t += dt;
  while (s.t >= POTION_EVERY && s.n < POTION_MAX) { s.t -= POTION_EVERY; s.n++; }
  if (s.n >= POTION_MAX) s.t = 0;
}

// Call Doctor (gm message { k: 'dr', x, y, z }): who may it reach, and what is in it?
export function cleanCall(d) {
  if (!d || d.k !== 'dr') return null;
  const x = Number(d.x), y = Number(d.y), z = Number(d.z);
  if (![x, y, z].every(Number.isFinite) || Math.abs(x) > 1e5 || Math.abs(y) > 1e3 || Math.abs(z) > 1e5) return null;
  return { x: Math.round(x), y: Math.round(y), z: Math.round(z) };
}
export const callReaches = ({ senderTeam, myTeam, myJob }) => !!myTeam && senderTeam === myTeam && isDoctor(myJob);
// A heal message { k: 'dx', to: peer }: is it for me and from my team's Doctor in range?
export function healValid({ d, myPeer, fromJob, fromTeam, myTeam, dist }) {
  return !!d && d.k === 'dx' && d.to === myPeer && isDoctor(fromJob) && !!myTeam && fromTeam === myTeam && dist <= HEAL_RANGE;
}

// ---------- the HUD outline ----------
export function partColor(b, part) {
  if (LIMBS.includes(part) && isLost(b, part)) return '#6b6b6b';
  const f = b.hp[part] / PART_HP[part];
  return f > 0.66 ? '#4cc94c' : f > 0.33 ? '#e8c43a' : '#e04848';
}
export const hitPhrase = part => `in the ${PART_NAME[part] || 'body'}`;
