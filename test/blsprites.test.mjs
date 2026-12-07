// Block Lab sprites inside Mythcraft: each sprite has its own entity and look.
//   THREE_MODULE=/path/to/three.module.js node test/blsprites.test.mjs   (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('blsprites tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };

const THREE = await import('three');
const { createSpriteStage, PX_PER_BLOCK, STAGE_AHEAD } = await import('../blsprites.js');
const { spriteParts } = await import('../blslook.js');
const { MOBS } = await import('../mobs.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const px = (c) => c.repeat(256);
const origin = { x: 100, y: 30, z: 100, fx: 0, fz: -1 };
const make = () => { const scene = new THREE.Scene(); return { scene, st: createSpriteStage({ scene, parts: spriteParts, groundY: () => 30 }) }; };

// the game's own creature models are found by name
check('cow and zombie have models', !!spriteParts('cow') && !!spriteParts('zombie'), '');
check('an unknown creature has no model', spriteParts('nope_not_a_mob') === null);
check('MOBS models are box part lists', Array.isArray(MOBS.cow.parts) && MOBS.cow.parts[0].length >= 7);

{
  const { scene, st } = make();
  const n = st.start([
    { name: 'Moo', look: { kind: 'mob', mob: 'cow' }, x: -60 },
    { name: 'Zed', look: { kind: 'mob', mob: 'zombie', color: '#00ff00' }, x: 60 },
    { name: 'Art', look: { kind: 'pixels', px: [px('3'), px('4')] }, y: 40 },
  ], origin);
  check('one entity per sprite', n === 3 && st.count === 3 && scene.children.length === 3);
  const s = st.state();
  check('each keeps its own look', s[0].mob === 'cow' && s[1].mob === 'zombie' && s[2].kind === 'pixels', JSON.stringify(s.map(e => e.kind + ':' + e.mob)));
  check('the creatures are built from several parts (not one random player)', s[0].parts > 3 && s[1].parts > 3, `${s[0].parts}/${s[1].parts}`);
  check('the cow and the zombie are different shapes', s[0].parts !== s[1].parts || JSON.stringify(scene.children[0].children.map(c => c.scale.toArray())) !== JSON.stringify(scene.children[1].children.map(c => c.scale.toArray())));
  // facing -z: stage right = +x, stage up = away from the player (-z)
  const p0 = s[0].pos; const p1 = s[1].pos; const p2 = s[2].pos;
  check('stage right is the player\'s right', p1[0] > p0[0], `${p0[0]} < ${p1[0]}`);
  check('the stage is in front of the player', p0[2] < origin.z + 0.5 - STAGE_AHEAD + 0.5, `z=${p0[2]}`);
  check('stage up is further away', p2[2] < p0[2], `${p2[2]} < ${p0[2]}`);

  // each sprite's scripts touch only that sprite
  st.act(0, { do: 'spMove', n: 50 });
  st.act(1, { do: 'spPoint', dir: 0 });
  st.act(2, { do: 'spSize', pct: 200 });
  st.tick(1);
  const t = st.state();
  check('spMove moved only sprite 0', Math.round(t[0].x) === -10 && t[1].x === 60 && t[2].x === 0, `${t[0].x}/${t[1].x}/${t[2].x}`);
  check('spPoint turned only sprite 1', t[0].dir === 90 && t[1].dir === 0 && t[2].dir === 90);
  check('spSize resized only sprite 2', t[0].size === 100 && t[1].size === 100 && t[2].size === 200);
  st.act(0, { do: 'spSay', text: 'Moo!', secs: 2 });
  check('say is accepted without a DOM (the bubble needs a canvas, so none in node)', st.act(0, { do: 'spSay', text: 'Moo!', secs: 2 }) === true && st.state()[1].say === false);
  st.act(2, { do: 'spNext' }); st.act(2, { do: 'spCostume', n: 1 });
  st.act(1, { do: 'spShow', on: false });
  check('hide hides one sprite', st.entities()[1].group.visible === false && st.entities()[0].group.visible === true);
  check('unknown action / bad index are ignored', st.act(0, { do: 'zzz' }) === false && st.act(9, { do: 'spMove', n: 1 }) === false);
  st.act(2, { do: 'spGlide', x: 100, y: 40, secs: 1 }); st.tick(0.5); st.tick(0.6);
  check('glide arrives', Math.round(st.state()[2].x) === 100);
  st.act(0, { do: 'spGo', x: 99999, y: 0 });
  check('positions stay in range', st.state()[0].x <= 2000);
  st.stop();
  check('stop removes every entity', scene.children.length === 0 && st.count === 0);
}
{
  // a creature the game does not know still shows up (as a plain figure), and a tint colour is accepted
  const { scene, st } = make();
  st.start([{ name: 'Mystery', look: { kind: 'mob', mob: 'nope_not_a_mob', color: '#ff0000' } }], origin);
  check('unknown creature falls back to a figure, not nothing', st.count === 1 && scene.children[0].children.length > 0);
  st.stop();
}
{
  // sprites cap
  const { st } = make();
  const many = Array.from({ length: 30 }, (_, i) => ({ name: 'S' + i, look: { kind: 'pixels', px: [px('3')] } }));
  check('at most 20 sprites', st.start(many, origin) === 20);
  st.stop();
}
console.log(failed ? `${failed} FAILED` : 'blsprites tests passed');
process.exit(failed ? 1 : 0);
