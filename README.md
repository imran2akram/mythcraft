# Block Realms 🧱

**▶️ Play now: https://claude.ai/artifact/VW2Sikk2UQNHcoPoaRTsMs** (needs a computer with a keyboard and mouse; the link is private until you share it)

A Minecraft-style block game for the browser. Pick a creature, unlock its powers, build things,
flip some redstone, and try not to get eaten by a hydra.

## Run 🚀

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules
don't load from `file://`):

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## Menu 🎮

- **Character:** the normal Minecraft Player (no powers) or one of 22 creatures. Each creature comes
  with two powers that suit it. You don't pick the powers; the creature does.
- **Mods:** tick boxes that change the rules (see below).
- **World seed:** type any text. The same text always makes the same world.
- **Power challenges:** 100 powers to unlock through challenges and trials (see below).

## Powers 🔓

There are 100 powers to unlock: 20 powers, each with 5 levels (I to V). Each level makes the power
stronger: more damage, bigger reach, longer effects and a faster recharge.

- Levels I to IV come from challenges that get harder, like "Collect 1 wood", then 16, 64 and 256.
- Level V is a timed **Trial**, like "Defeat 5 monsters within 60 seconds" or
  "Climb to height 40 within 120 seconds of pressing Play".

The menu lists every power with its level (●●○○○), the next challenge and how far along you are.
E uses a creature's first power, Q uses the second. A power works once it reaches level I.

| Power | What counts | Levels I-IV | Level V Trial |
| --- | --- | --- | --- |
| Dash | Collect wood | 1, 16, 64, 256 | 20 in 60 s |
| Glide | Craft Crafting Tables | 1, 3, 6, 10 | 3 in 90 s |
| Super Jump | Mine stone | 1, 32, 128, 512 | 40 in 60 s |
| Fast Mine | Find diamonds | 1, 5, 15, 40 | 3 in 180 s |
| Blink | Defeat any monsters | 1, 10, 40, 100 | 5 in 60 s |
| Tunnel | Go down to height | 14, 10, 6, 3 | height 6 within 120 s of Play |
| Flight | Climb to height | 36, 39, 42, 45 | height 40 within 120 s of Play |
| Blast | Craft furniture | 1, 5, 15, 30 | 4 in 120 s |
| Swift | Walk blocks | 300, 1000, 3000, 8000 | 120 in 30 s |
| Frost Nova | Mine snow | 1, 16, 64, 128 | 20 in 60 s |
| Life Drain | Defeat zombies | 1, 5, 15, 40 | 3 in 60 s |
| Raise the Dead | Defeat skeletons | 1, 5, 15, 40 | 3 in 60 s |
| Fire Breath | Defeat dragons | 1, 2, 5, 10 | 2 in 300 s |
| Earthquake | Defeat hydras | 1, 2, 5, 10 | 2 in 300 s |
| Lightning | Defeat endermen | 1, 3, 8, 15 | 2 in 180 s |
| Healing Light | Defeat slimes | 1, 5, 15, 40 | 3 in 60 s |
| Gust | Defeat griffins | 1, 2, 5, 10 | 2 in 300 s |
| Invisibility | Defeat basilisks | 1, 2, 5, 10 | 2 in 300 s |
| Tidal Rush | Defeat krakens | 1, 2, 5, 10 | 2 in 300 s |
| Howl | Defeat spiders | 1, 5, 15, 40 | 3 in 60 s |

Creatures and their powers: Dragon (Fire Breath, Flight), Phoenix (Fire Breath, Healing Light),
Hydra (Fire Breath, Earthquake), Necromancer (Raise the Dead, Life Drain), Lich (Frost Nova,
Raise the Dead), Vampire (Life Drain, Invisibility), Werewolf (Howl, Dash), Wendigo (Frost Nova,
Howl), Yeti (Frost Nova, Super Jump), Griffin (Gust, Glide), Valkyrie (Lightning, Gust), Djinn
(Lightning, Blink), Pixie (Glide, Healing Light), Centaur (Dash, Super Jump), Unicorn (Healing
Light, Dash), Mermaid (Tidal Rush, Swift), Kraken (Tidal Rush, Earthquake), Troll (Earthquake,
Tunnel), Minotaur (Earthquake, Blast), Golem (Earthquake, Fast Mine), Sphinx (Blast,
Invisibility), Kitsune (Invisibility, Blink).

Progress is saved in this browser only. "Wipe progress" in the menu starts over.

## Controls 🕹️

- WASD move, mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine. Click a monster to hit it.
- Right click to place a block, open a table, or flip a lever
- 1-9 pick a hotbar slot
- **I** opens the inventory. Click a slot to pick up or put down a stack. Esc closes it.
- **V** switches between first and third person
- E and Q use your powers

## Crafting 🛠️

Press I for the 2x2 grid. Stand at a table and right click it for the 3x3 grid.

- Inventory: planks, sticks, a Crafting Table, and a Lever
- Crafting Table: chest, bed, bookshelf, barrel, the other tables, Wireless Transmitter, Wireless Receiver
- Cartography Table: map
- Fletching Table: arrows
- Smithing Table: iron ingot (from raw iron and coal)

Tables: Crafting, Cartography, Fletching, Smithing.
Furniture: Chest, Bed, Bookshelf, Barrel. Chests and barrels don't store anything yet.

## Wireless redstone 📡

- Lever: right click to switch it on or off
- Wireless Transmitter: powers every receiver in the world while a lever next to it is on
- Wireless Receiver: a lamp that lights up when powered

All transmitters and receivers share one channel. Separate frequencies are not built yet.

## Mods 🔧

Eight mods change the rules. Turn them on in the menu. They are saved in this browser.

Big Monsters, Low Gravity, Hardcore, Bright Nights, Speedy Feet, Quick Hands, Monster Party,
Feather Feet.

## What's in the world 🌍

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean
- Water, sand beaches, caves, coal, iron, diamond and redstone ore
- Trees and cacti, with different shapes per biome
- Painted block textures (original, not copied from Minecraft), and a day and night cycle
- Health: 10 hearts. Monsters and falls hurt you, and your health slowly comes back.
- Monsters: Zombie, Skeleton, Spider, Creeper, Slime, Enderman. Mythic: Dragon, Griffin, Phoenix,
  Hydra, Kraken (lives in the sea), Basilisk, Wendigo.

## Not in it yet 🚧

Hunger and food, saving the world, sound, multiplayer, the Nether and the End, chests that store
things, items dropped by explosions, and redstone beyond levers, transmitters and lamps.

## Files 📁

- `index.html`: the menu, hotbar, inventory and page styles
- `main.js`: player, powers, mining, inventory, crafting screens, redstone, achievements and the menu
- `playermodel.js`: the blocky player model used in third person
- `mods.js`: the mod list and how mods change the rules
- `powers.js`: all 20 powers
- `progress.js`: power challenges and trials, the creature list and saved progress
- `mobs.js`: monster models, spawning, AI, allies and combat
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
- `world.js`: terrain, biomes, caves, trees, physics and block meshes
