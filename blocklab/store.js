// Block Lab: projects, saving (localStorage, always in try/catch) and copy/paste project codes.
import { toBase64Url, fromBase64Url } from './modcode.js';
import { PALETTE_SIZE, defaultSprites, defaultStage } from './spritedata.js';
import { cleanSounds, cleanMonitors, cleanVariables, collectVariables } from './projdata.js';
import { cleanLook } from './creatures.js';

const KEY = 'blocklab.projects.v1';
const CUR = 'blocklab.current.v1';
const MAX_JSON = 3 * 1024 * 1024;

export function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
export function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }

let uid = 0;
export const newId = () => 's' + Date.now().toString(36) + (uid++).toString(36) + Math.floor(Math.random() * 1296).toString(36);

// Old projects used a single "turn" block with a left/right menu. Map it to the two new turn blocks.
export function migrateCode(code) {
  const fix = (o) => {
    if (Array.isArray(o)) o.forEach(fix);
    else if (o && typeof o === 'object') {
      if (o.type === 'bl_turn') {
        o.type = o.fields && o.fields.DIR === 'LEFT' ? 'bl_turn_left' : 'bl_turn_right';
        delete o.fields;
      }
      for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') fix(o[k]);
    }
  };
  fix(code);
  return code;
}

export function newProject(name) {
  return { name: name || 'My First Game', sprites: defaultSprites().map((s) => ({ ...s, id: newId(), code: null, sounds: [] })), stage: defaultStage(), monitors: [], variables: [] };
}

// project <-> plain JSON (pixels become hex strings so codes stay small)
const packCostumes = (list) => list.map((c) => ({ name: c.name, size: c.size, px: c.px.map((n) => n.toString(16)).join('') }));
export function toData(p) {
  const out = {
    v: 1,
    name: p.name,
    sprites: p.sprites.map((s) => ({
      name: s.name, x: s.x, y: s.y, dir: s.dir, size: s.size, visible: s.visible, code: s.code || null, ...(cleanLook(s.look) ? { look: cleanLook(s.look) } : {}),
      costumes: packCostumes(s.costumes), ...(s.sounds && s.sounds.length ? { sounds: s.sounds } : {}),
    })),
  };
  if (p.stage) out.stage = { backdrops: packCostumes(p.stage.costumes), code: p.stage.code || null, ...(p.stage.sounds && p.stage.sounds.length ? { sounds: p.stage.sounds } : {}) };
  if (p.monitors && p.monitors.length) out.monitors = p.monitors;
  if (p.variables && p.variables.length) out.variables = p.variables;
  return out;
}

const str = (v, max, d) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : d);
const unpackCostumes = (list, word) => (Array.isArray(list) ? list : []).slice(0, 30).map((c, j) => {
  const size = c && c.size === 32 ? 32 : 16;
  const px = new Array(size * size).fill(0);
  if (c && typeof c.px === 'string') for (let k = 0; k < px.length; k++) { const n = parseInt(c.px[k] || '0', 16); px[k] = n >= 0 && n < PALETTE_SIZE ? n : 0; }
  return { name: str(c && c.name, 30, word + ' ' + (j + 1)), size, px };
});
export function fromData(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.sprites) || !d.sprites.length) throw new Error('not a Block Lab project');
  const sprites = d.sprites.slice(0, 20).map((s, i) => {
    const costumes = unpackCostumes(s.costumes, 'costume');
    if (!costumes.length) costumes.push({ name: 'costume 1', size: 16, px: new Array(256).fill(0) });
    const code = s.code && typeof s.code === 'object' && s.code.blocks ? s.code : null;
    const num = (v) => (Number.isFinite(v) ? Math.max(-240, Math.min(240, v)) : 0);
    if (code) migrateCode(code);
    return {
      id: newId(), name: str(s.name, 24, 'Sprite ' + (i + 1)), x: num(s.x), y: num(s.y), costumes, code, sounds: cleanSounds(s.sounds) || [],
      dir: Number.isFinite(s.dir) ? ((s.dir % 360) + 360) % 360 : 90,
      size: Number.isFinite(s.size) ? Math.max(10, Math.min(500, s.size)) : 100,
      visible: s.visible !== false, ...(cleanLook(s.look) ? { look: cleanLook(s.look) } : {}),
    };
  });
  // old projects have no stage: they get the default one
  let stage = defaultStage();
  if (d.stage && typeof d.stage === 'object') {
    const backdrops = unpackCostumes(d.stage.backdrops, 'backdrop');
    const code = d.stage.code && typeof d.stage.code === 'object' && d.stage.code.blocks ? d.stage.code : null;
    if (code) migrateCode(code);
    stage = { id: 'stage', name: 'Stage', costumes: backdrops.length ? backdrops : stage.costumes, code, sounds: cleanSounds(d.stage.sounds) || [] };
  }
  const project = { name: str(d.name, 40, 'Shared game'), sprites, stage, monitors: cleanMonitors(d.monitors), variables: cleanVariables(d.variables) };
  project.variables = collectVariables(project);
  return project;
}

// ---- saved projects list ----
export function loadAll() {
  const raw = lsGet(KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((e) => e && typeof e.id === 'string' && e.data) : [];
  } catch (e) { return []; }
}
function saveAll(list) { return lsSet(KEY, JSON.stringify(list)); }

export function saveProject(id, project) {
  const list = loadAll();
  const entry = { id, name: project.name, updated: Date.now(), data: toData(project) };
  const i = list.findIndex((e) => e.id === id);
  if (i >= 0) list[i] = entry; else list.push(entry);
  return saveAll(list);
}
export function deleteProject(id) { return saveAll(loadAll().filter((e) => e.id !== id)); }
export function getCurrentId() { return lsGet(CUR); }
export function setCurrentId(id) { lsSet(CUR, id); }
export function loadProject(id) {
  const e = loadAll().find((x) => x.id === id);
  if (!e) return null;
  try { return fromData(e.data); } catch (err) { return null; }
}
export const makeProjectId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);

// ---- project share codes: BL1: (compressed) or BL0: (plain) ----
async function pipe(bytes, stream, limit) {
  const w = stream.writable.getWriter();
  w.write(bytes).catch(() => {});
  w.close().catch(() => {});
  const r = stream.readable.getReader();
  const chunks = []; let total = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    total += value.length;
    if (limit && total > limit) { r.cancel().catch(() => {}); throw new Error('too big'); }
    chunks.push(value);
  }
  const out = new Uint8Array(total); let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

export async function exportCode(project) {
  const bytes = new TextEncoder().encode(JSON.stringify(toData(project)));
  if (typeof CompressionStream === 'function') {
    try { return 'BL1:' + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ }
  }
  return 'BL0:' + toBase64Url(bytes);
}

export async function importCode(text) {
  const s = String(text || '').replace(/\s+/g, '');
  const tag = s.slice(0, 4);
  const body = s.slice(4);
  if ((tag !== 'BL1:' && tag !== 'BL0:') || !/^[A-Za-z0-9_-]+$/.test(body) || body.length > 4 * 1024 * 1024) throw new Error('That is not a Block Lab project code.');
  let bytes = fromBase64Url(body);
  if (tag === 'BL1:') {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open compressed codes.');
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_JSON);
  }
  if (bytes.length > MAX_JSON) throw new Error('That code is too big.');
  let data;
  try { data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch (e) { throw new Error('That code could not be read.'); }
  return fromData(data);
}
