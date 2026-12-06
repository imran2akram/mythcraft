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
  { id: 'pen', name: 'Pen', colour: '#0E9A6B', icon: '✎' },
  { id: 'mc', name: 'Mythcraft', colour: '#8B6B3E', icon: '⛏' },
];
const COL = Object.fromEntries(CATS.map((c) => [c.id, c.colour]));
const KEYS = [['space', 'space'], ['up ↑', 'up'], ['down ↓', 'down'], ['left ←', 'left'], ['right →', 'right'],
  ['w', 'w'], ['a', 'a'], ['s', 's'], ['d', 'd'], ['e', 'e'], ['q', 'q'], ['1', '1'], ['2', '2'], ['3', '3']];
export const HAT_TYPES = ['bl_when_flag', 'bl_when_key', 'bl_when_clicked', 'bl_when_receive', 'bl_when_clone'];

let spriteNames = () => [];
export function setSpriteNamesProvider(fn) { spriteNames = fn; }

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
    stmt('bl_front', 'go to front', [], 'looks'),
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

  B.Blocks.bl_touching_sprite = {
    init() {
      this.appendDummyInput().appendField('touching')
        .appendField(new B.FieldDropdown(() => {
          const n = spriteNames();
          return n.length ? n.map((x) => [x, x]) : [['(none)', '']];
        }), 'NAME').appendField('?');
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
    blk('bl_move', { STEPS: n(10) }), blk('bl_move_dir', { STEPS: n(10) }),
    blk('bl_gravity'), blk('bl_set_gravity', { STR: n(1) }), blk('bl_jump', { POWER: n(10) }), blk('bl_set_solid'), blk('bl_on_ground'),
    blk('bl_turn_right', { DEG: n(15) }), blk('bl_turn_left', { DEG: n(15) }),
    blk('bl_goto', { X: n(0), Y: n(0) }), blk('bl_goto_random'), blk('bl_glide', { SECS: n(1), X: n(100), Y: n(50) }),
    blk('bl_point', { DIR: n(90) }), blk('bl_change_x', { DX: n(10) }), blk('bl_set_x', { X: n(0) }),
    blk('bl_change_y', { DY: n(10) }), blk('bl_set_y', { Y: n(0) }), blk('bl_bounce'),
    blk('bl_xpos'), blk('bl_ypos'), blk('bl_direction')],
  looks: () => [
    blk('bl_say', { TEXT: t('Hello!'), SECS: n(2) }), blk('bl_say_now', { TEXT: t('Hello!') }),
    blk('bl_think_for', { TEXT: t('Hmm...'), SECS: n(2) }), blk('bl_think', { TEXT: t('Hmm...') }),
    blk('bl_costume', { NUM: n(1) }), blk('bl_next_costume'), blk('bl_size', { CHANGE: n(10) }), blk('bl_set_size', { SIZE: n(100) }),
    blk('bl_show'), blk('bl_hide'), blk('bl_front'), blk('bl_costume_num'), blk('bl_size_val')],
  sound: () => [blk('bl_note', { NOTE: n(60), BEATS: n(0.5) }), blk('bl_volume', { CHANGE: n(-10) })],
  events: () => [blk('bl_when_flag'), blk('bl_when_key'), blk('bl_when_clicked'), blk('bl_broadcast'), blk('bl_when_receive')],
  control: () => [
    blk('bl_wait', { SECS: n(1) }), blk('controls_repeat_ext', { TIMES: n(10) }), blk('bl_forever'),
    blk('controls_if'), blk('controls_if', null, null, { extraState: { hasElse: true } }),
    blk('bl_wait_until'), blk('bl_repeat_until'), blk('bl_stop_all'),
    blk('bl_clone'), blk('bl_when_clone'), blk('bl_delete_clone')],
  sensing: () => [
    blk('bl_touching_sprite'), blk('bl_touching_edge'), blk('bl_key_pressed'), blk('bl_mouse_x'), blk('bl_mouse_y'), blk('bl_mouse_down'),
    blk('bl_ask', { TEXT: t('What is your name?') }), blk('bl_answer'), blk('bl_timer'), blk('bl_reset_timer')],
  operators: () => [
    blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'ADD' }), blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'MINUS' }),
    blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'MULTIPLY' }), blk('math_arithmetic', { A: n(1), B: n(1) }, { OP: 'DIVIDE' }),
    blk('math_random_int', { FROM: n(1), TO: n(10) }),
    blk('logic_compare', { A: n(1), B: n(2) }, { OP: 'GT' }), blk('logic_compare', { A: n(1), B: n(2) }, { OP: 'LT' }), blk('logic_compare', { A: n(1), B: n(2) }, { OP: 'EQ' }),
    blk('logic_operation', null, { OP: 'AND' }), blk('logic_operation', null, { OP: 'OR' }), blk('logic_negate'), blk('logic_boolean'),
    blk('bl_join', { A: t('apple '), B: t('banana') }), blk('bl_letter_of', { N: n(1), TEXT: t('apple') }), blk('bl_length_of', { TEXT: t('apple') }),
    blk('math_modulo', { DIVIDEND: n(10), DIVISOR: n(3) }), blk('math_round', { NUM: n(2.5) })],
  pen: () => [blk('bl_pen_down'), blk('bl_pen_up'), blk('bl_pen_color'), blk('bl_pen_size', { SIZE: n(2) }), blk('bl_pen_clear')],
  mc: () => [
    blk('mc_place', { X: n(1), Y: n(1), Z: n(1) }), blk('mc_give', { COUNT: n(5) }), blk('mc_spawn'), blk('mc_time'),
    blk('mc_chat', { TEXT: t('Hi from Block Lab!') }), blk('mc_teleport', { X: n(0), Y: n(10), Z: n(0) }),
    blk('mc_world_gravity'), blk('mc_player_jump', { POWER: n(5) }), blk('mc_player_move', { STEPS: n(1) })],
};

export function makeToolbox() {
  return {
    kind: 'categoryToolbox',
    contents: CATS.map((c) => (c.id === 'variables'
      ? { kind: 'category', name: c.name, colour: c.colour, custom: 'BL_VARIABLES' }
      : { kind: 'category', name: c.name, colour: c.colour, contents: CONTENTS[c.id]() })),
  };
}

// The Variables flyout: Blockly's own (make a variable, set, change, get) plus show/hide monitor blocks.
export function variablesFlyout(ws) {
  const B = window.Blockly;
  const items = B.Variables.flyoutCategory(ws);
  const vars = ws.getAllVariables();
  if (vars.length) {
    for (const type of ['bl_show_var', 'bl_hide_var']) {
      const x = B.utils.xml.createElement('block');
      x.setAttribute('type', type);
      const f = B.utils.xml.createElement('field');
      f.setAttribute('name', 'VAR');
      f.setAttribute('id', vars[0].getId());
      f.textContent = vars[0].name;
      x.appendChild(f);
      items.push(x);
    }
  }
  return items;
}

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

  // hat blocks wrap the blocks stacked under them
  F.bl_when_flag = (b) => hatCode(b, 'whenFlagClicked(() => {');
  F.bl_when_key = (b) => hatCode(b, `whenKeyPressed(${q(b.getFieldValue('KEY'))}, () => {`);
  F.bl_when_clicked = (b) => hatCode(b, 'whenSpriteClicked(() => {');
  F.bl_when_receive = (b) => hatCode(b, `whenIReceive(${q(b.getFieldValue('MSG'))}, () => {`);
  F.bl_when_clone = (b) => hatCode(b, 'whenIStartAsAClone(() => {');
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
