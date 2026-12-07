// Material Forge rules (no screen): turn ANY block into armour or tools. One generic item id per piece (forgeblocks.js);
// the material is the block id stored on the stack as `mat`. Stats come from the block's hardness and are capped at
// netherite (armour points, toughness, weapon damage), so nothing beats Void Armour or a Minecraft netherite weapon.
// Needs blocks.js (so tests need THREE_MODULE). No other game imports, so fighting.js and items.js can use it.
import { B, BLOCKS, UNBREAKABLE, ITEM_BASE, blockColor } from './blocks.js';
import { FORGE_I } from './forgeblocks.js';
import { SWORD_DMG, AXE_DMG, BATTLE_DMG, MATS } from './balance.js';

export const PIECES = ['helmet', 'chestplate', 'leggings', 'boots', 'sword', 'pickaxe', 'axe', 'shovel', 'battle_axe'];
export const PIECE_IDS = [FORGE_I.MAT_HELMET, FORGE_I.MAT_CHESTPLATE, FORGE_I.MAT_LEGGINGS, FORGE_I.MAT_BOOTS,
  FORGE_I.MAT_SWORD, FORGE_I.MAT_PICKAXE, FORGE_I.MAT_AXE, FORGE_I.MAT_SHOVEL, FORGE_I.MAT_BATTLE_AXE];
export const PIECE_NAMES = ['Helmet', 'Chestplate', 'Leggings', 'Boots', 'Sword', 'Pickaxe', 'Axe', 'Shovel', 'Battle Axe'];
export const pieceIdOf = key => PIECE_IDS[PIECES.indexOf(key)];
export const isMatItem = id => PIECE_IDS.includes(id);
export const pieceIndex = id => PIECE_IDS.indexOf(id);                    // 0-3 armour slot, 4-8 weapons and tools
export const isMatArmour = id => { const i = PIECE_IDS.indexOf(id); return i >= 0 && i < 4; };
export const TOOL_KINDS = ['sword', 'pickaxe', 'axe', 'shovel', 'axe'];     // for pieces 4 to 8 (the last is the Battle Axe)

// Blocks needed for each piece (Minecraft's counts). Creative is free.
export const FORGE_COST = { helmet: 5, chestplate: 8, leggings: 7, boots: 4, sword: 2, pickaxe: 3, axe: 3, shovel: 1, battle_axe: 5 };

// The caps: a material piece is never better than netherite.
export const NETHERITE_POINTS = [3, 8, 6, 3];
export const NETHERITE_DUR = [407, 592, 555, 481];
export const NETHERITE_TOUGH = 3, NETHERITE_KNOCK = 0.1;

// ---------- which blocks can be a material ----------
export function canMake(blockId) {
  if (!Number.isInteger(blockId) || blockId <= 0 || blockId >= ITEM_BASE) return false;
  const def = BLOCKS[blockId];
  return !!def && !!def.name && !def.liquid && blockId !== B.AIR;
}

// ---------- stats from hardness ----------
// Hardness to a 0..1 grade: soft blocks are weak (dirt about leather), stone about iron, obsidian and bedrock the top.
const ANCHORS = [[0, 0.15], [0.2, 0.2], [0.5, 0.35], [1.5, 0.7], [2, 0.75], [3, 0.85], [5, 0.92], [20, 1]];
export function gradeOfHardness(h) {
  const x = Number.isFinite(h) ? Math.max(0, h) : 1;
  for (let i = 1; i < ANCHORS.length; i++) {
    const [h1, g1] = ANCHORS[i], [h0, g0] = ANCHORS[i - 1];
    if (x <= h1) return g0 + (g1 - g0) * (x - h0) / (h1 - h0);
  }
  return 1;
}
// Tool tier from hardness: 1 wood-like (dirt, sand, wool), 2 stone-like, 3 iron-like, 4 obsidian, 5 only for unbreakable blocks.
export function toolTierOf(blockId) {
  const def = BLOCKS[blockId];
  if (UNBREAKABLE.has(blockId)) return 5;
  const h = def.hard ?? 1;
  return h < 1.2 ? 1 : h < 2.5 ? 2 : h < 4 ? 3 : 4;
}
export const isHalf = blockId => !!(BLOCKS[blockId] && BLOCKS[blockId].shape === 'slab');       // slabs: half the stats

const cache = new Map();
// Everything the game needs to know about a material block.
export function matStats(blockId) {
  if (cache.has(blockId)) return cache.get(blockId);
  if (!canMake(blockId)) return null;
  const def = BLOCKS[blockId];
  const half = isHalf(blockId);
  const unbreakable = UNBREAKABLE.has(blockId);
  const grade = gradeOfHardness(unbreakable ? 99 : def.hard) * (half ? 0.5 : 1);
  const tier = Math.max(1, toolTierOf(blockId) - (half && toolTierOf(blockId) < 5 ? 1 : 0));
  const out = {
    block: blockId, name: def.name, grade, half, unbreakable, tier,
    mat: MATS.filter(m => m !== 'gold')[tier - 1],                                  // balance.js damage row: wood, stone, iron, diamond, netherite
    points: NETHERITE_POINTS.map(p => Math.min(p, Math.max(1, Math.round(p * grade)))),
    dur: unbreakable ? NETHERITE_DUR.slice() : NETHERITE_DUR.map(d => Math.max(25, Math.round(d * grade))),
    tough: grade >= 1 ? NETHERITE_TOUGH : grade >= 0.85 ? 2 : 0,
    knock: grade >= 1 ? NETHERITE_KNOCK : 0,
    color: colorOf(blockId),
    special: SPECIAL_OF[blockId] || null,
  };
  if (out.special && out.special.knockProof) out.knock = 0.5;                      // honey armour: knockback-proof (the worn total is capped at 50%)
  if (out.special && out.special.slow) out.knock = Math.max(out.knock, 0.5);
  cache.set(blockId, out);
  return out;
}
function colorOf(blockId) {
  try { return blockColor(blockId); } catch (e) { return 0x888888; }
}
export const colorHex = n => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);

// ---------- fun specials (a short table) ----------
// see: see-through armour. glow: glows in the dark. noFall: no fall damage. slip: slippery walking. slow: walk slower (and knockback-proof).
// blast: the sword makes a small no-grief blast on a hit (with a cooldown). piglin: piglins are friendly.
export const SPECIALS = {
  GLASS: { see: true, text: 'see-through' },
  GLOWSTONE: { glow: true, text: 'glows' },
  SLIME_BLOCK: { noFall: true, text: 'no fall damage' },
  TNT: { blast: true, text: 'small blast on a hit' },
  ICE: { slip: true, text: 'slippery' },
  PACKED_ICE: { slip: true, text: 'slippery' },
  HONEY_BLOCK: { slow: 0.8, knockProof: true, text: 'slow but knockback-proof' },
  GOLD_BLOCK: { piglin: true, text: 'piglins are friendly' },
};
const SPECIAL_OF = {};
for (const [key, sp] of Object.entries(SPECIALS)) if (B[key] !== undefined) SPECIAL_OF[B[key]] = sp;
export const BLAST_COOLDOWN = 3, BLAST_RADIUS = 2.5, BLAST_DAMAGE = 3;

// What the worn pieces add up to: { see, glow, noFall, slip, slow (a speed multiplier), piglin }.
export function wornSpecials(worn) {
  const out = { see: false, glow: false, noFall: false, slip: false, slow: 1, piglin: false };
  for (const s of worn || []) {
    const sp = s && isMatItem(s.id) && s.mat ? (matStats(s.mat) || {}).special : null;
    if (!sp) continue;
    if (sp.see) out.see = true;
    if (sp.glow) out.glow = true;
    if (sp.noFall) out.noFall = true;
    if (sp.slip) out.slip = true;
    if (sp.slow) out.slow = Math.min(out.slow, sp.slow);
    if (sp.piglin) out.piglin = true;
  }
  return out;
}
export const heldSpecial = stack => (stack && isMatItem(stack.id) && stack.mat ? (matStats(stack.mat) || {}).special : null);

// ---------- stacks ----------
// An armour entry for a stack in the shape fighting.js's ARMOR uses: { tier, slot, points, maxDur, color, knock, tough }.
export function armourOfStack(stack) {
  if (!stack || !isMatArmour(stack.id)) return null;
  const slot = pieceIndex(stack.id);
  const m = stack.mat !== undefined ? matStats(stack.mat) : null;
  if (!m) return { tier: 'mat', slot, points: 1, maxDur: 25, color: 0x888888, knock: 0, tough: 0, unbreakable: false };      // a plain generic piece (no material yet)
  return { tier: 'mat', slot, points: m.points[slot], maxDur: m.unbreakable ? 0 : m.dur[slot], color: m.color, knock: m.knock, tough: m.tough,
    unbreakable: m.unbreakable, mat: stack.mat, special: m.special };
}
// The tool entry (as in items.js TOOLS) for a material tool stack: { kind, tier, mat, battle?, half? }.
export function toolOfStack(stack) {
  if (!stack || !isMatItem(stack.id) || pieceIndex(stack.id) < 4) return null;
  const i = pieceIndex(stack.id);
  const m = stack.mat !== undefined ? matStats(stack.mat) : null;
  const t = { kind: TOOL_KINDS[i - 4], tier: m ? m.tier : 1, mat: m ? m.mat : 'wood' };
  if (i === 8) t.battle = true;
  if (m && m.block === B.BEDROCK && t.kind === 'pickaxe') { t.tier = 6; t.bedrock = true; }      // the Bedrock Pickaxe: the only thing that breaks the Void Block
  if (m && m.half) t.half = true;
  return t;
}
// Damage of a material weapon, from the balance.js tables (capped by them: never above netherite).
export function weaponDamageOf(stack) {
  const t = toolOfStack(stack);
  if (!t) return 0;
  const d = t.kind === 'sword' ? SWORD_DMG[t.mat] : t.kind === 'axe' ? (t.battle ? BATTLE_DMG : AXE_DMG)[t.mat] : Math.min(6, 1 + t.tier);
  return t.half ? Math.max(1, Math.round(d / 2)) : d;
}
export const stackName = stack => {
  if (!stack || !isMatItem(stack.id)) return null;
  const m = stack.mat !== undefined ? matStats(stack.mat) : null;
  return `${m ? m.name : 'Plain'} ${PIECE_NAMES[pieceIndex(stack.id)]}`;
};
export const makeStack = (pieceKey, blockId) => ({ id: pieceIdOf(pieceKey), count: 1, mat: blockId });
// The tint of an icon: `#rrggbb`.
export const iconColor = stack => (stack && stack.mat !== undefined && matStats(stack.mat) ? colorHex(matStats(stack.mat).color) : '#9a9a9a');

// ---------- the forge screen ----------
// Can `have` blocks of `blockId` make `pieceKey`? Returns { ok, need, text }.
export function forgeCheck(blockId, have, pieceKey, creative = false) {
  const need = FORGE_COST[pieceKey];
  if (!canMake(blockId)) return { ok: false, need, text: 'Put a block in the slot.' };
  const m = matStats(blockId);
  const ok = creative || have >= need;
  return { ok, need, text: `${m.name} ${PIECE_NAMES[PIECES.indexOf(pieceKey)]}  (${need} blocks)` };
}
export function forgeOptions(blockId, have, creative = false) {
  return PIECES.map(k => ({ key: k, id: pieceIdOf(k), ...forgeCheck(blockId, have, k, creative) }));
}
// A one-line description of what a material is good for (shown on the forge screen).
export function describeMaterial(blockId) {
  const m = matStats(blockId);
  if (!m) return '';
  const total = m.points.reduce((a, b) => a + b, 0);
  const bits = [`Armour ${total} points`, m.unbreakable ? 'never wears out' : `wears out after about ${m.dur[1]} hits`, `tools tier ${m.tier}`];
  if (m.half) bits.push('slab: half strength');
  if (m.special) bits.push(m.special.text);
  return bits.join(', ');
}

// ---------- /give bedrock_chestplate ----------
const slug = name => name.toLowerCase().replace(/[():]/g, '').trim().replace(/\s+/g, '_');
let bySlug = null;
function blockSlugs() {
  if (bySlug) return bySlug;
  bySlug = {};
  BLOCKS.forEach((b, id) => { if (id > 0 && b.name && !b.liquid) bySlug[slug(b.name)] = id; });
  bySlug.oak_planks = B.PLANKS;
  if (bySlug.plank_slab) bySlug.oak_slab = bySlug.plank_slab;            // the kid's name for it
  return bySlug;
}
// "<block>_<piece>" gives { id, extra: { mat }, name } or null. The block part is a block name with underscores.
export function parseMaterialGive(text) {
  const name = slug(String(text || '').replace(/^minecraft:/, ''));
  const slugs = blockSlugs();
  for (const key of PIECES.slice().sort((a, b) => b.length - a.length)) {
    if (!name.endsWith('_' + key)) continue;
    const block = slugs[name.slice(0, name.length - key.length - 1)];
    if (block) return { id: pieceIdOf(key), extra: { mat: block }, name: stackName({ id: pieceIdOf(key), mat: block }) };
  }
  return null;
}
