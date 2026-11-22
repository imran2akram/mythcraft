# Block Realms 🧱

A Minecraft-style block game for the browser. Pick a character, unlock powers, build things, and
don't fall into lava. (There is no lava. We checked. Mostly.)

## Run 🚀

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules
don't load from `file://`):

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## Menu 🎮

- **Character:** the normal Minecraft Player (no powers, all the pickaxe) or a mythical character with
  two powers: a dragon, a necromancer, a lich, a phoenix, and so on.
- **Your name:** optional.
- **World seed:** type any text. The same text always makes the same world.
- **Achievements:** each one unlocks one power. Progress is saved in this browser only.
  "Wipe progress" starts over, like deleting a world, but quicker.

## Powers 🔓

Every power is locked until you earn the achievement that goes with it:

| Achievement | How to earn it | Power |
| --- | --- | --- |
| Getting Wood | Collect some wood | Dash |
| Benchmarking | Craft a Crafting Table | Glide |
| Stone Age | Mine some stone | Super Jump |
| Diamonds! | Find a diamond | Fast Mine |
| Monster Hunter | Defeat a monster | Blink |
| Hidden in the Depths | Dig below height 14 | Tunnel |
| Sky High | Climb up to height 36 | Flight |
| Home Sweet Home | Craft a piece of furniture | Blast |
| Going Places | Walk 300 blocks | Swift |

Active powers use **E** (first power) or **Q** (second power). Fast Mine and Swift are always on.

## Controls 🕹️

- WASD move, mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine. Click a monster to hit it.
- Right click to place a block, or open a table
- 1-9 pick a hotbar slot
- **I** opens the inventory. Click a slot to pick up or put down a stack. Esc closes it.
- E and Q use your powers

## Crafting 🛠️

Press I for the 2x2 grid. Stand at a table and right click it for the 3x3 grid.

- Inventory: planks from wood, sticks from planks, and a Crafting Table from 4 planks
- Crafting Table: chest, bed, bookshelf, barrel, and the other tables
- Cartography Table: map
- Fletching Table: arrows
- Smithing Table: iron ingot (from raw iron and coal)

Tables: Crafting, Cartography, Fletching, Smithing.
Furniture: Chest, Bed, Bookshelf, Barrel. Chests and barrels are decoration for now and don't store
anything yet.

## What's in the world 🌍

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean
- Water, sand beaches, caves, coal, iron and diamond ore
- Trees and cacti, with different shapes per biome
- Painted block textures, and a day and night cycle (about 4 minutes each). Night brings more monsters.
- Health: 10 hearts. Monsters and falls hurt you, and your health slowly comes back.
- Monsters: Zombie, Skeleton, Spider, Creeper, Slime, Enderman. Mythic: Dragon, Griffin, Phoenix,
  Hydra, Kraken (lives in the sea), Basilisk, Wendigo.

## Not in it yet 🚧

Hunger and food, saving the world, sound, multiplayer, the Nether and the End, chests that store
things, and items dropped by explosions.

## Files 📁

- `index.html`: the menu, hotbar, inventory and page styles
- `main.js`: player, powers, mining, inventory, crafting screens, achievements and the menu
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
- `progress.js`: achievements, the character list and saved progress
- `world.js`: terrain, biomes, caves, trees, physics and block meshes
- `mobs.js`: monster models, spawning, AI and combat
- `powers.js`: the powers
