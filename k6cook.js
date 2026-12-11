// The Cooking Competition (a game mode, shown in the mode list by minigames.js): everybody cooks for 5 minutes in a little
// kitchen, then every cook's dishes are shown one after another and the others vote 1 to 5 stars (like the Building Contest).
// On your own the judge gives the stars. modes.js talks to this through the same hooks as the other small modes
// (start, startRound, needsStart, handle, onKill, onStat, update, hud, questRows, digit).
import { B } from './blocks.js';
import { K6_B } from './k6blocks.js';
import { COOK_MINUTES, PANTRY, dishPoints, judgeStars } from './k6logic.js';

export const COOK_MODE = { id: 'cook', name: 'Cooking Competition', mp: false, desc: 'Cook for 5 minutes in a kitchen with a basket of food, then everyone votes 1-5 stars. Alone, a judge gives you stars.' };
export const COOK_MS = COOK_MINUTES * 60000;
export const SHOW_MS = 12000;                       // how long each cook's dishes are shown while voting
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The votes for one cook: average stars (0 when nobody voted).
export const averageStars = votes => { const v = Object.values(votes || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

export function createCookComp(env, ms = COOK_MS) {
  const g = { state: 'idle', t0: 0, points: 0, dishes: 0, kinds: new Set(), cooks: {}, votes: {}, order: [], idx: -1 };
  const nameOf = peer => (peer === env.me() ? 'You' : (env.players().find(p => p.peer === peer) || {}).name || 'Someone');

  // A small kitchen east of spawn: a wooden floor with every appliance and a Shop Counter.
  function buildKitchen() {
    const sp = env.spawn, y = sp.y - 1, x0 = sp.x + 6, z0 = sp.z - 3;
    env.flatten(x0, z0, x0 + 8, z0 + 4, y, B.PLANKS);
    ['PIZZA_OVEN', 'ICE_CREAM_MACHINE', 'BBQ_GRILL', 'TOASTER', 'MICROWAVE', 'POPCORN_MAKER', 'FRIDGE'].forEach((k, i) => env.put(x0 + 1 + i, y + 1, z0, K6_B[k]));
    env.put(x0 + 4, y + 1, z0 + 3, K6_B.SHOP_COUNTER);
    env.put(x0 + 1, y + 1, z0 + 3, K6_B.PICNIC_BLANKET);
  }
  const api = {
    g,
    needsStart: () => g.state === 'idle' || g.state === 'done',
    start() {
      buildKitchen();
      env.toast('👩‍🍳 Cooking Competition', 'Press Q to start. Cook as many dishes as you can in 5 minutes: new dishes score extra!');
    },
    startRound(fromNet = false, t = env.now()) {
      if (!api.needsStart()) return;
      Object.assign(g, { state: 'cook', t0: t, points: 0, dishes: 0, kinds: new Set(), cooks: {}, votes: {}, order: [], idx: -1 });
      buildKitchen();
      for (const [id, n] of PANTRY) for (let k = 0; k < n; k++) env.addItem(id);
      const sp = env.spawn;
      env.tp(sp.x + 10.5, sp.y + 1, sp.z + 0.5);
      if (!fromNet && env.mp) env.send({ k: 'mg', g: 'cook', t });
      env.toast('🍳 Cook!', 'Your basket is full. Use the Pizza Oven, Ice Cream Machine, BBQ Grill, Toaster, Microwave and Popcorn Maker. 5 minutes!');
    },
    handle(d, peer) {
      if (d.g !== 'cook') return;
      if (!d.sub && Number.isFinite(d.t) && api.needsStart()) api.startRound(true, d.t);
      else if (d.sub === 'score' && Number.isFinite(d.s) && d.s >= 0 && d.s < 100000) g.cooks[peer] = { points: Math.round(d.s), dishes: Math.max(0, Math.min(999, Math.round(d.n) || 0)) };
      else if (d.sub === 'vote' && typeof d.o === 'string' && d.n >= 1 && d.n <= 5) (g.votes[d.o] || (g.votes[d.o] = {}))[peer] = Math.round(d.n);
    },
    onKill() {},
    // main.js counts every dish cooked at an appliance as the stat "k6cook:<DISH>"
    onStat(stat) {
      if (g.state !== 'cook' || typeof stat !== 'string' || !stat.startsWith('k6cook:')) return;
      const key = stat.slice(7), first = !g.kinds.has(key);
      g.kinds.add(key);
      g.points += dishPoints(key, first);
      g.dishes++;
      env.toast(`🍽️ +${dishPoints(key, first)} points`, first ? 'A new dish: bonus points!' : `${g.points} points so far.`);
    },
    update() {
      if (g.state === 'cook' && env.now() >= g.t0 + ms) finishCooking();
      else if (g.state === 'vote') {
        const idx = Math.floor((env.now() - g.voteAt) / SHOW_MS);
        if (idx >= g.order.length) finishVoting(); else g.idx = idx;
      }
    },
    // 1-5 vote for the cook on show (not yourself). Returns true when used.
    digit(n) {
      if (g.state !== 'vote' || n > 5) return false;
      const o = g.order[g.idx];
      if (!o || o === env.me()) return false;
      (g.votes[o] || (g.votes[o] = {}))[env.me()] = n;
      env.send({ k: 'mg', g: 'cook', sub: 'vote', o, n });
      env.chat(`You gave ${nameOf(o)} ${n} star${n === 1 ? '' : 's'}.`);
      return true;
    },
    hud() {
      if (g.state === 'cook') return [`👩‍🍳 Cooking · ${mmss(g.t0 + ms - env.now())} left · ${g.points} points · ${g.dishes} dishes`];
      if (g.state === 'vote') { const o = g.order[g.idx]; return o ? [`⭐ ${nameOf(o)}: ${(g.cooks[o] || {}).points || 0} points${o === env.me() ? ' (yours)' : ' · press 1-5 to vote'}`] : []; }
      return ['👩‍🍳 Cooking Competition: press Q to start'];
    },
    questRows: () => [],
  };

  function finishCooking() {
    g.cooks[env.me()] = { points: g.points, dishes: g.dishes };
    if (!env.mp || !env.players().length) {                       // on your own the judge gives the stars
      const stars = judgeStars(g.points);
      g.state = 'done';
      env.toast('🏆 The judge says...', `${stars} star${stars === 1 ? '' : 's'} for ${g.dishes} dishes and ${g.points} points! You earned ${10 + stars * 8} coins.`);
      env.giveCoins(10 + stars * 8, 'cooking competition');
      env.trophy('cook');
      return;
    }
    env.send({ k: 'mg', g: 'cook', sub: 'score', s: g.points, n: g.dishes });
    g.order = [env.me(), ...env.players().map(p => p.peer)].sort();
    g.state = 'vote'; g.voteAt = env.now(); g.idx = 0;
    env.chat('⭐ Time is up! Look at each cook in turn and press 1 to 5 to give stars.');
  }
  function finishVoting() {
    g.state = 'done';
    const rows = g.order.map(p => ({ p, avg: averageStars(g.votes[p]) })).sort((a, b) => b.avg - a.avg);
    env.chat('🏆 Cooking results:');
    rows.forEach((r, i) => env.chat(`${i + 1}. ${nameOf(r.p)}: ${r.avg.toFixed(1)} stars (${(g.cooks[r.p] || {}).points || 0} points)`));
    if (rows.length && rows[0].avg > 0 && rows.filter(r => r.avg === rows[0].avg).some(r => r.p === env.me())) {
      env.giveCoins(50, 'you won the cooking competition!');
      env.trophy('cook');
    } else env.giveCoins(15, 'cooking competition');
  }
  return api;
}
