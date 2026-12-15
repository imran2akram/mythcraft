// Mouse and aiming maths (Node only, no Three.js needed): node test/controls.test.mjs
const C = await import('../controls.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// sensitivity keys
check('] raises by 10', C.stepSensitivity(60, 1) === 70);
check('[ lowers by 10', C.stepSensitivity(60, -1) === 50);
check('odd values snap to tens', C.stepSensitivity(65, 1) === 70 && C.stepSensitivity(65, -1) === 60 && C.stepSensitivity(100, -1) === 90);
check('sensitivity is clamped', C.stepSensitivity(10, -1) === 10 && C.stepSensitivity(200, 1) === 200);

// right button: click vs drag
check('quick release is a tap', C.rightAction(80, 0, true) === 'tap' && C.rightAction(149, 50, true) === 'tap');
check('still deciding before 150 ms', C.rightAction(100, 0, false) === 'wait');
check('held and moved is a drag', C.rightAction(200, 10, false) === 'drag' && C.rightAction(150, C.DRAG_PX, true) === 'drag');
check('held still is a hold', C.rightAction(400, 1, false) === 'hold');

// cursor ray
const b0 = C.basisFromYawPitch(0, 0);
const centre = C.cursorRayDir(0, 0, 70, 16 / 9, b0);
check('cursor at the centre looks straight ahead', near(centre[0], 0) && near(centre[1], 0) && near(centre[2], -1));
const right = C.cursorRayDir(1, 0, 70, 1, b0);
check('cursor at the right edge is half the fov to the right', near(Math.atan2(right[0], -right[2]), 35 * Math.PI / 180, 1e-4));
const up = C.cursorRayDir(0, 1, 70, 1, b0);
check('cursor at the top looks up', up[1] > 0 && near(Math.atan2(up[1], -up[2]), 35 * Math.PI / 180, 1e-4));
const turned = C.cursorRayDir(0, 0, 70, 1, C.basisFromYawPitch(Math.PI / 2, 0));
check('yaw turns the centre ray left (-x)', near(turned[0], -1) && near(turned[2], 0));
const n = C.cursorNdc(0, 0, 800, 600), m = C.cursorNdc(800, 600, 800, 600);
check('pixels map to -1..1, y up', n.x === -1 && n.y === 1 && m.x === 1 && m.y === -1);
check('ray is a unit vector', near(Math.hypot(...C.cursorRayDir(0.7, -0.4, 90, 1.5, C.basisFromYawPitch(1, 0.5))), 1));

// turning
check('arrows: left turns left, up looks up', C.arrowTurn({ ArrowLeft: true, ArrowUp: true }).yaw === 1 && C.arrowTurn({ ArrowLeft: true, ArrowUp: true }).pitch === 1);
check('no edge turn in the middle', C.edgeTurn(0, 0).yaw === 0 && C.edgeTurn(0.8, 0).yaw === 0);
check('edge turn at the far right turns right', C.edgeTurn(1, 0).yaw < 0 && C.edgeTurn(-1, 0).yaw > 0);
const rates = C.freeTurnRates({ ArrowLeft: true }, { x: 0, y: 0 }, 50);
check('turn speed follows sensitivity', near(rates.yaw, C.ARROW_TURN * 0.5) && rates.pitch === 0);
check('smoothing takes part of the turn, never more', C.smoothTake(1, 0.016) > 0 && C.smoothTake(1, 0.016) < 1 && C.smoothTake(1, 10) > 0.999);

// aim assist
const dir = [0, 0, -1];
const dirs = C.assistDirs(dir, 4);
check('assist makes 24 tilted rays within 4 degrees', dirs.length === 24 && dirs.every(d => Math.acos(-d[2]) <= 4.01 * Math.PI / 180));
check('assist keeps a straight hit', C.assistedHit(() => 'hit', dir) === 'hit');
let calls = 0;
check('assist finds a near miss', C.assistedHit(d => { calls++; return d[0] > 0.02 ? 'edge' : null; }, dir) === 'edge' && calls > 1);
check('assist gives up on a big miss', C.assistedHit(d => (d[0] > 0.5 ? 'far' : null), dir) === null);
check('assist can be off', C.assistedHit(() => null, dir, 0) === null);

// Free Mouse and every screen: all screens (balance, loadout, peace, recipe book, modes, legends, structures) call
// document.exitPointerLock() at run time, and main.js wraps it so Free Mouse pauses instead. Nobody may keep a copy of the real one.
{
  const { readFileSync, readdirSync } = await import('node:fs');
  const files = readdirSync(new URL('..', import.meta.url)).filter(f => f.endsWith('.js'));
  const src = Object.fromEntries(files.map(f => [f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]));
  check('main.js wraps document.exitPointerLock for Free Mouse', /document\.exitPointerLock = \(\) =>/.test(src['main.js']) && /freeMode\(\) && freePlaying/.test(src['main.js']));
  const copies = files.filter(f => f !== 'main.js' && /exitPointerLock\.bind|=\s*document\.exitPointerLock\b(?!\()|\{\s*exitPointerLock\s*\}|requestPointerLock/.test(src[f]));
  check('no other file caches the real exitPointerLock or locks the pointer itself', copies.length === 0, copies.join());
  const users = files.filter(f => /exitPointerLock\(\)/.test(src[f]));
  check('recipe book, modes, legends and structure screens use the wrapper', ['modes.js', 'legendgame.js', 'structui.js'].every(f => users.includes(f)) && /bookKey|RB\.open/.test(src['main.js']));
}
process.exit(failed ? 1 : 0);
