// Who Can You Trust?: the role card text (pure, no DOM). It lists your role, your goal and every power with what
// it does and exactly how to use it: the keyboard key (asked from `keyOf`, so it matches the controls in use) and
// the name of the touch button. Tested by test/trust.test.mjs.

// Touch buttons for the mode (trustui.js draws them): the key each one presses and its label.
export const TOUCH = {
  kill: { code: 'KeyQ', label: '🔪 Kill' }, recruit: { code: 'KeyQ', label: '🦻 Recruit' }, report: { code: 'KeyR', label: '📣 Report' },
  use: { code: 'KeyE', label: '✋ Use' }, transform: { code: 'KeyT', label: '🔄 Switch' }, typeKill: { code: 'KeyZ', label: '⚡ Type-kill' },
  revive: { code: 'KeyV', label: '💖 Save' }, half: { code: 'KeyH', label: '👻 Half-dead' }, role: { code: 'WTRole', label: '🪪 Role' },
  start: { code: 'KeyR', label: '▶ Start round' },
};

const GOALS = {
  ally: 'Do all your jobs and find out who the Foes are. Vote the Foes out at meetings!',
  foe: 'Secretly take robots out before anyone sees you. Do not get caught, and if you are accused, blame somebody else!',
  deathstalker: 'You are a sneaky shape-shifter. As an Ally, do jobs and help find the Foes. As a Foe, take robots out. You win with whichever team you were on for longest.',
  deafling: 'You are on the Foe team. Turn robots into Foes (they do not go out, they join you!) until the Foes take over the ship.',
};

// The powers for a role: [{ id, name, what, how, code, touch }]. `keyOf(code)` gives the key's name (like "Q").
export function powersFor(role, keyOf = c => c.replace(/^Key/, '')) {
  const out = [];
  const add = (id, name, what, how) => out.push({ id, name, what, how, code: TOUCH[id].code, key: keyOf(TOUCH[id].code), touch: TOUCH[id].label });
  if (role === 'foe') add('kill', 'Kill', 'Walk right up to a robot (not on your team!) and take its lightbulb out. It has a cool-down.', 'Stand close to a robot, then press it.');
  if (role === 'deafling') add('recruit', 'Recruit', 'Turns the nearest robot into a Foe, on your team! It has a cool-down.', 'Stand close to a robot, then press it.');
  if (role === 'deathstalker') {
    add('transform', 'Switch side', 'Turn from an Ally into a Foe, and back again.', 'Press it any time (once a second).');
    add('kill', 'Kill (as a Foe)', 'Only works while you are a Foe: take out a robot next to you.', 'First switch to Foe. Stand close to a robot, then press it.');
    add('typeKill', 'Type-kill (2 times)', 'As a Foe, pick any robot by name and take it out from far away!', 'First switch to Foe. Press it, then tap the robot\'s name (or type it).');
    add('revive', 'Save a life (1 time)', 'Bring a ghost back to life. Also, if a Foe tries to get you, you survive once!', 'Press it, then tap the ghost\'s name.');
    add('half', 'Half-dead', 'Nobody can see you and you float through walls for up to 20 seconds!', 'Press it to start, press it again to stop.');
  }
  add('report', 'Report a body', 'Found a robot with its bulb out? Call a meeting!', 'Stand near the body, then press it.');
  add('use', 'Use / do a job', 'Do a job at a coloured pillar, or press the big table in the middle to call a meeting.', 'Stand at a pillar. Hold it for the "hold" jobs.');
  return out;
}

export function roleCard(role, roleInfo, keyOf, roleKeyOf) {
  const info = roleInfo || { name: 'Ally', emoji: '😇' };
  const teamFoe = role === 'foe' || role === 'deafling';
  return {
    role, emoji: info.emoji, name: info.name, article: /^[AEIOU]/i.test(info.name) ? 'an' : 'a', team: teamFoe ? 'Foe team 😈' : 'Ally team 😇',
    goal: GOALS[role] || GOALS.ally, powers: powersFor(role, keyOf),
    again: `Open this card again: tap the ${TOUCH.role.label} button${roleKeyOf ? `, or press ${roleKeyOf}` : ''}.`,
  };
}

// The whole card as plain text (the screen builds the same words, piece by piece).
export function cardText(card) {
  const lines = [`${card.emoji} You are ${card.article} ${card.name}! (${card.team})`, `Goal: ${card.goal}`];
  for (const p of card.powers) lines.push(`${p.name}: ${p.what} How: ${p.how} Key: ${p.key} · Touch: ${p.touch}`);
  lines.push(card.again);
  return lines.join('\n');
}

// A short reminder for the HUD, e.g. "Q kill · R report · E use".
export function reminder(role, form, keyOf) {
  const k = c => keyOf(c);
  const bits = [];
  if (role === 'foe') bits.push(`${k('KeyQ')} kill`);
  if (role === 'deafling') bits.push(`${k('KeyQ')} recruit`);
  if (role === 'deathstalker') bits.push(`${k('KeyT')} switch`, ...(form === 'foe' ? [`${k('KeyQ')} kill`, `${k('KeyZ')} type-kill`] : []), `${k('KeyV')} save`, `${k('KeyH')} half-dead`);
  bits.push(`${k('KeyR')} report`, `${k('KeyE')} use`);
  return bits.join(' · ');
}
