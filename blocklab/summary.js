// Block Lab: readable text version of a program, e.g.
//   when ▶ clicked → repeat 10 [place block stone at 1 2 3 → wait 1 seconds]
import { topBlocks } from './interp.js';

const field = (b, n) => (b && b.fields ? b.fields[n] : undefined);
const input = (b, n) => { const i = b && b.inputs && b.inputs[n]; return i ? (i.block || i.shadow || null) : null; };
const nextOf = (b) => (b && b.next && b.next.block) || null;

const tname = (n) => ({ _mouse_: 'mouse-pointer', _random_: 'random position', _edge_: 'edge', _myself_: 'myself' }[n] || n);
const listName = (b, vars) => { const f = field(b, 'LIST'); return (vars && f && vars[f.id]) || 'list'; };

export function exprText(b, vars) {
  if (!b) return '0';
  const e = (n) => exprText(input(b, n), vars);
  switch (b.type) {
    case 'math_number': return String(field(b, 'NUM'));
    case 'text': return '"' + String(field(b, 'TEXT')) + '"';
    case 'logic_boolean': return field(b, 'BOOL') === 'TRUE' ? 'true' : 'false';
    case 'logic_negate': return `not ${e('BOOL')}`;
    case 'logic_operation': return `(${e('A')} ${field(b, 'OP') === 'OR' ? 'or' : 'and'} ${e('B')})`;
    case 'logic_compare': return `(${e('A')} ${{ EQ: '=', NEQ: '≠', LT: '<', LTE: '≤', GT: '>', GTE: '≥' }[field(b, 'OP')] || '='} ${e('B')})`;
    case 'math_arithmetic': return `(${e('A')} ${{ ADD: '+', MINUS: '-', MULTIPLY: '×', DIVIDE: '÷', POWER: '^' }[field(b, 'OP')] || '+'} ${e('B')})`;
    case 'math_modulo': return `(${e('DIVIDEND')} mod ${e('DIVISOR')})`;
    case 'math_random_int': return `random ${e('FROM')} to ${e('TO')}`;
    case 'variables_get': { const f = field(b, 'VAR'); return (vars && f && vars[f.id]) || 'variable'; }
    case 'bl_touching_sprite': return `touching ${tname(field(b, 'NAME'))}`;
    case 'bl_costume_name': return 'costume name';
    case 'bl_backdrop_name': return 'backdrop name';
    case 'bl_loudness': return 'loudness';
    case 'bl_days2000': return 'days since 2000';
    case 'bl_username': return 'username';
    case 'bl_current': return `current ${String(field(b, 'UNIT')).toLowerCase()}`;
    case 'bl_mathop': return `${field(b, 'OP')} of ${e('NUM')}`;
    case 'bl_contains': return `${e('A')} contains ${e('B')}`;
    case 'bl_list_index': return `item # of ${e('ITEM')} in ${listName(b, vars)}`;
    case 'bl_touching_edge': return 'touching edge';
    case 'bl_xpos': return 'x position';
    case 'bl_ypos': return 'y position';
    case 'bl_direction': return 'direction';
    case 'bl_on_ground': return 'on ground?';
    case 'bl_costume_num': return 'costume number';
    case 'bl_size_val': return 'size';
    case 'bl_key_pressed': return `key ${field(b, 'KEY')} pressed?`;
    case 'bl_mouse_x': return 'mouse x';
    case 'bl_mouse_y': return 'mouse y';
    case 'bl_mouse_down': return 'mouse down?';
    case 'bl_answer': return 'answer';
    case 'bl_timer': return 'timer';
    case 'bl_join': return `join ${e('A')} ${e('B')}`;
    case 'bl_letter_of': return `letter ${e('N')} of ${e('TEXT')}`;
    case 'bl_length_of': return `length of ${e('TEXT')}`;
    case 'math_round': return `round ${e('NUM')}`;
    case 'bl_backdrop_num': return 'backdrop number';
    case 'bl_volume_val': return 'volume';
    case 'bl_touching_color': return `touching colour ${field(b, 'COLOR')}`;
    case 'bl_distance': return `distance to ${field(b, 'NAME') === '_mouse_' ? 'mouse-pointer' : field(b, 'NAME')}`;
    case 'bl_of': return `${{ X: 'x position', Y: 'y position', DIR: 'direction', COSTUME: 'costume number', SIZE: 'size', BACKDROP: 'backdrop number' }[field(b, 'PROP')] || 'x position'} of ${field(b, 'OBJ')}`;
    case 'bl_list_item': return `item ${e('INDEX')} of ${listName(b, vars)}`;
    case 'bl_list_length': return `length of ${listName(b, vars)}`;
    case 'bl_list_contains': return `${listName(b, vars)} contains ${e('ITEM')}`;
    case 'bl_list_get': return `list ${listName(b, vars)}`;
    case 'bl_arg_bool':
    case 'bl_arg': return String(field(b, 'NAME'));
    default: return '?';
  }
}

function stmtText(b, vars) {
  const e = (n) => exprText(input(b, n), vars);
  const body = (n) => '[' + seqText(input(b, n), vars) + ']';
  switch (b.type) {
    case 'bl_when_flag': return 'when ▶ clicked';
    case 'bl_when_key': return `when ${field(b, 'KEY')} key pressed`;
    case 'bl_when_clicked': return 'when this sprite clicked';
    case 'bl_when_receive': return `when I receive ${field(b, 'MSG')}`;
    case 'bl_when_clone': return 'when I start as a clone';
    case 'bl_when_backdrop': return `when backdrop switches to ${field(b, 'BACKDROP')}`;
    case 'bl_when_timer': return `when timer > ${e('SECS')}`;
    case 'bl_when_loud': return `when loudness > ${e('LOUD')}`;
    case 'bl_point_towards': return `point towards ${tname(field(b, 'NAME'))}`;
    case 'bl_goto_target': return `go to ${tname(field(b, 'NAME'))}`;
    case 'bl_glide_target': return `glide ${e('SECS')} secs to ${tname(field(b, 'NAME'))}`;
    case 'bl_rotation_style': return `set rotation style ${String(field(b, 'STYLE')).toLowerCase()}`;
    case 'bl_costume_to': return `switch costume to ${field(b, 'COSTUME')}`;
    case 'bl_back': return 'go to back layer';
    case 'bl_sound_fx_clear': return 'clear sound effects';
    case 'bl_stop': return `stop ${String(field(b, 'STOP')).toLowerCase()}`;
    case 'bl_clone_of': return `create clone of ${tname(field(b, 'NAME'))}`;
    case 'bl_broadcast_wait': return `broadcast ${field(b, 'MSG')} and wait`;
    case 'bl_drag_mode': return field(b, 'DRAG') === 'NO' ? 'set not draggable' : 'set draggable';
    case 'bl_pen_stamp': return 'stamp';
    case 'bl_define': return `define ${b.extraState && b.extraState.name}${((b.extraState && b.extraState.params) || []).map((p) => ' (' + p.name + ')').join('')}`;
    case 'bl_call': return `${b.extraState && b.extraState.name}${((b.extraState && b.extraState.params) || []).map((p, i) => ' ' + e('A' + i)).join('')}`;
    case 'bl_backdrop': return `switch backdrop to ${field(b, 'BACKDROP')}`;
    case 'bl_next_backdrop': return 'next backdrop';
    case 'bl_fx_change': return `change ${String(field(b, 'FX')).toLowerCase()} effect by ${e('VALUE')}`;
    case 'bl_fx_set': return `set ${String(field(b, 'FX')).toLowerCase()} effect to ${e('VALUE')}`;
    case 'bl_fx_clear': return 'clear graphic effects';
    case 'bl_forward_layers': return `go forward ${e('N')} layers`;
    case 'bl_backward_layers': return `go backward ${e('N')} layers`;
    case 'bl_sound_play': return `play sound ${field(b, 'SOUND')} until done`;
    case 'bl_sound_start': return `start sound ${field(b, 'SOUND')}`;
    case 'bl_sound_stop_all': return 'stop all sounds';
    case 'bl_set_volume': return `set volume to ${e('VOL')}%`;
    case 'bl_pitch_change': return `change pitch effect by ${e('VALUE')}`;
    case 'bl_pitch_set': return `set pitch effect to ${e('VALUE')}`;
    case 'bl_list_add': return `add ${e('ITEM')} to ${listName(b, vars)}`;
    case 'bl_list_delete': return `delete ${e('INDEX')} of ${listName(b, vars)}`;
    case 'bl_list_clear': return `delete all of ${listName(b, vars)}`;
    case 'bl_list_insert': return `insert ${e('ITEM')} at ${e('INDEX')} of ${listName(b, vars)}`;
    case 'bl_list_replace': return `replace item ${e('INDEX')} of ${listName(b, vars)} with ${e('ITEM')}`;
    case 'bl_show_list': return `show list ${listName(b, vars)}`;
    case 'bl_hide_list': return `hide list ${listName(b, vars)}`;
    case 'bl_move_dir': return `move ${e('STEPS')} steps ${String(field(b, 'DIR')).toLowerCase()}`;
    case 'bl_turn_right': return `turn right ${e('DEG')} degrees`;
    case 'bl_turn_left': return `turn left ${e('DEG')} degrees`;
    case 'bl_goto_random': return 'go to random position';
    case 'bl_point': return `point in direction ${e('DIR')}`;
    case 'bl_change_x': return `change x by ${e('DX')}`;
    case 'bl_set_x': return `set x to ${e('X')}`;
    case 'bl_change_y': return `change y by ${e('DY')}`;
    case 'bl_set_y': return `set y to ${e('Y')}`;
    case 'bl_bounce': return 'if on edge, bounce';
    case 'bl_gravity': return `turn gravity ${String(field(b, 'ON')).toLowerCase()}`;
    case 'bl_set_gravity': return `set gravity to ${e('STR')}`;
    case 'bl_jump': return `jump ${e('POWER')}`;
    case 'bl_set_solid': return field(b, 'SOLID') === 'NOT' ? 'set not solid' : 'set solid';
    case 'bl_say_now': return `say ${e('TEXT')}`;
    case 'bl_think_for': return `think ${e('TEXT')} for ${e('SECS')} seconds`;
    case 'bl_think': return `think ${e('TEXT')}`;
    case 'bl_set_size': return `set size to ${e('SIZE')}%`;
    case 'bl_front': return 'go to front';
    case 'bl_note': return `play note ${e('NOTE')} for ${e('BEATS')} beats`;
    case 'bl_volume': return `change volume by ${e('CHANGE')}`;
    case 'bl_broadcast': return `broadcast ${field(b, 'MSG')}`;
    case 'bl_wait_until': return `wait until ${e('COND')}`;
    case 'bl_repeat_until': return `repeat until ${e('COND')} ${body('DO')}`;
    case 'bl_stop_all': return 'stop all';
    case 'bl_clone': return 'create clone of myself';
    case 'bl_delete_clone': return 'delete this clone';
    case 'bl_ask': return `ask ${e('TEXT')} and wait`;
    case 'bl_reset_timer': return 'reset timer';
    case 'bl_show_var': { const f = field(b, 'VAR'); return `show variable ${(vars && f && vars[f.id]) || 'variable'}`; }
    case 'bl_hide_var': { const f = field(b, 'VAR'); return `hide variable ${(vars && f && vars[f.id]) || 'variable'}`; }
    case 'bl_pen_down': return 'pen down';
    case 'bl_pen_up': return 'pen up';
    case 'bl_pen_color': return `set pen colour to ${field(b, 'COLOR')}`;
    case 'bl_pen_size': return `set pen size to ${e('SIZE')}`;
    case 'bl_pen_clear': return 'erase all';
    case 'mc_world_gravity': return `turn world gravity ${String(field(b, 'ON')).toLowerCase()}`;
    case 'mc_player_jump': return `player jump ${e('POWER')}`;
    case 'mc_player_move': return `move player ${e('STEPS')} ${String(field(b, 'DIR')).toLowerCase()}`;
    case 'bl_move': return `move ${e('STEPS')} steps`;
    case 'bl_turn': return `turn ${String(field(b, 'DIR')).toLowerCase()} ${e('DEG')} degrees`;
    case 'bl_goto': return `go to x ${e('X')} y ${e('Y')}`;
    case 'bl_glide_dir': return `glide ${String(field(b, 'DIR')).toLowerCase()} ${e('STEPS')} steps in ${e('SECS')} seconds`;
    case 'bl_glide': return `glide ${e('SECS')} seconds to x ${e('X')} y ${e('Y')}`;
    case 'bl_say': return `say ${e('TEXT')} for ${e('SECS')} seconds`;
    case 'bl_costume': return `switch costume to ${e('NUM')}`;
    case 'bl_next_costume': return 'next costume';
    case 'bl_size': return `change size by ${e('CHANGE')}`;
    case 'bl_show': return 'show';
    case 'bl_hide': return 'hide';
    case 'bl_wait': return `wait ${e('SECS')} seconds`;
    case 'bl_forever': return `forever ${body('DO')}`;
    case 'controls_repeat_ext': return `repeat ${e('TIMES')} ${body('DO')}`;
    case 'controls_if': {
      const inputs = b.inputs || {};
      let s = '';
      for (let i = 0; i < 50 && (('IF' + i) in inputs || ('DO' + i) in inputs); i++) {
        s += `${i ? ' else if' : 'if'} ${e('IF' + i)} ${body('DO' + i)}`;
      }
      if ('ELSE' in inputs) s += ` else ${body('ELSE')}`;
      return s;
    }
    case 'variables_set': { const f = field(b, 'VAR'); return `set ${(vars && f && vars[f.id]) || 'variable'} to ${e('VALUE')}`; }
    case 'bl_increase': { const f = field(b, 'VAR'); return `increase ${(vars && f && vars[f.id]) || 'score'} by ${e('DELTA')}`; }
    case 'bl_decrease': { const f = field(b, 'VAR'); return `decrease ${(vars && f && vars[f.id]) || 'score'} by ${e('DELTA')}`; }
    case 'math_change': { const f = field(b, 'VAR'); return `change ${(vars && f && vars[f.id]) || 'variable'} by ${e('DELTA')}`; }
    case 'mc_place': return `place block ${field(b, 'NAME')} at ${e('X')} ${e('Y')} ${e('Z')}`;
    case 'mc_give': return `give item ${field(b, 'NAME')} x${e('COUNT')}`;
    case 'mc_spawn': return `spawn mob ${field(b, 'NAME')}`;
    case 'mc_time': return `set time to ${field(b, 'TIME')}`;
    case 'mc_chat': return `say in chat ${e('TEXT')}`;
    case 'mc_teleport': return `teleport player to ${e('X')} ${e('Y')} ${e('Z')}`;
    default: return b.type;
  }
}

function seqText(b, vars) {
  const parts = [];
  for (; b; b = nextOf(b)) parts.push(stmtText(b, vars));
  return parts.join(' → ');
}

export function describeSprite(sprite) {
  const vars = {};
  for (const v of (sprite.code && sprite.code.variables) || []) vars[v.id] = v.name;
  const lines = [];
  for (const top of topBlocks(sprite.code)) {
    if (top.type.startsWith('bl_when_') || top.type === 'bl_define') lines.push(seqText(top, vars));
  }
  return lines;
}

export function describeProject(project) {
  const out = [];
  for (const s of [...project.sprites, ...(project.stage ? [{ ...project.stage, name: 'Stage' }] : [])]) {
    const lines = describeSprite(s);
    if (s.id === 'stage' && !lines.length) continue;
    out.push(`${s.name}:`);
    out.push(...(lines.length ? lines.map((l) => '  ' + l) : ['  (no blocks yet)']));
  }
  return out.join('\n');
}
