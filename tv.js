// Mythcraft TV studio: put actors on a stage, press Record, move them about, then watch the show.

// ---- numbers you can change ----
const showSeconds = 20;   // how long one show can be
const actorSize = 7;      // how big the actors are
const jumpHeight = 45;    // how high an actor jumps

const W = 640, H = 360;
const FPS = 15;                 // pictures saved each second while recording
const MAX_ACTORS = 6;
const MAX_SHOWS = 6;
const STORE_KEY = 'mythcraft-tv-shows-v1';

// ---- the actors: each one is a little picture made of coloured squares ----
const COLOURS = {
  g: '#4caf50', d: '#2e7d32', y: '#ffd54f', w: '#f5f5f5', k: '#1b1b1b', r: '#e53935',
  s: '#cfd8dc', a: '#607d8b', b: '#1e88e5', n: '#ffcc99', m: '#90a4ae', c: '#4dd0e1',
  o: '#ff9800', e: '#e65100', p: '#f48fb1', v: '#7e57c2', t: '#795548',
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
};
const PLACES = { castle: 'Castle', forest: 'Forest', space: 'Space', sea: 'Under the sea' };

// ---- what is on the stage right now ----
const scene = {
  place: 'castle',
  actors: [
    { id: 1, kind: 'dragon', x: 200, y: 300, say: 'ROAR! Welcome to my show!', hop: -1e9 },
    { id: 2, kind: 'knight', x: 440, y: 300, say: '', hop: -1e9 },
  ],
};
let nextId = 3;
let selectedId = 1;
let mode = 'edit';        // 'edit', 'rec' or 'play'
let frames = [];          // the pictures of the show being recorded
let recStart = 0;
let playing = null;       // the show being played
let playStart = 0;
let shows = loadShows();
let lastShow = shows[0] || null;

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');

// ---- drawing ----
function drawSprite(c, kind, cx, footY, size) {
  const rows = ACTORS[kind].rows;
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
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const tryLine = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(tryLine).width > 190 && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = tryLine;
  }
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
  const h = lines.length * 20 + 12;
  const x = Math.max(4, Math.min(W - w - 4, cx - w / 2));
  const y = Math.max(4, topY - h - 12);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 8, y + h - 1); ctx.lineTo(cx, y + h + 10); ctx.lineTo(cx + 8, y + h - 1); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 8 + i * 20));
}

// Draw one picture of the show. `pic` looks like { place, actors: [{ kind, x, y, h, say }] }.
function drawPicture(pic, showSelected) {
  drawPlace(pic.place);
  const order = [...pic.actors].sort((p, q) => p.y - q.y);
  for (const a of order) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(a.x, a.y, actorSize * 5, actorSize, 0, 0, 7); ctx.fill();
    drawSprite(ctx, a.kind, a.x, a.y - a.h, actorSize);
    if (showSelected && a.id === selectedId) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.strokeRect(a.x - actorSize * 6 - 4, a.y - a.h - actorSize * 12 - 4, actorSize * 12 + 8, actorSize * 12 + 8);
      ctx.setLineDash([]);
    }
  }
  for (const a of order) if (a.say) drawBubble(a.say, a.x, a.y - a.h - actorSize * 12);
}

function drawCard(big, small) {
  ctx.fillStyle = '#0d0b1a'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f'; ctx.font = "800 44px 'Baloo 2', sans-serif"; ctx.fillText(big, W / 2, H / 2 - 14, W - 40);
  ctx.fillStyle = '#b9b3dc'; ctx.font = '800 18px Nunito, sans-serif'; ctx.fillText(small, W / 2, H / 2 + 34);
  ctx.textAlign = 'left';
}

// ---- taking pictures of the stage ----
function hopOffset(a, now) {
  const p = (now - a.hop) / 450;
  return p > 0 && p < 1 ? Math.sin(p * Math.PI) * jumpHeight : 0;
}
function takePicture(now) {
  return {
    place: scene.place,
    actors: scene.actors.map((a) => ({ id: a.id, kind: a.kind, x: Math.round(a.x), y: Math.round(a.y), h: Math.round(hopOffset(a, now)), say: a.say })),
  };
}
// The picture halfway between two saved pictures, so playback looks smooth.
function between(p, q, t) {
  return {
    place: p.place,
    actors: p.actors.map((a) => {
      const b = q.actors.find((o) => o.id === a.id);
      return b ? { ...a, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: a.h + (b.h - a.h) * t } : a;
    }),
  };
}

// ---- record and play ----
function startRecording() {
  mode = 'rec'; frames = []; recStart = performance.now();
  refreshButtons();
}
function stopRecording() {
  mode = 'edit';
  if (frames.length < 2) { refreshButtons(); return; }
  const name = $('nameInput').value.trim() || 'My show ' + (shows.length + 1);
  lastShow = { id: Date.now(), name, frames };
  shows.unshift(lastShow);
  shows = shows.slice(0, MAX_SHOWS);
  saveShows();
  $('nameInput').value = '';
  renderShows();
  startPlaying(lastShow);
}
function startPlaying(show) {
  playing = show; mode = 'play'; playStart = performance.now();
  refreshButtons();
}
function stopPlaying() { mode = 'edit'; playing = null; refreshButtons(); }

const TITLE_TIME = 1800, END_TIME = 1500;

function tick(now) {
  if (mode === 'rec') {
    const elapsed = (now - recStart) / 1000;
    while (frames.length < elapsed * FPS && frames.length < showSeconds * FPS) frames.push(takePicture(now));
    drawPicture(takePicture(now), true);
    setStatus('rec', 'REC ' + Math.min(showSeconds, elapsed).toFixed(0) + ' / ' + showSeconds, elapsed / showSeconds);
    if (elapsed >= showSeconds) stopRecording();
  } else if (mode === 'play') {
    const t = now - playStart;
    const showTime = (playing.frames.length / FPS) * 1000;
    if (t < TITLE_TIME) drawCard(playing.name, 'A Mythcraft TV show');
    else if (t < TITLE_TIME + showTime) {
      const f = ((t - TITLE_TIME) / 1000) * FPS;
      const i = Math.min(playing.frames.length - 1, Math.floor(f));
      const j = Math.min(playing.frames.length - 1, i + 1);
      drawPicture(between(playing.frames[i], playing.frames[j], f - i), false);
    } else if (t < TITLE_TIME + showTime + END_TIME) drawCard('The End', 'Directed by you');
    else stopPlaying();
    if (mode === 'play') setStatus('play', 'Now showing: ' + playing.name, Math.max(0, t - TITLE_TIME) / showTime);
  } else {
    drawPicture(takePicture(now), true);
    setStatus('', 'Getting ready', 0);
  }
  requestAnimationFrame(tick);
}

// ---- buttons and other controls ----
function setStatus(kind, text, fill) {
  $('status').className = 'status ' + kind;
  if ($('statusText').textContent !== text) $('statusText').textContent = text;
  $('bar').className = 'bar ' + kind;
  $('barFill').style.width = Math.max(0, Math.min(1, fill)) * 100 + '%';
}
function refreshButtons() {
  $('recLabel').textContent = mode === 'rec' ? 'Stop' : 'Record';
  $('recIcon').className = mode === 'rec' ? 'sq' : 'dot';
  $('recBtn').disabled = mode === 'play';
  $('playLabel').textContent = mode === 'play' ? 'Stop' : 'Play';
  $('playIcon').className = mode === 'play' ? 'sq' : 'tri';
  $('playBtn').disabled = mode === 'rec' || (mode === 'edit' && !lastShow);
  $('tip').textContent = mode === 'rec' ? 'Recording! Drag your actors, make them talk and jump.'
    : mode === 'play' ? 'Sit back and watch your show.'
    : 'Press Record. Then drag your actors around. Everything they do goes in the show.';
  const sel = selected();
  $('who').textContent = sel ? 'You picked the ' + ACTORS[sel.kind].name + '.' : 'Tap an actor on the stage first.';
  $('sayInput').disabled = $('jumpBtn').disabled = $('offBtn').disabled = !sel || mode === 'play';
  if (document.activeElement !== $('sayInput')) $('sayInput').value = sel ? sel.say : '';
  for (const b of $('places').children) b.classList.toggle('on', b.dataset.place === scene.place);
}
const selected = () => scene.actors.find((a) => a.id === selectedId);

$('recBtn').addEventListener('click', () => (mode === 'rec' ? stopRecording() : startRecording()));
$('playBtn').addEventListener('click', () => (mode === 'play' ? stopPlaying() : lastShow && startPlaying(lastShow)));
$('sayInput').addEventListener('input', () => { const a = selected(); if (a) a.say = $('sayInput').value; });
$('jumpBtn').addEventListener('click', () => { const a = selected(); if (a) a.hop = performance.now(); });
$('offBtn').addEventListener('click', () => {
  scene.actors = scene.actors.filter((a) => a.id !== selectedId);
  selectedId = scene.actors.length ? scene.actors[scene.actors.length - 1].id : 0;
  refreshButtons();
});

for (const [place, label] of Object.entries(PLACES)) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.place = place; b.textContent = label;
  b.addEventListener('click', () => { scene.place = place; refreshButtons(); });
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
    if (scene.actors.length >= MAX_ACTORS) { $('tip').textContent = 'The stage is full! Take one actor off first.'; return; }
    const a = { id: nextId++, kind, x: 120 + Math.random() * 400, y: 290 + Math.random() * 40, say: '', hop: performance.now() };
    scene.actors.push(a); selectedId = a.id;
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
  const hit = [...scene.actors].sort((a, b) => b.y - a.y).find((a) => Math.abs(p.x - a.x) <= half && p.y <= a.y + 6 && p.y >= a.y - tall);
  if (!hit) return;
  selectedId = hit.id;
  drag = { id: hit.id, dx: hit.x - p.x, dy: hit.y - p.y };
  canvas.setPointerCapture(ev.pointerId);
  refreshButtons();
});
canvas.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const a = scene.actors.find((o) => o.id === drag.id);
  if (!a) return;
  const p = stagePoint(ev);
  a.x = Math.max(30, Math.min(W - 30, p.x + drag.dx));
  a.y = Math.max(110, Math.min(H - 6, p.y + drag.dy));
});
const endDrag = () => { drag = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---- saved shows (kept in this browser only) ----
function loadShows() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => s && Array.isArray(s.frames) && s.frames.length > 1) : [];
  } catch { return []; }
}
function saveShows() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(shows)); } catch { /* the show still plays, it just is not kept */ }
}
function renderShows() {
  $('shows').replaceChildren();
  $('noShows').hidden = shows.length > 0;
  for (const show of shows) {
    const li = document.createElement('li');
    const play = document.createElement('button');
    play.type = 'button'; play.className = 'name'; play.textContent = show.name;
    play.addEventListener('click', () => { if (mode !== 'rec') { lastShow = show; startPlaying(show); } });
    const bin = document.createElement('button');
    bin.type = 'button'; bin.className = 'bin'; bin.textContent = 'Bin';
    bin.addEventListener('click', () => {
      if (!bin.classList.contains('sure')) { bin.classList.add('sure'); bin.textContent = 'Sure?'; return; }
      shows = shows.filter((s) => s !== show);
      if (lastShow === show) lastShow = shows[0] || null;
      if (playing === show) stopPlaying();
      saveShows(); renderShows(); refreshButtons();
    });
    li.append(play, bin);
    $('shows').append(li);
  }
}

renderShows();
refreshButtons();
requestAnimationFrame(tick);
