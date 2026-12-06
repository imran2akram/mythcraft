// K9 Games and fun: the game modes you can pick when you make a world (no imports, so mp.js, shop.js and modes.js can all use it).
// The rules are in k9logic.js and k9game.js. Each mode builds its own arena near spawn and starts with R.
export const K9_MODES = [
  { id: 'k9football', name: 'Football Match', mp: false, trophy: 'Football: won a match', desc: 'Kick the ball into the far goal for 2 minutes. Multiplayer: Red against Blue, most goals wins. Press R to start.' },
  { id: 'k9basket', name: 'Basketball Shootout', mp: false, trophy: 'Basketball: 5 baskets', desc: 'Throw the ball through the hoops: as many baskets as you can in 60 seconds. Press R to start.' },
  { id: 'k9golf', name: 'Mini Golf', mp: false, trophy: 'Golf: hole in 5 or less', desc: 'Hold left-click with the Golf Club to power up, let go to hit. Get the ball in the hole in as few shots as you can.' },
  { id: 'k9bowling', name: 'Bowling', mp: false, trophy: 'Bowling: knocked down 15 pins', desc: 'Roll the ball down the lane: 3 racks, 2 rolls each. Walk into the ball or click it to roll it. Press R to start.' },
  { id: 'k9obstacle', name: 'Obstacle Course', mp: false, trophy: 'Obstacle Course: finished', desc: 'Hurdles, stepping stones over water, an ice slide and a staircase. Press R to start the timer; fall and you go back to the last checkpoint.' },
  { id: 'k9track', name: 'Racing Track', mp: false, trophy: 'Racing Track: 3 laps', desc: 'A racing oval with boost pads: 3 laps through the checkpoints, best time saved. Ride a Go-Kart or just run! Press R to start.' },
  { id: 'k9fishing', name: 'Fishing Tournament', mp: false, trophy: 'Fishing Tournament: 8 points', desc: 'A pond by spawn and 3 minutes. Fish count 1 point, treasure 3. Hold a Fishing Rod! Multiplayer: the most points wins.' },
  { id: 'k9dive', name: 'Treasure Dive', mp: false, trophy: 'Treasure Dive: found all 6', desc: 'Dive into the deep pool and grab the 6 gold treasures from the bottom before the time runs out. Come up for air!' },
  { id: 'k9fireworks', name: 'Fireworks Contest', mp: false, trophy: 'Fireworks Contest: won', desc: 'Put on a show on the fireworks stage for 90 seconds, then everyone votes with the 1-5 keys (judges vote if you play alone).' },
  { id: 'k9talent', name: 'Talent Show', mp: false, trophy: 'Talent Show: won', desc: 'Dance, sing and perform on the talent stage for 90 seconds, then everyone votes with the 1-5 keys (judges vote if you play alone).' },
];
export const K9_MODE_IDS = K9_MODES.map(m => m.id);
export const K9_TROPHIES = K9_MODES.map(m => [m.id, m.trophy]);
