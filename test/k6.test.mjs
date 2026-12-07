// Food and cooking tests (Node only): ids, dishes and recipes, cooking, the Fridge and Shop Counter state, villagers,
// the Picnic Blanket, saving, the Recipe Book and the Cooking Competition.
//   THREE_MODULE=/path/to/three.module.js node test/k6.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k6 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));

const { B, BLOCKS } = await import('../blocks.js');
const { I, isValidId, itemName } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const { K6_B, K6_APPLIANCES } = await import('../k6blocks.js');
const { K6_I, DISH_KEYS } = await import('../k6items.js');
const L = await import('../k6logic.js');
const S = await import('../survival.js');
const RB = await import('../recipebook.js');
const { SHOP_ITEMS } = await import('../shop.js');
const { PLAYS } = await import('../modes.js');
const { createCookComp, averageStars } = await import('../k6cook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const bag = (...pairs) => { const inv = Array(36).fill(null); for (const [id, n] of pairs) L.bagAdd(inv, id, n); return inv; };

// ---- ids ----
const bids = Object.values(K6_B);
check('9 new blocks, contiguous, all real blocks', bids.length === 9 && bids.every((id, i) => id === bids[0] + i && BLOCKS[id] && BLOCKS[id].name));
check('blanket is a flat walk-through block', BLOCKS[K6_B.PICNIC_BLANKET].solid === false && BLOCKS[K6_B.PICNIC_BLANKET].shape === 'box');
const iids = Object.values(K6_I);
check('46 new items (6 ingredients, 20 dishes, 20 cards), contiguous, valid', iids.length === 46 && iids.every((id, i) => id === iids[0] + i && isValidId(id) && itemName(id)));
check('the 6 appliances are the 6 cooking blocks', K6_APPLIANCES.length === 6);

// ---- dishes ----
check('20 dishes, each with a card and a hunger value in FOODS', L.DISHES.length === 20 && DISH_KEYS.length === 20 && L.DISHES.every(d => d.hunger >= 4 && d.hunger <= 12 && L.foods()[d.id] === d.hunger && isValidId(d.card)));
check('every dish is cooked at an appliance or by hand', L.DISHES.every(d => d.at === 'hand' || L.APPLIANCES[d.at]));
Object.assign(S.FOODS, L.foods());
check('eating a pizza fills hunger', (() => { const h = S.newHunger ? S.newHunger() : { food: 5, sat: 0 }; h.food = 5; S.eat(h, K6_I.PIZZA_PIE); return h.food === 17; })());
check('sushi is made in the 2x2 grid', RECIPES.some(r => r.station === 'hand' && r.out[0] === K6_I.SUSHI && r.shapeless.includes(K6_I.RICE) && r.shapeless.includes(I.RAW_FISH)));
check('flour, sugar (from apples or honeycomb) are craftable', RECIPES.some(r => r.out[0] === K6_I.FLOUR) && RECIPES.some(r => r.out[0] === K6_I.SUGAR && r.shapeless[0] === I.HONEYCOMB));
check('every appliance block, the fridge, counter and blanket can be crafted', Object.values(K6_B).every(id => RECIPES.some(r => r.out[0] === id)));

// ---- cooking ----
const pizza = L.DISHES.find(d => d.key === 'PIZZA_PIE');
let inv = bag([K6_I.FLOUR, 2], [I.CARROT, 1], [I.COOKED_PORK, 1], [I.APPLE, 3]);
check('a pizza needs flour, a carrot and cooked meat', L.canCook(pizza, inv) && !L.canCook(pizza, bag([K6_I.FLOUR, 2], [I.CARROT, 1])));
check('cooking takes the ingredients and gives the dish and the card', L.cookOnce(inv, pizza, [[pizza.card, 1]]) && L.countInv(inv)[pizza.id] === 1 && L.countInv(inv)[pizza.card] === 1 && !L.countInv(inv)[I.CARROT] && L.countInv(inv)[I.APPLE] === 3);
const full = Array(36).fill(null).map(() => ({ id: I.STICK, count: 64 }));
full[0] = { id: K6_I.FLOUR, count: 64 }; full[1] = { id: I.CARROT, count: 64 }; full[2] = { id: I.COOKED_BEEF, count: 64 };
const before = JSON.stringify(full);
check('a full bag cooks nothing and loses nothing', L.cookOnce(full, pizza) === null && JSON.stringify(full) === before);
check('holding flour at the oven picks the pizza you can make', (L.dishForHeld('PIZZA_OVEN', K6_I.FLOUR, bag([K6_I.FLOUR, 2], [I.CARROT, 1], [I.POTATO, 1])) || {}).key === 'VEGGIE_PIZZA' && L.dishForHeld('TOASTER', K6_I.FLOUR, bag([K6_I.FLOUR, 5])) === null);
check('popcorn makes 2 from 1 corn', (() => { const i = bag([K6_I.CORN, 1]); L.cookOnce(i, L.DISHES.find(d => d.key === 'POPCORN')); return L.countInv(i)[K6_I.POPCORN] === 2; })());
check('recipe card text names the appliance', /Pizza Oven/.test(L.cardText(pizza, itemName)) && L.dishOfCard(pizza.card) === pizza);

// ---- shop counter and villagers ----
const cn = L.newCounter();
check('only dishes can be sold', L.addStock(cn, I.STICK, 5) === 0 && L.addStock(cn, K6_I.TOAST, 10) === 10 && L.priceOf(K6_I.TOAST) === 3);
check('64 per kind and 6 kinds', L.addStock(cn, K6_I.TOAST, 100) === 54 && (() => { for (const k of ['BURGER', 'HOT_DOG', 'FRIES', 'POPCORN', 'SUSHI']) L.addStock(cn, K6_I[k], 1); return L.addStock(cn, K6_I.PANCAKES, 1) === 0; })());
check('6 kinds is a restaurant, lemonade only is a stand', L.shopKind(cn) === 'Restaurant' && (() => { const c2 = L.newCounter(); L.addStock(c2, K6_I.LEMONADE, 3); return L.shopKind(c2) === 'Lemonade Stand'; })());
const sale = L.villagerBuys(cn, () => 0, 2);
check('a villager buys one portion and pays into the till (plus a tip)', sale.id === K6_I.TOAST && sale.price === 5 && cn.till === 5 && cn.stock[0].n === 63);
check('nothing to buy, nothing happens', L.villagerBuys(L.newCounter(), Math.random) === null);
check('visits come every 40 to 90 seconds', L.nextVisit(() => 0) === 40 && L.nextVisit(() => 1) === 90);
check('taking everything back removes the kind', L.takeStock(cn, K6_I.TOAST) === 63 && !cn.stock.some(e => e.id === K6_I.TOAST));

// ---- saving ----
const st = L.newState();
st.fridges.set('overworld:1,2,3', Array(27).fill(null).map((_, i) => (i === 4 ? { id: K6_I.PIZZA_PIE, count: 3 } : null)));
st.counters.set('overworld:4,5,6', cn); st.cooked.add('PIZZA_PIE');
const back = L.importState(JSON.parse(JSON.stringify(L.exportState(st))));
check('fridge, counter and cooked list survive a save', back.fridges.get('overworld:1,2,3')[4].count === 3 && back.fridges.get('overworld:1,2,3').length === 27 && back.counters.get('overworld:4,5,6').till === 5 && back.cooked.has('PIZZA_PIE'));
const bad = L.importState({ fr: [['overworld', 1, 2, 3, [[99999, 3], [I.STICK, 999], 'x', [K6_I.TOAST, 2]]], 'junk', ['d', 1, 2]], sh: [['overworld', 1, 2, 3, [[I.STICK, 5], [K6_I.TOAST, 5], [K6_I.TOAST, 5]], -5]], cooked: ['NOPE', 'TOAST'] });
check('bad save data is dropped', bad.fridges.get('overworld:1,2,3').filter(Boolean).length === 1 && bad.counters.get('overworld:1,2,3').stock.length === 1 && bad.counters.get('overworld:1,2,3').till === 0 && bad.cooked.size === 1);
check('no save at all gives an empty state', L.importState(undefined).fridges.size === 0 && L.importState(null).cooked.size === 0);

// ---- plants, picnic, shop ----
check('grass gives rice and corn, leaves give lemons and cocoa', L.extraDrops(B.GRASS, () => 0.01)[0] === K6_I.RICE && L.extraDrops(B.GRASS, () => 0.05)[0] === K6_I.CORN && L.extraDrops(B.LEAVES, () => 0.01)[0] === K6_I.LEMON && L.extraDrops(B.LEAVES, () => 0.05)[0] === K6_I.COCOA && L.extraDrops(B.STONE, () => 0).length === 0 && L.extraDrops(B.GRASS, () => 0.9).length === 0);
const blanketAt = (bx, by, bz) => (x, y, z) => (x === bx && y === by && z === bz ? K6_B.PICNIC_BLANKET : 0);
check('standing on or beside a blanket counts as a picnic', L.onBlanket(blanketAt(5, 10, 5), 5.5, 10.1, 5.5) && L.onBlanket(blanketAt(5, 10, 5), 6.4, 10.1, 5.5) && !L.onBlanket(blanketAt(5, 10, 5), 9.5, 10.1, 5.5));
check('the coin shop sells ingredients and the Shop Counter', SHOP_ITEMS.some(s => s.id === K6_I.FLOUR) && SHOP_ITEMS.some(s => s.id === K6_B.SHOP_COUNTER));

// ---- Recipe Book ----
const all = RB.collectRecipes();
check('the Recipe Book lists the dishes made at appliances and sushi', L.DISHES.filter(d => d.at !== 'hand').every(d => all.some(e => e.out[0] === d.id && e.station === `k6_${d.at}`)) && all.some(e => e.out[0] === K6_I.SUSHI));
check('appliance cards are info only and have station names', all.filter(e => e.station.startsWith('k6_')).every(e => e.info && RB.stationLabel(e.station) && RB.stationLabel(e.station) !== e.station));

// ---- Cooking Competition ----
check('the mode is in the mode list', PLAYS.some(p => p.id === 'cook' && p.name === 'Cooking Competition'));
check('stars: judge scale and vote average', L.judgeStars(0) === 1 && L.judgeStars(60) === 3 && L.judgeStars(500) === 5 && averageStars({ a: 5, b: 3 }) === 4 && averageStars({}) === 0);
check('a new dish scores 3 extra', L.dishPoints('PIZZA_PIE', true) === 15 && L.dishPoints('PIZZA_PIE', false) === 12);
function makeEnv(mp, peers = []) {
  const e = { mp, spawn: { x: 0, y: 30, z: 0 }, t: 1000, log: [], added: 0, coins: 0, sent: [], puts: 0, trophies: 0 };
  Object.assign(e, {
    now: () => e.t, me: () => 'me', players: () => peers.map(p => ({ peer: p, name: p })), flatten() {}, put: () => { e.puts++; }, tp() {},
    toast: (a, b) => e.log.push(a + b), chat: t => e.log.push(t), addItem: () => { e.added++; }, giveCoins: n => { e.coins += n; }, trophy: () => { e.trophies++; },
    send: m => e.sent.push(m),
  });
  return e;
}
{
  const env = makeEnv(false);
  const g = createCookComp(env, 5000);
  g.start();
  check('the kitchen has every appliance, fridge, counter and blanket', env.puts === 9);
  check('R starts the round and fills the basket', g.needsStart() && (g.startRound(), g.g.state === 'cook' && env.added === L.PANTRY.reduce((n, [, k]) => n + k, 0)));
  g.onStat('k6cook:PIZZA_PIE'); g.onStat('k6cook:PIZZA_PIE'); g.onStat('mine:1');
  check('dishes score, new ones with a bonus', g.g.points === 15 + 12 && g.g.dishes === 2);
  env.t += 6000; g.update(0.1);
  check('time up on your own: the judge gives stars and coins', g.g.state === 'done' && env.coins === 10 + L.judgeStars(27) * 8 && env.trophies === 1, JSON.stringify([g.g.state, env.coins, env.trophies, g.g.points]));
}
{
  const env = makeEnv(true, ['ann', 'bob']);
  const g = createCookComp(env, 5000);
  g.startRound();
  check('in multiplayer the start is sent to the others', env.sent.some(m => m.k === 'mg' && m.g === 'cook' && m.t === 1000));
  g.onStat('k6cook:TOAST');
  env.t += 6000; g.update(0.1);
  check('then everybody votes', g.g.state === 'vote' && env.sent.some(m => m.sub === 'score' && m.s === 9) && g.g.order.join() === 'ann,bob,me');
  g.handle({ g: 'cook', sub: 'score', s: 30, n: 3 }, 'ann');
  check('you cannot vote for yourself, others can be voted for', g.g.idx === 0 && g.digit(4) === true && g.g.votes.ann.me === 4 && g.digit(9) === false);
  g.handle({ g: 'cook', sub: 'vote', o: 'me', n: 5 }, 'ann'); g.handle({ g: 'cook', sub: 'vote', o: 'me', n: 99 }, 'bob'); g.handle({ g: 'cook', sub: 'vote', o: 5, n: 3 }, 'bob');
  check('bad votes are ignored', Object.keys(g.g.votes.me).length === 1 && g.g.votes.me.ann === 5);
  env.t += 12000 * 3 + 100; g.update(0.1);
  check('the winner gets 50 coins', g.g.state === 'done' && env.coins === 50);
}

console.log(failed ? `${failed} k6 test(s) FAILED` : 'all k6 tests passed');
process.exit(failed ? 1 : 0);
