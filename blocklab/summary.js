// Block Lab: readable text version of a program, e.g.
//   when ▶ clicked → repeat 10 [place block stone at 1 2 3 → wait 1 seconds]
import { topBlocks } from './interp.js';

const field = (b, n) => (b && b.fields ? b.fields[n] : undefined);
const input = (b, n) => { const i = b && b.inputs && b.inputs[n]; return i ? (i.block || i.shadow || null) : null; };
const nextOf = (b) => (b && b.next && b.next.block) || null;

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
    case 'bl_touching_sprite': return `touching ${field(b, 'NAME')}`;
    case 'bl_touching_edge': return 'touching edge';
    case 'bl_xpos': return 'x position';
    case 'bl_ypos': return 'y position';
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
    case 'bl_move': return `move ${e('STEPS')} steps`;
    case 'bl_turn': return `turn ${String(field(b, 'DIR')).toLowerCase()} ${e('DEG')} degrees`;
    case 'bl_goto': return `go to x ${e('X')} y ${e('Y')}`;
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
    if (top.type.startsWith('bl_when_')) lines.push(seqText(top, vars));
  }
  return lines;
}

export function describeProject(project) {
  const out = [];
  for (const s of project.sprites) {
    const lines = describeSprite(s);
    out.push(`${s.name}:`);
    out.push(...(lines.length ? lines.map((l) => '  ' + l) : ['  (no blocks yet)']));
  }
  return out.join('\n');
}
