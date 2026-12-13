// Overmon trainers and Overmon Keepers (rules only: no Three.js, no world access, so Node tests can load it).
//   Trainers: the look and perk you choose when a new world starts (saved as st.trainer = { id, name }).
//   Keepers: a person at an Overmon Lab (in villages, and one near spawn) who gives you an Overmon when your trainer is ready.
// The saved parts on the Overmon state: st.trainer, st.gifts (how many Overmon Keepers gave you), st.keepers { key: { d: day, gave: [...] } }.
import * as L from './overmonlogic.js';

export const NAME_MAX = 12;
// Six original trainers. The perk numbers are used by overmon.js and overmonui.js through the helpers below.
export const TRAINERS = [
  { id: 'explorer', title: 'Explorer', name: 'Juniper', perk: 'Wild Overmon appear more often.', skin: '#f1c9a0', hair: '#7a4b22', shirt: '#4aa86a', pants: '#3b5a3a', hat: 'cap' },
  { id: 'battler', title: 'Battler', name: 'Rook', perk: 'Your squad hits 10% harder.', skin: '#c58c5e', hair: '#1c1433', shirt: '#d9503f', pants: '#2c2c4a', hat: 'band' },
  { id: 'healer', title: 'Healer', name: 'Linden', perk: 'Your squad wakes up and heals faster.', skin: '#f6d6b8', hair: '#e8c35a', shirt: '#f4f1ff', pants: '#6fb7a4', hat: 'cross' },
  { id: 'collector', title: 'Collector', name: 'Marlo', perk: 'Catching is easier, and Keepers ask for less.', skin: '#8a5a3a', hair: '#2a1a10', shirt: '#8d6bff', pants: '#3a2f6a', hat: 'beanie' },
  { id: 'builder', title: 'Builder', name: 'Tansy', perk: 'Your squad mines blocks faster.', skin: '#e4b48a', hair: '#b5532a', shirt: '#e0a63a', pants: '#5a4a3a', hat: 'hard' },
  { id: 'swimmer', title: 'Swimmer', name: 'Coral', perk: 'More Tide Overmon live near you.', skin: '#d9a679', hair: '#2b6fb0', shirt: '#3fb6e6', pants: '#e8f6ff', hat: 'goggles' },
];
export const TR = Object.fromEntries(TRAINERS.map(t => [t.id, t]));
export const isTrainer = id => Object.prototype.hasOwnProperty.call(TR, id);
// A trainer name: letters, digits and spaces, at most 12. '' when nothing usable is left.
export const cleanName = v => String(v == null ? '' : v).replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();

// Choose your trainer (once). name may be '' (the trainer's own name is used). Returns the { id, name } or null.
export function chooseTrainer(st, id, name = '') {
  if (st.trainer || !isTrainer(id)) return null;
  st.trainer = { id, name: cleanName(name) || TR[id].name };
  return st.trainer;
}
export const trainerOf = st => (st.trainer && TR[st.trainer.id]) || null;
const is = (st, id) => !!st.trainer && st.trainer.id === id;

// ---------- perks ----------
export const PERK = { spawn: 0.65, skip: 0.1, atk: 1.1, heal: 1.6, catch: 0.08, mine: 0.7, ask: 0.7 };
export const spawnMul = st => (is(st, 'explorer') ? PERK.spawn : 1);               // seconds between wild spawn tries (smaller = more often)
export const spawnSkip = st => (is(st, 'explorer') ? PERK.skip : 0.25);            // chance a try is skipped
export const atkMul = st => (is(st, 'battler') ? PERK.atk : 1);
export const healMul = st => (is(st, 'healer') ? PERK.heal : 1);                   // how fast fainted Overmon wake and rest heals
export const catchBonus = st => (is(st, 'collector') ? PERK.catch : 0);
export const mineMul = st => (is(st, 'builder') ? PERK.mine : 1);                  // multiplies the seconds per mined block
export const askMul = st => (is(st, 'collector') ? PERK.ask : 1);                  // multiplies what a Keeper wants from you
export const withSwimmer = (st, els) => (is(st, 'swimmer') && els.length && !els.includes('tide') && !els.includes('stone') ? [...els, 'tide'] : els);

// ---------- Keepers ----------
export const KEEPER_NAME = 'Overmon Keeper';
// Your Overmon Skill: the levels of your squad plus the levels of your trainer powers. Power it up by levelling your Overmon
// (battles, catching) and upgrading powers with star shards. Owning more Overmon or arena wins alone do not count.
export const progress = st => L.squadMons(st).reduce((s, m) => s + m.lvl, 0) + Object.values(st.powers || {}).reduce((s, v) => s + (v | 0), 0);
export const skill = progress;
// What the next gift needs: skill 8 for the first, then 6 more each time (a Collector needs 30% less).
export const need = st => Math.max(4, Math.round((8 + 6 * (st.gifts | 0)) * askMul(st)));
export const record = (st, key) => st.keepers[key] || null;
// Is this Keeper's one-a-day gift available on this in-game day?
export const dayReady = (st, key, day) => { const r = record(st, key); return !r || !(r.d >= day); };

const FRIENDLY = ['Here you go! Take good care of it.', 'You are doing great! This one wants to meet you.', 'I found this friend just for you. Be kind to it!', 'A good trainer deserves a good partner. Enjoy!'];
// Ask a Keeper for an Overmon. key: the Keeper's id, day: the in-game day, els: elements that live around this town (may be empty),
// rnd: random source. Returns { ok, text, mon? }. Rules: you need your first Overmon, enough trainer progress, a free box slot, and the Keeper
// gives one Overmon per in-game day.
export function askKeeper(st, key, day, els, rnd = Math.random) {
  if (!st.started || !st.team.length) return { ok: false, why: 'start', text: 'Choose your first Overmon first! Press O to pick a starter, then come back.' };
  if (!dayReady(st, key, day)) return { ok: false, why: 'cooldown', text: 'I already gave you an Overmon today. Come back tomorrow!' };
  const miss = need(st) - progress(st);
  if (miss > 0) return { ok: false, why: 'progress', text: `Not yet! Your Overmon Skill is ${progress(st)} and I need ${need(st)}. Power up ${miss} more: level up your squad in battles or upgrade your powers with star shards (O screen).`, missing: miss };
  if (st.team.length >= L.BOX_MAX) return { ok: false, why: 'full', text: 'Your Overmon box is full. Make some room first.' };
  const sp = giftSpecies(st, els, rnd), lvl = giftLevel(st, rnd);
  const mon = L.addMon(st, sp.id, lvl);
  if (!mon) return { ok: false, why: 'full', text: 'Your Overmon box is full. Make some room first.' };
  st.gifts = (st.gifts | 0) + 1;
  const r = st.keepers[key] || (st.keepers[key] = { d: 0, gave: [] });
  r.d = day; r.gave.push({ sp: sp.id, lvl: mon.lvl, d: day }); if (r.gave.length > 5) r.gave.shift();
  return { ok: true, text: `${FRIENDLY[Math.floor(rnd() * FRIENDLY.length) % FRIENDLY.length]} This is ${sp.name}, level ${mon.lvl}!`, mon };
}
// A species for the town's elements. Rare ones only once your trainer level is 4 or more.
export function giftSpecies(st, els, rnd = Math.random) {
  const e = withSwimmer(st, els || []);
  let sp = L.pickSpecies(e, rnd);
  for (let i = 0; i < 8 && sp.rar === 3 && L.trainerLevel(st.txp) < 4; i++) sp = L.pickSpecies(e, rnd);
  if (sp.rar === 3 && L.trainerLevel(st.txp) < 4) sp = L.SPECIES.find(s => s.rar === 1 && (!e.length || e.includes(s.el))) || L.SPECIES.find(s => s.rar === 1);
  return sp;
}
// A level close to your squad's best: one lower, the same or one higher (at least 2).
export const giftLevel = (st, rnd = Math.random) => Math.max(2, Math.min(L.MAX_LEVEL, L.squadTopLevel(st) - 1 + Math.floor(rnd() * 3)));
// What the Keeper has given so far, for the dialog: "Pebblor Lv 3, ..."
export const gaveText = (st, key) => { const r = record(st, key); return r && r.gave.length ? r.gave.map(g => `${L.SP[g.sp].name} Lv ${g.lvl}`).join(', ') : ''; };

// ---------- finding the nearest Keeper ----------
// Compass words from a to b in Minecraft's directions (north is -z).
export function compass(from, to) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const a = Math.atan2(dx, -dz) * 180 / Math.PI, names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
}
export const keeperHint = (from, k) => `The nearest Overmon Keeper is about ${Math.round(Math.hypot(k.x - from.x, k.z - from.z))} blocks ${compass(from, k)} of you (at ${Math.floor(k.x)}, ${Math.floor(k.z)}).`;

// ---------- saves ----------
const int = (v, lo, hi, d = 0) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d);
export function exportExtra(st) {
  return { trainer: st.trainer ? { id: st.trainer.id, name: st.trainer.name } : null, gifts: st.gifts | 0,
    keepers: Object.fromEntries(Object.entries(st.keepers).map(([k, r]) => [k, { d: r.d, gave: r.gave.map(g => ({ ...g })) }])) };
}
export function importExtra(st, raw) {
  st.trainer = null; st.gifts = 0; st.keepers = {};
  if (!raw || typeof raw !== 'object') return st;
  if (raw.trainer && isTrainer(raw.trainer.id)) st.trainer = { id: raw.trainer.id, name: cleanName(raw.trainer.name) || TR[raw.trainer.id].name };
  st.gifts = int(raw.gifts, 0, 1e6);
  if (raw.keepers && typeof raw.keepers === 'object') {
    for (const k of Object.keys(raw.keepers).slice(0, 300)) {
      if (!/^(lab:|v:)?-?\d+,-?\d+$/.test(k)) continue;
      const r = raw.keepers[k] || {};
      st.keepers[k] = { d: int(r.d, 0, 1e7), gave: (Array.isArray(r.gave) ? r.gave : []).slice(-5).filter(g => g && L.isSpecies(g.sp)).map(g => ({ sp: g.sp, lvl: int(g.lvl, 1, L.MAX_LEVEL, 1), d: int(g.d, 0, 1e7) })) };
    }
  }
  return st;
}

// ---------- where Overmon live ----------
// Biome ids where wild Overmon of this species can appear on the surface.
export function habitatBiomes(spId) {
  const sp = L.SP[spId];
  return Object.values(L.BIO).filter(b => L.elementsAt({ dim: 'overworld', biome: b }).includes(sp.el));
}
// Other places: caves, storms, the sea, the Nether.
export function habitatExtra(spId) {
  const el = L.SP[spId].el;
  return { stone: ['caves underground'], volt: ['any thunderstorm'], tide: ['the sea and beaches'], ember: ['the Nether'] }[el] || [];
}

// ---------- arena reward ----------
// Winning an Overmon Arena battle may bring a new Overmon: 30% / 40% / 50% for tier 1 / 2 / 3. Rare ones only from tier 3.
export const arenaChance = tier => 0.2 + 0.1 * Math.max(1, Math.min(3, tier | 0));
export function arenaReward(st, tier, rnd = Math.random) {
  if (rnd() >= arenaChance(tier) || st.team.length >= L.BOX_MAX) return null;
  let sp = L.pickSpecies([], rnd);
  for (let i = 0; i < 8 && sp.rar > Math.max(2, tier); i++) sp = L.pickSpecies([], rnd);
  if (sp.rar > Math.max(2, tier)) sp = L.SPECIES.find(s => s.rar === 1);
  const m = L.addMon(st, sp.id, Math.max(2, L.squadTopLevel(st) + tier - 2));
  return m ? { sp: m.sp, lvl: m.lvl, uid: m.uid } : null;
}

// ---------- trading (multiplayer; messages are gm kinds ovt_offer, ovt_ans, ovt_give) ----------
export const TRADE_RANGE = 40;
const cleanId = v => (typeof v === 'string' && /^[a-z0-9]{1,12}$/.test(v) ? v : '');
// A trade message from the network, or null when anything is wrong.
export function cleanTrade(d) {
  if (!d || typeof d !== 'object') return null;
  const id = cleanId(d.id), to = typeof d.to === 'string' ? d.to.slice(0, 64) : '';
  if (!id || !to) return null;
  if (d.k === 'ovt_ans') return { k: d.k, id, to, ok: d.ok === true };
  if ((d.k === 'ovt_offer' || d.k === 'ovt_give') && L.isSpecies(d.sp) && Number.isInteger(d.lvl) && d.lvl >= 1 && d.lvl <= L.MAX_LEVEL) return { k: d.k, id, to, sp: d.sp, lvl: d.lvl };
  return null;
}
// May this Overmon be traded away? You always keep at least one.
export function canTradeAway(st, uid) {
  if (!L.monOf(st, uid)) return { ok: false, text: 'No such Overmon.' };
  if (st.team.length <= 1) return { ok: false, text: 'You cannot trade away your only Overmon.' };
  return { ok: true };
}
// Take the offered Overmon out of the box (the giver's side) / add it (the receiver's side).
export function tradeAway(st, uid) {
  if (!canTradeAway(st, uid).ok) return false;
  st.team = st.team.filter(m => m.uid !== uid); st.squad = st.squad.filter(u => u !== uid);
  if (!st.squad.length && st.team.length) st.squad.push(st.team[0].uid);
  return true;
}
export const tradeReceive = (st, sp, lvl) => L.addMon(st, sp, lvl);
