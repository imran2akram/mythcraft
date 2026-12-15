// Team Battle jobs and the Doctor rescue, the game side: kits, the Builder's repeat placing, the Spy's burst, Doctor Potions
// (use, regrow), Call Doctor and the Trapper's team-safe traps. The rules are in teamjobs.js and realsword.js.
// main.js gives it a context in init(): { player, toast, addItem(id), countItem(id), consumeSelected(), placeBlock(), heldIsBlock(),
// setInvis(secs), itemId(name), players(), myPeer(), send(msg), name(), yaw(), dim() }.
import * as TJ from './teamjobs.js';
import * as RS from './realsword.js';
import * as RSR from './rsrun.js';
import * as Modes from './modes.js';

let ctx = null;
let pick = '', kitGiven = false, spy = TJ.newSpy(), buildT = 0, regrowT = 0, callCd = 0, lastRound = 0;
let marker = null;                                    // { x, y, z, t, name }: where a teammate called a Doctor from
const traps = new Map();                              // "x,z" -> team of a Trapper's trap

export function init(c) { ctx = c; }
export function start(meta) {
  pick = TJ.cleanJob(meta && meta.job);
  kitGiven = false; spy = TJ.newSpy(); buildT = 0; regrowT = 0; callCd = 0; marker = null; traps.clear();
}

const tm = () => Modes.teamBattle();
const myTeam = () => { const t = tm(); return (t && t.team && t.team()) || ''; };
const me = () => ctx.myPeer() || 'me';
// Members of my team for the job rules: others from presence (`tm`, `jt`, `jb`), me from my pick.
function members() {
  const t = tm(), team = myTeam();
  if (!t || !team) return [];
  const out = [{ peer: me(), jt: t.joinedAt(), job: pick }];
  for (const p of ctx.players()) if (!p.isMe && p.tm === team && !p.ot) out.push({ peer: p.peer, jt: Number(p.jt) || 0, job: p.jb });
  return out;
}
export const jobOf = peer => TJ.resolveJobs(members())[peer] || '';
export const myJob = () => jobOf(me());
export const teamHasDoctor = () => members().some(m => m.peer !== me() && jobOf(m.peer) === 'doctor');
export const presence = () => {
  if (!myTeam() || !pick) return {};
  return { jb: pick, ...(spy.inv > 0 ? { qt: 1, hd: 1 } : {}) };      // a Spy mid-burst is half see-through with no name tag
};

// ---------- every frame ----------
export function tick(dt) {
  callCd = Math.max(0, callCd - dt);
  paintButtons();
  TJ.spyTick(spy, dt);
  const t = tm();
  if (!t || !myTeam() || !t.started() || ctx.player.dead) { paintMarker(); return; }
  if (t.round() !== lastRound) { lastRound = t.round(); kitGiven = false; }
  const job = myJob();
  if (!job) { paintMarker(); return; }
  if (!kitGiven) {                                    // everybody gets their job's starting things once a round
    kitGiven = true;
    for (const [name, n] of TJ.KITS[job] || []) { const id = ctx.itemId(name); if (id !== undefined) for (let i = 0; i < n; i++) ctx.addItem(id); }
    ctx.toast(`${TJ.JOBS[job].icon} You are the ${TJ.JOBS[job].name}`, TJ.JOBS[job].info);
  }
  if (job === 'doctor') {                             // a new Doctor Potion every 60 seconds, up to 5
    const s = { n: ctx.countItem(ctx.itemId('DOCTOR_POTION')), t: regrowT };
    const n0 = s.n;
    RS.tickStock(s, dt);
    regrowT = s.t;
    if (s.n > n0) ctx.addItem(ctx.itemId('DOCTOR_POTION'));
  }
  if (marker) { marker.t -= dt; if (marker.t <= 0) marker = null; }
  paintMarker();
}

// ---------- Builder ----------
export function builderRepeat(dt, rightHeld) {
  if (!rightHeld || !ctx.heldIsBlock() || myJob() !== 'builder' || !RSR.canAct()) { buildT = 0; return; }
  buildT -= dt;
  if (buildT <= 0) { buildT = TJ.BUILD_REPEAT; ctx.placeBlock(); }
}

// ---------- Attacker ----------
export const attack = (base, cap) => (myJob() === 'attacker' ? TJ.attackDamage(base, cap) : base);

// ---------- Spy ----------
export function spyBurst() {
  if (myJob() !== 'spy') { ctx.toast('🕵️ Spy only', 'Only the team Spy can use this.'); return; }
  if (TJ.spyUse(spy)) { ctx.setInvis(TJ.SPY_INVIS); ctx.toast('🕵️ Poof!', `You are hard to see for ${TJ.SPY_INVIS} seconds, then you see enemy name tags for ${TJ.SPY_SEE} seconds.`); }
  else ctx.toast('🕵️ Not ready', `Wait ${Math.ceil(spy.cd)} more seconds.`);
}
export const spySees = () => TJ.spySees(spy);

// ---------- Trapper ----------
export function placed(x, y, z, id) {
  if (myJob() !== 'trapper' || !ctx.isTrap(id)) return;
  traps.set(`${x},${z}`, myTeam());
  ctx.send({ k: 'tp', x, y, z });
}
export const teamTrap = from => TJ.teamTrapNear(traps, from, myTeam());

// ---------- Doctor ----------
export function useHeldPotion() {
  const job = myJob();
  if (!RS.isDoctor(job)) { ctx.toast('🧪 Doctor Potion', RS.ONLY_DOCTOR); return true; }
  const p = ctx.player.body.pos, team = myTeam();
  let best = null;
  for (const o of ctx.players()) {
    if (o.isMe || !team || o.tm !== team || o.ot || o.dim !== ctx.dim() || !Number.isFinite(o.x)) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z);
    if (!best || d < best.d) best = { o, d };
  }
  if (!best) { ctx.toast('🩺 Nobody near', team ? 'Stand next to a teammate (within 3 blocks).' : 'Doctor Potions heal teammates in a Team Battle.'); return true; }
  const r = RS.canUsePotion({ job, potions: ctx.countItem(ctx.itemId('DOCTOR_POTION')), dist: best.d });
  if (!r.ok) { ctx.toast('🩺 Too far', 'Stand closer to your teammate (within 3 blocks).'); return true; }
  ctx.consumeSelected();
  ctx.send({ k: 'dx', to: best.o.peer });
  ctx.toast(`🩺 You healed ${best.o.name}`, 'Lost limbs, Wounded, Downed and Knocked out are all fixed.');
  return true;
}
// Press the Call Doctor key (or button).
export function callDoctor() {
  if (callCd > 0) return;
  if (!myTeam()) { ctx.toast('🩺 Call Doctor', 'This works in a Team Battle.'); return; }
  if (!teamHasDoctor()) { ctx.toast('🩺 Call Doctor', RS.NO_DOCTOR); return; }
  callCd = 5;
  const p = ctx.player.body.pos;
  ctx.send({ k: 'dr', x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z) });
  ctx.toast('📣 Calling the Doctor!', 'Your team Doctor was told where you are.');
}
const find = peer => ctx.players().find(p => p.peer === peer);

// gm messages from other players: Call Doctor ('dr'), a Doctor's heal ('dx'), a teammate's trap ('tp'). True when handled.
export function onGame(d, peer) {
  if (!d || typeof d.k !== 'string' || !['dr', 'dx', 'tp'].includes(d.k)) return false;
  const from = find(peer);
  if (!from || !myTeam()) return true;
  if (d.k === 'dr') {
    const c = RS.cleanCall(d);
    if (c && RS.callReaches({ senderTeam: from.tm, myTeam: myTeam(), myJob: myJob() })) {
      marker = { ...c, t: RS.CALL_SECS, name: from.name };
      ctx.toast(`🩺 ${from.name} needs a doctor!`, 'Follow the arrow on your screen.');
    }
  } else if (d.k === 'dx') {
    const p = ctx.player.body.pos;
    const dist = Math.hypot(from.x - p.x, from.y - p.y, from.z - p.z);
    if (RS.healValid({ d, myPeer: me(), fromJob: jobOf(peer), fromTeam: from.tm, myTeam: myTeam(), dist })) {
      RSR.doctorHeal();
      ctx.toast(`🩺 ${from.name} healed you!`, 'You are well again.');
    }
  } else if (from.tm === myTeam()) {
    const t = TJ.cleanTrapMsg(d);
    if (t) traps.set(`${t.x},${t.z}`, from.tm);
  }
  return true;
}

// The arrow to a caller: a line of text over the screen for 20 seconds.
function paintMarker() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('docMark');
  if (!el) return;
  if (!marker) { el.hidden = true; return; }
  const p = ctx.player.body.pos;
  const dx = marker.x - p.x, dz = marker.z - p.z;
  const dist = Math.round(Math.hypot(dx, dz));
  const rel = ctx.yaw() - Math.atan2(-dx, -dz);                 // 0 is straight ahead, positive is to the right
  const arrows = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
  const idx = ((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8;
  el.hidden = false;
  el.textContent = `🩺 ${marker.name} ${arrows[idx]} ${dist} m`;
}

// The touch buttons only show when they do something: Call Doctor with Real Sword Fighting in a Team Battle, Spy for the Spy.
let btnKey = '';
function paintButtons() {
  if (typeof document === 'undefined') return;
  const key = `${RSR.active() && myTeam() ? 1 : 0}${myJob() === 'spy' ? 1 : 0}`;
  if (key === btnKey) return;
  btnKey = key;
  const a = document.getElementById('tDoctor'), b = document.getElementById('tSpy');
  if (a) a.hidden = key[0] !== '1';
  if (b) b.hidden = key[1] !== '1';
}
