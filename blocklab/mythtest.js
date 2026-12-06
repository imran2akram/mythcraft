// Block Lab: "Test in real Mythcraft". Builds the MC1 mod code, keeps it in sessionStorage['mythcraft.blocklabMod'] and opens the real game
// (game/index.html#blocklab) full screen on top of the editor. "Run again" posts the code to the game again.
export const GAME_URL = 'game/index.html';
export const STORE_KEY = 'mythcraft.blocklabMod';

// ctx: { buildCode(): string, note(text), onSend(), session?: Storage, doc?: Document }
export function createMythTest(ctx) {
  const doc = ctx.doc || document;
  const $ = (s) => doc.querySelector(s);
  const overlay = $('#mythOverlay'); const body = $('#mythBody');
  let frame = null;
  const store = () => { try { return ctx.session || window.sessionStorage; } catch (e) { return null; } };

  async function gameExists() {
    const url = new URL(GAME_URL, doc.baseURI).href;
    for (const method of ['HEAD', 'GET']) {
      try {
        const r = await fetch(url, { method, cache: 'no-store' });
        if (r.ok) return true;
      } catch (e) { /* try the next way */ }
    }
    return false;
  }
  function saveCode() {
    const code = ctx.buildCode();
    try { const s = store(); if (s) s.setItem(STORE_KEY, code); } catch (e) { /* storage blocked: Run again still posts the code */ }
    return code;
  }
  async function open() {
    const code = saveCode();
    if (!(await gameExists())) { ctx.note("The game isn't here yet"); return false; }
    body.textContent = '';
    frame = doc.createElement('iframe');
    frame.title = 'Mythcraft';
    frame.setAttribute('allow', 'fullscreen');
    frame.src = GAME_URL + '#blocklab';
    body.append(frame);
    overlay.hidden = false;
    doc.documentElement.classList.add('myth-open');
    $('#mythBack').focus();
    void code;
    return true;
  }
  function close() {
    overlay.hidden = true;
    doc.documentElement.classList.remove('myth-open');
    body.textContent = '';
    frame = null;
  }
  function rerun() {
    const code = saveCode();
    if (!frame || !frame.contentWindow) return false;
    try { frame.contentWindow.postMessage({ type: 'blocklab-mod', code }, location.origin); return true; } catch (e) { return false; }
  }
  // messages from the game: only from our own frame and our own origin
  window.addEventListener('message', (e) => {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data && e.data.type === 'blocklab-send' && ctx.onSend) ctx.onSend();
  });
  $('#mythBack').addEventListener('click', close);
  $('#mythRerun').addEventListener('click', rerun);
  return { open, close, rerun, get isOpen() { return !overlay.hidden; }, gameExists };
}
