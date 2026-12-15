// Block Lab: "Send to Claude". Sends the project text to the Claude session through the page's mcp capability.
// Only ever called from a click (or the game's send message): never on load, never retried in a loop.
export const SERVER = 'Claude Code Remote';
export const TOOL = 'send_message';
export const SESSION_ID = 'session_01GA2cP6mQuGj4S3ogzQ3N76';
export const PREFIX = '🧩 Block Lab project from the coder:\n\n';
export const MAX_BYTES = 60 * 1024;

const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
export const byteLength = (s) => (enc ? enc.encode(s).length : s.length);

// prefix + text, cut so the whole message is at most MAX_BYTES of UTF-8 (never in the middle of a character)
export function buildMessage(text) {
  const full = PREFIX + String(text == null ? '' : text);
  if (byteLength(full) <= MAX_BYTES) return full;
  const tail = '\n\n[cut: the project was too long to send in one message]';
  const room = MAX_BYTES - byteLength(tail);
  let lo = 0; let hi = full.length;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (byteLength(full.slice(0, mid)) <= room) lo = mid; else hi = mid - 1; }
  let cut = full.slice(0, lo);
  const last = cut.charCodeAt(cut.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) cut = cut.slice(0, -1); // do not leave half an emoji
  return cut + tail;
}

// getMcp: async () => the mcp namespace or null. Returns { ok: true } or { ok: false, reason }.
export async function sendProject(text, getMcp) {
  let mcp = null;
  try { mcp = await getMcp(); } catch (e) { mcp = null; }
  if (!mcp || typeof mcp.listTools !== 'function' || typeof mcp.callTool !== 'function') return { ok: false, reason: 'unavailable' };
  let has = false;
  try {
    const r = await mcp.listTools(SERVER);
    has = !!(r && Array.isArray(r.servers) && r.servers.some((s) => s && s.server === SERVER && Array.isArray(s.tools) && s.tools.some((t) => t && t.name === TOOL)));
  } catch (e) { return { ok: false, reason: 'unavailable' }; }
  if (!has) return { ok: false, reason: 'no-tool' };
  try {
    await mcp.callTool(SERVER, TOOL, { session_id: SESSION_ID, message: buildMessage(text) });
    return { ok: true };
  } catch (e) { return { ok: false, reason: (e && e.code) || 'rejected' }; }
}
