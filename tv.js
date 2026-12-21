// Mythcraft TV studio: make a comic out of panels, then press Action! and watch it turn into a movie.

// ---- numbers you can change ----
const countdownFrom = 3;  // the clapperboard counts down from this number
const walkSeconds = 1.2;  // how long actors take to walk to their next spot
const actorSize = 7;      // how big the actors are
const jumpHeight = 45;    // how high an actor jumps

const W = 640, H = 360;
const FPS = 15;                 // pictures in each second of the movie
const MAX_ACTORS = 8;
const MAX_PANELS = 12;
const MAX_SHOWS = 6;
const STORE_KEY = 'mythcraft-tv-shows-v1';
const DRAFT_KEY = 'mythcraft-tv-draft-v1';

// ---- the actors: each one is a little picture made of coloured squares ----
const COLOURS = {
  g: '#4caf50', d: '#2e7d32', y: '#ffd54f', w: '#f5f5f5', k: '#1b1b1b', r: '#e53935',
  s: '#cfd8dc', a: '#607d8b', b: '#1e88e5', n: '#ffcc99', m: '#90a4ae', c: '#4dd0e1',
  o: '#ff9800', e: '#e65100', p: '#f48fb1', v: '#7e57c2', t: '#795548', u: '#ec407a', l: '#9ccc65',
};
const ACTORS = {
  dragon: { name: 'Dragon', rows: [
    '..d......d..', '..gg....gg..', '..gggggggg..', '.ggwkggwkgg.', '.gggggggggg.', '..ggkggkgg..',
    'r..gggggg..r', 'rr.gyyyyg.rr', 'rrrgyyyygrrr', 'r..gyyyyg..r', '...gg..gg...', '..ddd..ddd..'] },
  knight: { name: 'Knight', rows: [
    '....yyyy....', '...ssssss...', '..ssssssss..', '..skkkkkks..', '..ssssssss..', '...ssaass...',
    '.bbssssssbb.', '.bbsbbbbsbb.', '.nnsbyybsnn.', '...sbbbbs...', '...ss..ss...', '..aaa..aaa..'] },
  robot: { name: 'Robot', rows: [
    '.....rr.....', '.....aa.....', '..mmmmmmmm..', '..mccmmccm..', '..mccmmccm..', '..mmaaaamm..',
    '...mmmmmm...', '.ammmmmmmma.', '.amyrymmmma.', '.ammmmmmmma.', '...aa..aa...', '..aaa..aaa..'] },
  cat: { name: 'Cat', rows: [
    '..o......o..', '..oo....oo..', '..oooooooo..', '..okooooko..', '..ooowwooo..', '..oowppwoo..',
    '...oooooo...', '..eooooooe.e', '..oowwwwoo.o', '..oowwwwoooo', '..oo....oo..', '..ww....ww..'] },
  ghost: { name: 'Ghost', rows: [
    '...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwkkwwkkww.', '.wwkkwwkkww.', '.wwwwwwwwww.',
    '.wwwwkkwwww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.ww.www.www.', '.w...w...w..'] },
  wizard: { name: 'Wizard', rows: [
    '.....vv.....', '....vvvv....', '....vyvv....', '...vvvvvv...', '.vvvvvvvvvv.', '...nknnkn...',
    '...nnnnnn...', '...wwwwww...', '..vvwwwwvv.t', '.nvvvwwvvvnt', '..vvvvvvvv.t', '..vvvvvvvv.t'] },
  princess: { name: 'Princess', rows: [
    '...y.yy.y...', '...yyyyyy...', '..tttttttt..', '..tnknnknt..', '..tnnnnnnt..', '..tnnrrnnt..',
    '...uuuuuu...', '.nnuuyyuunn.', '...uuuuuu...', '..uuuuuuuu..', '.uuuuuuuuuu.', '.upuupuupuu.'] },
  pirate: { name: 'Pirate', rows: [
    '...kkkkkk...', '..kkkwwkkk..', '.kkkkkkkkkk.', '...nnnnnn...', '...nkknnkn..', '...nnnnnn...',
    '....tttt....', '.nrwrwrwrn.s', '..rwrwrwr..s', '..kkkkkkk.ss', '...bb..bb...', '..ttt..ttt..'] },
  alien: { name: 'Alien', rows: [
    '.l........l.', '..l......l..', '..llllllll..', '.llllllllll.', '.lkkllllkkl.', '.lkkllllkkl.',
    '.llllllllll.', '..lllkklll..', '...vvvvvv...', '.llvvccvvll.', '...vvvvvv...', '..vv....vv..'] },
  penguin: { name: 'Penguin', rows: [
    '....kkkk....', '...kkkkkk...', '..kwkkkkwk..', '..kkkookkk..', '..kkwwwwkk..', '.kkwwwwwwkk.',
    '.kkwwwwwwkk.', '.kkwwwwwwkk.', '.k.wwwwww.k.', '...wwwwww...', '...kkkkkk...', '..ooo..ooo..'] },
  hero: { name: 'Superhero', rows: [
    '....tttt....', '...tttttt...', '...kkkkkk...', '...kwkkwk...', '...nnnnnn...', '....nrrn....',
    'rrbbbbbbbbrr', 'rnbbbyybbbnr', 'rr.bbyybb.rr', 'rr.bbbbbb.rr', 'r..bb..bb..r', '..rrr..rrr..'] },
  unicorn: { name: 'Unicorn', rows: [
    '.....yy.....', '.....yy.....', '..ww.yy.ww..', '..wwwwwwww..', '.pwkwwwwkwp.', '.pwwwwwwwwp.',
    '.p.wwppww.p.', '...wwwwww...', '..wwwwwwww..', '..wwwwwwww..', '..ww....ww..', '..vv....vv..'] },
  dino: { name: 'Dinosaur', rows: [
    '..oooooooo..', '.oooooooooo.', '.owkoooowko.', '.oooooooooo.', '.owwwwwwwwo.', '..oooooooo..',
    '...oyyyyo...', '.ooyyyyyyoo.', '...oyyyyo...', '...oyyyyo..e', '...oo..oo.ee', '..eee..eeeee'] },
};
// Each actor has its own special power.
const POWERS = {
  dragon: { label: 'Breathe fire', type: 'stream' },
  knight: { label: 'Sword slash', type: 'lunge', word: 'SLASH!' },
  robot: { label: 'Shoot lasers', type: 'beam', colour: '#ff1744' },
  cat: { label: 'Bite', type: 'lunge', word: 'nibble', weak: true },
  ghost: { label: 'Turn invisible', type: 'fade' },
  wizard: { label: 'Cast a spell', type: 'ball', colour: '#b388ff', sparkle: true },
  princess: { label: 'Throw sparkles', type: 'ball', colour: '#ff80ab', sparkle: true },
  pirate: { label: 'Fire cannonball', type: 'ball', colour: '#1b1b1b' },
  alien: { label: 'Zap ray', type: 'beam', colour: '#76ff03', zig: true },
  penguin: { label: 'Throw snowball', type: 'ball', colour: '#ffffff' },
  hero: { label: 'Super punch', type: 'lunge', word: 'WHAM!' },
  unicorn: { label: 'Rainbow blast', type: 'rainbow' },
  dino: { label: 'Big stomp', type: 'lunge', word: 'STOMP!' },
};
const powerOf = (kind) => POWERS[kind] || POWERS.ghost;
const ACT_LIST = ['', 'jump', 'kick', 'power', 'ko'];
const actLabel = (act, kind) => (act === 'jump' ? 'Jump' : act === 'kick' ? 'Kick' : act === 'power' ? powerOf(kind).label : act === 'ko' ? 'Get knocked out' : 'Nothing');
const TURNS = ['1st', '2nd', '3rd'];
const TEAMS = { good: 'Good guy', bad: 'Bad guy', '': 'No team' };
const TEAM_COLOURS = { good: 'rgba(30,136,229,.75)', bad: 'rgba(229,57,53,.75)' };
const nameOf = (kind) => (ACTORS[kind] || ACTORS.ghost).name;
const aims = (a) => a.act === 'kick' || (a.act === 'power' && powerOf(a.kind).type !== 'fade');   // moves that hit someone
const ACT_SECONDS = 1.2;  // how long a move takes

const PLACES = { castle: 'Castle', forest: 'Forest', space: 'Space', sea: 'Under the sea' };

// ---- the comic: a list of panels. Each panel is one picture of the story. ----
const firstPanel = () => ({
  place: 'castle',
  actors: [
    { id: 1, kind: 'dragon', x: 200, y: 300, say: 'ROAR! Welcome to my movie!', turn: 1, act: '' },
    { id: 2, kind: 'knight', x: 440, y: 300, say: '', turn: 1, act: '' },
  ],
});
let panels = [firstPanel()];
let cur = 0;              // which panel is on the stage
let comicId = Date.now();
let nextId = 3;
let selectedId = 1;
let mode = 'edit';        // 'edit' or 'play'
let playing = null;       // the movie being played
let playStart = 0;
let shows = loadShows();
const previews = new Map(); // shows a move once when you pick it
let thumbs = [];
let tickCount = 0;

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const stageCtx = canvas.getContext('2d');
let ctx = stageCtx;
const scene = () => panels[cur];
const selected = () => scene().actors.find((a) => a.id === selectedId);

// ---- drawing ----
function drawSprite(c, kind, cx, footY, size) {
  const rows = (ACTORS[kind] || ACTORS.ghost).rows;
  const left = Math.round(cx - (rows[0].length * size) / 2);
  const top = Math.round(footY - rows.length * size);
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < rows[r].length; col++) {
      const ch = rows[r][col];
      if (ch === '.') continue;
      c.fillStyle = COLOURS[ch];
      c.fillRect(left + col * size, top + r * size, size, size);
    }
  }
}

// A made-up "random" number that is the same every time, so stars do not jiggle.
const rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };

function drawPlace(place) {
  const sky = (a, b) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  if (place === 'castle') {
    sky('#6fb7ff', '#cfe8ff');
    ctx.fillStyle = '#8d8fa3'; ctx.fillRect(60, 90, 520, 200);
    for (let x = 60; x < 580; x += 40) ctx.fillRect(x, 66, 22, 24);
    ctx.fillStyle = '#787a8f';
    for (let i = 0; i < 30; i++) ctx.fillRect(70 + rnd(i) * 480, 100 + rnd(i + 50) * 160, 36, 14);
    ctx.fillStyle = '#4e342e'; ctx.fillRect(280, 170, 80, 120);
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(342, 230, 8, 8);
    ctx.fillStyle = '#d32f2f'; ctx.fillRect(120, 20, 6, 50); ctx.fillRect(126, 20, 34, 20);
    ctx.fillRect(514, 20, 6, 50); ctx.fillRect(480, 20, 34, 20);
    ctx.fillStyle = '#4c9a3f'; ctx.fillRect(0, 280, W, 80);
    ctx.fillStyle = '#3f8434'; for (let i = 0; i < 40; i++) ctx.fillRect(rnd(i + 9) * W, 290 + rnd(i + 70) * 60, 10, 4);
  } else if (place === 'forest') {
    sky('#8fd3a8', '#e3f6d5');
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 72 + rnd(i) * 20, h = 120 + rnd(i + 3) * 70;
      ctx.fillStyle = '#5d4037'; ctx.fillRect(x + 22, 290 - h, 20, h);
      ctx.fillStyle = i % 2 ? '#2e7d32' : '#388e3c';
      ctx.fillRect(x - 8, 250 - h, 80, 60); ctx.fillRect(x + 6, 222 - h, 52, 30);
    }
    ctx.fillStyle = '#558b2f'; ctx.fillRect(0, 280, W, 80);
    ctx.fillStyle = '#d32f2f'; for (let i = 0; i < 8; i++) ctx.fillRect(30 + rnd(i + 20) * 580, 300 + rnd(i + 40) * 50, 8, 8);
  } else if (place === 'space') {
    sky('#070616', '#1a1440');
    ctx.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const s = rnd(i + 5) > 0.8 ? 4 : 2; ctx.fillRect(rnd(i) * W, rnd(i + 100) * 270, s, s); }
    ctx.fillStyle = '#ffb74d'; ctx.beginPath(); ctx.arc(520, 80, 44, 0, 7); ctx.fill();
    ctx.fillStyle = '#f57c00'; ctx.fillRect(482, 70, 76, 8); ctx.fillRect(490, 94, 60, 6);
    ctx.fillStyle = '#9e9e9e'; ctx.fillRect(0, 280, W, 80);
    ctx.fillStyle = '#757575'; for (let i = 0; i < 10; i++) ctx.fillRect(rnd(i + 30) * 600, 292 + rnd(i + 60) * 50, 40, 10);
  } else {
    sky('#1e88e5', '#0d3c78');
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 26; i++) { const s = 4 + rnd(i) * 8; ctx.fillRect(rnd(i + 11) * W, rnd(i + 31) * 260, s, s); }
    ctx.fillStyle = '#2e7d32';
    for (let i = 0; i < 8; i++) { const x = 30 + i * 82; for (let j = 0; j < 7; j++) ctx.fillRect(x + (j % 2) * 10, 280 - j * 18, 12, 18); }
    ctx.fillStyle = '#e6c27a'; ctx.fillRect(0, 280, W, 80);
    ctx.fillStyle = '#f48fb1'; ctx.fillRect(90, 300, 18, 8); ctx.fillRect(470, 320, 18, 8);
  }
}

function drawBubble(text, cx, topY) {
  ctx.font = '800 16px Nunito, sans-serif';
  const lines = [''];
  for (const word of text.split(' ')) {
    const tryLine = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(tryLine).width > 190 && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = tryLine;
  }
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
  const h = lines.length * 20 + 12;
  const x = Math.max(4, Math.min(W - w - 4, cx - w / 2));
  const y = Math.max(22, topY - h - 12);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 8, y + h - 1); ctx.lineTo(cx, y + h + 10); ctx.lineTo(cx + 8, y + h - 1); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 8 + i * 20));
}

// How a move bends, slides or fades the actor. `t` goes from 0 to 1 as the move plays.
function pose(a) {
  const t = a.t || 0, swing = Math.sin(Math.PI * t), dir = a.dir || 1, power = powerOf(a.kind);
  if (a.act === 'kick') return { ox: dir * 40 * swing, rot: -dir * 0.4 * swing, alpha: 1 };
  if (a.act === 'power' && power.type === 'lunge') return { ox: dir * (power.weak ? 14 : 46) * swing, rot: dir * 0.15 * swing, alpha: 1 };
  if (a.act === 'power' && power.type === 'fade') return { ox: 0, rot: 0, alpha: t < 0.2 ? 1 - t * 4.6 : t > 0.8 ? 0.08 + (t - 0.8) * 4.6 : 0.08 };
  if (a.act === 'ko') return { ox: 0, rot: -dir * (Math.PI / 2) * Math.min(1, t / 0.35), alpha: t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3) };
  return { ox: 0, rot: 0, alpha: 1 };
}
function drawWord(text, x, y, size) {
  ctx.save();
  ctx.translate(Math.max(50, Math.min(W - 50, x)), Math.max(40, y)); ctx.rotate(-0.12);
  ctx.font = `800 ${size}px 'Baloo 2', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 6; ctx.strokeStyle = '#1b1b1b'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd23f'; ctx.fillText(text, 0, 0);
  ctx.restore(); ctx.textAlign = 'left';
}
// The fire, lasers, snowballs and stars that go with a move.
function drawFx(a) {
  if (!a.act || a.act === 'jump') return;
  const t = a.t || 0, dir = a.dir || 1, power = powerOf(a.kind);
  const fromX = a.x + dir * actorSize * 4, fromY = a.y - a.h - actorSize * 8;
  const toX = a.tx === undefined ? a.x + dir * 200 : a.tx, toY = (a.ty === undefined ? a.y : a.ty) - actorSize * 6;
  const wordX = a.x + dir * actorSize * 10, wordY = a.y - actorSize * 10;
  if (a.act === 'kick') { if (t > 0.3 && t < 0.85) drawWord('POW!', wordX, wordY, 28); return; }
  if (a.act === 'ko') {
    ctx.fillStyle = '#ffd23f';
    if (t > 0.3 && t < 0.8) for (let i = 0; i < 4; i++) { const ang = t * 14 + i * 1.57; ctx.fillRect(a.x - dir * actorSize * 6 + Math.cos(ang) * 26, a.y - 50 + Math.sin(ang) * 9, 8, 8); }
    if (t >= 0.7 && t < 1) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 8; i++) { const r = (t - 0.7) * 160; ctx.fillRect(a.x - dir * actorSize * 6 + Math.cos(i * 0.8) * r, a.y - 20 + Math.sin(i * 0.8) * r * 0.5, 10, 10); } }
    return;
  }
  if (power.type === 'lunge') { if (t > 0.3 && t < 0.85) drawWord(power.word, wordX, wordY, power.weak ? 14 : 28); return; }
  if (power.type === 'beam' && t > 0.15 && t < 0.85) {
    for (const [colour, width] of [[power.colour, 8], ['#ffffff', 2]]) {
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(fromX, fromY);
      if (power.zig) for (let i = 1; i < 8; i++) ctx.lineTo(fromX + ((toX - fromX) * i) / 8, fromY + ((toY - fromY) * i) / 8 + (i % 2 ? 12 : -12) * (Math.floor(t * 20) % 2 ? 1 : -1));
      ctx.lineTo(toX, toY); ctx.stroke();
    }
    ctx.fillStyle = power.colour; ctx.fillRect(toX - 9, toY - 9, 18, 18);
  }
  if (power.type === 'stream' && t < 0.9) {
    for (let i = 0; i < 26; i++) {
      const p = i / 26;
      if (p > t * 1.8) break;
      const size = 8 + p * 16, wobble = (rnd(i + Math.floor(t * 30)) - 0.5) * 30 * p;
      ctx.fillStyle = ['#ff6d00', '#ffd23f', '#e53935'][i % 3];
      ctx.fillRect(fromX + (toX - fromX) * p - size / 2, fromY + (toY - fromY) * p + wobble - size / 2, size, size);
    }
  }
  if (power.type === 'ball') {
    const p = Math.max(0, Math.min(1, (t - 0.1) / 0.6));
    const x = fromX + (toX - fromX) * p, y = fromY + (toY - fromY) * p - Math.sin(Math.PI * p) * 50;
    if (t < 0.7) {
      ctx.fillStyle = power.colour; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
      if (power.sparkle) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) ctx.fillRect(x + Math.cos(t * 20 + i * 1.3) * 20 - 3, y + Math.sin(t * 20 + i * 1.3) * 20 - 3, 6, 6); }
    } else if (t < 0.95) {
      ctx.fillStyle = power.sparkle ? '#ffd23f' : power.colour;
      for (let i = 0; i < 8; i++) { const r = (t - 0.7) * 140; ctx.fillRect(toX + Math.cos(i * 0.8) * r - 4, toY + Math.sin(i * 0.8) * r - 4, 8, 8); }
    }
  }
  if (power.type === 'rainbow' && t < 0.92) {
    const bands = ['#e53935', '#ff9800', '#ffd23f', '#4caf50', '#1e88e5', '#7e57c2'];
    for (let i = 0; i <= 40; i++) {
      const p = i / 40;
      if (p > t * 1.6) break;
      const x = fromX + (toX - fromX) * p, y = fromY + (toY - fromY) * p - Math.sin(Math.PI * p) * 70;
      bands.forEach((colour, n) => { ctx.fillStyle = colour; ctx.fillRect(x - 5, y + n * 5 - 15, 10, 5); });
    }
  }
}
function drawTag(a) {
  if (!a.tag) return;
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(a.tag).width + 14, y = Math.min(H - 12, a.y + 14);
  const x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, a.x));
  ctx.fillStyle = '#1b1830'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 10); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillText(a.tag, x, y + 1);
  ctx.textAlign = 'left';
}

// Draw one picture. `pic` looks like { place, actors: [{ kind, x, y, h, say }] }.
function drawPicture(pic, showSelected) {
  drawPlace(pic.place);
  const order = [...pic.actors].sort((p, q) => p.y - q.y);
  for (const a of order) {
    const { ox, rot, alpha } = pose(a);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = TEAM_COLOURS[a.team] || 'rgba(0,0,0,.25)';   // blue under good guys, red under bad guys
    ctx.beginPath(); ctx.ellipse(a.x + ox, a.y, actorSize * 5, actorSize * (a.team ? 1.4 : 1), 0, 0, 7); ctx.fill();
    ctx.translate(a.x + ox, a.y - a.h); ctx.rotate(rot);
    drawSprite(ctx, a.kind, 0, 0, actorSize);
    ctx.restore();
    if (showSelected && a.id === selectedId) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.strokeRect(a.x - actorSize * 6 - 4, a.y - a.h - actorSize * 12 - 4, actorSize * 12 + 8, actorSize * 12 + 8);
      ctx.setLineDash([]);
    }
  }
  for (const a of order) drawFx(a);
  for (const a of order) if (showSelected) drawTag(a);
  for (const a of order) if (a.say) drawBubble(a.say, a.x, a.y - a.h - actorSize * 12);
}

function centreText(text, y, size, colour, display) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = colour;
  ctx.font = display ? `800 ${size}px 'Baloo 2', sans-serif` : `800 ${size}px Nunito, sans-serif`;
  ctx.fillText(text, W / 2, y, W - 40);
  ctx.textAlign = 'left';
}
function drawTitleCard(name) {
  ctx.fillStyle = '#0d0b1a'; ctx.fillRect(0, 0, W, H);
  centreText(name, H / 2 - 14, 44, '#ffd23f', true);
  centreText('A Mythcraft movie', H / 2 + 34, 18, '#b9b3dc', false);
}
function drawClapper(number) {
  ctx.fillStyle = 'rgba(13,11,26,.6)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 120, y = 90;
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x, y, 240, 190);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#1b1b1b' : '#f5f5f5'; ctx.fillRect(x + i * 40, y, 40, 30); }
  ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 4; ctx.strokeRect(x, y, 240, 190);
  centreText(String(number), y + 105, 96, '#ffd23f', true);
  centreText('Lights, camera...', y + 166, 18, '#f5f5f5', false);
}
function drawCredits(lines, scrolled) {
  ctx.fillStyle = '#0d0b1a'; ctx.fillRect(0, 0, W, H);
  lines.forEach((line, i) => {
    const y = H + 30 + i * 38 - scrolled;
    if (y > -30 && y < H + 30) centreText(line.text, y, line.big ? 40 : 22, line.big ? '#ffd23f' : '#f4f1ff', line.big);
  });
}
function drawBars() { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 18); ctx.fillRect(0, H - 18, W, 18); }

// ---- turning the comic into a movie ----
// The movie is a long list of pictures. For each panel the actors first walk to their
// new spots. Then they take turns: 1st, 2nd, 3rd. On its turn an actor talks and does its move.
const hasPart = (a) => !!(a.say || a.act);
// Who a move is aimed at: the actor you picked, or else the nearest one on the other team, or else the nearest one.
function targetOf(a, others) {
  const nearest = (list) => [...list].sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
  const enemies = a.team ? others.filter((o) => o.team && o.team !== a.team) : [];
  return others.find((o) => o.id === a.aim) || nearest(enemies) || nearest(others);
}
function buildFrames(list) {
  const out = [];
  const pic = (place, actors) => ({ place, actors: actors.map((a) => {
    const o = { id: a.id, kind: a.kind, x: Math.round(a.x), y: Math.round(a.y), h: Math.round(a.h || 0), say: a.say || '' };
    if (a.team) o.team = a.team;
    if (a.act) Object.assign(o, { act: a.act, t: Math.round(a.t * 100) / 100, dir: a.dir, tx: a.tx, ty: a.ty });
    return o;
  }) });
  list.forEach((panel, i) => {
    const before = list[i - 1];
    if (before && before.place === panel.place) {
      const steps = Math.max(1, Math.round(walkSeconds * FPS));
      for (let f = 1; f <= steps; f++) {
        const t = f / steps, ease = t * t * (3 - 2 * t);
        out.push(pic(panel.place, panel.actors.map((a) => {
          const old = before.actors.find((o) => o.id === a.id);
          const from = old && old.act !== 'ko' ? old : { x: a.x < W / 2 ? -60 : W + 60, y: a.y };
          const moved = Math.abs(from.x - a.x) + Math.abs(from.y - a.y) > 4;
          return { ...a, act: '', x: from.x + (a.x - from.x) * ease, y: from.y + (a.y - from.y) * ease, h: moved ? Math.abs(Math.sin(t * Math.PI * 4)) * 8 : 0, say: '' };
        })));
      }
    }
    const gone = new Set();   // actors that have been knocked out in this panel
    const turns = [1, 2, 3].filter((n) => panel.actors.some((a) => (a.turn || 1) === n && hasPart(a)));
    if (!turns.length) turns.push(0);
    for (const n of turns) {
      const mine = (a) => (a.turn || 1) === n && hasPart(a);
      const here = panel.actors.filter((a) => !gone.has(a.id));
      const longest = Math.max(0, ...here.filter(mine).map((a) => a.say.length));
      const seconds = Math.max(1, longest ? 1.5 + Math.min(2.5, longest * 0.06) : 0, here.some((a) => mine(a) && a.act) ? ACT_SECONDS + 0.3 : 0);
      for (let f = 0; f < Math.round(seconds * FPS); f++) {
        const t = f / FPS / ACT_SECONDS;
        out.push(pic(panel.place, here.filter((a) => !(mine(a) && a.act === 'ko' && t >= 1)).map((a) => {
          if (!mine(a)) return { ...a, act: '', say: '' };
          if (!a.act || t >= 1) return { ...a, act: '' };
          const target = targetOf(a, here.filter((o) => o.id !== a.id));
          return { ...a, t, dir: target ? (target.x >= a.x ? 1 : -1) : 1, tx: target ? target.x : undefined, ty: target ? target.y : undefined,
            h: a.act === 'jump' ? Math.abs(Math.sin(t * Math.PI * 2)) * jumpHeight : 0 };
        })));
      }
      for (const a of here) if (mine(a) && a.act === 'ko') gone.add(a.id);
    }
  });
  return out;
}
// The picture halfway between two pictures, so the movie looks smooth.
function between(p, q, t) {
  return {
    place: p.place,
    actors: p.actors.map((a) => {
      const b = q.place === p.place && q.actors.find((o) => o.id === a.id);
      if (!b) return a;
      const mix = { ...a, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: a.h + (b.h - a.h) * t };
      if (a.act && b.act === a.act) mix.t = a.t + (b.t - a.t) * t;
      return mix;
    }),
  };
}

// ---- music (little beeps) ----
let audio = null, master = null, soundOn = true;
function tune(notes, startIn) {
  if (!soundOn) return;
  try {
    audio = audio || new AudioContext();
    audio.resume();
    if (!master) { master = audio.createGain(); master.gain.value = 0.06; master.connect(audio.destination); }
    let t = audio.currentTime + startIn;
    for (const [pitch, len] of notes) {
      if (pitch) { const o = audio.createOscillator(); o.type = 'square'; o.frequency.value = pitch; o.connect(master); o.start(t); o.stop(t + len * 0.9); }
      t += len;
    }
  } catch { /* no sound here, the movie still plays */ }
}
function hush() { try { if (master) master.disconnect(); } catch { /* already quiet */ } master = null; }
const FANFARE = [[523, 0.15], [659, 0.15], [784, 0.15], [1047, 0.5]];
const CREDITS_TUNE = [[392, 0.3], [523, 0.3], [659, 0.3], [523, 0.3], [698, 0.3], [659, 0.3], [587, 0.3], [0, 0.3], [392, 0.3], [494, 0.3], [587, 0.3], [494, 0.3], [659, 0.3], [587, 0.3], [523, 0.6]];

// ---- playing a movie ----
const TITLE_TIME = 1800, CREDIT_SPEED = 110;

function startPlaying(show) {
  const frames = show.panels ? buildFrames(show.panels) : show.frames;
  if (!frames || frames.length < 2) return;
  const cast = { good: [], bad: [], '': [] };
  for (const f of frames) for (const a of f.actors) { const team = cast[a.team || '']; if (!team.includes(nameOf(a.kind))) team.push(nameOf(a.kind)); }
  const group = (title, names) => (names.length ? [{ text: title, big: true }, ...names.map((text) => ({ text })), { text: '' }] : []);
  const teams = cast.good.length + cast.bad.length > 0;
  const credits = [{ text: 'The End', big: true }, { text: '' }, ...group('The good guys', cast.good), ...group('The bad guys', cast.bad),
    ...group(teams ? 'Also starring' : 'Starring', cast['']), { text: 'Directed by', big: true }, { text: 'YOU!' }];
  const countTime = countdownFrom * 1000;
  const showTime = (frames.length / FPS) * 1000;
  const creditTime = ((H + 60 + credits.length * 38) / CREDIT_SPEED) * 1000;
  playing = { name: show.name, frames, credits, countTime, showTime, creditTime };
  mode = 'play'; playStart = performance.now();
  hush();
  for (let i = 0; i < countdownFrom; i++) tune([[440, 0.15]], i);
  tune(FANFARE, countTime / 1000);
  tune(CREDITS_TUNE, (countTime + TITLE_TIME + showTime) / 1000);
  refreshButtons();
}
function stopPlaying() { mode = 'edit'; playing = null; hush(); refreshButtons(); }

// Save the comic on the stage as a movie, then play it.
function action() {
  const name = $('nameInput').value.trim() || 'My movie ' + (shows.filter((s) => s.id !== comicId).length + 1);
  $('nameInput').value = name;
  const show = { id: comicId, name, panels: JSON.parse(JSON.stringify(panels)) };
  shows = [show, ...shows.filter((s) => s.id !== comicId)].slice(0, MAX_SHOWS);
  saveShows(); renderShows();
  startPlaying(show);
}

function editPicture(now) {
  const all = scene().actors;
  return {
    place: scene().place,
    actors: all.map((a) => {
      const aimed = aims(a) && all.find((o) => o.id === a.aim && o.id !== a.id);
      const tag = hasPart(a) ? TURNS[(a.turn || 1) - 1] + (a.act ? ': ' + actLabel(a.act, a.kind) : '') + (aimed ? ' at ' + nameOf(aimed.kind) : '') : '';
      const t = (now - (previews.get(a.id) || -1e9)) / 1000 / ACT_SECONDS;
      if (!a.act || t < 0 || t >= 1) return { ...a, act: '', h: 0, tag };
      const target = targetOf(a, all.filter((o) => o.id !== a.id));
      return { ...a, t, tag, dir: target ? (target.x >= a.x ? 1 : -1) : 1, tx: target ? target.x : undefined, ty: target ? target.y : undefined,
        h: a.act === 'jump' ? Math.abs(Math.sin(t * Math.PI * 2)) * jumpHeight : 0 };
    }),
  };
}

function tick(now) {
  tickCount++;
  if (mode === 'play') {
    const t = now - playStart, p = playing;
    const afterTitle = p.countTime + TITLE_TIME, afterShow = afterTitle + p.showTime;
    if (t < p.countTime) {
      drawPicture(p.frames[0], false);
      drawClapper(countdownFrom - Math.floor(t / 1000));
    } else if (t < afterTitle) drawTitleCard(p.name);
    else if (t < afterShow) {
      const f = ((t - afterTitle) / 1000) * FPS;
      const i = Math.min(p.frames.length - 1, Math.floor(f));
      const j = Math.min(p.frames.length - 1, i + 1);
      drawPicture(between(p.frames[i], p.frames[j], f - i), false);
      drawBars();
    } else if (t < afterShow + p.creditTime) drawCredits(p.credits, ((t - afterShow) / 1000) * CREDIT_SPEED);
    else stopPlaying();
    if (mode === 'play') setStatus('play', 'Now showing: ' + p.name, t / (afterShow + p.creditTime));
  } else {
    drawPicture(editPicture(now), true);
    setStatus('', 'Panel ' + (cur + 1) + ' of ' + panels.length, 0);
    if (tickCount % 20 === 0) drawThumb(cur);
    if (tickCount % 120 === 0) saveDraft();
  }
  requestAnimationFrame(tick);
}

// ---- the comic strip under the stage ----
function drawThumb(i) {
  const c = thumbs[i];
  if (!c) return;
  ctx = c.getContext('2d');
  ctx.save(); ctx.scale(c.width / W, c.height / H);
  drawPicture({ place: panels[i].place, actors: panels[i].actors.map((a) => ({ ...a, h: 0 })) }, false);
  ctx.restore();
  ctx = stageCtx;
}
function renderStrip() {
  $('strip').replaceChildren();
  thumbs = panels.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn' + (i === cur ? ' on' : '');
    b.setAttribute('aria-label', 'Panel ' + (i + 1));
    const c = document.createElement('canvas'); c.width = 256; c.height = 144;
    const n = document.createElement('span'); n.className = 'n'; n.textContent = i + 1;
    const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = panels[i].plan || '';
    b.append(c, n, cap);
    b.addEventListener('click', () => { if (mode === 'play') return; cur = i; renderStrip(); refreshButtons(); });
    $('strip').append(b);
    return c;
  });
  panels.forEach((_, i) => drawThumb(i));
  const on = $('strip').children[cur];
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---- buttons and other controls ----
function setStatus(kind, text, fill) {
  $('status').className = 'status ' + kind;
  if ($('statusText').textContent !== text) $('statusText').textContent = text;
  $('bar').className = 'bar ' + kind;
  $('barFill').style.width = Math.max(0, Math.min(1, fill)) * 100 + '%';
}
// A button you must press twice, so nothing gets binned by mistake.
function sureButton(b, label, doIt) {
  b.addEventListener('click', () => {
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Sure?'; return; }
    b.classList.remove('sure'); b.textContent = label;
    doIt();
  });
  b.addEventListener('blur', () => { b.classList.remove('sure'); b.textContent = label; });
}
function refreshButtons() {
  const play = mode === 'play';
  $('playLabel').textContent = play ? 'Stop' : 'Action!';
  $('playIcon').className = play ? 'sq' : 'tri';
  $('addBtn').disabled = play;
  $('binPanelBtn').disabled = play || panels.length < 2;
  $('newBtn').disabled = play;
  $('tip').textContent = play ? 'Sit back and watch your movie.'
    : panels.length < 2 ? 'This is panel 1 of your comic. Press Add panel, then move the actors to show what happens next.'
    : 'Tap a panel to change it. Press Action! to watch your comic come alive.';
  const sel = selected();
  $('who').textContent = sel ? 'You picked the ' + (ACTORS[sel.kind] || ACTORS.ghost).name + '.' : 'Tap an actor on the stage first.';
  $('sayInput').disabled = $('offBtn').disabled = !sel || play;
  for (const b of $('actChips').children) {
    b.disabled = !sel || play;
    b.textContent = actLabel(b.dataset.act, sel ? sel.kind : 'ghost');
    b.classList.toggle('on', !!sel && (sel.act || '') === b.dataset.act);
  }
  const others = sel && aims(sel) && !play ? scene().actors.filter((o) => o.id !== sel.id) : [];
  $('aimHint').hidden = $('aimChips').hidden = others.length === 0;
  $('aimChips').replaceChildren(...others.map((o) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (sel.aim === o.id ? ' on' : ''); b.textContent = nameOf(o.kind);
    b.addEventListener('click', () => { sel.aim = o.id; previews.set(sel.id, performance.now()); refreshButtons(); });
    return b;
  }));
  for (const b of $('whenChips').children) {
    b.disabled = !sel || play;
    b.classList.toggle('on', !!sel && String(sel.turn || 1) === b.dataset.turn);
  }
  if (document.activeElement !== $('sayInput')) $('sayInput').value = sel ? sel.say : '';
  if (document.activeElement !== $('planInput')) $('planInput').value = scene().plan || '';
  $('planInput').disabled = play;
  for (const b of $('teamChips').children) {
    b.disabled = !sel || play;
    b.classList.toggle('on', !!sel && (sel.team || '') === b.dataset.team);
  }
  for (const b of $('places').children) b.classList.toggle('on', b.dataset.place === scene().place);
  $('soundBtn').textContent = 'Sound: ' + (soundOn ? 'on' : 'off');
}

$('playBtn').addEventListener('click', () => (mode === 'play' ? stopPlaying() : action()));
$('addBtn').addEventListener('click', () => {
  if (panels.length >= MAX_PANELS) { $('tip').textContent = 'Your comic is full! ' + MAX_PANELS + ' panels is the most.'; return; }
  const copy = JSON.parse(JSON.stringify(scene()));
  copy.actors = copy.actors.filter((a) => a.act !== 'ko');   // knocked-out actors do not come back
  for (const a of copy.actors) { a.say = ''; a.act = ''; a.turn = 1; }
  copy.plan = '';
  panels.splice(cur + 1, 0, copy);
  cur++;
  renderStrip(); refreshButtons();
});
sureButton($('binPanelBtn'), 'Bin panel', () => {
  if (panels.length < 2) return;
  panels.splice(cur, 1);
  cur = Math.min(cur, panels.length - 1);
  renderStrip(); refreshButtons();
});
sureButton($('newBtn'), 'Start a new comic', () => {
  panels = [firstPanel()]; cur = 0; comicId = Date.now(); nextId = 3; selectedId = 1;
  $('nameInput').value = '';
  renderStrip(); refreshButtons();
});
$('soundBtn').addEventListener('click', () => { soundOn = !soundOn; if (!soundOn) hush(); refreshButtons(); });
$('sayInput').addEventListener('input', () => { const a = selected(); if (a) a.say = $('sayInput').value; });
for (const act of ACT_LIST) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.act = act;
  b.addEventListener('click', () => {
    const a = selected();
    if (!a) return;
    a.act = act;
    previews.set(a.id, performance.now());
    refreshButtons();
  });
  $('actChips').append(b);
}
for (const [team, label] of Object.entries(TEAMS)) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.team = team; b.textContent = label;
  b.addEventListener('click', () => {
    // An actor is on the same team in every panel of the comic.
    for (const panel of panels) for (const a of panel.actors) if (a.id === selectedId) a.team = team;
    panels.forEach((_, i) => drawThumb(i));
    refreshButtons();
  });
  $('teamChips').append(b);
}
$('planInput').addEventListener('input', () => {
  scene().plan = $('planInput').value;
  const cap = $('strip').children[cur] && $('strip').children[cur].querySelector('.cap');
  if (cap) cap.textContent = scene().plan;
});
TURNS.forEach((label, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.turn = String(i + 1); b.textContent = label;
  b.addEventListener('click', () => { const a = selected(); if (a) { a.turn = i + 1; refreshButtons(); } });
  $('whenChips').append(b);
});
$('offBtn').addEventListener('click', () => {
  const s = scene();
  s.actors = s.actors.filter((a) => a.id !== selectedId);
  selectedId = s.actors.length ? s.actors[s.actors.length - 1].id : 0;
  refreshButtons();
});

for (const [place, label] of Object.entries(PLACES)) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.place = place; b.textContent = label;
  b.addEventListener('click', () => { if (mode === 'play') return; scene().place = place; refreshButtons(); });
  $('places').append(b);
}
for (const [kind, actor] of Object.entries(ACTORS)) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'actor-btn';
  const icon = document.createElement('canvas'); icon.width = 48; icon.height = 48;
  drawSprite(icon.getContext('2d'), kind, 24, 48, 4);
  b.append(icon, actor.name);
  b.addEventListener('click', () => {
    if (mode === 'play') return;
    if (scene().actors.length >= MAX_ACTORS) { $('tip').textContent = 'The stage is full! Take one actor off first.'; return; }
    const a = { id: nextId++, kind, x: 120 + Math.random() * 400, y: 290 + Math.random() * 40, say: '', turn: 1, act: '' };
    scene().actors.push(a); selectedId = a.id;
    refreshButtons();
  });
  $('actors').append(b);
}

// ---- dragging actors with a finger or the mouse ----
let drag = null;
function stagePoint(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
}
canvas.addEventListener('pointerdown', (ev) => {
  if (mode === 'play') return;
  const p = stagePoint(ev);
  const half = actorSize * 6, tall = actorSize * 12;
  const hit = [...scene().actors].sort((a, b) => b.y - a.y).find((a) => Math.abs(p.x - a.x) <= half && p.y <= a.y + 6 && p.y >= a.y - tall);
  if (!hit) return;
  selectedId = hit.id;
  drag = { id: hit.id, dx: hit.x - p.x, dy: hit.y - p.y };
  canvas.setPointerCapture(ev.pointerId);
  refreshButtons();
});
canvas.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const a = scene().actors.find((o) => o.id === drag.id);
  if (!a) return;
  const p = stagePoint(ev);
  a.x = Math.round(Math.max(30, Math.min(W - 30, p.x + drag.dx)));
  a.y = Math.round(Math.max(110, Math.min(H - 6, p.y + drag.dy)));
});
const endDrag = () => { drag = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---- saved movies (kept in this browser only) ----
const goodPanels = (list) => Array.isArray(list) && list.length > 0 && list.every((p) => p && Array.isArray(p.actors));
function loadShows() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => s && (goodPanels(s.panels) || (Array.isArray(s.frames) && s.frames.length > 1))) : [];
  } catch { return []; }
}
function saveShows() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(shows)); } catch { /* the movie still plays, it just is not kept */ }
}
function openComic(list, id, name) {
  panels = JSON.parse(JSON.stringify(list)); cur = 0; comicId = id;
  nextId = 1 + Math.max(0, ...panels.flatMap((p) => p.actors.map((a) => a.id)));
  selectedId = panels[0].actors.length ? panels[0].actors[0].id : 0;
  $('nameInput').value = name || '';
  renderStrip();
}
// The comic you are in the middle of making is kept too, so it is still there next time.
function saveDraft() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ id: comicId, name: $('nameInput').value, panels })); } catch { /* not kept */ }
}
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d && goodPanels(d.panels)) openComic(d.panels, d.id || Date.now(), d.name);
  } catch { /* start fresh */ }
}
function renderShows() {
  $('shows').replaceChildren();
  $('noShows').hidden = shows.length > 0;
  for (const show of shows) {
    const li = document.createElement('li');
    const play = document.createElement('button');
    play.type = 'button'; play.className = 'name'; play.textContent = show.name;
    play.addEventListener('click', () => {
      if (mode === 'play') stopPlaying();
      if (show.panels) openComic(show.panels, show.id, show.name);
      startPlaying(show);
    });
    const bin = document.createElement('button');
    bin.type = 'button'; bin.className = 'small';
    bin.textContent = 'Bin';
    sureButton(bin, 'Bin', () => {
      shows = shows.filter((s) => s !== show);
      saveShows(); renderShows(); refreshButtons();
    });
    li.append(play, bin);
    $('shows').append(li);
  }
}

loadDraft();
renderStrip();
renderShows();
refreshButtons();
requestAnimationFrame(tick);
