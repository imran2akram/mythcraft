// Block Lab: Blockly block definitions, toolbox and JavaScript line-code generators.
// Needs the global Blockly (loaded from the pinned CDN in index.html).

const HUE = { events: 45, motion: 215, looks: 275, control: 30, sense: 190, mc: 140 };
const KEYS = [['space', 'space'], ['up ↑', 'up'], ['down ↓', 'down'], ['left ←', 'left'], ['right →', 'right'],
  ['w', 'w'], ['a', 'a'], ['s', 's'], ['d', 'd'], ['e', 'e'], ['q', 'q'], ['1', '1'], ['2', '2'], ['3', '3']];
export const HAT_TYPES = ['bl_when_flag', 'bl_when_key', 'bl_when_clicked'];

let spriteNames = () => [];
export function setSpriteNamesProvider(fn) { spriteNames = fn; }

export function registerBlocks() {
  const B = window.Blockly;
  try { B.utils.colour.setHsvSaturation(0.33); B.utils.colour.setHsvValue(0.72); } catch (e) { /* default colours are fine */ }
  const V = (name) => ({ type: 'input_value', name, check: 'Number' });
  const stmt = (type, message0, args0, colour) => ({ type, message0, args0, previousStatement: null, nextStatement: null, colour, tooltip: '' });

  const hats = [
    { type: 'bl_when_flag', message0: 'when ▶ clicked', nextStatement: null, colour: HUE.events },
    { type: 'bl_when_key', message0: 'when %1 key pressed', args0: [{ type: 'field_dropdown', name: 'KEY', options: KEYS }], nextStatement: null, colour: HUE.events },
    { type: 'bl_when_clicked', message0: 'when this sprite clicked', nextStatement: null, colour: HUE.events },
  ];
  for (const def of hats) {
    B.Blocks[def.type] = { init() { this.jsonInit(def); this.hat = 'cap'; } };
  }

  B.defineBlocksWithJsonArray([
    stmt('bl_move', 'move %1 steps', [V('STEPS')], HUE.motion),
    stmt('bl_turn', 'turn %1 %2 degrees', [{ type: 'field_dropdown', name: 'DIR', options: [['↻ right', 'RIGHT'], ['↺ left', 'LEFT']] }, V('DEG')], HUE.motion),
    stmt('bl_goto', 'go to x %1 y %2', [V('X'), V('Y')], HUE.motion),
    stmt('bl_glide', 'glide %1 seconds to x %2 y %3', [V('SECS'), V('X'), V('Y')], HUE.motion),
    { type: 'bl_xpos', message0: 'x position', output: 'Number', colour: HUE.motion },
    { type: 'bl_ypos', message0: 'y position', output: 'Number', colour: HUE.motion },
    stmt('bl_say', 'say %1 for %2 seconds', [{ type: 'input_value', name: 'TEXT' }, V('SECS')], HUE.looks),
    stmt('bl_costume', 'switch costume to number %1', [V('NUM')], HUE.looks),
    stmt('bl_next_costume', 'next costume', [], HUE.looks),
    stmt('bl_size', 'change size by %1', [V('CHANGE')], HUE.looks),
    stmt('bl_show', 'show', [], HUE.looks),
    stmt('bl_hide', 'hide', [], HUE.looks),
    stmt('bl_wait', 'wait %1 seconds', [V('SECS')], HUE.control),
    { type: 'bl_forever', message0: 'forever %1 %2', args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, colour: HUE.control },
    { type: 'bl_touching_edge', message0: 'touching edge?', output: 'Boolean', colour: HUE.sense },
    stmt('mc_place', '🧱 place block %1 at x %2 y %3 z %4', [{ type: 'field_input', name: 'NAME', text: 'stone' }, V('X'), V('Y'), V('Z')], HUE.mc),
    stmt('mc_give', '🎁 give item %1 count %2', [{ type: 'field_input', name: 'NAME', text: 'diamond' }, V('COUNT')], HUE.mc),
    stmt('mc_spawn', '🐾 spawn mob %1', [{ type: 'field_input', name: 'NAME', text: 'cow' }], HUE.mc),
    stmt('mc_time', '🌗 set time to %1', [{ type: 'field_dropdown', name: 'TIME', options: [['☀ day', 'day'], ['🌙 night', 'night']] }], HUE.mc),
    stmt('mc_chat', '💬 say in chat %1', [{ type: 'input_value', name: 'TEXT' }], HUE.mc),
    stmt('mc_teleport', '✨ teleport player to x %1 y %2 z %3', [V('X'), V('Y'), V('Z')], HUE.mc),
  ]);

  B.Blocks.bl_touching_sprite = {
    init() {
      this.appendDummyInput().appendField('touching')
        .appendField(new B.FieldDropdown(() => {
          const n = spriteNames();
          return n.length ? n.map((x) => [x, x]) : [['(none)', '']];
        }), 'NAME').appendField('?');
      this.setOutput(true, 'Boolean');
      this.setColour(HUE.sense);
    },
  };
}

const n = (v) => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
const t = (s) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const blk = (type, inputs, fields, extra) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}), ...(extra || {}) });

export function makeToolbox() {
  return {
    kind: 'categoryToolbox',
    contents: [
      { kind: 'category', name: '🚩 Events', colour: String(HUE.events), contents: [blk('bl_when_flag'), blk('bl_when_key'), blk('bl_when_clicked')] },
      { kind: 'category', name: '🏃 Motion', colour: String(HUE.motion), contents: [
        blk('bl_move', { STEPS: n(10) }), blk('bl_turn', { DEG: n(15) }), blk('bl_goto', { X: n(0), Y: n(0) }),
        blk('bl_glide', { SECS: n(1), X: n(100), Y: n(50) }), blk('bl_xpos'), blk('bl_ypos')] },
      { kind: 'category', name: '🎭 Looks', colour: String(HUE.looks), contents: [
        blk('bl_say', { TEXT: t('Hello!'), SECS: n(2) }), blk('bl_costume', { NUM: n(1) }), blk('bl_next_costume'),
        blk('bl_size', { CHANGE: n(10) }), blk('bl_show'), blk('bl_hide')] },
      { kind: 'category', name: '🔁 Control', colour: String(HUE.control), contents: [
        blk('controls_repeat_ext', { TIMES: n(10) }), blk('bl_forever'), blk('bl_wait', { SECS: n(1) }),
        blk('controls_if'), blk('controls_if', null, null, { extraState: { hasElse: true } })] },
      { kind: 'category', name: '👀 Sensing', colour: String(HUE.sense), contents: [blk('bl_touching_sprite'), blk('bl_touching_edge')] },
      { kind: 'category', name: '🔢 Math', colour: '230', contents: [
        blk('math_number', null, { NUM: 5 }), blk('math_arithmetic', { A: n(1), B: n(1) }),
        blk('math_random_int', { FROM: n(1), TO: n(10) }), blk('math_modulo', { DIVIDEND: n(10), DIVISOR: n(3) })] },
      { kind: 'category', name: '⚖ Logic', colour: '210', contents: [
        blk('logic_compare', { A: n(1), B: n(2) }), blk('logic_operation'), blk('logic_negate'), blk('logic_boolean')] },
      { kind: 'category', name: '📦 Variables', colour: '330', custom: 'VARIABLE' },
      { kind: 'category', name: '⛏ Mythcraft', colour: String(HUE.mc), contents: [
        blk('mc_place', { X: n(1), Y: n(2), Z: n(3) }), blk('mc_give', { COUNT: n(5) }), blk('mc_spawn'), blk('mc_time'),
        blk('mc_chat', { TEXT: t('Hi from Block Lab!') }), blk('mc_teleport', { X: n(0), Y: n(10), Z: n(0) })] },
    ],
  };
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

  F.bl_move = call('sprite.move', v('STEPS'));
  F.bl_turn = (b) => `sprite.${b.getFieldValue('DIR') === 'LEFT' ? 'turnLeft' : 'turnRight'}(${val(b, 'DEG', '0')});\n`;
  F.bl_goto = call('sprite.goTo', v('X'), v('Y'));
  F.bl_glide = call('sprite.glide', v('SECS'), v('X'), v('Y'));
  F.bl_say = call('sprite.say', v('TEXT', "''"), v('SECS'));
  F.bl_costume = call('sprite.switchCostume', v('NUM', '1'));
  F.bl_next_costume = call('sprite.nextCostume');
  F.bl_size = call('sprite.changeSize', v('CHANGE'));
  F.bl_show = call('sprite.show');
  F.bl_hide = call('sprite.hide');
  F.bl_wait = call('wait', v('SECS'));
  F.bl_forever = (b) => `while (true) {\n${gen.statementToCode(b, 'DO')}  yieldFrame();\n}\n`;
  F.bl_xpos = () => ['sprite.x', 0];
  F.bl_ypos = () => ['sprite.y', 0];
  F.bl_touching_edge = () => ['sprite.touchingEdge()', 0];
  F.bl_touching_sprite = (b) => [`sprite.touching(${q(b.getFieldValue('NAME'))})`, 0];
  F.mc_place = (b) => `game.placeBlock(${q(b.getFieldValue('NAME'))}, ${val(b, 'X', '0')}, ${val(b, 'Y', '0')}, ${val(b, 'Z', '0')});\n`;
  F.mc_give = (b) => `game.giveItem(${q(b.getFieldValue('NAME'))}, ${val(b, 'COUNT', '1')});\n`;
  F.mc_spawn = (b) => `game.spawnMob(${q(b.getFieldValue('NAME'))});\n`;
  F.mc_time = (b) => `game.setTime(${q(b.getFieldValue('TIME'))});\n`;
  F.mc_chat = (b) => `game.chat(${val(b, 'TEXT', "''")});\n`;
  F.mc_teleport = (b) => `game.teleportPlayer(${val(b, 'X', '0')}, ${val(b, 'Y', '0')}, ${val(b, 'Z', '0')});\n`;

  // hat blocks wrap the blocks stacked under them
  F.bl_when_flag = (b) => hatCode(b, 'whenFlagClicked(() => {');
  F.bl_when_key = (b) => hatCode(b, `whenKeyPressed(${q(b.getFieldValue('KEY'))}, () => {`);
  F.bl_when_clicked = (b) => hatCode(b, 'whenSpriteClicked(() => {');
  function hatCode(b, open) {
    let body = '';
    for (let nb = b.getNextBlock(); nb; nb = nb.getNextBlock()) body += gen.blockToCode(nb, true) || '';
    return `${open}\n${gen.prefixLines(body, gen.INDENT)}});\n\n`;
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
