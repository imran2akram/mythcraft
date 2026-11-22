# Block Realms

A small Minecraft-style block game for the browser. Pick a character. Walk around a world with
biomes, mine and build blocks, and fight monsters.

## Run

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules
don't load from `file://`):

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

- WASD move, mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine. Click a monster to hit it.
- Right click to place a block, 1-9 to pick a block
- E use the character's power (Glide: hold E while falling)
- Esc releases the mouse

## What's in it

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean
- Water, sand beaches, caves, coal, iron and diamond ore
- Trees and cacti, with different shapes per biome
- Painted block textures, and a day and night cycle (about 4 minutes each).
  Night brings more monsters.
- Health: 10 hearts. Monsters and falls hurt you. Health comes back slowly. Dying
  gives you a respawn button.
- Monsters: Zombie, Skeleton, Spider, Creeper, Slime, Enderman. Mythic: Dragon, Griffin,
  Phoenix, Hydra, Kraken (lives in the sea), Basilisk, Wendigo.

## Characters

- `characters.js` holds 12 hand-written characters. The other 988 are generated from name
  parts, worlds and powers with a fixed seed, so the roster is the same on every load.
  Total: 1000.
- Powers: Dash, Glide, Super Jump, Flight, Blast, Tunnel, Blink (press E), plus Fast Mine and Swift (always on).
- A character's world tints the sky a little. The biome you stand in decides the land.

## Not in it yet

Crafting, an inventory screen, saving, sound, multiplayer, and the Nether or End.

## Files

- `blocks.js`: block types and the painted texture atlas
- `world.js`: terrain, biomes, caves, trees, physics and block meshes
- `mobs.js`: monster models, spawning, AI and combat
- `characters.js`: the character roster and powers
- `game.js`: player, powers, input, HUD and the character select screen
