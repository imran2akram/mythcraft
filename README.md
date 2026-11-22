# Block Realms

A small Minecraft-style voxel game in the browser. Pick a character, each with one power, and explore a
generated block world.

## Run

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules don't load
from `file://`):

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

- WASD move, mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine, right click to place, 1-7 choose a block
- E use the character's power (glide: hold E while falling)
- Esc releases the mouse

## Characters

- `characters.js` holds 12 hand-written characters and generates the other 988 from name parts, worlds and
  powers with a fixed seed, so the roster is the same on every load. Total: 1000.
- Powers: Dash, Glide, Super Jump, Flight, Blast, Tunnel, Blink (active); Fast Mine, Swift (passive).
- Worlds change the sky and fog colour only. Terrain is shared.
