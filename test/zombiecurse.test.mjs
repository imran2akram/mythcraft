// Zombie Curse rules (zombiecurse.js): lightning, sun burning, camouflage, cures, presence and the save. Pure logic, no browser.
// Self-skipping: point THREE_MODULE at a local three.module.js:  THREE_MODULE=/path/to/three.module.js node test/zombiecurse.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('zombiecurse tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const ZC = await import('../zombiecurse.js');
const { MOBS } = await import('../mobs.js');

// the model uses the zombie mob's own colours
const zp = MOBS.zombie.parts;
check('zombie look matches the zombie mob', ZC.ZOMBIE_LOOK.skin === zp[0][6] && ZC.ZOMBIE_LOOK.shirt === zp[1][6] && ZC.ZOMBIE_LOOK.pants === zp[4][6]);

// game stand-in: records toasts, damage and rebuilds
let rules = true, toasts = [], dmg = [], msgs = [], rebuilds = 0, st;
const base = { dim: 'overworld', day: true, wet: false, rain: false, helmet: false, gm: 'survival', x: 5, y: 30, z: 5 };
st = { ...base };
ZC.init({ toast: (t, s) => toasts.push(t), burnMsg: m => msgs.push(m), damage: n => dmg.push(n), rebuild: () => rebuilds++, enabled: () => rules,
  solid: () => false, state: () => st });

// 1. lightning
check('starts human', !ZC.isCursed() && ZC.look() === null && Object.keys(ZC.presenceExtra()).length === 0);
ZC.onStrike({ x: 50, z: 50 }, 5, 5);
check('a far bolt does nothing', !ZC.isCursed());
ZC.onStrike({ x: 5.5, z: 6 }, 5, 5);
check('a bolt on the player curses', ZC.isCursed() && toasts[0] === '⚡🧟 You turned into a zombie!' && rebuilds === 1);
check('look is the zombie look and presence is zc:1', ZC.look() === ZC.ZOMBIE_LOOK && ZC.presenceExtra().zc === 1);

// 2. sky exposure and burning
const roof = (rx, ry, rz) => (x, y, z) => x === rx && y === ry && z === rz;
check('open sky is exposed', ZC.skyExposed(() => false, 5, 30, 5));
check('a block right above the head shades', !ZC.skyExposed(roof(5, 32, 5), 5, 30, 5));
check('a high roof shades too', !ZC.skyExposed(roof(5, 45, 5), 5, 30, 5));
check('a block beside you does not shade', ZC.skyExposed(roof(6, 32, 5), 5, 30, 5));
const B0 = { ...base, exposed: true };
check('burns in the open by day', ZC.burns(B0));
check('helmet stops it', !ZC.burns({ ...B0, helmet: true }));
check('water stops it', !ZC.burns({ ...B0, wet: true }));
check('night stops it', !ZC.burns({ ...B0, day: false }));
check('rain stops it', !ZC.burns({ ...B0, rain: true }));
check('shade stops it', !ZC.burns({ ...B0, exposed: false }));
check('not in the Nether, creative or spectator', !ZC.burns({ ...B0, dim: 'nether' }) && !ZC.burns({ ...B0, gm: 'creative' }) && !ZC.burns({ ...B0, gm: 'spectator' }));
ZC.tick(0.6); check('no damage before a second', dmg.length === 0);
ZC.tick(0.6); check('1 heart (2 hp) after a second, with the message', dmg.length === 1 && dmg[0] === 2 && /sun is burning you/.test(msgs[0]));
st = { ...base, helmet: true }; ZC.tick(5); check('a helmet means no more damage', dmg.length === 1);
st = { ...base };

// 3. camouflage
check('monsters ignore a zombie player', ZC.ignores(true, { boss: false }));
check('a monster you hit fights back', !ZC.ignores(true, { zcHit: true }));
check('bosses are not fooled', !ZC.ignores(true, { boss: true }));
check('no camouflage when human', !ZC.ignores(false, {}));

// 4. cures
check('Weakness exists and you have none: no cure', !ZC.apple(true, false, true));
check('Weakness exists and you have it: cure', ZC.apple(true, true, true));
check('no Weakness effect in the game: any Golden Apple cures', ZC.apple(true, false, false));
check('other food never cures', !ZC.apple(false, true, true) && !ZC.apple(false, false, false));
check('eating a Bread does nothing', !ZC.onEat(1, 1086) && ZC.isCursed());
toasts = [];
check('eating a Golden Apple cures', ZC.onEat(1086, 1086) && !ZC.isCursed() && toasts[0] === "✨ You're human again!");
ZC.command(true); toasts = [];
check('/zombie off cures', ZC.command(false) && !ZC.isCursed() && toasts[0] === "✨ You're human again!");
ZC.command(true); ZC.onDeath();
check('death removes the curse', !ZC.isCursed());

// 5. Classic rules
rules = false;
check('Classic rules: no curse', !ZC.command(true) && !ZC.isCursed());
ZC.onStrike({ x: 5.5, z: 5.5 }, 5, 5);
check('Classic rules: lightning does nothing', !ZC.isCursed());
check('Classic rules: a saved curse is dropped', ZC.load(true) === false);
rules = true;

// 6. presence validation
check('zc:1 is read', ZC.readPresence({ zc: 1 }));
check('junk is not', !ZC.readPresence({ zc: 2 }) && !ZC.readPresence({ zc: '1' }) && !ZC.readPresence({ zc: true }) && !ZC.readPresence({}) && !ZC.readPresence(null) && !ZC.readPresence(undefined));

// 7. save round trip
ZC.command(true);
const saved = JSON.parse(JSON.stringify({ zc: ZC.save() || undefined }));
ZC.reset();
check('save: loads the curse back', ZC.load(saved.zc) === true && ZC.isCursed());
check('save: human is saved as nothing', (ZC.reset(), JSON.parse(JSON.stringify({ zc: ZC.save() || undefined })).zc === undefined));
check('save: junk values load as human', ZC.load('yes') === false && ZC.load(1) === false && ZC.load(undefined) === false);

if (failed) { console.log(`${failed} FAILED`); process.exit(1); }
console.log('zombiecurse tests passed');
