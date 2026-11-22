# Block Realms

A small Minecraft-style block game for the browser.

## Run

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules
don't load from `file://`):

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## Menu

- **Your name:** any text (up to 16 characters)
- **Power:** pick one of nine powers
- **World seed:** type any text. The same text always makes the same world. Leave it empty for a random world.

## Controls

- WASD move, mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine. Click a monster to hit it.
- Right click to place the block in your selected slot
- 1-9 pick a hotbar slot
- I opens or closes the inventory. Click a slot to pick up or put down a stack.
- E uses the power (Glide: hold E while falling)
- Esc releases the mouse

## What's in it

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean
- Water, sand beaches, caves, coal, iron and diamond ore
- Trees and cacti, with different shapes per biome
- Painted block textures, a hotbar and inventory, and a day and night cycle (about 4 minutes each)
- Breaking a block gives you the block (grass gives dirt, stone gives cobblestone, leaves and water give nothing).
  Blocks you place come out of your inventory.
- Health: 10 hearts. Monsters and falls hurt you, and your health slowly comes back. After death you get a Respawn button.
- Monsters: Zombie, Skeleton, Spider, Creeper, Slime, Enderman. Mythic: Dragon, Griffin, Phoenix, Hydra, Kraken (lives in the sea), Basilisk, Wendigo.

## Not in it yet

Crafting, hunger and food, saving, sound, multiplayer, the Nether and the End, and item drops from explosions.

## Files

- `index.html`: the menu, hotbar, inventory and page styles
- `main.js`: player, powers, mining, inventory, HUD and menu
- `blocks.js`: block types, the painted texture atlas and block icons
- `world.js`: terrain, biomes, caves, trees, physics and block meshes
- `mobs.js`: monster models, spawning, AI and combat
- `powers.js`: the nine powers
