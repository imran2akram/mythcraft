// Block Lab: pure logic for "Code together" (no DOM, no Blockly, no network).
// Everything that arrives from other people is untrusted, so it is checked here before the app uses it.
//
// Wire format. A sprite travels as plain JSON text, not as a nested object:
//   { id, name, x, y, dir, size, visible, rev, code: '<Blockly JSON text>' | '', costumes: [{ name, size, px: '<hex>' }] }
// The code is kept as text because Blockly's nested block objects can be deeper than the database allows (32 levels).
// `rev` only goes up: the person editing a sprite sets it to max(old + 1, Date.now()), so the newest state always wins.
import { PALETTE_SIZE, defaultStage } from './spritedata.js';
import { cleanLook } from './creatures.js';
import { cleanSounds, soundsForMessage, soundsKey, mergeSounds, cleanVariables, cleanMonitors, monitorsKey } from './projdata.js';

export const DOC_PATH = 'blocklab/shared';
export const MAX_CODE_BYTES = 200 * 1024; // one sprite's code text
export const MAX_DOC_BYTES = 240 * 1024; // the whole shared project (the database stops at 256 KiB)
export const MAX_MSG_BYTES = 3800; // room messages stop at 4 KiB, keep a little spare
export const MAX_SPRITES = 20;
export const MAX_COSTUMES = 30;
export const STAGE_ID = 'stage'; // the Stage is a target like a sprite: its scripts, backdrops and sounds travel the same way

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const HEX_RE = /^[0-9a-f]*$/;
const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
export const byteLength = (s) => (enc ? enc.encode(s).length : s.length);

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const text = (v, max, d) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : d);
const revOf = (v) => (Number.isFinite(v) && v >= 0 && v < 1e15 ? v : 0);

// ---------- who may edit a sprite ----------

// Peers whose presence says they are on `sprite` (a Blockly-free list of { id, since }).
// The earliest arrival (`presence.since`) holds the sprite; if two arrive at the same moment the lower user id wins.
// `peers` is room.peers() and includes you. Returns the holder's user id, or null when nobody is on the sprite.
// You may edit when it returns null or your own id.
export function pickHolder(peers, sprite, myId) {
  if (typeof sprite !== 'string' || !sprite || !Array.isArray(peers)) return null;
  let best = null;
  for (const p of peers) {
    if (!p || typeof p !== 'object' || p.kind === 'agent') continue;
    const id = typeof p.by === 'string' && p.by && p.by.length <= 200 ? p.by : null;
    const pr = p.presence;
    if (!id || !isObj(pr) || pr.sprite !== sprite) continue;
    const since = Number.isFinite(pr.since) ? pr.since : Number.MAX_SAFE_INTEGER;
    if (!best || since < best.since || (since === best.since && id < best.id)) best = { id, since };
  }
  void myId;
  return best ? best.id : null;
}

export const canEditSprite = (peers, sprite, myId) => {
  const h = pickHolder(peers, sprite, myId);
  return h === null || h === myId;
};

// Everyone who says they are coding together: [{ id, isMe, sprite, tab }] (one per person, valid fields only).
export function togetherPeers(peers) {
  const out = new Map();
  for (const p of Array.isArray(peers) ? peers : []) {
    if (!p || typeof p !== 'object' || p.kind === 'agent') continue;
    const id = typeof p.by === 'string' && p.by && p.by.length <= 200 ? p.by : null;
    const pr = p.presence;
    if (!id || !isObj(pr) || pr.together !== true) continue;
    const sprite = typeof pr.sprite === 'string' && ID_RE.test(pr.sprite) ? pr.sprite : null;
    const tab = pr.tab === 'sprites' ? 'sprites' : 'code';
    const old = out.get(id);
    if (!old || p.isMe) out.set(id, { id, isMe: !!p.isMe || (old && old.isMe) || false, sprite, tab });
  }
  return [...out.values()];
}

// ---------- checking what we hear ----------

function cleanCode(v) {
  if (v === '' || v == null) return '';
  if (typeof v !== 'string' || byteLength(v) > MAX_CODE_BYTES) return null;
  let o;
  try { o = JSON.parse(v); } catch (e) { return null; }
  if (!isObj(o) || !isObj(o.blocks)) return null;
  return v;
}
function cleanCostumes(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_COSTUMES) return null;
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (!isObj(c) || (c.size !== 16 && c.size !== 32) || typeof c.px !== 'string') return null;
    if (c.px.length !== c.size * c.size || !HEX_RE.test(c.px)) return null;
    for (let k = 0; k < c.px.length; k++) if (parseInt(c.px[k], 16) >= PALETTE_SIZE) return null;
    out.push({ name: text(c.name, 30, 'costume ' + (i + 1)), size: c.size, px: c.px });
  }
  return out;
}
function cleanProps(p) {
  if (!isObj(p)) return null;
  return {
    name: text(p.name, 24, 'Sprite'), x: num(p.x, -2000, 2000, 0), y: num(p.y, -2000, 2000, 0),
    dir: Number.isFinite(p.dir) ? ((p.dir % 360) + 360) % 360 : 90, size: num(p.size, 10, 500, 100), visible: p.visible !== false,
    ...(cleanLook(p.look) ? { look: cleanLook(p.look) } : {}),
  };
}

// One sprite from the shared doc, or null if anything is wrong with it.
export function cleanSprite(w) {
  if (!isObj(w) || typeof w.id !== 'string' || !ID_RE.test(w.id)) return null;
  const code = cleanCode(w.code);
  const costumes = cleanCostumes(w.costumes);
  const props = cleanProps(w);
  const sounds = cleanSounds(w.sounds, { stub: true });
  if (code === null || !costumes || !props || !sounds) return null;
  return { id: w.id, ...props, rev: revOf(w.rev), code, costumes, ...(sounds.length ? { sounds } : {}) };
}
// The stage in a shared doc: { id: 'stage', rev, code, backdrops, sounds }
export function cleanStage(w) {
  if (!isObj(w)) return null;
  const code = cleanCode(w.code);
  const costumes = cleanCostumes(w.backdrops);
  const sounds = cleanSounds(w.sounds, { stub: true });
  if (code === null || !costumes || !sounds) return null;
  return { id: STAGE_ID, rev: revOf(w.rev), code, costumes, ...(sounds.length ? { sounds } : {}) };
}

// A message heard on the room topic 'bl': the new absolute state of the pieces of one sprite that changed.
//   { t: 'sprite', sprite, v, code?: '<Blockly JSON text>' | '', costumes?: [...], props?: {...} }   (at least one piece)
export function validateMsg(msg) {
  if (!isObj(msg) || msg.t !== 'sprite' || typeof msg.sprite !== 'string' || !ID_RE.test(msg.sprite)) return null;
  const isStage = msg.sprite === STAGE_ID;
  if (!Number.isFinite(msg.v) || msg.v < 0 || msg.v >= 1e15) return null;
  const out = { t: 'sprite', sprite: msg.sprite, v: msg.v };
  if (msg.code !== undefined) { const code = cleanCode(msg.code); if (code === null) return null; out.code = code; }
  if (msg.costumes !== undefined) { const costumes = cleanCostumes(msg.costumes); if (!costumes) return null; out.costumes = costumes; }
  if (msg.props !== undefined && !isStage) { const props = cleanProps(msg.props); if (!props) return null; out.props = props; }
  // recorded sounds never ride in room messages: only their names and lengths do
  if (msg.sounds !== undefined) { const sounds = cleanSounds(Array.isArray(msg.sounds) ? msg.sounds.map((x) => (isObj(x) ? { ...x, data: undefined } : x)) : msg.sounds, { stub: true }); if (!sounds) return null; out.sounds = sounds; }
  return out.code === undefined && !out.costumes && !out.props && !out.sounds ? null : out;
}

// The shared project doc. Returns a clean copy or null.
export function validateDoc(doc) {
  if (!isObj(doc) || doc.v !== 1 || !Array.isArray(doc.sprites) || !doc.sprites.length || doc.sprites.length > MAX_SPRITES) return null;
  const seen = new Set();
  const sprites = [];
  for (const w of doc.sprites) {
    const s = cleanSprite(w);
    if (!s || seen.has(s.id)) return null;
    seen.add(s.id);
    sprites.push(s);
  }
  let stage = null;
  if (doc.stage !== undefined) { stage = cleanStage(doc.stage); if (!stage) return null; }
  return {
    v: 1, name: text(doc.name, 40, 'Shared game'), sprites, ...(stage ? { stage } : {}),
    variables: cleanVariables(doc.variables), monitors: cleanMonitors(doc.monitors),
    updatedAt: revOf(doc.updatedAt), updatedBy: typeof doc.updatedBy === 'string' && doc.updatedBy.length <= 200 ? doc.updatedBy : '',
  };
}

// ---------- app project <-> wire ----------

const hexPx = (c) => c.px.map((n) => n.toString(16)).join('');
export const codeText = (s) => (s.code && isObj(s.code) && isObj(s.code.blocks) ? JSON.stringify(s.code) : '');
export const costumesKey = (s) => JSON.stringify(s.costumes.map((c) => [c.name, c.size, hexPx(c)]));
export const propsOf = (s) => ({ name: s.name, x: s.x, y: s.y, dir: s.dir, size: s.size, visible: s.visible !== false, ...(cleanLook(s.look) ? { look: cleanLook(s.look) } : {}) });
export const propsKey = (s) => JSON.stringify(propsOf(s));
export { soundsKey, soundsForMessage, monitorsKey };
const varsKey = (list) => JSON.stringify((list || []).map((v) => [v.id, v.name, v.type]));
export const metaKey = (p) => varsKey(p.variables) + '|' + monitorsKey(p.monitors);

export function spriteToWire(s) {
  return {
    id: s.id, ...propsOf(s), rev: revOf(s.rev), code: codeText(s),
    costumes: s.costumes.map((c) => ({ name: c.name, size: c.size, px: hexPx(c) })),
    ...(s.sounds && s.sounds.length ? { sounds: s.sounds } : {}),
  };
}
export function stageToWire(s) {
  return {
    id: STAGE_ID, rev: revOf(s.rev), code: codeText(s),
    backdrops: s.costumes.map((c) => ({ name: c.name, size: c.size, px: hexPx(c) })),
    ...(s.sounds && s.sounds.length ? { sounds: s.sounds } : {}),
  };
}
function spriteFromClean(w) {
  return {
    id: w.id, name: w.name, x: w.x, y: w.y, dir: w.dir, size: w.size, visible: w.visible, rev: w.rev, ...(w.look ? { look: w.look } : {}),
    code: w.code ? JSON.parse(w.code) : null,
    costumes: w.costumes.map((c) => ({ name: c.name, size: c.size, px: c.px.split('').map((h) => parseInt(h, 16)) })),
    ...(w.sounds && w.sounds.length ? { sounds: w.sounds } : {}),
  };
}
function stageFromClean(w) {
  const t = spriteFromClean({ id: STAGE_ID, name: 'Stage', code: w.code, costumes: w.costumes, sounds: w.sounds, rev: w.rev });
  return { id: STAGE_ID, name: 'Stage', rev: t.rev, code: t.code, costumes: t.costumes, sounds: t.sounds || [] };
}
export const docFromProject = (project, by, now) => ({
  v: 1, name: project.name, sprites: project.sprites.map(spriteToWire),
  ...(project.stage ? { stage: stageToWire(project.stage) } : {}),
  ...(project.variables && project.variables.length ? { variables: project.variables } : {}),
  ...(project.monitors && project.monitors.length ? { monitors: project.monitors } : {}),
  updatedAt: now, updatedBy: by,
});
export const projectFromDoc = (doc) => ({
  name: doc.name, sprites: doc.sprites.map(spriteFromClean),
  stage: doc.stage ? stageFromClean(doc.stage) : defaultStage(), variables: doc.variables || [], monitors: doc.monitors || [],
});

// Give every sprite a revision so the first shared doc has them.
export function withRevs(project, now) {
  for (const s of [...project.sprites, project.stage].filter(Boolean)) if (!Number.isFinite(s.rev)) s.rev = now;
  return project;
}
// True when the project has any blocks in it (so joining someone else's would hide real work).
export const hasWork = (project) => !!project && [...project.sprites, project.stage].filter(Boolean).some((s) => s.code && Array.isArray(s.code.blocks && s.code.blocks.blocks) && s.code.blocks.blocks.length > 0);
// Names, order and the project name: what a sprite add / rename / delete / reorder changes.
export const structKey = (project) => JSON.stringify([project.name, project.sprites.map((s) => [s.id, s.name])]);

// ---------- merging ----------

// Apply one heard change to a project without changing the one you pass in.
//   msg: a clean message from validateMsg, or { t: 'doc', doc } with a clean doc from validateDoc.
//   heldSprite: id of the sprite you are editing right now: other people's changes never touch it.
//   opts.deleted: Set of sprite ids you deleted yourself, so an old doc cannot bring them back.
// Returns { project, changed: [ids whose content changed], added: [ids], removed: [ids], renamedProject }.
// `project` is the same object when nothing changed.
export function applyRemote(project, msg, heldSprite, opts) {
  const none = { project, changed: [], added: [], removed: [], renamedProject: false };
  if (!project || !Array.isArray(project.sprites) || !msg) return none;
  const held = typeof heldSprite === 'string' ? heldSprite : null;
  const deleted = (opts && opts.deleted) || new Set();

  if (msg.t === 'doc') return applyDoc(project, msg.doc, held, deleted);

  const isStage = msg.sprite === STAGE_ID;
  const i = isStage ? 0 : project.sprites.findIndex((s) => s.id === msg.sprite);
  if ((!isStage && i < 0) || msg.sprite === held || (isStage && !project.stage)) return none;
  const old = isStage ? project.stage : project.sprites[i];
  if (msg.v <= (old.rev || 0)) return none; // older than what we already have
  const next = { ...old };
  if (msg.code !== undefined) next.code = msg.code ? JSON.parse(msg.code) : null;
  if (msg.costumes) next.costumes = spriteFromClean({ id: old.id, name: old.name, code: '', costumes: msg.costumes }).costumes;
  if (msg.props) Object.assign(next, msg.props);
  if (msg.sounds) next.sounds = mergeSounds(msg.sounds, old.sounds);
  const differs = !sameSprite(old, next);
  if (isStage) return { project: { ...project, stage: differs ? { ...next, rev: msg.v } : { ...old, rev: msg.v } }, changed: differs ? [STAGE_ID] : [], added: [], removed: [], renamedProject: false };
  const sprites = project.sprites.slice();
  sprites[i] = differs ? { ...next, rev: msg.v } : { ...old, rev: msg.v };
  return { project: { ...project, sprites }, changed: differs ? [old.id] : [], added: [], removed: [], renamedProject: false };
}

function sameSprite(a, b) {
  return a.name === b.name && JSON.stringify(cleanLook(a.look)) === JSON.stringify(cleanLook(b.look)) && a.x === b.x && a.y === b.y && a.dir === b.dir && a.size === b.size && (a.visible !== false) === (b.visible !== false)
    && codeText(a) === codeText(b) && costumesKey(a) === costumesKey(b) && soundsKey(a.sounds) === soundsKey(b.sounds);
}

function applyDoc(project, doc, held, deleted) {
  const local = new Map(project.sprites.map((s) => [s.id, s]));
  const changed = []; const added = []; const removed = [];
  // the stage merges like a sprite; lists, variables and monitors are shared state: the newer side wins
  let stage = project.stage;
  if (doc.stage) {
    if (!stage) { stage = stageFromClean(doc.stage); changed.push(STAGE_ID); } else if (held !== STAGE_ID && doc.stage.rev >= (stage.rev || 0)) {
      const theirs = stageFromClean({ ...doc.stage, sounds: mergeSounds(doc.stage.sounds || [], stage.sounds) });
      if (sameSprite(stage, theirs)) { if (doc.stage.rev !== (stage.rev || 0)) stage = { ...stage, rev: doc.stage.rev }; } else { stage = theirs; changed.push(STAGE_ID); }
    }
  }
  let { variables, monitors } = project;
  let metaChanged = false;
  if ((project.metaAt || 0) <= doc.updatedAt && metaKey({ variables: doc.variables, monitors: doc.monitors }) !== metaKey(project)) { variables = doc.variables || []; monitors = doc.monitors || []; metaChanged = true; }
  const out = [];
  const used = new Set();
  for (const w of doc.sprites) {
    const mine = local.get(w.id);
    used.add(w.id);
    if (mine) {
      if (w.id === held || w.rev < (mine.rev || 0)) { out.push(mine); continue; }
      const theirs = spriteFromClean({ ...w, sounds: mergeSounds(w.sounds || [], mine.sounds) });
      if (sameSprite(mine, theirs)) { out.push(w.rev === (mine.rev || 0) ? mine : { ...mine, rev: w.rev }); continue; }
      changed.push(w.id);
      out.push(theirs);
    } else if (!deleted.has(w.id)) { out.push(spriteFromClean(w)); added.push(w.id); }
  }
  // sprites we have that the doc does not: removed by someone, unless it is ours to keep
  project.sprites.forEach((s, idx) => {
    if (used.has(s.id)) return;
    const keep = s.id === held || (s.rev || 0) >= doc.updatedAt;
    if (!keep) { removed.push(s.id); return; }
    // put it back next to the sprite that used to be before it
    let at = 0;
    for (let k = idx - 1; k >= 0; k--) { const q = out.findIndex((o) => o.id === project.sprites[k].id); if (q >= 0) { at = q + 1; break; } }
    out.splice(Math.min(at, out.length), 0, s);
  });
  if (!out.length) return { project, changed: [], added: [], removed: [], renamedProject: false }; // never end up with no sprites
  const stageSame = stage === project.stage;
  const orderChanged = out.length !== project.sprites.length || out.some((s, k) => s.id !== project.sprites[k].id);
  const renamedProject = doc.name !== project.name;
  const sameRevs = out.every((s, k) => project.sprites[k] === s);
  if (!changed.length && !added.length && !removed.length && !orderChanged && !renamedProject && sameRevs && stageSame && !metaChanged) return { project, changed, added, removed, renamedProject };
  return { project: { ...project, name: doc.name, sprites: out, stage, variables, monitors }, changed, added, removed, renamedProject, metaChanged };
}
