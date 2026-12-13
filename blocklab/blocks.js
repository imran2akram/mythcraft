// Block Lab: Blockly block definitions, toolbox and JavaScript line-code generators.
// Needs the global Blockly (loaded from the pinned CDN in index.html).

// category buttons, toolbox and block colours all come from this one list
export const CATS = [
  { id: 'motion', name: 'Motion', colour: '#4C97FF', icon: '➜' },
  { id: 'looks', name: 'Looks', colour: '#9966FF', icon: '☺' },
  { id: 'sound', name: 'Sound', colour: '#CF63CF', icon: '♪' },
  { id: 'events', name: 'Events', colour: '#FFBF00', icon: '⚑' },
  { id: 'control', name: 'Control', colour: '#FFAB19', icon: '↻' },
  { id: 'sensing', name: 'Sensing', colour: '#5CB1D6', icon: '◉' },
  { id: 'operators', name: 'Operators', colour: '#59C059', icon: '＋' },
  { id: 'variables', name: 'Variables', colour: '#FF6B3D', icon: 'x' },
  { id: 'myblocks', name: 'My Blocks', colour: '#E0507A', icon: '◆' },
  { id: 'pen', name: 'Pen', colour: '#0E9A6B', icon: '✎' },
  { id: 'mc', name: 'Mythcraft', colour: '#8B6B3E', icon: '⛏' },
];
const COL = Object.fromEntries(CATS.map((c) => [c.id, c.colour]));
export const KEYS = [['space', 'space'], ['up ↑', 'up'], ['down ↓', 'down'], ['left ←', 'left'], ['right →', 'right'], ['any', 'any'],
  ...'abcdefghijklmnopqrstuvwxyz0123456789'.split('').map((k) => [k, k])];
export const HAT_TYPES = ['bl_when_flag', 'bl_when_key', 'bl_when_clicked', 'bl_when_receive', 'bl_when_clone', 'bl_when_backdrop', 'bl_when_timer', 'bl_when_loud', 'bl_define'];

let spriteNames = () => [];
let backdropNames = () => [];
let soundNames = () => [];
let costumeNames = () => [];
let monitorApi = { get: () => false, set: () => {} };
export function setSpriteNamesProvider(fn) { spriteNames = fn; }
export function setBackdropNamesProvider(fn) { backdropNames = fn; }
export function setSoundNamesProvider(fn) { soundNames = fn; }
export function setCostumeNamesProvider(fn) { costumeNames = fn; }
export function setMonitorApi(api) { monitorApi = api; }

// A dropdown whose choices come from the project (sprite, backdrop or sound names). It keeps a saved value even when that name is
// not in the list right now, so code from another sprite still reads correctly.
let NameDropdown = null;
function makeNameDropdown(B) {
  if (NameDropdown) return NameDropdown;
  NameDropdown = class extends B.FieldDropdown {
    constructor(provider, extra) { super(() => [['', '']]); this.provider = provider; this.extra = extra || []; }
    getOptions() {
      const opts = [...(this.extra || []), ...(this.provider ? this.provider() : []).map((n) => [n, n])]; // the base constructor calls this before our fields exist
      const cur = this.getValue();
      if (cur && !opts.some((o) => o[1] === cur)) opts.push([cur, cur]);
      return opts.length ? opts : [['(none)', '']];
    }
    doClassValidator_(v) { return v == null ? null : String(v); }
  };
  return NameDropdown;
}

export function registerBlocks() {
  const B = window.Blockly;
  const V = (name) => ({ type: 'input_value', name, check: 'Number' });
  const T = (name) => ({ type: 'input_value', name });
  const dd = (name, options) => ({ type: 'field_dropdown', name, options });
  const stmt = (type, message0, args0, cat) => ({ type, message0, args0, previousStatement: null, nextStatement: null, colour: COL[cat], tooltip: '' });
  const rep = (type, message0, args0, cat, out) => ({ type, message0, args0, output: out === undefined ? 'Number' : out, colour: COL[cat], tooltip: '' });
  const end = (type, message0, args0, cat) => ({ type, message0, args0, previousStatement: null, colour: COL[cat], tooltip: '' });
  const wrap = (type, message0, args0, cat) => ({ type, message0, args0, message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL[cat], tooltip: '' });
  const ONOFF = [['on', 'ON'], ['off', 'OFF']];

  const hats = [
    { type: 'bl_when_flag', message0: 'when ▶ clicked', nextStatement: null, colour: COL.events },
    { type: 'bl_when_key', message0: 'when %1 key pressed', args0: [dd('KEY', KEYS)], nextStatement: null, colour: COL.events },
    { type: 'bl_when_clicked', message0: 'when this sprite clicked', nextStatement: null, colour: COL.events },
    { type: 'bl_when_receive', message0: 'when I receive %1', args0: [{ type: 'field_input', name: 'MSG', text: 'go' }], nextStatement: null, colour: COL.events },
    { type: 'bl_when_clone', message0: 'when I start as a clone', nextStatement: null, colour: COL.control },
  ];
  for (const def of hats) B.Blocks[def.type] = { init() { this.jsonInit(def); this.hat = 'cap'; } };

  B.defineBlocksWithJsonArray([
    // motion
    stmt('bl_move', 'move %1 steps', [V('STEPS')], 'motion'),
    stmt('bl_move_dir', 'move %1 steps %2', [V('STEPS'), dd('DIR', [['right', 'RIGHT'], ['left', 'LEFT'], ['up', 'UP'], ['down', 'DOWN']])], 'motion'),
    stmt('bl_gravity', 'turn gravity %1', [dd('ON', ONOFF)], 'motion'),
    stmt('bl_set_gravity', 'set gravity to %1', [V('STR')], 'motion'),
    stmt('bl_jump', 'jump %1', [V('POWER')], 'motion'),
    stmt('bl_set_solid', 'set %1', [dd('SOLID', [['solid', 'SOLID'], ['not solid', 'NOT']])], 'motion'),
    rep('bl_on_ground', 'on ground?', [], 'motion', 'Boolean'),
    stmt('bl_turn_right', 'turn ↻ %1 degrees', [V('DEG')], 'motion'),
    stmt('bl_turn_left', 'turn ↺ %1 degrees', [V('DEG')], 'motion'),
    stmt('bl_turn', 'turn %1 %2 degrees', [dd('DIR', [['↻ right', 'RIGHT'], ['↺ left', 'LEFT']]), V('DEG')], 'motion'),
    stmt('bl_goto', 'go to x %1 y %2', [V('X'), V('Y')], 'motion'),
    stmt('bl_goto_random', 'go to random position', [], 'motion'),
    stmt('bl_glide', 'glide %1 seconds to x %2 y %3', [V('SECS'), V('X'), V('Y')], 'motion'),
    stmt('bl_glide_dir', 'glide %1 %2 steps in %3 seconds', [dd('DIR', [['up', 'UP'], ['down', 'DOWN'], ['left', 'LEFT'], ['right', 'RIGHT']]), V('STEPS'), V('SECS')], 'motion'),
    stmt('bl_point', 'point in direction %1', [V('DIR')], 'motion'),
    stmt('bl_change_x', 'change x by %1', [V('DX')], 'motion'),
    stmt('bl_set_x', 'set x to %1', [V('X')], 'motion'),
    stmt('bl_change_y', 'change y by %1', [V('DY')], 'motion'),
    stmt('bl_set_y', 'set y to %1', [V('Y')], 'motion'),
    stmt('bl_bounce', 'if on edge, bounce', [], 'motion'),
    rep('bl_xpos', 'x position', [], 'motion'),
    rep('bl_ypos', 'y position', [], 'motion'),
    rep('bl_direction', 'direction', [], 'motion'),
    // looks
    stmt('bl_say', 'say %1 for %2 seconds', [T('TEXT'), V('SECS')], 'looks'),
    stmt('bl_say_now', 'say %1', [T('TEXT')], 'looks'),
    stmt('bl_think_for', 'think %1 for %2 seconds', [T('TEXT'), V('SECS')], 'looks'),
    stmt('bl_think', 'think %1', [T('TEXT')], 'looks'),
    stmt('bl_costume', 'switch costume to number %1', [V('NUM')], 'looks'),
    stmt('bl_next_costume', 'next costume', [], 'looks'),
    stmt('bl_size', 'change size by %1', [V('CHANGE')], 'looks'),
    stmt('bl_set_size', 'set size to %1 %', [V('SIZE')], 'looks'),
    stmt('bl_show', 'show', [], 'looks'),
    stmt('bl_hide', 'hide', [], 'looks'),
    stmt('bl_front', 'go to front layer', [], 'looks'),
    rep('bl_costume_num', 'costume number', [], 'looks'),
    rep('bl_size_val', 'size', [], 'looks'),
    // sound
    stmt('bl_note', 'play note %1 for %2 beats', [V('NOTE'), V('BEATS')], 'sound'),
    stmt('bl_volume', 'change volume by %1', [V('CHANGE')], 'sound'),
    // events
    stmt('bl_broadcast', 'broadcast %1', [{ type: 'field_input', name: 'MSG', text: 'go' }], 'events'),
    // control
    stmt('bl_wait', 'wait %1 seconds', [V('SECS')], 'control'),
    stmt('bl_wait_until', 'wait until %1', [{ type: 'input_value', name: 'COND', check: 'Boolean' }], 'control'),
    { type: 'bl_forever', message0: 'forever', message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, colour: COL.control, tooltip: '' },
    wrap('bl_repeat_until', 'repeat until %1', [{ type: 'input_value', name: 'COND', check: 'Boolean' }], 'control'),
    end('bl_stop_all', 'stop all', [], 'control'),
    stmt('bl_clone', 'create clone of myself', [], 'control'),
    end('bl_delete_clone', 'delete this clone', [], 'control'),
    // sensing
    rep('bl_touching_edge', 'touching edge?', [], 'sensing', 'Boolean'),
    rep('bl_key_pressed', 'key %1 pressed?', [dd('KEY', KEYS)], 'sensing', 'Boolean'),
    rep('bl_mouse_x', 'mouse x', [], 'sensing'),
    rep('bl_mouse_y', 'mouse y', [], 'sensing'),
    rep('bl_mouse_down', 'mouse down?', [], 'sensing', 'Boolean'),
    stmt('bl_ask', 'ask %1 and wait', [T('TEXT')], 'sensing'),
    rep('bl_answer', 'answer', [], 'sensing', null),
    rep('bl_timer', 'timer', [], 'sensing'),
    stmt('bl_reset_timer', 'reset timer', [], 'sensing'),
    // operators
    rep('bl_join', 'join %1 %2', [T('A'), T('B')], 'operators', null),
    rep('bl_letter_of', 'letter %1 of %2', [V('N'), T('TEXT')], 'operators', null),
    rep('bl_length_of', 'length of %1', [T('TEXT')], 'operators'),
    // variables
    stmt('bl_increase', 'increase %1 by %2', [{ type: 'field_variable', name: 'VAR', variable: 'score' }, V('DELTA')], 'variables'),
    stmt('bl_decrease', 'decrease %1 by %2', [{ type: 'field_variable', name: 'VAR', variable: 'score' }, V('DELTA')], 'variables'),
    stmt('bl_show_var', 'show variable %1', [{ type: 'field_variable', name: 'VAR', variable: 'my variable' }], 'variables'),
    stmt('bl_hide_var', 'hide variable %1', [{ type: 'field_variable', name: 'VAR', variable: 'my variable' }], 'variables'),
    // pen
    stmt('bl_pen_down', 'pen down', [], 'pen'),
    stmt('bl_pen_up', 'pen up', [], 'pen'),
    stmt('bl_pen_color', 'set pen colour to %1', [{ type: 'field_colour', name: 'COLOR', colour: '#2a6df4' }], 'pen'),
    stmt('bl_pen_size', 'set pen size to %1', [V('SIZE')], 'pen'),
    stmt('bl_pen_clear', 'erase all', [], 'pen'),
    // mythcraft
    stmt('mc_place', '🧱 place block %1 at x %2 y %3 z %4', [{ type: 'field_input', name: 'NAME', text: 'stone' }, V('X'), V('Y'), V('Z')], 'mc'),
    stmt('mc_give', '🎁 give item %1 count %2', [{ type: 'field_input', name: 'NAME', text: 'diamond' }, V('COUNT')], 'mc'),
    stmt('mc_spawn', '🐾 spawn mob %1', [{ type: 'field_input', name: 'NAME', text: 'cow' }], 'mc'),
    stmt('mc_time', '🌗 set time to %1', [dd('TIME', [['☀ day', 'day'], ['🌙 night', 'night']])], 'mc'),
    stmt('mc_chat', '💬 say in chat %1', [T('TEXT')], 'mc'),
    stmt('mc_teleport', '✨ teleport player to x %1 y %2 z %3', [V('X'), V('Y'), V('Z')], 'mc'),
    stmt('mc_world_gravity', '🌍 turn world gravity %1', [dd('ON', ONOFF)], 'mc'),
    stmt('mc_player_jump', '🦘 player jump %1', [V('POWER')], 'mc'),
    stmt('mc_player_move', '🚶 move player %1 %2', [V('STEPS'), dd('DIR', [['forward', 'FORWARD'], ['back', 'BACK'], ['left', 'LEFT'], ['right', 'RIGHT']])], 'mc'),
  ]);

  registerNewBlocks(B);

  B.Blocks.bl_touching_sprite = {
    init() {
      this.appendDummyInput().appendField('touching')
        .appendField(new B.FieldDropdown(() => [...spriteNames().map((x) => [x, x]), ['mouse-pointer', '_mouse_'], ['edge', '_edge_']]), 'NAME').appendField('?');
      this.setOutput(true, 'Boolean');
      this.setColour(COL.sensing);
    },
  };
}

const n = (v) => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
const t = (s) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const blk = (type, inputs, fields, extra) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}), ...(extra || {}) });

const CONTENTS = {
  motion: () => [
    blk('bl_move', { STEPS: n(10) }), blk('bl_turn_right', { DEG: n(15) }), blk('bl_turn_left', { DEG: n(15) }),
    blk('bl_goto_target'), blk('bl_goto', { X: n(0), Y: n(0) }), blk('bl_glide_target', { SECS: n(1) }), blk('bl_glide', { SECS: n(1), X: n(100), Y: n(50) }),
    ...['UP', 'DOWN', 'LEFT', 'RIGHT'].map((d) => blk('bl_glide_dir', { STEPS: n(50), SECS: n(1) }, { DIR: d })),
    blk('bl_point', { DIR: n(90) }), blk('bl_point_towards'),
    blk('bl_change_x', { DX: n(10) }), blk('bl_set_x', { X: n(0) }), blk('bl_change_y', { DY: n(10) }), blk('bl_set_y', { Y: n(0) }),
    blk('bl_bounce'), blk('bl_rotation_style'), blk('bl_xpos'), blk('bl_ypos'), blk('bl_direction'),
    blk('bl_move_dir', { STEPS: n(10) }),
    blk('bl_gravity'), blk('bl_set_gravity', { STR: n(1) }), blk('bl_jump', { POWER: n(10) }), blk('bl_set_solid'), blk('bl_on_ground')],
  looks: () => [
    blk('bl_say', { TEXT: t('Hello!'), SECS: n(2) }), blk('bl_say_now', { TEXT: t('Hello!') }),
    blk('bl_think_for', { TEXT: t('Hmm...'), SECS: n(2) }), blk('bl_think', { TEXT: t('Hmm...') }),
    blk('bl_costume_to'), blk('bl_next_costume'), blk('bl_backdrop'), blk('bl_next_backdrop'),
    blk('bl_size', { CHANGE: n(10) }), blk('bl_set_size', { SIZE: n(100) }),
    blk('bl_fx_change', { VALUE: n(25) }), blk('bl_fx_set', { VALUE: n(0) }), blk('bl_fx_clear'),
    blk('bl_show'), blk('bl_hide'),
    blk('bl_front'), blk('bl_back'), blk('bl_forward_layers', { N: n(1) }), blk('bl_backward_layers', { N: n(1) }),
    blk('bl_costume_num'), blk('bl_costume_name'), blk('bl_backdrop_num'), blk('bl_backdrop_name'), blk('bl_size_val')],
  sound: () => [
    blk('bl_sound_play'), blk('bl_sound_start'), blk('bl_sound_stop_all'),
    blk('bl_pitch_change', { VALUE: n(10) }), blk('bl_pitch_set', { VALUE: n(100) }), blk('bl_sound_fx_clear'),
    blk('bl_volume', { CHANGE: n(-10) }), blk('bl_set_volume', { VOL: n(100) }), blk('bl_volume_val'),
    blk('bl_note', { NOTE: n(60), BEATS: n(0.5) })],
  events: () => [
    blk('bl_when_flag'), blk('bl_when_key'), blk('bl_when_clicked'), blk('bl_when_backdrop'), blk('bl_when_loud', { LOUD: n(10) }), blk('bl_when_timer', { SECS: n(10) }),
    blk('bl_when_receive'), blk('bl_broadcast'), blk('bl_broadcast_wait')],
  control: () => [
    blk('bl_wait', { SECS: n(1) }), blk('controls_repeat_ext', { TIMES: n(10) }), blk('bl_forever'),
    blk('controls_if'), blk('controls_if', null, null, { extraState: { hasElse: true } }),
    blk('bl_wait_until'), blk('bl_repeat_until'), blk('bl_stop'),
    blk('bl_when_clone'), blk('bl_clone_of'), blk('bl_delete_clone')],
  sensing: () => [
    blk('bl_touching_sprite'), blk('bl_touching_color'), blk('bl_distance'),
    blk('bl_ask', { TEXT: t('What is your name?') }), blk('bl_answer'),
    blk('bl_key_pressed'), blk('bl_mouse_down'), blk('bl_mouse_x'), blk('bl_mouse_y'), blk('bl_drag_mode'),
    blk('bl_loudness'), blk('bl_timer'), blk('bl_reset_timer'), blk('bl_of'),
    blk('bl_current'), blk('bl_days2000'), blk('bl_username')],
  operators: () => [
    blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'ADD' }), blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'MINUS' }),
    blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'MULTIPLY' }), blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'DIVIDE' }),
    blk('math_random_int', { FROM: n(1), TO: n(10) }),
    blk('logic_compare', { A: n(1), B: n(50) }, { OP: 'GT' }), blk('logic_compare', { A: n(1), B: n(50) }, { OP: 'LT' }), blk('logic_compare', { A: n(1), B: n(50) }, { OP: 'EQ' }),
    blk('logic_operation', null, { OP: 'AND' }), blk('logic_operation', null, { OP: 'OR' }), blk('logic_negate'),
    blk('bl_join', { A: t('apple '), B: t('banana') }), blk('bl_letter_of', { N: n(1), TEXT: t('apple') }), blk('bl_length_of', { TEXT: t('apple') }),
    blk('bl_contains', { A: t('apple'), B: t('a') }),
    blk('math_modulo', { DIVIDEND: n(10), DIVISOR: n(3) }), blk('math_round', { NUM: n(2.5) }), blk('bl_mathop', { NUM: n(9) }, { OP: 'sqrt' }),
    blk('logic_boolean')],
  pen: () => [blk('bl_pen_clear'), blk('bl_pen_stamp'), blk('bl_pen_down'), blk('bl_pen_up'), blk('bl_pen_color'), blk('bl_pen_size', { SIZE: n(2) })],
  mc: () => [
    blk('mc_place', { X: n(1), Y: n(1), Z: n(1) }), blk('mc_give', { COUNT: n(5) }), blk('mc_spawn'), blk('mc_time'),
    blk('mc_chat', { TEXT: t('Hi from Block Lab!') }), blk('mc_teleport', { X: n(0), Y: n(10), Z: n(0) }),
    blk('mc_world_gravity'), blk('mc_player_jump', { POWER: n(5) }), blk('mc_player_move', { STEPS: n(1) })],
};

// The palette is ONE flyout: every category in a row, each starting with a label. Clicking a category button scrolls to its label.
// (Blockly's continuous toolbox plugin is not used: it is not pinned on a CDN we can rely on, so we drive a single flyout ourselves.)
export function makeToolbox() { return { kind: 'flyoutToolbox', contents: [] }; }

const varBlk = (type, id, inputs) => ({ kind: 'block', type, fields: { VAR: { id } }, ...(inputs ? { inputs } : {}) });
const listBlk = (type, id, inputs) => ({ kind: 'block', type, fields: { LIST: { id } }, ...(inputs ? { inputs } : {}) });
const miniLabel = (text) => ({ kind: 'label', text, 'web-class': 'bl-sublabel' });

function variableItems(ws) {
  const vars = ws.getVariablesOfType('');
  const lists = ws.getVariablesOfType('list');
  const items = [{ kind: 'button', text: 'Make a Variable', callbackkey: 'BL_MAKE_VAR' }];
  // the increase block is always here: with no variables yet it brings its own "score" variable
  for (const type of ['bl_increase', 'bl_decrease']) items.push(vars.length ? blk(type, { DELTA: n(1) }, { VAR: { id: vars[0].getId() } }) : blk(type, { DELTA: n(1) }));
  for (const v of vars) items.push(varBlk('variables_get', v.getId()));
  if (vars.length) {
    const first = vars[0].getId();
    items.push(blk('variables_set', { VALUE: n(0) }, { VAR: { id: first } }), blk('math_change', { DELTA: n(1) }, { VAR: { id: first } }),
      blk('bl_show_var', null, { VAR: { id: first } }), blk('bl_hide_var', null, { VAR: { id: first } }));
  }
  items.push(miniLabel('Lists'), { kind: 'button', text: 'Make a List', callbackkey: 'BL_MAKE_LIST' });
  for (const l of lists) items.push(listBlk('bl_list_get', l.getId()));
  if (lists.length) {
    const id = lists[0].getId();
    items.push(listBlk('bl_list_add', id, { ITEM: t('thing') }), listBlk('bl_list_delete', id, { INDEX: n(1) }), listBlk('bl_list_clear', id),
      listBlk('bl_list_insert', id, { ITEM: t('thing'), INDEX: n(1) }), listBlk('bl_list_replace', id, { INDEX: n(1), ITEM: t('thing') }),
      listBlk('bl_list_item', id, { INDEX: n(1) }), listBlk('bl_list_index', id, { ITEM: t('thing') }), listBlk('bl_list_length', id), listBlk('bl_list_contains', id, { ITEM: t('thing') }),
      listBlk('bl_show_list', id), listBlk('bl_hide_list', id));
  }
  return items;
}

// the define hats in the workspace, as [{ name, params }]
export function definesIn(ws) {
  const out = [];
  for (const b of ws.getTopBlocks(true)) if (b.type === 'bl_define') out.push({ name: b.bl_name, params: b.bl_params || [], warp: !!b.bl_warp });
  return out;
}
function myBlockItems(ws) {
  const items = [{ kind: 'button', text: 'Make a Block', callbackkey: 'BL_MAKE_BLOCK' }];
  for (const d of definesIn(ws)) {
    const inputs = {};
    d.params.forEach((p, i) => { if (p.type !== 'bool') inputs['A' + i] = p.type === 'text' ? t('thing') : n(0); });
    items.push({ kind: 'block', type: 'bl_call', extraState: { name: d.name, params: d.params, ...(d.warp ? { warp: true } : {}) }, ...(Object.keys(inputs).length ? { inputs } : {}) });
    for (const p of d.params) items.push({ kind: 'block', type: p.type === 'bool' ? 'bl_arg_bool' : 'bl_arg', fields: { NAME: p.name } });
  }
  return items;
}

// All palette items for the flyout, and where each category starts. `sig` changes when the dynamic parts change.
export function paletteItems(ws) {
  const items = [];
  for (const c of CATS) {
    items.push({ kind: 'sep', gap: 18 });
    items.push({ kind: 'label', text: c.name, 'web-class': 'bl-label bl-label-' + c.id });
    const body = c.id === 'variables' ? variableItems(ws) : c.id === 'myblocks' ? myBlockItems(ws) : CONTENTS[c.id]();
    for (const it of body) items.push(it);
  }
  return { items, sig: paletteSig(ws) };
}
// changes when the variables, lists or my blocks change (those are the parts of the palette that depend on the project)
export function paletteSig(ws) { return JSON.stringify([ws.getAllVariables().map((v) => [v.getId(), v.name, v.type]), definesIn(ws)]); }

// ---------- line code (Blockly's JavaScript generator) ----------
let gen = null;
const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ') + "'";

export function registerGenerators() {
  const JS = window.Blockly.JavaScript;
  gen = JS.javascriptGenerator || JS;
  const F = gen.forBlock || gen;
  const NONE = 99;
  const val = (b, name, d) => gen.valueToCode(b, name, NONE) || d;
  const call = (fn, ...args) => (b) => `${fn}(${args.map((a) => (typeof a === 'function' ? a(b) : a)).join(', ')});\n`;
  const v = (name, d = '0') => (b) => val(b, name, d);
  const f = (name) => (b) => q(String(b.getFieldValue(name)).toLowerCase());
  const onoff = (b) => (b.getFieldValue('ON') === 'OFF' ? 'false' : 'true');
  const reporter = (code) => () => [code, 0];
  const body = (b) => gen.statementToCode(b, 'DO');
  const cond = (b) => val(b, 'COND', 'false');
  const varName = (b) => q(b.getField('VAR').getText());

  // motion
  F.bl_move = call('sprite.move', v('STEPS'));
  F.bl_move_dir = (b) => `sprite.move(${val(b, 'STEPS', '0')}, ${q(String(b.getFieldValue('DIR')).toLowerCase())});\n`;
  F.bl_turn = (b) => `sprite.${b.getFieldValue('DIR') === 'LEFT' ? 'turnLeft' : 'turnRight'}(${val(b, 'DEG', '0')});\n`;
  F.bl_turn_right = call('sprite.turnRight', v('DEG'));
  F.bl_turn_left = call('sprite.turnLeft', v('DEG'));
  F.bl_goto = call('sprite.goTo', v('X'), v('Y'));
  F.bl_goto_random = call('sprite.goToRandomPosition');
  F.bl_glide = call('sprite.glide', v('SECS'), v('X'), v('Y'));
  F.bl_glide_dir = (b) => `sprite.glideSteps(${q(String(b.getFieldValue('DIR')).toLowerCase())}, ${val(b, 'STEPS', '0')}, ${val(b, 'SECS', '0')});\n`;
  F.bl_point = call('sprite.pointInDirection', v('DIR', '90'));
  F.bl_change_x = call('sprite.changeX', v('DX'));
  F.bl_set_x = call('sprite.setX', v('X'));
  F.bl_change_y = call('sprite.changeY', v('DY'));
  F.bl_set_y = call('sprite.setY', v('Y'));
  F.bl_bounce = call('sprite.ifOnEdgeBounce');
  F.bl_gravity = call('sprite.setGravity', onoff);
  F.bl_set_gravity = call('sprite.setGravityStrength', v('STR', '1'));
  F.bl_jump = call('sprite.jump', v('POWER'));
  F.bl_set_solid = (b) => `sprite.setSolid(${b.getFieldValue('SOLID') === 'NOT' ? 'false' : 'true'});\n`;
  F.bl_on_ground = reporter('sprite.onGround()');
  F.bl_xpos = reporter('sprite.x');
  F.bl_ypos = reporter('sprite.y');
  F.bl_direction = reporter('sprite.direction');
  // looks
  F.bl_say = call('sprite.say', v('TEXT', "''"), v('SECS'));
  F.bl_say_now = call('sprite.say', v('TEXT', "''"));
  F.bl_think_for = call('sprite.think', v('TEXT', "''"), v('SECS'));
  F.bl_think = call('sprite.think', v('TEXT', "''"));
  F.bl_costume = call('sprite.switchCostume', v('NUM', '1'));
  F.bl_next_costume = call('sprite.nextCostume');
  F.bl_size = call('sprite.changeSize', v('CHANGE'));
  F.bl_set_size = call('sprite.setSize', v('SIZE', '100'));
  F.bl_show = call('sprite.show');
  F.bl_hide = call('sprite.hide');
  F.bl_front = call('sprite.goToFront');
  F.bl_costume_num = reporter('sprite.costumeNumber');
  F.bl_size_val = reporter('sprite.size');
  // sound
  F.bl_note = call('sound.playNote', v('NOTE', '60'), v('BEATS', '0.5'));
  F.bl_volume = call('sound.changeVolume', v('CHANGE'));
  // events and control
  F.bl_broadcast = (b) => `broadcast(${q(b.getFieldValue('MSG'))});\n`;
  F.bl_wait = call('wait', v('SECS'));
  F.bl_wait_until = (b) => `waitUntil(() => ${cond(b)});\n`;
  F.bl_forever = (b) => `while (true) {\n${body(b)}  yieldFrame();\n}\n`;
  F.bl_repeat_until = (b) => `while (!(${cond(b)})) {\n${body(b)}  yieldFrame();\n}\n`;
  F.bl_stop_all = call('stopAll');
  F.bl_clone = call('createCloneOfMyself');
  F.bl_delete_clone = call('deleteThisClone');
  // sensing
  F.bl_touching_edge = reporter('sprite.touchingEdge()');
  F.bl_touching_sprite = (b) => [`sprite.touching(${q(b.getFieldValue('NAME'))})`, 0];
  F.bl_key_pressed = (b) => [`keyPressed(${q(b.getFieldValue('KEY'))})`, 0];
  F.bl_mouse_x = reporter('mouse.x');
  F.bl_mouse_y = reporter('mouse.y');
  F.bl_mouse_down = reporter('mouse.down');
  F.bl_ask = call('askAndWait', v('TEXT', "''"));
  F.bl_answer = reporter('answer');
  F.bl_timer = reporter('timer');
  F.bl_reset_timer = call('resetTimer');
  // operators
  F.bl_join = (b) => [`join(${val(b, 'A', "''")}, ${val(b, 'B', "''")})`, 0];
  F.bl_letter_of = (b) => [`letterOf(${val(b, 'N', '1')}, ${val(b, 'TEXT', "''")})`, 0];
  F.bl_length_of = (b) => [`lengthOf(${val(b, 'TEXT', "''")})`, 0];
  // variables
  F.bl_increase = (b, g) => F.math_change(b, g || gen);
  F.bl_decrease = (b) => { const nm = gen.getVariableName(b.getFieldValue('VAR')); return `${nm} = (typeof ${nm} === 'number' ? ${nm} : 0) - (${val(b, 'DELTA', '0')});\n`; };
  F.bl_show_var = (b) => `showVariable(${varName(b)});\n`;
  F.bl_hide_var = (b) => `hideVariable(${varName(b)});\n`;
  // pen
  F.bl_pen_down = call('pen.down');
  F.bl_pen_up = call('pen.up');
  F.bl_pen_color = (b) => `pen.setColor(${q(b.getFieldValue('COLOR'))});\n`;
  F.bl_pen_size = call('pen.setSize', v('SIZE', '1'));
  F.bl_pen_clear = call('pen.eraseAll');
  // mythcraft
  F.mc_place = (b) => `game.placeBlock(${q(b.getFieldValue('NAME'))}, ${val(b, 'X', '0')}, ${val(b, 'Y', '0')}, ${val(b, 'Z', '0')});\n`;
  F.mc_give = (b) => `game.giveItem(${q(b.getFieldValue('NAME'))}, ${val(b, 'COUNT', '1')});\n`;
  F.mc_spawn = (b) => `game.spawnMob(${q(b.getFieldValue('NAME'))});\n`;
  F.mc_time = (b) => `game.setTime(${q(b.getFieldValue('TIME'))});\n`;
  F.mc_chat = (b) => `game.chat(${val(b, 'TEXT', "''")});\n`;
  F.mc_teleport = (b) => `game.teleportPlayer(${val(b, 'X', '0')}, ${val(b, 'Y', '0')}, ${val(b, 'Z', '0')});\n`;
  F.mc_world_gravity = call('world.setGravity', onoff);
  F.mc_player_jump = call('world.playerJump', v('POWER'));
  F.mc_player_move = (b) => `world.movePlayer(${val(b, 'STEPS', '0')}, ${f('DIR')(b)});\n`;

  // stage, effects, layers
  const idn = (name) => { const x = String(name).replace(/[^A-Za-z0-9_$]/g, '_'); return /^[A-Za-z_$]/.test(x) ? x : '_' + x; };
  const fxName = (b) => q(String(b.getFieldValue('FX')).toLowerCase());
  F.bl_backdrop = (b) => `stage.switchBackdrop(${q(b.getFieldValue('BACKDROP'))});\n`;
  F.bl_next_backdrop = call('stage.nextBackdrop');
  F.bl_backdrop_num = reporter('stage.backdropNumber');
  F.bl_fx_change = (b) => `sprite.changeEffect(${fxName(b)}, ${val(b, 'VALUE', '0')});\n`;
  F.bl_fx_set = (b) => `sprite.setEffect(${fxName(b)}, ${val(b, 'VALUE', '0')});\n`;
  F.bl_fx_clear = call('sprite.clearEffects');
  F.bl_forward_layers = call('sprite.goForwardLayers', v('N', '1'));
  F.bl_backward_layers = call('sprite.goBackwardLayers', v('N', '1'));
  // sound
  F.bl_sound_play = (b) => `sound.playUntilDone(${q(b.getFieldValue('SOUND'))});\n`;
  F.bl_sound_start = (b) => `sound.start(${q(b.getFieldValue('SOUND'))});\n`;
  F.bl_sound_stop_all = call('sound.stopAll');
  F.bl_set_volume = call('sound.setVolume', v('VOL', '100'));
  F.bl_pitch_change = call('sound.changePitchEffect', v('VALUE'));
  F.bl_pitch_set = call('sound.setPitchEffect', v('VALUE'));
  F.bl_volume_val = reporter('sound.volume');
  // sensing
  F.bl_touching_color = (b) => [`sprite.touchingColor(${q(b.getFieldValue('COLOR'))})`, 0];
  F.bl_distance = (b) => [`sprite.distanceTo(${q(b.getFieldValue('NAME') === '_mouse_' ? 'mouse-pointer' : b.getFieldValue('NAME'))})`, 0];
  F.bl_of = (b) => [`sensing.of(${q(b.getField('PROP').getText())}, ${q(b.getFieldValue('OBJ'))})`, 0];
  const listName = (b) => q(b.getField('LIST').getText());
  // newer blocks
  const target = (b) => { const x = b.getFieldValue('NAME'); return q(x === '_mouse_' ? 'mouse-pointer' : x === '_random_' ? 'random position' : x === '_myself_' ? 'myself' : x === '_edge_' ? 'edge' : x); };
  F.bl_point_towards = (b) => `sprite.pointTowards(${target(b)});\n`;
  F.bl_goto_target = (b) => `sprite.goTo(${target(b)});\n`;
  F.bl_glide_target = (b) => `sprite.glide(${val(b, 'SECS', '1')}, ${target(b)});\n`;
  F.bl_rotation_style = (b) => `sprite.setRotationStyle(${q({ ALL: 'all around', LR: 'left-right', NONE: "don't rotate" }[b.getFieldValue('STYLE')] || 'all around')});\n`;
  F.bl_costume_to = (b) => `sprite.switchCostume(${q(b.getFieldValue('COSTUME'))});\n`;
  F.bl_back = call('sprite.goToBack');
  F.bl_costume_name = reporter('sprite.costumeName');
  F.bl_backdrop_name = reporter('stage.backdropName');
  F.bl_sound_fx_clear = call('sound.clearEffects');
  F.bl_stop = (b) => `stop(${q({ ALL: 'all', THIS: 'this script', OTHERS: 'other scripts in sprite' }[b.getFieldValue('STOP')] || 'all')});\n`;
  F.bl_clone_of = (b) => `createCloneOf(${target(b)});\n`;
  F.bl_broadcast_wait = (b) => `broadcastAndWait(${q(b.getFieldValue('MSG'))});\n`;
  F.bl_drag_mode = (b) => `sprite.setDragMode(${b.getFieldValue('DRAG') === 'NO' ? 'false' : 'true'});\n`;
  F.bl_loudness = reporter('sensing.loudness');
  F.bl_days2000 = reporter('sensing.daysSince2000()');
  F.bl_username = reporter('sensing.username');
  F.bl_current = (b) => [`sensing.current(${q(String(b.getFieldValue('UNIT')).toLowerCase())})`, 0];
  F.bl_mathop = (b) => [`mathOp(${q(b.getFieldValue('OP'))}, ${val(b, 'NUM', '0')})`, 0];
  F.bl_contains = (b) => [`textContains(${val(b, 'A', "''")}, ${val(b, 'B', "''")})`, 0];
  F.bl_pen_stamp = call('pen.stamp');
  F.bl_list_index = (b) => [`itemNumberOfList(${val(b, 'ITEM', "''")}, ${listName(b)})`, 0];
  // lists
  F.bl_list_add = (b) => `addToList(${val(b, 'ITEM', "''")}, ${listName(b)});\n`;
  F.bl_list_delete = (b) => `deleteFromList(${val(b, 'INDEX', '1')}, ${listName(b)});\n`;
  F.bl_list_clear = (b) => `deleteAllOfList(${listName(b)});\n`;
  F.bl_list_insert = (b) => `insertInList(${val(b, 'ITEM', "''")}, ${val(b, 'INDEX', '1')}, ${listName(b)});\n`;
  F.bl_list_replace = (b) => `replaceInList(${val(b, 'INDEX', '1')}, ${listName(b)}, ${val(b, 'ITEM', "''")});\n`;
  F.bl_list_item = (b) => [`itemOfList(${val(b, 'INDEX', '1')}, ${listName(b)})`, 0];
  F.bl_list_length = (b) => [`lengthOfList(${listName(b)})`, 0];
  F.bl_list_contains = (b) => [`listContains(${listName(b)}, ${val(b, 'ITEM', "''")})`, 0];
  F.bl_list_get = (b) => [`listContents(${listName(b)})`, 0];
  F.bl_show_list = (b) => `showList(${listName(b)});\n`;
  F.bl_hide_list = (b) => `hideList(${listName(b)});\n`;
  // my blocks
  const pnames = (b) => (b.bl_params || []).map((p) => idn(p.name));
  F.bl_call = (b) => `callBlock(${[q(b.bl_name), ...(b.bl_params || []).map((p, i) => val(b, 'A' + i, p.type === 'text' ? "''" : p.type === 'bool' ? 'false' : '0'))].join(', ')});\n`;
  F.bl_arg = (b) => [idn(b.getFieldValue('NAME')), 0];
  F.bl_arg_bool = F.bl_arg;

  // hat blocks wrap the blocks stacked under them
  F.bl_when_flag = (b) => hatCode(b, 'whenFlagClicked(() => {');
  F.bl_when_key = (b) => hatCode(b, `whenKeyPressed(${q(b.getFieldValue('KEY'))}, () => {`);
  F.bl_when_clicked = (b) => hatCode(b, 'whenSpriteClicked(() => {');
  F.bl_when_receive = (b) => hatCode(b, `whenIReceive(${q(b.getFieldValue('MSG'))}, () => {`);
  F.bl_when_clone = (b) => hatCode(b, 'whenIStartAsAClone(() => {');
  F.bl_when_backdrop = (b) => hatCode(b, `whenBackdropSwitchesTo(${q(b.getFieldValue('BACKDROP'))}, () => {`);
  F.bl_when_timer = (b) => hatCode(b, `whenTimerGreaterThan(${val(b, 'SECS', '10')}, () => {`);
  F.bl_when_loud = (b) => hatCode(b, `whenLoudnessGreaterThan(${val(b, 'LOUD', '10')}, () => {`);
  F.bl_define = (b) => hatCode(b, `defineBlock(${q(b.bl_name)}, [${pnames(b).map(q).join(', ')}], (${pnames(b).join(', ')}) => {${b.bl_warp ? ' // run without screen refresh' : ''}`);
  function hatCode(b, open) {
    let text = '';
    for (let nb = b.getNextBlock(); nb; nb = nb.getNextBlock()) text += gen.blockToCode(nb, true) || '';
    return `${open}\n${gen.prefixLines(text, gen.INDENT)}});\n\n`;
  }
  const origScrub = gen.scrub_;
  gen.scrub_ = function scrub(block, code, thisOnly) {
    if (HAT_TYPES.includes(block.type)) return code; // children already included above
    return origScrub.call(this, block, code, thisOnly);
  };
}

function clean(code) {
  return String(code || '').replace(/\n{3,}/g, '\n\n').replace(/^\s+|\s+$/g, '');
}

export function lineCodeFromWorkspace(ws) {
  try { return clean(gen.workspaceToCode(ws)); } catch (e) { return '// (line code is not available)'; }
}

// For sprites that are not open in the editor: load into a throw-away headless workspace.
export function lineCodeFromJson(codeJson) {
  if (!codeJson) return '';
  const B = window.Blockly;
  let ws = null;
  try {
    ws = new B.Workspace();
    B.serialization.workspaces.load(codeJson, ws);
    return lineCodeFromWorkspace(ws);
  } catch (e) { return '// (line code is not available)'; } finally { try { if (ws) ws.dispose(); } catch (e) { /* ignore */ } }
}

// ---------- the newer blocks (stage, effects, sounds, lists, my blocks, sensing) ----------
// parts: strings are labels; { drop } a menu; { val } a value input; { col } a colour; { list } a list picker
function defineCustom(B, type, cat, parts, shape, opts = {}) {
  const ND = makeNameDropdown(B);
  B.Blocks[type] = {
    init() {
      let pending = [];
      const addTo = (inp) => { for (const f of pending) inp.appendField(f.field || f, f.name); pending = []; };
      for (const p of parts) {
        if (typeof p === 'string') pending.push(p);
        else if (p.drop) pending.push({ name: p.drop, field: p.options ? new B.FieldDropdown(p.options) : new ND(p.provider, p.extra) });
        else if (p.col) pending.push({ name: p.col, field: new B.FieldColour(p.def || '#ff0000') });
        else if (p.text) pending.push({ name: p.text, field: new B.FieldTextInput(p.def || '') });
        else if (p.list) pending.push({ name: p.list, field: new B.FieldVariable('list', null, ['list'], 'list') });
        else if (p.val) { const inp = this.appendValueInput(p.val); if (p.check !== undefined) inp.setCheck(p.check); else inp.setCheck('Number'); addTo(inp); }
      }
      if (pending.length || !this.inputList.length) addTo(this.appendDummyInput());
      this.setInputsInline(true);
      this.setColour(COL[cat]);
      this.setTooltip('');
      if (shape === 'stmt') { this.setPreviousStatement(true); this.setNextStatement(true); }
      else if (shape === 'cap') this.setPreviousStatement(true);
      else if (shape === 'hat') { this.setNextStatement(true); this.hat = 'cap'; }
      else if (shape === 'bool') this.setOutput(true, 'Boolean');
      else if (shape === 'any') this.setOutput(true);
      else this.setOutput(true, 'Number');
      if (opts.onInit) opts.onInit.call(this);
    },
  };
}
const FXMENU = [['colour', 'COLOR'], ['fisheye', 'FISHEYE'], ['whirl', 'WHIRL'], ['pixelate', 'PIXELATE'], ['mosaic', 'MOSAIC'], ['brightness', 'BRIGHTNESS'], ['ghost', 'GHOST']];
const PROPS = [['x position', 'X'], ['y position', 'Y'], ['direction', 'DIR'], ['costume number', 'COSTUME'], ['size', 'SIZE'], ['backdrop number', 'BACKDROP']];
const sounds = () => soundNames();

function registerNewBlocks(B) {
  const D = defineCustom.bind(null, B);
  const bd = (name) => ({ drop: name, provider: () => backdropNames() });
  // stage and looks
  D('bl_backdrop', 'looks', ['switch backdrop to', bd('BACKDROP')], 'stmt');
  D('bl_next_backdrop', 'looks', ['next backdrop'], 'stmt');
  D('bl_backdrop_num', 'looks', ['backdrop number'], 'num');
  D('bl_when_backdrop', 'events', ['when backdrop switches to', bd('BACKDROP')], 'hat');
  D('bl_fx_change', 'looks', ['change', { drop: 'FX', options: FXMENU }, 'effect by', { val: 'VALUE' }], 'stmt');
  D('bl_fx_set', 'looks', ['set', { drop: 'FX', options: FXMENU }, 'effect to', { val: 'VALUE' }], 'stmt');
  D('bl_fx_clear', 'looks', ['clear graphic effects'], 'stmt');
  D('bl_forward_layers', 'looks', ['go forward', { val: 'N' }, 'layers'], 'stmt');
  D('bl_backward_layers', 'looks', ['go backward', { val: 'N' }, 'layers'], 'stmt');
  // sound
  D('bl_sound_play', 'sound', ['play sound', { drop: 'SOUND', provider: sounds }, 'until done'], 'stmt');
  D('bl_sound_start', 'sound', ['start sound', { drop: 'SOUND', provider: sounds }], 'stmt');
  D('bl_sound_stop_all', 'sound', ['stop all sounds'], 'stmt');
  D('bl_set_volume', 'sound', ['set volume to', { val: 'VOL' }, '%'], 'stmt');
  D('bl_pitch_change', 'sound', ['change pitch effect by', { val: 'VALUE' }], 'stmt');
  D('bl_pitch_set', 'sound', ['set pitch effect to', { val: 'VALUE' }], 'stmt');
  D('bl_volume_val', 'sound', ['volume'], 'num');
  // events and sensing
  D('bl_when_timer', 'events', ['when timer >', { val: 'SECS' }], 'hat');
  D('bl_when_loud', 'events', ['when loudness >', { val: 'LOUD' }], 'hat');
  D('bl_broadcast_wait', 'events', ['broadcast', { text: 'MSG', def: 'go' }, 'and wait'], 'stmt');
  // motion
  const TARGETS = (random) => ({ provider: spriteNames, extra: [...(random ? [['random position', '_random_']] : []), ['mouse-pointer', '_mouse_']] });
  D('bl_point_towards', 'motion', ['point towards', { drop: 'NAME', ...TARGETS(false) }], 'stmt');
  D('bl_goto_target', 'motion', ['go to', { drop: 'NAME', ...TARGETS(true) }], 'stmt');
  D('bl_glide_target', 'motion', ['glide', { val: 'SECS' }, 'secs to', { drop: 'NAME', ...TARGETS(true) }], 'stmt');
  D('bl_rotation_style', 'motion', ['set rotation style', { drop: 'STYLE', options: [['all around', 'ALL'], ['left-right', 'LR'], ["don't rotate", 'NONE']] }], 'stmt');
  // looks
  D('bl_costume_to', 'looks', ['switch costume to', { drop: 'COSTUME', provider: () => costumeNames() }], 'stmt');
  D('bl_back', 'looks', ['go to back layer'], 'stmt');
  D('bl_costume_name', 'looks', ['costume name'], 'any');
  D('bl_backdrop_name', 'looks', ['backdrop name'], 'any');
  D('bl_sound_fx_clear', 'sound', ['clear sound effects'], 'stmt');
  // control
  D('bl_stop', 'control', ['stop', { drop: 'STOP', options: [['all', 'ALL'], ['this script', 'THIS'], ['other scripts in sprite', 'OTHERS']] }], 'cap', {
    onInit() { this.getField('STOP').setValidator((v) => { this.setNextStatement(v === 'OTHERS'); return v; }); },
  });
  D('bl_clone_of', 'control', ['create clone of', { drop: 'NAME', provider: spriteNames, extra: [['myself', '_myself_']] }], 'stmt');
  // sensing
  D('bl_drag_mode', 'sensing', ['set drag mode', { drop: 'DRAG', options: [['draggable', 'YES'], ['not draggable', 'NO']] }], 'stmt');
  D('bl_loudness', 'sensing', ['loudness'], 'num');
  D('bl_days2000', 'sensing', ['days since 2000'], 'num');
  D('bl_username', 'sensing', ['username'], 'any');
  D('bl_current', 'sensing', ['current', { drop: 'UNIT', options: [['year', 'YEAR'], ['month', 'MONTH'], ['date', 'DATE'], ['day of week', 'DAYOFWEEK'], ['hour', 'HOUR'], ['minute', 'MINUTE'], ['second', 'SECOND']] }], 'num');
  // operators
  D('bl_mathop', 'operators', [{ drop: 'OP', options: [['abs', 'abs'], ['floor', 'floor'], ['ceiling', 'ceiling'], ['sqrt', 'sqrt'], ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['asin', 'asin'], ['acos', 'acos'], ['atan', 'atan'], ['ln', 'ln'], ['log', 'log'], ['e ^', 'exp'], ['10 ^', 'pow10']] }, 'of', { val: 'NUM' }], 'num');
  D('bl_contains', 'operators', [{ val: 'A', check: null }, 'contains', { val: 'B', check: null }, '?'], 'bool');
  // pen
  D('bl_pen_stamp', 'pen', ['stamp'], 'stmt');
  D('bl_list_index', 'variables', ['item # of', { val: 'ITEM', check: null }, 'in', { list: 'LIST' }], 'num');
  D('bl_touching_color', 'sensing', ['touching colour', { col: 'COLOR', def: '#e5736a' }, '?'], 'bool');
  D('bl_distance', 'sensing', ['distance to', { drop: 'NAME', provider: spriteNames, extra: [['mouse-pointer', '_mouse_']] }], 'num');
  D('bl_of', 'sensing', [{ drop: 'PROP', options: PROPS }, 'of', { drop: 'OBJ', provider: spriteNames, extra: [['Stage', 'Stage']] }], 'any');
  // lists
  D('bl_list_add', 'variables', ['add', { val: 'ITEM', check: null }, 'to', { list: 'LIST' }], 'stmt');
  D('bl_list_delete', 'variables', ['delete', { val: 'INDEX' }, 'of', { list: 'LIST' }], 'stmt');
  D('bl_list_clear', 'variables', ['delete all of', { list: 'LIST' }], 'stmt');
  D('bl_list_insert', 'variables', ['insert', { val: 'ITEM', check: null }, 'at', { val: 'INDEX' }, 'of', { list: 'LIST' }], 'stmt');
  D('bl_list_replace', 'variables', ['replace item', { val: 'INDEX' }, 'of', { list: 'LIST' }, 'with', { val: 'ITEM', check: null }], 'stmt');
  D('bl_list_item', 'variables', ['item', { val: 'INDEX' }, 'of', { list: 'LIST' }], 'any');
  D('bl_list_length', 'variables', ['length of', { list: 'LIST' }], 'num');
  D('bl_list_contains', 'variables', [{ list: 'LIST' }, 'contains', { val: 'ITEM', check: null }, '?'], 'bool');
  D('bl_list_get', 'variables', [{ list: 'LIST' }], 'any', { onInit() { addMonitorBox(B, this, 'list', 'LIST'); } });
  D('bl_show_list', 'variables', ['show list', { list: 'LIST' }], 'stmt');
  D('bl_hide_list', 'variables', ['hide list', { list: 'LIST' }], 'stmt');

  // variable reporters get a monitor checkbox, but only inside the palette
  const vg = B.Blocks.variables_get;
  if (vg && !vg.__blMon) {
    const orig = vg.init;
    vg.init = function init() { orig.call(this); addMonitorBox(B, this, 'var', 'VAR'); };
    vg.__blMon = true;
  }

  // my blocks: define hat, call block and argument reporter. Each remembers its name and inputs in extraState.
  const mine = COL.myblocks;
  const specOf = (blk) => ({ name: blk.bl_name || 'my block', params: blk.bl_params || [], ...(blk.bl_warp ? { warp: true } : {}) });
  B.Blocks.bl_define = {
    init() { this.bl_name = 'my block'; this.bl_params = []; this.rebuild(); this.setColour(mine); this.setNextStatement(true); this.hat = 'cap'; this.setTooltip(''); },
    rebuild() {
      for (const i of this.inputList.slice()) this.removeInput(i.name);
      const inp = this.appendDummyInput('HEAD').appendField('define').appendField(new B.FieldLabelSerializable(this.bl_name), 'TITLE');
      for (const p of this.bl_params) inp.appendField(new B.FieldLabelSerializable('(' + p.name + (p.type === 'text' ? ': text' : p.type === 'bool' ? ': yes/no' : ': number') + ')'), 'P_' + p.name);
      if (this.bl_warp) inp.appendField(new B.FieldLabelSerializable('⚡ no refresh'), 'WARP');
    },
    saveExtraState() { return specOf(this); },
    loadExtraState(st) { this.bl_name = String((st && st.name) || 'my block'); this.bl_params = Array.isArray(st && st.params) ? st.params : []; this.bl_warp = !!(st && st.warp); this.rebuild(); },
  };
  B.Blocks.bl_call = {
    init() { this.bl_name = 'my block'; this.bl_params = []; this.rebuild(); this.setColour(mine); this.setPreviousStatement(true); this.setNextStatement(true); this.setInputsInline(true); this.setTooltip(''); },
    rebuild() {
      for (const i of this.inputList.slice()) this.removeInput(i.name);
      this.appendDummyInput('HEAD').appendField(this.bl_name, 'TITLE');
      this.bl_params.forEach((p, i) => { const inp = this.appendValueInput('A' + i); if (p.type === 'bool') inp.setCheck('Boolean'); else if (p.type !== 'text') inp.setCheck('Number'); inp.appendField(p.name); });
    },
    saveExtraState() { return specOf(this); },
    loadExtraState(st) { this.bl_name = String((st && st.name) || 'my block'); this.bl_params = Array.isArray(st && st.params) ? st.params : []; this.bl_warp = !!(st && st.warp); this.rebuild(); },
  };
  B.Blocks.bl_arg = {
    init() { this.appendDummyInput().appendField(new B.FieldLabelSerializable('input'), 'NAME'); this.setOutput(true); this.setColour(COL.myblocks); this.setTooltip(''); },
  };
  // a yes/no input of a my block: a pointy (hexagon) reporter that fits the pointy holes
  B.Blocks.bl_arg_bool = {
    init() { this.appendDummyInput().appendField(new B.FieldLabelSerializable('input'), 'NAME'); this.setOutput(true, 'Boolean'); this.setColour(COL.myblocks); this.setTooltip(''); },
  };
}

// a checkbox in front of a variable or list reporter; only blocks created in the palette get it
function addMonitorBox(B, block, kind, fieldName) {
  if (!block.isInFlyout) return;
  const box = new B.FieldCheckbox('FALSE');
  box.SERIALIZABLE = false;
  box.setValidator((v) => { const f = block.getField(fieldName); if (f && !block.bl_syncing) monitorApi.set(kind, f.getText(), v === true || v === 'TRUE'); return v; });
  block.inputList[0].insertFieldAt(0, box, 'MON');
  block.bl_syncMon = () => {
    const f = block.getField(fieldName);
    block.bl_syncing = true;
    try { box.setValue(f && monitorApi.get(kind, f.getText()) ? 'TRUE' : 'FALSE'); } finally { block.bl_syncing = false; }
  };
  block.bl_syncMon();
}
