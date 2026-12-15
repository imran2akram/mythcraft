// The Coin Store sections of the shop screen (B): Mythcraft Gold, the daily rare item, surprise chests and the Mod Store.
// modes.js calls renderStore() from its renderShop() with an `api` for the coins. NO real money anywhere: only coins
// earned by playing and Mythcraft Gold from boss kills and trophies. The rules are in storelogic.js.
import * as L from './storelogic.js';
import { MODS } from './mods.js';
import { itemName, itemIcon } from './items.js';

let tab = 'Packs';
const TABS = ['Packs', 'Player', 'Monsters', 'World', 'Cheats', 'Silly'];

const row = (icon, title, sub, btnText, disabled, onClick) => {
  const r = document.createElement('div');
  r.className = 'shop-row';
  r.innerHTML = '<img alt=""><span><b></b><br><small></small></span><button type="button"></button>';
  if (icon) r.children[0].src = icon; else r.children[0].style.visibility = 'hidden';
  r.children[1].children[0].textContent = title;
  r.children[1].children[2].textContent = sub || '';
  const b = r.children[2];
  b.textContent = btnText; b.disabled = disabled;
  b.addEventListener('click', e => { e.stopPropagation(); onClick(); });
  return r;
};
const heading = text => { const h = document.createElement('h2'); h.textContent = text; h.style.marginTop = '14px'; return h; };

// api: { coins(), spend(n), addItem(id) -> bool, freeAll() -> bool, msg(text), rerender() }
export function renderStore(list, api) {
  const unlocked = L.loadUnlocked();
  const gold = L.loadGold();
  const day = L.dayNumber();

  list.appendChild(heading(`🥇 Mythcraft Gold: ${gold}`));
  const hint = document.createElement('div');
  hint.style.cssText = 'text-align:center;font-size:9px;color:#ccc';
  hint.textContent = 'Gold only comes from boss kills and trophies. Nothing here costs real money.';
  list.appendChild(hint);

  // today's rare item
  const rare = L.dailyRare(day), bought = L.dailyBoughtDay() === day;
  list.appendChild(row(itemIcon(rare.id).toDataURL(), `Today's rare item: ${itemName(rare.id)}`, 'A new one every day.',
    bought ? 'Sold out' : `${rare.gold} 🥇`, bought || gold < rare.gold, () => {
      const r = L.buyDaily(day);
      if (r.ok && !api.addItem(r.id)) { L.addGold(rare.gold); try { localStorage.removeItem(L.DAILY_KEY); } catch (e) { /* no storage */ } api.msg('Your bag is full.'); }
      else api.msg(r.ok ? `You got ${itemName(r.id)}!` : r.reason);
      api.rerender();
    }));

  // surprise chests
  for (const kind of ['wooden', 'golden']) {
    const ch = L.CHESTS[kind];
    const useGold = ch.gold > 0;
    const can = useGold ? gold >= ch.gold : api.coins() >= ch.coins;
    list.appendChild(row(null, `${kind === 'golden' ? '🎁' : '📦'} ${ch.name}`, `${ch.rolls} surprises inside!`,
      useGold ? `${ch.gold} 🥇` : `${ch.coins} 🪙`, !can, () => {
        if (useGold ? !L.spendGold(ch.gold) : api.coins() < ch.coins) return;
        if (!useGold) api.spend(ch.coins);
        const got = L.rollChest(kind);
        const names = [];
        for (const [id, n] of got) {
          let given = 0;
          for (let k = 0; k < n; k++) if (api.addItem(id)) given++;
          if (given) names.push(`${given > 1 ? given + ' ' : ''}${itemName(id)}`);
        }
        api.msg(names.length ? `Surprise! ${names.join(', ')}` : 'Your bag is full.');
        api.rerender();
      }));
  }

  // the mod store
  list.appendChild(heading('🔧 Mod Store'));
  const free = api.freeAll();
  const note = document.createElement('div');
  note.style.cssText = 'text-align:center;font-size:9px;color:#ccc';
  note.textContent = free ? 'Creative or cheats: every mod is free to take.' : 'Buy a mod once, keep it forever. Switch it on in Mods.';
  list.appendChild(note);
  const tabs = document.createElement('div');
  tabs.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center';
  for (const t of TABS) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t; b.style.cssText = `width:auto;padding:6px 8px;font-size:9px;${t === tab ? 'outline:2px solid #ffdd55' : ''}`;
    b.addEventListener('click', e => { e.stopPropagation(); tab = t; api.rerender(); });
    tabs.appendChild(b);
  }
  list.appendChild(tabs);
  for (const m of MODS.filter(x => x.price > 0 && x.cat === tab)) {
    const owned = unlocked.has(m.id);
    list.appendChild(row(null, m.name, m.desc, owned ? 'Yours' : free ? 'Take' : `${m.price} 🪙`, owned || (!free && api.coins() < m.price), () => {
      const r = L.buyMod(api.coins(), unlocked, m.id, free);
      if (r.ok) { api.spend(api.coins() - r.coins); api.msg(`You got the ${m.name} mod! Switch it on in Mods.`); } else api.msg(r.reason);
      api.rerender();
    }));
  }
}
