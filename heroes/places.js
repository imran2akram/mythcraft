// places.js: special monsters, traps, weather, the world map and the level maker.

// ---------- special monsters ----------

KINDS.mini.bar = true;
KINDS.boss.bar = true;
KINDS.hydra      = { r: 34, hp: 30, speed: 55, dmg: 1, bar: true };
KINDS.medusa     = { r: 20, hp: 14, speed: 55, dmg: 1 };
KINDS.bull       = { r: 28, hp: 16, speed: 60, dmg: 2 };
KINDS.mummy      = { r: 17, hp: 7, speed: 70, dmg: 0 };
KINDS.frost      = { r: 30, hp: 16, speed: 40, dmg: 2 };
KINDS.kraken     = { r: 42, hp: 40, speed: 0, dmg: 0, bar: true };
KINDS.rocker     = { r: 26, hp: 12, speed: 35, dmg: 2 };
KINDS.firebird   = { r: 16, hp: 8, speed: 230, dmg: 1 };
KINDS.shadow     = { r: 14, hp: 4, speed: 120, dmg: 1 };
KINDS.tiny       = { r: 6, hp: 1, speed: 150, dmg: 1 };
KINDS.copy       = { r: 14, hp: 14, speed: 200, dmg: 1 };
KINDS.thief      = { r: 12, hp: 4, speed: 170, dmg: 0 };
KINDS.ant        = { r: 10, hp: 3, speed: 100, dmg: 1, team: 'red' };
KINDS.beetle     = { r: 12, hp: 4, speed: 85, dmg: 1, team: 'blue' };
KINDS.sphinx     = { r: 34, hp: 28, speed: 70, dmg: 1, bar: true };
KINDS.shadowking = { r: 46, hp: 70, speed: 60, dmg: 2, bar: true };
KINDS.tagger     = { r: 14, hp: 9999, speed: 150, dmg: 0 };

var SPECIAL_LOOKS = {
  hydra:      { name: 'Growing Hydra', color: '#3f9f6f' },
  medusa:     { name: 'Medusa', color: '#7fae5f' },
  bull:       { name: 'Charging Bull Man', color: '#8a3b2a', horns: true, style: 'charge' },
  mummy:      { name: 'Wrapping Mummy', color: '#e6dcb8' },
  frost:      { name: 'Ice Giant', color: '#8fd3f4', horns: true },
  kraken:     { name: 'The Kraken', color: '#8f4fa8' },
  rocker:     { name: 'Rock Thrower', color: '#c9853f', oneEye: true },
  firebird:   { name: 'Fire Bird', color: '#ff7a2b', wings: true },
  shadow:     { name: 'Shadow Sneak', color: '#2a2438' },
  tiny:       { name: 'Tiny Swarmer', color: '#444444' },
  copy:       { name: 'Copycat', color: '#444444' },
  thief:      { name: 'Coin Thief', color: '#6a7f3f', ears: true },
  ant:        { name: 'Red Ant', color: '#d9482b' },
  beetle:     { name: 'Blue Beetle', color: '#3f6fe0' },
  sphinx:     { name: 'The Riddle Sphinx', color: '#d9b45a', ears: true, style: 'shoot', shot: '#f2d98a' },
  shadowking: { name: 'The Shadow King', color: '#4a2f6a', horns: true, style: 'shoot', shot: '#c9a0ff' },
  tagger:     { name: 'Red team', color: '#d9482b', skin: '#f1c27d', hair: '#2b1b10', shirt: '#d9482b', style: 'Short' }
};

// Special monsters do their own tricks here.
// Give back true if the monster has done all its own moving.
function special(m, dt, tgt) {
  var k = m.kind, i;
  var a = Math.atan2(tgt.y - m.y, tgt.x - m.x);
  m.t += dt;
  var own = special2(m, dt, tgt, a);    // the newer monsters (round2b.js)
  if (own !== undefined) return own;
  if (k === 'hydra') {
    // one spit for every head
    if (m.t > 2.6) {
      m.t = 0;
      for (i = 0; i < m.heads; i++) {
        var sa = a + (i - (m.heads - 1) / 2) * 0.3;
        badShots.push({ x: m.x, y: m.y, vx: Math.cos(sa) * 210, vy: Math.sin(sa) * 210, r: 8, color: '#9fe86f' });
      }
    }
    return false;
  }
  if (k === 'medusa') {
    // do not look at her while her eyes glow!
    m.glow = (m.t % 4) < 2;
    if (m.glow && p.invis <= 0 && p.stoneSafe <= 0 && dist(m, p) < 280) {
      var toHer = Math.atan2(m.y - p.y, m.x - p.x);
      var off = Math.abs(Math.atan2(Math.sin(toHer - p.facing), Math.cos(toHer - p.facing)));
      if (off < 0.6) { p.stone = 1.3; p.stoneSafe = 4; shout(p, 'I am a statue!'); }
    }
    return false;
  }
  if (k === 'mummy') {
    if (m.wait <= 0 && p.invis <= 0 && heroNear(m, m.r + 15)) { m.wait = 5; p.wrapped = 2.5; shout(p, 'Mmmph!'); }
    return false;
  }
  if (k === 'frost') {
    if (m.t > 3) {
      m.t = 0;
      badShots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 10, color: '#bfeaff', ice: true });
    }
    return false;
  }
  if (k === 'kraken') {
    // its arms pop up where you are standing
    if (m.t > 1.8) { m.t = 0; hazards.push({ type: 'arm', x: tgt.x, y: tgt.y, t: 0.9, r: 30 }); }
    return true;
  }
  if (k === 'rocker') {
    if (m.t > 2.6) { m.t = 0; hazards.push({ type: 'rockfall', x: tgt.x, y: tgt.y, t: 1, r: 36 }); }
    return false;
  }
  if (k === 'firebird') {
    // it swoops in straight lines and leaves fire behind
    if (m.fly === undefined || m.t > 2.2) { m.t = 0; m.fly = a; }
    m.x += Math.cos(m.fly) * m.speed * dt;
    m.y += Math.sin(m.fly) * m.speed * dt;
    m.drop = (m.drop || 0) - dt;
    if (m.drop <= 0 && m.x > 0 && m.x < W && m.y > 0 && m.y < H) {
      m.drop = 0.3;
      hazards.push({ type: 'fire', x: m.x, y: m.y, r: 15, life: 2.5 });
    }
    touchHero(m, tgt);
    return true;
  }
  if (k === 'copy') {
    // it stands on the other side of the screen and copies you
    var gx = W - p.x, gy = H - p.y, d = Math.hypot(gx - m.x, gy - m.y);
    if (d > 4) { m.x += (gx - m.x) / d * Math.min(d, m.speed * dt); m.y += (gy - m.y) / d * Math.min(d, m.speed * dt); }
    if (p.swing > 0.17 && m.wait <= 0) {
      m.wait = 1;
      var ca = Math.atan2(p.y - m.y, p.x - m.x);
      badShots.push({ x: m.x, y: m.y, vx: Math.cos(ca) * 260, vy: Math.sin(ca) * 260, r: 8, color: '#666666' });
    }
    touchHero(m, tgt);
    return true;
  }
  if (k === 'thief') {
    if (m.got === undefined) {
      m.x += Math.cos(a) * m.speed * dt; m.y += Math.sin(a) * m.speed * dt;
      if (p.invis <= 0 && dist(m, p) < m.r + 14) {
        m.got = Math.min(5, p.coins);
        p.coins -= m.got;
        toast(m.got ? 'A thief took ' + m.got + ' coins! Get him!' : 'The thief found no coins. Ha!');
      }
    } else {
      // run for the edge with the loot
      m.x += (m.x < W / 2 ? -1 : 1) * m.speed * 0.7 * dt;
      if (m.x < -30 || m.x > W + 30) m.gone = true;
    }
    return true;
  }
  if (k === 'tagger') {
    var chase = p.x > W / 2 - 40;
    var goal = chase ? p : { x: m.hx, y: m.hy + Math.sin(clock * 1.5 + m.hx) * 90 };
    var gd = Math.hypot(goal.x - m.x, goal.y - m.y);
    if (gd > 4) { m.x += (goal.x - m.x) / gd * (chase ? 150 : 110) * dt; m.y += (goal.y - m.y) / gd * (chase ? 150 : 110) * dt; }
    if (m.wait <= 0 && dist(m, p) < 26) {
      p.x = 70; p.y = H / 2;
      place.held = false;
      monsters.forEach(function (o) { o.wait = 1.2; });
      toast('Tagged! Back to your base.');
    }
    return true;
  }
  return false;
}

// Shadow monsters are nearly see-through until they get close.
function monsterAlpha(m) {
  var own = alpha2(m);
  if (own !== undefined) return own;
  if (m.kind !== 'shadow') return 1;
  return m.flash > 0 || dist(m, p) < 95 || p.buddy === 'owl' ? 0.9 : 0.12;
}

// Some monsters are drawn as people. true means "I drew it, you can stop".
function drawSpecial(m) {
  if (drawSpecial2(m)) return true;
  if (m.kind === 'tagger') { drawHero(ctx, m.x, m.y, m.look, 0, 0, 1, clock * 10, 'none'); return true; }
  if (m.kind === 'copy') {
    drawHero(ctx, m.x, m.y, { skin: m.flash > 0 ? '#fff' : '#555', hair: '#222', shirt: '#222', style: hero.style, hat: hero.hat, cape: '' }, p.facing + Math.PI, p.swing, 1, p.walk, p.weapon);
    return true;
  }
  return false;
}

// Extra bits drawn on top of a monster's round body.
function drawExtras(m, c) {
  var r = m.r, i;
  if (m.kind === 'medusa') {
    c.strokeStyle = '#3f8f3f'; c.lineWidth = 3;
    for (i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(i * 6, -r * 0.8);
      c.lineTo(i * 8 + Math.sin(clock * 6 + i) * 4, -r * 1.5); c.stroke();
    }
    if (m.glow) {
      c.strokeStyle = '#fff36a'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, -r * 0.2, r * 0.75, 0, 7); c.stroke();
    }
  }
  if (m.kind === 'hydra') {
    for (i = 0; i < m.heads; i++) {
      var ha = -Math.PI / 2 + (i - (m.heads - 1) / 2) * 0.6;
      var hx = Math.cos(ha) * r * 1.25, hy = Math.sin(ha) * r * 1.25 + Math.sin(clock * 5 + i) * 3;
      c.fillStyle = m.flash > 0 ? '#fff' : m.look.color;
      c.beginPath(); c.arc(hx, hy, r * 0.38, 0, 7); c.fill();
      c.fillStyle = '#222';
      c.beginPath(); c.arc(hx, hy - 2, r * 0.08, 0, 7); c.fill();
    }
  }
  if (m.kind === 'mummy') {
    c.strokeStyle = '#b8a878'; c.lineWidth = 2;
    for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-r * 0.9, i * 7 + 3); c.lineTo(r * 0.9, i * 7 + 7); c.stroke(); }
  }
  if (m.kind === 'thief' && m.got !== undefined) {
    c.fillStyle = '#a8702f';
    c.beginPath(); c.arc(-r, -r * 0.6, 9, 0, 7); c.fill();
  }
  drawExtras2(m, c);
  if (m.form2) {
    // angry eyebrows for the second form
    c.strokeStyle = '#d00'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-r * 0.6, -r * 0.6); c.lineTo(-r * 0.15, -r * 0.4); c.stroke();
    c.beginPath(); c.moveTo(r * 0.6, -r * 0.6); c.lineTo(r * 0.15, -r * 0.4); c.stroke();
  }
}

// ---------- lava, spikes and other things that hurt ----------

var stormT = 2;

function updateHazards(dt) {
  var fly = p.riding || p.dash > 0 || p.roll > 0;   // flying heroes miss the floor traps
  hazards = hazards.filter(function (h) {
    var on = heroNear(h, h.r);
    if (h.type === 'lava') {
      if (on && !fly) hurtHero(1);
    } else if (h.type === 'hole') {
      if (dist(h, p) < h.r * 0.8 && !fly) {
        hurtHero(1);
        p.x = W / 2; p.y = H / 2; p.vx = 0; p.vy = 0;
        toast('Whoops! You fell through the cloud.');
      }
    } else if (h.type === 'spike') {
      h.t += dt;
      h.up = (h.t % 3) > 1.9;
      if (h.up && on && !fly) hurtHero(1);
    } else if (h.type === 'arrow') {
      h.t -= dt;
      if (h.t <= 0) {
        h.t = 2.4;
        badShots.push({ x: h.x, y: h.y, vx: h.dx * 260, vy: 0, r: 6, color: '#8a5a2b' });
      }
    } else if (h.type === 'roll') {
      h.x += h.vx * dt;
      if (h.x > W + 80 || h.x < -80) { h.vx = -h.vx; h.y = 80 + Math.random() * (H - 160); }
      if (on) hurtHero(1);
    } else if (h.type === 'fire') {
      h.life -= dt * (weather === 'rain' ? 3 : 1);
      if (on && !fly) hurtHero(1);
      return h.life > 0;
    } else {
      // arms, falling rocks and lightning: a warning first, then BANG
      h.t -= dt;
      if (h.t <= 0 && !h.hit) {
        h.hit = true;
        if (on) hurtHero(1);
        if (h.type === 'bolt') {
          effects.push({ type: 'zap', x: h.x, y: h.y, life: 0.25 });
          monsters.slice().forEach(function (m) { if (dist(m, h) < h.r + m.r) hurtMonster(m, 2, 100); });
        }
        shake = Math.max(shake, 0.15);
      }
      return h.t > -0.4;
    }
    return true;
  });
  // in a storm, lightning hits monsters and heroes
  if (weather === 'storm') {
    stormT -= dt;
    if (stormT <= 0) {
      stormT = 2.2;
      var aim = monsters.length && Math.random() < 0.7 ? monsters[Math.floor(Math.random() * monsters.length)] : { x: p.x + Math.random() * 200 - 100, y: p.y + Math.random() * 200 - 100 };
      hazards.push({ type: 'bolt', x: aim.x, y: aim.y, t: 0.9, r: 34 });
    }
  }
  // the cage opens when the monsters are gone and you walk up to it
  if (cage && !cage.open && !queue.length && !monsters.length && !inSecret && heroNear(cage, 46)) {
    cage.open = true;
    p.taken = -1;
    p.gems += 3;
    award('rescue');
    toast('You saved ' + myth.friends[cage.who] + '! Prize: 3 gems.');
  }
}

function drawHazard(h) {
  var c = ctx;
  if (h.type === 'lava') {
    c.fillStyle = '#ff6a1f'; c.beginPath(); c.arc(h.x, h.y, h.r, 0, 7); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(h.x + Math.sin(clock * 2 + h.x) * 5, h.y, h.r * 0.5, 0, 7); c.fill();
  } else if (h.type === 'hole') {
    c.fillStyle = '#5fa8e8'; c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.7, 0, 0, 7); c.fill();
  } else if (h.type === 'spike') {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(h.x, h.y, h.r, 0, 7); c.fill();
    var tall = h.up ? 18 : (h.t % 3) > 1.3 ? 6 : 0;
    c.fillStyle = '#d9dde6';
    for (var i = -1; i <= 1; i++) {
      c.beginPath(); c.moveTo(h.x + i * 10 - 5, h.y + 6); c.lineTo(h.x + i * 10, h.y + 6 - tall); c.lineTo(h.x + i * 10 + 5, h.y + 6); c.fill();
    }
  } else if (h.type === 'arrow') {
    c.fillStyle = '#4a3a2a'; c.fillRect(h.x - 8, h.y - 12, 16, 24);
  } else if (h.type === 'roll') {
    c.fillStyle = '#8a8478'; c.beginPath(); c.arc(h.x, h.y, h.r, 0, 7); c.fill();
    c.strokeStyle = '#5a554c'; c.lineWidth = 3;
    c.beginPath(); c.arc(h.x, h.y, h.r * 0.6, clock * 5, clock * 5 + 2); c.stroke();
  } else if (h.type === 'fire') {
    c.fillStyle = '#ff8a2b';
    c.beginPath(); c.moveTo(h.x - 10, h.y + 8); c.lineTo(h.x, h.y - 14 + Math.sin(clock * 12 + h.x) * 4); c.lineTo(h.x + 10, h.y + 8); c.fill();
  } else if (h.t > 0) {
    // the warning ring
    c.strokeStyle = 'rgba(220,30,30,0.8)'; c.lineWidth = 3;
    c.beginPath(); c.arc(h.x, h.y, h.r * (1 - h.t * 0.3), 0, 7); c.stroke();
  } else if (h.type === 'arm') {
    c.strokeStyle = '#8f4fa8'; c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.moveTo(h.x, h.y + 10); c.quadraticCurveTo(h.x + 20, h.y - 30, h.x - 6, h.y - 54); c.stroke();
  } else if (h.type === 'rockfall') {
    c.fillStyle = '#8a8478'; c.beginPath(); c.arc(h.x, h.y, 26, 0, 7); c.fill();
  }
}

// Draws everything that sits on the ground.
function drawGround() {
  var c = ctx;
  if (inSecret) {
    c.fillStyle = '#2a1f16'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#6a543a'; c.fillRect(195, 120, 410, 280);
    c.fillStyle = '#2a1f16'; c.fillRect(370, 396, 60, 12);
    c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Secret room! The way out is at the bottom.', W / 2, 440);
    c.textAlign = 'left';
    chests.forEach(drawChest);
    return;
  }
  if (place && place.draw) place.draw(c);
  hazards.forEach(drawHazard);
  if (secretWall) {
    c.fillStyle = secretWall.broken ? '#2a1f16' : '#8a8478';
    roundBox(c, secretWall.x - 24, secretWall.y - 22, 48, 40, 10); c.fill();
    if (!secretWall.broken) {
      c.strokeStyle = '#3a352c'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(secretWall.x - 10, secretWall.y - 16); c.lineTo(secretWall.x + 2, secretWall.y - 2); c.lineTo(secretWall.x - 6, secretWall.y + 12); c.stroke();
      c.beginPath(); c.moveTo(secretWall.x + 2, secretWall.y - 2); c.lineTo(secretWall.x + 14, secretWall.y + 4); c.stroke();
    }
  }
  chests.forEach(drawChest);
  if (cage) {
    if (!cage.open) drawHero(c, cage.x, cage.y, FRIEND_LOOKS[cage.who], 1.2, 0, 1, 0, 'none');
    c.strokeStyle = '#4a4a55'; c.lineWidth = 4;
    for (var i = -2; i <= 2; i++) {
      if (cage.open && i > -2) continue;
      c.beginPath(); c.moveTo(cage.x + i * 11, cage.y - 34); c.lineTo(cage.x + i * 11, cage.y + 30); c.stroke();
    }
    c.strokeRect(cage.x - 26, cage.y - 34, 52, 64);
    if (!cage.open) drawBubble(c, monsters.length || queue.length ? 'Help!' : 'Let me out!', cage.x, cage.y - 48);
  }
  if (place && place.things) place.things(c);
}

function groundColour(info) {
  if (inMaze) return '#7d7788';
  if (inMarket) return '#a8d88a';
  if (inCamp) return '#8fcf7f';
  if (place) return place.ground;
  return info.ground;
}

function placeTitle(info) {
  if (inSecret) return 'Secret room';
  if (inMaze) return myth.maze;
  if (inMarket) return inFair ? 'The Fun Fair' : myth.camp + ' village';
  if (inCamp) return myth.camp;
  if (place) return place.name;
  return 'Level ' + (level + 1) + ': ' + info.title;
}

// ---------- the places on the world map ----------

// Puts some round hazards on the ground, away from the middle where you start.
function scatter(type, count, small, big) {
  for (var i = 0; i < count; i++) {
    var spot;
    do { spot = { x: 70 + Math.random() * (W - 140), y: 80 + Math.random() * (H - 150) }; } while (Math.hypot(spot.x - W / 2, spot.y - H / 2) < 120);
    hazards.push({ type: type, x: spot.x, y: spot.y, r: small + Math.random() * (big - small), t: Math.random() * 3 });
  }
}

function flagAt(c, x, y, color) {
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y + 16); c.lineTo(x, y - 22); c.stroke();
  c.fillStyle = color;
  c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x + 20, y - 15); c.lineTo(x, y - 8); c.fill();
}

var PLACES = [
  { id: 'volcano', name: 'Fire Mountain', blurb: 'Lava pools and fire birds.', ground: '#6a3a30', lightText: true,
    story: 'The ground is hot and the pools are hotter. Do NOT step in the orange stuff. A grumpy bull man lives here too.',
    wave: { firebird: 2, bull: 1, mid: 4 },
    setup: function () { scatter('lava', 7, 26, 42); } },
  { id: 'sea', name: 'Under the Sea', blurb: 'Swim with a hydra. Floaty!', ground: '#2f6f9f', floaty: true, lightText: true,
    story: 'I am holding my breath. Moving feels slow and floaty down here. Something with too many heads is waiting.',
    wave: { small: 6, hydra: 1 },
    draw: function (c) {
      c.fillStyle = 'rgba(255,255,255,0.25)';
      for (var i = 0; i < 14; i++) { c.beginPath(); c.arc((i * 61) % W, H - ((clock * 40 + i * 83) % H), 4 + i % 4, 0, 7); c.fill(); }
    } },
  { id: 'cloud', name: 'Cloud Kingdom', blurb: 'Windy, with holes to fall in.', ground: '#e8f2ff', wind: true,
    story: 'I am walking on clouds! The wind keeps shoving me. And there are holes. It is a long way down.',
    wave: { rocker: 2, small: 8 },
    setup: function () { this.windA = 0; this.windT = 3; scatter('hole', 5, 30, 40); },
    draw: function (c) {
      c.strokeStyle = 'rgba(120,150,200,0.5)'; c.lineWidth = 2;
      for (var i = 0; i < 8; i++) {
        var x = (i * 113 + clock * 90 * Math.cos(this.windA) + 8000) % W, y = (i * 67 + clock * 90 * Math.sin(this.windA) + 8000) % H;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(this.windA) * 26, y - Math.sin(this.windA) * 26); c.stroke();
      }
    } },
  { id: 'ice', name: 'Slippy Ice Lake', blurb: 'You slide everywhere.', ground: '#dff3ff', slide: true,
    story: 'The whole lake is frozen. My feet go one way and I go the other. The ice giants think it is very funny.',
    wave: { frost: 2, mid: 4 },
    draw: function (c) {
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
      for (var i = 0; i < 9; i++) { c.beginPath(); c.moveTo((i * 97) % W, (i * 59) % H); c.lineTo((i * 97) % W + 40, (i * 59) % H + 14); c.stroke(); }
    } },
  { id: 'pyramid', name: 'Trap Pyramid', blurb: 'Spikes, arrows, rolling rocks.', ground: '#c9a85a',
    story: 'This pyramid is full of traps. Spikes pop up. Arrows fly out of the walls. A giant rock rolls about. Who builds this stuff?',
    wave: { mummy: 5, mid: 3 },
    setup: function () {
      scatter('spike', 6, 20, 22);
      hazards.push({ type: 'arrow', x: 8, y: 150, dx: 1, t: 1, r: 0 });
      hazards.push({ type: 'arrow', x: W - 8, y: 350, dx: -1, t: 2, r: 0 });
      hazards.push({ type: 'roll', x: -60, y: 250, vx: 150, r: 26 });
      if (this.fight) spawn('sphinx', 400, 80);
    } },
  { id: 'cave', name: 'Pitch Black Cave', blurb: 'Dark. Find torches to see.', ground: '#5a5466', dark: true, lightText: true,
    story: 'I can not see my own feet. There are torches lying about. Each one I pick up lets me see a bit further. Something is sneaking around.',
    wave: { shadow: 5, small: 6, thief: 1 },
    setup: function () {
      for (var i = 0; i < 3; i++) pickups.push({ type: 'torch', x: 80 + Math.random() * (W - 160), y: 80 + Math.random() * (H - 160) });
    } },
  { id: 'boat', name: 'The Wobbly Boat', blurb: 'A rocking boat and a Kraken.', ground: '#2f6f9f', boat: true, lightText: true,
    story: 'I am on a boat and it will not stop rocking. Monsters climb over the sides. And a Kraken keeps poking its arms up through the deck!',
    wave: { small: 8, mid: 3 },
    setup: function () { spawn('kraken', 400, 92); },
    draw: function (c) {
      var rock = Math.sin(clock * 1.3) * 6;
      c.fillStyle = '#8a5a2b'; roundBox(c, 140 + rock, 110, 520, 280, 40); c.fill();
      c.strokeStyle = '#6b4a2b'; c.lineWidth = 2;
      for (var i = 1; i < 7; i++) { c.beginPath(); c.moveTo(150 + rock, 110 + i * 40); c.lineTo(650 + rock, 110 + i * 40); c.stroke(); }
    } },
  { id: 'tree', name: 'The Giant Tree', blurb: 'Climb three branches. Bugs!', ground: '#8a6a3f', tree: true, many: true,
    story: 'This tree goes up into the sky. I have to climb three branches. It is full of bugs, and the red ants and blue beetles HATE each other.',
    wave: {},
    setup: function () { this.floor = 1; treeWave(1); },
    draw: function (c) {
      c.fillStyle = '#3f8f4f';
      for (var i = 0; i < 10; i++) { c.beginPath(); c.arc(i * 90, i % 2 ? 0 : H, 60, 0, 7); c.fill(); }
    },
    things: function (c) {
      c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('Branch ' + this.floor + ' of 3', W / 2, H - 10);
      if (this.ladder) {
        c.strokeStyle = '#4a2f1a'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(388, 20); c.lineTo(388, 80); c.moveTo(412, 20); c.lineTo(412, 80); c.stroke();
        for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(388, 30 + i * 14); c.lineTo(412, 30 + i * 14); c.stroke(); }
        c.fillText('Climb up!', W / 2, 100);
      }
      c.textAlign = 'left';
    } },
  { id: 'under', name: 'The Underworld', blurb: 'Spooky. A king with two shapes.', ground: '#3a2a4a', lightText: true,
    story: 'It is gloomy down here. A copycat copies everything I do. A lady has snakes for hair. And the Shadow King changes shape when he gets cross.',
    wave: { mid: 4, medusa: 1, copy: 1 },
    last: 'shadowking',
    setup: function () { scatter('spike', 4, 20, 22); scatter('lava', 3, 22, 30); } },
  { id: 'race', name: 'The Great Race', blurb: 'Grab six flags before time runs out.', ground: '#7fc97f', race: true,
    story: 'Six flags. Forty-five seconds. Monsters chasing me the whole way. Ready, steady, GO!',
    wave: {},
    setup: function () {
      this.flags = [[150, 100], [650, 110], [400, 250], [140, 400], [660, 400], [400, 70]];
      this.at = 0; this.time = 45; this.chase = 1;
    },
    things: function (c) {
      for (var i = this.at; i < this.flags.length; i++) flagAt(c, this.flags[i][0], this.flags[i][1], i === this.at ? '#ffd84a' : 'rgba(255,255,255,0.5)');
      c.fillStyle = 'rgba(0,0,0,0.7)'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('Time: ' + Math.ceil(this.time) + '   Flags: ' + this.at + ' of 6', W / 2, H - 12);
      c.textAlign = 'left';
    } }
];

// Capture the flag is a game you play at camp. Nobody gets hurt.
var FLAG_GAME = { id: 'ctf', name: 'Capture the flag', ground: '#7fc97f', mini: true, wave: {},
  story: 'Sneak into the red half, grab the red flag and run it back to your blue base. If a red player tags you, you go back to the start.',
  setup: function () {
    this.held = false;
    [[520, 120], [520, 380], [660, 200], [660, 320]].forEach(function (s) {
      var m = spawn('tagger', s[0], s[1]);
      m.hx = s[0]; m.hy = 250;
    });
  },
  things: function (c) {
    c.fillStyle = 'rgba(217,72,43,0.18)'; c.fillRect(W / 2, 0, W / 2, H);
    c.fillStyle = 'rgba(63,143,224,0.3)'; c.beginPath(); c.arc(70, H / 2, 46, 0, 7); c.fill();
    flagAt(c, 40, H / 2, '#3f8fe0');
    if (this.held) flagAt(c, p.x + 14, p.y - 20, '#d9482b');
    else flagAt(c, 740, H / 2, '#d9482b');
    c.fillStyle = 'rgba(0,0,0,0.7)'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(this.held ? 'You have the flag! Run back to your base!' : 'Grab the red flag!', W / 2, H - 12);
    c.textAlign = 'left';
  } };

function treeWave(floor) {
  var wave = floor === 1 ? { tiny: 22 } : floor === 2 ? { ant: 6, beetle: 6 } : { big: 2, tiny: 14 };
  fillQueue(wave);
}

function fillQueue(wave, last) {
  queue = [];
  Object.keys(wave).forEach(function (kind) {
    for (var i = 0; i < wave[kind]; i++) queue.push(kind);
  });
  shuffle(queue);
  if (last) queue.unshift(last);    // the last one out of the queue is the boss
}

function goStory() {
  if (level === WAVES.length - 1 && !p.spyDone) spyScreen();
  else storyScreen();
}

function mapScreen(page) {
  worldMapScreen(page);    // paged, in round2c.js
}

function placeIntro(pl) {
  if (pl.id === 'pyramid') { riddleScreen(pl); return; }
  show([
    el('h2', pl.name),
    el('p', pl.story),
    row([button('Go!', 'big', function () { startPlace(pl); }), button('Back', '', mapScreen)])
  ]);
}

// The Sphinx guards the pyramid. Get her riddle right and she lets you in.
function riddleScreen(pl) {
  var riddle = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  var cards = riddle.answers.map(function (text, i) {
    return button(text, 'card', function () {
      var right = i === riddle.right;
      pl.fight = !right;
      if (right) { p.gems += 1; award('riddle'); }
      show([
        el('h2', right ? 'Correct!' : 'Wrong!'),
        el('p', right ? 'The Sphinx smiles and steps aside. Prize: 1 gem.' : 'The Sphinx is cross. Now you have to fight her as well!'),
        el('p', pl.story),
        button('Go!', 'big', function () { startPlace(pl); })
      ]);
    });
  });
  show([
    el('h2', 'The Sphinx blocks the door'),
    el('p', '"Answer my riddle," she purrs. "' + riddle.q + '"'),
    row(cards),
    button('Back', '', mapScreen)
  ]);
}

function startPlace(pl) {
  clearArena();
  place = pl;
  p.x = pl.mini ? 70 : W / 2; p.y = H / 2;
  p.hp = p.maxHp;
  p.fights += 1;
  fillQueue(pl.wave, pl.last);
  spawnTimer = 1;
  clearTimer = 0;
  for (var i = 0; i < 20; i++) decor.push({ x: Math.random() * W, y: Math.random() * H, r: 6 + Math.random() * 18 });
  if (pl.setup) pl.setup();
  addFurniture(pl.furniture);    // things on the floor, if the place asks for them
  if (!pl.mini) addHelpers();
  buildPowerBar();
  hideScreen();
  playing = true;
}

function placeTick(dt) {
  if (place.tick && place.tick(dt)) return;    // places that have their own clock (round2c.js)
  if (place.wind) {
    place.windT -= dt;
    if (place.windT <= 0) { place.windT = 4; place.windA = Math.random() * 6.28; }
  }
  if (place.mini) {
    if (!place.held && dist(p, { x: 740, y: H / 2 }) < 30) place.held = true;
    if (place.held && p.x < 100) placeWinScreen();
    return;
  }
  if (place.race) {
    place.time -= dt;
    place.chase -= dt;
    if (place.chase <= 0 && monsters.length < 4) { place.chase = 2.5; spawn('small'); }
    var f = place.flags[place.at];
    if (heroNear({ x: f[0], y: f[1] }, 32)) { place.at += 1; beep(700, 0.1); }
    if (place.at >= place.flags.length) placeWinScreen();
    else if (place.time <= 0) placeLostScreen();
    return;
  }
  if (queue.length || monsters.length) return;
  if (place.tree && place.floor < 3) {
    place.ladder = true;
    if (heroNear({ x: 400, y: 50 }, 34)) {
      place.floor += 1;
      place.ladder = false;
      treeWave(place.floor);
      p.y = H - 60;
    }
    return;
  }
  clearTimer += dt;
  p.dancing = true;
  if (clearTimer > 1.6) { p.dancing = false; placeWinScreen(); }
}

function placeWinScreen() {
  var real = !place.custom && !place.mini;
  var first = real && !p.placesDone[place.id];
  var coins = place.custom ? 5 : 15;
  p.coins += coins;
  if (first) p.gems += 2;
  if (real) {
    p.placesDone[place.id] = true;
    bump('place');
    diary('Finished ' + place.name + '.');
    var done = Object.keys(p.placesDone).length;
    if (done >= 5) award('explorer');
    if (done >= PLACES.length) award('allplaces');
  }
  if (place.custom) award('maker');
  if (place.mini) award('flag');
  if (place.race) award('racer');
  show([
    el('h2', place.mini ? 'You won capture the flag!' : place.name + ': done!'),
    el('p', 'Prize: ' + coins + ' coins' + (first ? ' and 2 gems.' : '.')),
    button('Back to camp', 'big', startCamp)
  ]);
}

function placeLostScreen() {
  if (place.arena) { arenaOver(); return; }
  show([
    el('h2', place.race && place.time <= 0 ? 'Out of time!' : place.name + ' beat you this time!'),
    el('p', 'Never mind. Heroes always have another go.'),
    row([
      button('Try again', 'big', function () { startPlace(place); }),
      button('Back to camp', '', startCamp)
    ])
  ]);
}

// ---------- the level maker ----------

var MAKER_TOOLS = [
  { id: 'small', name: 'Small', color: '#b565c9' },
  { id: 'mid', name: 'Middle', color: '#e8e4d0' },
  { id: 'big', name: 'Big', color: '#c9853f' },
  { id: 'lava', name: 'Lava', color: '#ff6a1f' },
  { id: 'spike', name: 'Spikes', color: '#d9dde6' },
  { id: 'chest', name: 'Chest', color: '#8a5a2b' },
  { id: 'rub', name: 'Rubber', color: '#555555' }
];
var MAKER_GROUNDS = ['#6fbf5f', '#ead9a0', '#dfe9f2', '#6a3a30', '#3a2a4a', '#2f6f9f'];

function editorScreen(back) {
  var lv = META.custom || { ground: MAKER_GROUNDS[0], things: [] };
  META.custom = lv;
  var tool = 'small';
  var cv = document.createElement('canvas');
  cv.width = 400; cv.height = 250;
  cv.style.borderRadius = '8px';
  cv.style.width = '320px';
  cv.style.cursor = 'crosshair';
  cv.style.touchAction = 'none';
  var c = cv.getContext('2d');
  var note = el('p', 'Pick a thing, then tap the picture to put it there.');

  function redraw() {
    c.fillStyle = lv.ground; c.fillRect(0, 0, 400, 250);
    lv.things.forEach(function (t) {
      var info = MAKER_TOOLS.filter(function (x) { return x.id === t.t; })[0];
      c.fillStyle = info.color;
      if (t.t === 'chest') c.fillRect(t.x / 2 - 8, t.y / 2 - 6, 16, 12);
      else { c.beginPath(); c.arc(t.x / 2, t.y / 2, t.t === 'big' ? 13 : t.t === 'mid' ? 8 : t.t === 'small' ? 6 : 12, 0, 7); c.fill(); }
      if (t.t === 'small' || t.t === 'mid' || t.t === 'big') { c.fillStyle = '#222'; c.fillRect(t.x / 2 - 3, t.y / 2 - 2, 2, 2); c.fillRect(t.x / 2 + 1, t.y / 2 - 2, 2, 2); }
    });
    c.fillStyle = '#fff'; c.fillRect(197, 112, 6, 26);    // where the hero starts
  }

  cv.addEventListener('pointerdown', function (e) {
    var box = cv.getBoundingClientRect();
    var x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
    if (tool === 'rub') {
      lv.things = lv.things.filter(function (t) { return Math.hypot(t.x - x, t.y - y) > 34; });
    } else if (lv.things.length >= 40) {
      note.textContent = 'That is plenty! Rub something out to add more.';
    } else if (Math.hypot(x - W / 2, y - H / 2) < 70) {
      note.textContent = 'Not on top of the hero! That is the white mark.';
    } else {
      lv.things.push({ t: tool, x: Math.round(x), y: Math.round(y) });
    }
    saveMeta();
    redraw();
  });

  var tools = MAKER_TOOLS.map(function (t) {
    var b = button(t.name, 'pick' + (t.id === tool ? ' on' : ''), function () {
      tool = t.id;
      tools.forEach(function (x) { x.className = 'pick'; });
      b.className = 'pick on';
    });
    return b;
  });
  var grounds = MAKER_GROUNDS.map(function (color) {
    var b = el('button', '', 'swatch');
    b.style.background = color;
    b.addEventListener('click', function () { lv.ground = color; saveMeta(); redraw(); });
    return b;
  });
  show([
    el('h2', 'Level maker'),
    note,
    cv,
    row([el('label', 'Monsters')].concat(tools.slice(0, 3)).concat(tools.slice(3))),
    row([el('label', 'Floor')].concat(grounds)),
    row([
      button('Play it!', 'big', function () {
        var monstersIn = lv.things.filter(function (t) { return KINDS[t.t]; }).length;
        if (!monstersIn) { note.textContent = 'Put at least one monster in first!'; return; }
        playCustom();
      }),
      button('Clear', '', function () { lv.things = []; saveMeta(); redraw(); }),
      button('Back', '', back)
    ])
  ]);
  redraw();
}

function playCustom() {
  var lv = META.custom;
  startPlace({ id: 'custom', name: 'My level', ground: lv.ground, custom: true, wave: {},
    lightText: lv.ground === '#6a3a30' || lv.ground === '#3a2a4a' || lv.ground === '#2f6f9f',
    setup: function () {
      lv.things.forEach(function (t) {
        if (KINDS[t.t]) spawn(t.t, t.x, t.y);
        else if (t.t === 'chest') chests.push({ x: t.x, y: t.y, open: false });
        else hazards.push({ type: t.t, x: t.x, y: t.y, r: t.t === 'lava' ? 30 : 21, t: Math.random() * 3 });
      });
    } });
}
