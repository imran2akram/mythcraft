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
- **Achievements:** each one unlocks one power. Progress is saved in this browser only.
  "Wipe progress" starts over.

## Powers 🔓

Each power unlocks with one achievement. E uses a creature's first power, Q uses the second.

| Achievement | How to earn it | Power |
| --- | --- | --- |
| Getting Wood | Collect some wood | Dash |
| Benchmarking | Craft a Crafting Table | Glide |
| Stone Age | Mine some stone | Super Jump |
| Diamonds! | Find a diamond | Fast Mine (always on) |
| Monster Hunter | Defeat any monster | Blink |
| Hidden in the Depths | Dig below height 14 | Tunnel |
| Sky High | Climb up to height 36 | Flight |
| Home Sweet Home | Craft a piece of furniture | Blast |
| Going Places | Walk 300 blocks | Swift (always on) |
| Brr | Mine some snow | Frost Nova |
| Undead Problem | Defeat a zombie | Life Drain |
| Bone Collector | Defeat a skeleton | Raise the Dead |
| Dragon Slayer | Defeat a dragon | Fire Breath |
| Heads Up | Defeat a hydra | Earthquake |
| Tall Order | Defeat an enderman | Lightning |
| Slime Time | Defeat a slime | Healing Light |
| Feathered Friend | Defeat a griffin | Gust |
| Do Not Blink | Defeat a basilisk | Invisibility |
| Deep Sea Fishing | Defeat a kraken | Tidal Rush |
| Web Dweller | Defeat a spider | Howl |

Creatures and their powers: Dragon (Fire Breath, Flight), Phoenix (Fire Breath, Healing Light),
Hydra (Fire Breath, Earthquake), Necromancer (Raise the Dead, Life Drain), Lich (Frost Nova,
Raise the Dead), Vampire (Life Drain, Invisibility), Werewolf (Howl, Dash), Wendigo (Frost Nova,
Howl), Yeti (Frost Nova, Super Jump), Griffin (Gust, Glide), Valkyrie (Lightning, Gust), Djinn
(Lightning, Blink), Pixie (Glide, Healing Light), Centaur (Dash, Super Jump), Unicorn (Healing
Light, Dash), Mermaid (Tidal Rush, Swift), Kraken (Tidal Rush, Earthquake), Troll (Earthquake,
Tunnel), Minotaur (Earthquake, Blast), Golem (Earthquake, Fast Mine), Sphinx (Blast,
Invisibility), Kitsune (Invisibility, Blink).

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
- `progress.js`: achievements, the creature list and saved progress
- `mobs.js`: monster models, spawning, AI, allies and combat
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
- `world.js`: terrain, biomes, caves, trees, physics and block meshes
