// K2 recipes (added to the list in recipes.js): traps, security gear, locks and the redstone computer blocks.
import { B } from './blocks.js';
import { I } from './items.js';

const c = (pattern, key, out, n = 1) => ({ station: 'crafting', pattern, key, out: [out, n] });
export const TRAP_RECIPES = [
  c(['I.I', 'CCC'], { I: I.IRON_INGOT, C: B.COBBLE }, B.TRAP_SPIKES, 2),
  c(['CG', 'GC'], { C: B.COBBLE, G: B.GRAVEL }, B.FALLING_FLOOR, 4),
  c(['SS', 'SS'], { S: I.STRING }, B.NET_TRAP),
  c(['CCC', 'AAA', 'CCC'], { C: B.COBBLE, A: I.ARROW }, B.ARROW_WALL),
  c(['IBI', 'CCC'], { I: I.IRON_INGOT, B: I.BLAZE_POWDER, C: B.COBBLE }, B.FLAME_JET),
  c(['IGI', 'CCC'], { I: I.IRON_INGOT, G: B.GLASS, C: B.COBBLE }, B.WATER_TRAP),
  { station: 'crafting', shapeless: [B.BELL, I.REDSTONE], out: [B.ALARM_BELL, 1] },
  c(['IDI', 'IRI'], { I: I.IRON_INGOT, D: I.DIAMOND, R: I.REDSTONE }, B.LASER_EMITTER, 2),
  c(['III', 'GDG'], { I: I.IRON_INGOT, G: B.GLASS, D: I.DIAMOND }, B.SEC_CAMERA),
  c(['GGG', 'IRI', 'III'], { I: I.IRON_INGOT, G: B.GLASS, R: I.REDSTONE }, B.MONITOR),
  c(['QRQ', 'III'], { Q: I.QUARTZ, R: I.REDSTONE, I: I.IRON_INGOT }, B.MOTION_SENSOR),
  c(['BBB', 'IRI'], { B: B.BUTTON, I: I.IRON_INGOT, R: I.REDSTONE }, B.KEYPAD_LOCK),
  c(['IDI', 'IRI', 'III'], { I: I.IRON_INGOT, D: I.DIAMOND, R: I.REDSTONE }, B.FINGERPRINT_DOOR),
  c(['SSS', 'IDI', 'III'], { S: I.SNOWBALL, I: I.IRON_INGOT, D: B.DISPENSER }, B.AUTO_TURRET),
  { station: 'crafting', shapeless: [B.CHEST, I.ENDER_PEARL], out: [B.TRAP_CHEST, 1] },
  c(['SSS', 'SRS', 'SSS'], { S: B.STONE, R: I.REDSTONE }, B.FAKE_FLOOR, 8),
  c(['RIR', 'IRI'], { R: I.REDSTONE, I: I.IRON_INGOT }, B.MEMORY_CELL),
  c(['RRR', 'IBI'], { R: I.REDSTONE, I: I.IRON_INGOT, B: B.BUTTON }, B.COUNTER),
  c(['III', 'IGI', 'RRR'], { I: I.IRON_INGOT, G: B.GLASS, R: I.REDSTONE }, B.DISPLAY),
  c(['RXR', 'III'], { R: I.REDSTONE, I: I.IRON_INGOT, X: B.COBBLE }, B.GATE_AND),
  c(['RXR', 'III'], { R: I.REDSTONE, I: I.IRON_INGOT, X: B.PLANKS }, B.GATE_OR),
  c(['RXR', 'III'], { R: I.REDSTONE, I: I.IRON_INGOT, X: I.COAL }, B.GATE_NOT),
  c(['RXR', 'III'], { R: I.REDSTONE, I: I.IRON_INGOT, X: I.QUARTZ }, B.GATE_XOR),
  c(['LLL', 'LSL', 'LLL'], { L: B.LEAVES, S: I.STICK }, I.MAZE_BUILDER),
  c(['IRI', 'IDI', 'I.I'], { I: I.IRON_INGOT, R: I.REDSTONE, D: I.DIAMOND }, I.ROBOT_GUARD),
];
