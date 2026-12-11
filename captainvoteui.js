// The Team Battle Captain vote screen. It blocks the whole game until you have voted (or the vote ends):
// a big "Vote" button, then one big button per teammate. Big touch targets. Made with plain DOM, no index.html changes.
// createVoteUI({ vote(peer), color(peer) -> '#rrggbb' }) returns { render(model | null), blocking() }.
// The model comes from captainvote.js (see show() there).

const CSS = `
#cvOverlay { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 14px;
  background: rgba(10, 14, 30, .88); color: #fff; font: 600 20px system-ui, sans-serif; text-align: center; padding: 16px; box-sizing: border-box; touch-action: manipulation; user-select: none; }
#cvOverlay[hidden] { display: none; }
#cvOverlay h2 { margin: 0; font-size: 28px; }
#cvOverlay .cvBig { font: 800 40px system-ui, sans-serif; padding: 26px 56px; border-radius: 22px; border: 4px solid #fff; background: #2e9d3a; color: #fff; cursor: pointer; }
#cvOverlay .cvList { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; max-width: 900px; max-height: 60vh; overflow-y: auto; }
#cvOverlay .cvBtn { display: flex; align-items: center; gap: 12px; min-width: 200px; min-height: 76px; padding: 12px 22px; border-radius: 18px; border: 3px solid #fff; background: #26345f; color: #fff; font: 700 26px system-ui, sans-serif; cursor: pointer; }
#cvOverlay .cvBtn:active, #cvOverlay .cvBig:active { filter: brightness(1.25); }
#cvOverlay .cvDot { width: 34px; height: 34px; border-radius: 50%; border: 3px solid #fff; flex: none; }
#cvOverlay .cvSmall { font-size: 16px; opacity: .85; font-weight: 500; }
#cvBadge { position: fixed; top: calc(12px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); z-index: 1900; pointer-events: none;
  background: rgba(20, 24, 50, .9); color: #fff; font: 700 17px system-ui, sans-serif; padding: 8px 18px; border-radius: 999px; border: 2px solid #fff; white-space: nowrap; }
#cvBadge[hidden] { display: none; }
`;

export function createVoteUI(opts) {
  if (typeof document === 'undefined' || !document.head || !document.body || !document.createElement) return { render() {}, blocking: () => false };
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.id = 'cvOverlay'; box.hidden = true;
  const badge = document.createElement('div');
  badge.id = 'cvBadge'; badge.hidden = true;
  document.body.append(box, badge);
  for (const ev of ['pointerdown', 'mousedown', 'keydown', 'wheel', 'contextmenu']) box.addEventListener(ev, e => e.stopPropagation());
  let picking = false, lastKey = '', blocking = false;

  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  function leaveLock() { try { document.exitPointerLock(); } catch (e) { /* not locked */ } }

  function paintBlocking(m) {
    const key = JSON.stringify([m.solo, m.wait, m.round, picking, m.cands && m.cands.map(c => c.peer), m.voted, m.total, m.secs]);
    if (key === lastKey) return;
    lastKey = key;
    box.replaceChildren();
    if (m.solo) {
      box.append(mk('h2', '', '👑 You are the Captain!'), mk('div', 'cvSmall', 'Your team has just you, so there is nothing to vote on.'));
      const ok = mk('button', 'cvBig', 'OK');
      ok.type = 'button';
      ok.addEventListener('click', e => { e.stopPropagation(); if (opts.ok) opts.ok(); });
      box.append(ok);
      return;
    }
    if (m.wait) { box.append(mk('h2', '', '🗳️ Getting the vote ready...')); return; }
    const deputy = m.round === 2;
    box.append(mk('h2', '', deputy ? `🎖️ Vote for your Deputy (${m.captainName} is the Captain)` : '👑 Vote for your Captain'));
    if (!picking) {
      const b = mk('button', 'cvBig', '🗳️ Vote');
      b.type = 'button';
      b.addEventListener('click', e => { e.stopPropagation(); picking = true; lastKey = ''; paintBlocking(m); });
      box.append(b);
    } else {
      const list = mk('div', 'cvList');
      for (const c of m.cands) {
        const b = mk('button', 'cvBtn');
        b.type = 'button';
        const dot = mk('span', 'cvDot'); dot.style.background = (opts.color && opts.color(c.peer)) || '#888';
        b.append(dot, mk('span', '', c.isMe ? `${c.name} (me)` : c.name));
        b.addEventListener('click', e => { e.stopPropagation(); opts.vote(c.peer); });
        list.append(b);
      }
      box.append(list);
    }
    box.append(mk('div', 'cvSmall', `${m.voted} of ${m.total} voted · ${m.secs}s left`));
  }

  return {
    blocking: () => blocking,
    render(m) {
      const wasBlocking = blocking;
      blocking = !!(m && m.blocking);
      box.hidden = !blocking;
      if (blocking) {
        if (!wasBlocking) { picking = false; lastKey = ''; leaveLock(); }
        paintBlocking(m);
      } else lastKey = '';
      let text = '';
      if (m && m.result) text = `👑 ${m.result.c}${m.result.d ? `  ·  🎖️ ${m.result.d}` : ''}`;
      else if (m && !m.blocking && m.round) text = `🗳️ You voted for ${m.mine}. Waiting... ${m.voted}/${m.total} · ${m.secs}s`;
      badge.hidden = !text;
      if (text && badge.textContent !== text) badge.textContent = text;
    },
  };
}
