// Food and cooking in the game: right-click the kitchen appliances (a small cook screen, or hold an ingredient and click),
// the Fridge (27 slots), the Shop Counter (villagers visit now and then and pay coins), the Picnic Blanket and Recipe Cards.
// Rules and numbers are in k6logic.js. main.js gives this file what it needs in `c` (see createK6) and calls use(), update(),
// drops(), onEat(), importState() and exportState().
import { K6_B } from './k6blocks.js';
import { itemIcon } from './items.js';
import * as L from './k6logic.js';

export function createK6(c) {
  let st = L.newState();
  let visitT = L.nextVisit(Math.random);
  let panel = null, redraw = null;
  const dim = () => c.dimension();
  const name = id => c.itemName(id);

  // ---------- a small screen made of plain elements ----------
  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text !== undefined) e.textContent = text; return e; };
  const BTN = 'font:inherit;padding:4px 10px;border-radius:6px;border:2px solid #4a3a28;background:#f6e6b8;cursor:pointer;';
  function closePanel() {
    if (!panel) return;
    panel.remove(); panel = null; redraw = null;
    document.removeEventListener('keydown', onKey, true);
    c.pause(false);
  }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); closePanel(); } }
  function openPanel(draw) {
    if (panel) closePanel();
    panel = el('div', 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:min(92vw,420px);max-width:92vw;max-height:80vh;overflow:auto;padding:14px;border-radius:12px;background:#fff6dc;color:#3a2a18;border:4px solid #8a5a2a;font:16px sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)');
    document.body.appendChild(panel);
    c.pause(true);
    document.addEventListener('keydown', onKey, true);
    redraw = () => { panel.textContent = ''; draw(panel); };
    redraw();
  }
  const rowEl = () => el('div', 'display:flex;align-items:center;gap:8px;margin:6px 0;');
  const iconEl = id => { const cv = itemIcon(id); const i = el('canvas'); i.width = cv.width; i.height = cv.height; i.style.cssText = 'width:32px;height:32px;image-rendering:pixelated;flex:none'; i.getContext('2d').drawImage(cv, 0, 0); return i; };
  function head(p, title, sub) {
    const h = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px');
    h.append(el('b', 'font-size:20px', title));
    const x = el('button', BTN, 'Close'); x.onclick = closePanel; h.append(x);
    p.append(h);
    if (sub) p.append(el('div', 'font-size:13px;opacity:.75;margin-bottom:4px', sub));
  }

  // ---------- appliances ----------
  function cook(appKey, d, x, y, z) {
    const first = !st.cooked.has(d.key);
    if (!L.cookOnce(c.inv(), d, first ? [[d.card, 1]] : [])) { c.toast('🎒 Bag full', 'Make some room first.'); return false; }
    st.cooked.add(d.key);
    c.changed();
    c.puff(x + 0.5, y + 1.2, z + 0.5);
    c.stat(`k6cook:${d.key}`);
    c.toast(`${L.APPLIANCES[appKey].icon} ${name(d.id)}!`, first ? `You got the Recipe Card too. Eat it for ${d.hunger} hunger.` : `Eat it for ${d.hunger} hunger${d.out > 1 ? ` (you made ${d.out})` : ''}.`);
    return true;
  }
  function openAppliance(appKey, x, y, z) {
    openPanel(p => {
      head(p, `${L.APPLIANCES[appKey].icon} ${L.APPLIANCES[appKey].name}`, 'Pick a dish to cook. Or hold an ingredient and right-click.');
      const have = L.countInv(c.inv());
      for (const d of L.dishesAt(appKey)) {
        const ok = !!L.planCook(d, have);
        const r = rowEl();
        r.append(iconEl(d.id));
        const t = el('div', 'flex:1;line-height:1.2');
        t.append(el('div', 'font-weight:bold', `${name(d.id)}${d.out > 1 ? ` x${d.out}` : ''} · ${d.hunger} hunger`), el('div', `font-size:13px;color:${ok ? '#2a6a2a' : '#8a3a2a'}`, L.recipeText(d, name)));
        const b = el('button', BTN + (ok ? '' : 'opacity:.4;cursor:default;'), 'Cook');
        b.onclick = () => { if (ok) { cook(appKey, d, x, y, z); redraw(); } };
        r.append(t, b);
        p.append(r);
      }
    });
  }

  // ---------- the Fridge ----------
  function openFridge(x, y, z) {
    const k = L.posKey(dim(), x, y, z);
    if (!st.fridges.has(k)) st.fridges.set(k, Array(L.FRIDGE_SLOTS).fill(null));
    c.openContainer(st.fridges.get(k), 'Fridge');
  }

  // ---------- the Shop Counter ----------
  function counterAt(x, y, z) {
    const k = L.posKey(dim(), x, y, z);
    if (!st.counters.has(k)) st.counters.set(k, L.newCounter());
    return st.counters.get(k);
  }
  function openCounter(x, y, z) {
    const cn = counterAt(x, y, z);
    openPanel(p => {
      head(p, `🧺 ${L.shopKind(cn)}`, 'Villagers stop by now and then and pay coins for your food. Put dishes on sale below.');
      const till = rowEl();
      till.append(el('div', 'flex:1;font-weight:bold', `🪙 In the till: ${cn.till}`));
      const col = el('button', BTN + (cn.till > 0 ? '' : 'opacity:.4;cursor:default;'), 'Collect');
      col.onclick = () => { if (cn.till > 0) { c.coins(cn.till, 'your shop'); cn.till = 0; redraw(); } };
      till.append(col); p.append(till);
      p.append(el('div', 'font-weight:bold;margin-top:6px', 'On sale'));
      if (!cn.stock.length) p.append(el('div', 'opacity:.6', 'Nothing yet.'));
      for (const e of cn.stock) {
        const r = rowEl();
        const b = el('button', BTN, 'Take back');
        b.onclick = () => { const n = L.takeStock(cn, e.id); const got = L.bagAdd(c.inv(), e.id, n); if (got < n) L.addStock(cn, e.id, n - got); c.changed(); redraw(); };
        r.append(iconEl(e.id), el('div', 'flex:1', `${name(e.id)} x${e.n} · ${L.priceOf(e.id)} coins each`), b);
        p.append(r);
      }
      p.append(el('div', 'font-weight:bold;margin-top:8px', 'In your bag'));
      const mine = Object.entries(L.countInv(c.inv())).filter(([id]) => L.sellable(Number(id)));
      if (!mine.length) p.append(el('div', 'opacity:.6', 'No dishes to sell. Cook some first!'));
      for (const [id, n] of mine) {
        const r = rowEl();
        const b = el('button', BTN, 'Sell');
        b.onclick = () => { const k = L.addStock(cn, Number(id), n); L.bagRemove(c.inv(), Number(id), k); if (k === 0) c.toast('🧺 Full', 'The counter holds 6 kinds and 64 of each.'); c.changed(); redraw(); };
        r.append(iconEl(Number(id)), el('div', 'flex:1', `${name(Number(id))} x${n}`), b);
        p.append(r);
      }
    });
  }
  // Every so often a villager walks up to a counter near you (not far away, so it is in a loaded chunk).
  function visit() {
    const here = c.pos(), near = [];
    for (const [k, cn] of st.counters) {
      if (!k.startsWith(dim() + ':') || !cn.stock.length) continue;
      const [x, y, z] = k.slice(dim().length + 1).split(',').map(Number);
      if (Math.hypot(x - here.x, z - here.z) < 40) near.push([x, y, z, cn]);
    }
    if (!near.length) return;
    const [x, y, z, cn] = near[Math.floor(Math.random() * near.length)];
    let tip = 0;                                            // chairs, tables and so on make the stand nicer
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = 0; dy <= 1; dy++) if (c.furniture(c.getBlock(x + dx, y + dy, z + dz))) tip++;
    const sale = L.villagerBuys(cn, Math.random, Math.floor(tip / 2));
    if (!sale) return;
    c.puff(x + 0.5, y + 1.3, z + 0.5);
    c.toast('🧑‍🌾 A villager stopped by', `They bought a ${name(sale.id)} for ${sale.price} coins. Open the ${L.shopKind(cn)} to collect.`);
  }

  // ---------- public ----------
  return {
    // Right-click. `hit` is the block you aim at ({ x, y, z }) or null; `held` is the item id in your hand. Returns true when used.
    use(hit, held, sneak) {
      const card = L.dishOfCard(held);
      if (card) { c.toast(`📜 ${name(card.id)}`, L.cardText(card, name)); return true; }
      if (!hit || sneak) return false;
      const id = c.getBlock(hit.x, hit.y, hit.z);
      const app = L.applianceKeyOf(id);
      if (app) {
        const quick = held ? L.dishForHeld(app, held, c.inv()) : null;      // an ingredient in hand: cook the dish that uses it
        if (quick) cook(app, quick, hit.x, hit.y, hit.z); else openAppliance(app, hit.x, hit.y, hit.z);
        return true;
      }
      if (id === K6_B.FRIDGE) { openFridge(hit.x, hit.y, hit.z); return true; }
      if (id === K6_B.SHOP_COUNTER) {
        const d = L.dishById(held);
        if (d) {                                           // a dish in hand goes on sale
          const k = L.addStock(counterAt(hit.x, hit.y, hit.z), held, c.inv()[c.slot()].count);
          if (k) { L.bagRemove(c.inv(), held, k); c.changed(); c.toast('🧺 On sale', `${name(held)} x${k}: ${L.priceOf(held)} coins each.`); }
          else c.toast('🧺 Full', 'The counter holds 6 kinds and 64 of each.');
        } else openCounter(hit.x, hit.y, hit.z);
        return true;
      }
      if (id === K6_B.PICNIC_BLANKET) { c.tp(hit.x + 0.5, hit.y + 0.07, hit.z + 0.5); c.toast('🧺 Picnic time!', 'Eat on the blanket for a bonus heart with every bite.'); return true; }
      return false;
    },
    // Once a frame: the villagers' visits.
    update(dt, active) {
      if (!active) return;
      visitT -= dt;
      if (visitT <= 0) { visitT = L.nextVisit(Math.random); visit(); }
    },
    // Items that come back when a fridge or counter is broken (the coins in the till too). Plus rice, corn, lemons and cocoa from plants.
    drops(id, x, y, z, gives) {
      const out = [];
      const k = L.posKey(dim(), x, y, z);
      if (id === K6_B.FRIDGE && st.fridges.has(k)) { for (const s of st.fridges.get(k)) if (s) for (let n = 0; n < s.count; n++) out.push(s.id); st.fridges.delete(k); }
      if (id === K6_B.SHOP_COUNTER && st.counters.has(k)) {
        const cn = st.counters.get(k);
        for (const e of cn.stock) for (let n = 0; n < e.n; n++) out.push(e.id);
        if (cn.till > 0) c.coins(cn.till, 'your shop');
        st.counters.delete(k);
      }
      if (gives) out.push(...L.extraDrops(id));
      return out;
    },
    // You ate something: on a Picnic Blanket it heals one more heart.
    onEat() {
      const p = c.pos();
      if (!L.onBlanket(c.getBlock, p.x, p.y, p.z)) return;
      c.heal(L.PICNIC_HEAL);
      c.toast('🧺 Picnic bonus', '+1 heart for eating on the blanket!');
    },
    foods: L.foods,
    importState(raw) { closePanel(); st = L.importState(raw); visitT = L.nextVisit(Math.random); },
    exportState: () => L.exportState(st),
    stop() { closePanel(); st = L.newState(); },
    state: () => st,
  };
}
