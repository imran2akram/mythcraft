# Mythcraft 0.2.1 🐉

**▶️ Play now: https://claude.ai/artifact/VW2Sikk2UQNHcoPoaRTsMs** (works on computers, phones and tablets; the link is private until you share it)

A Minecraft-style block game for the browser. Pick a creature, unlock its powers, build things,
flip some redstone, and try not to get eaten by a hydra.

## Run 🚀

Three.js loads from unpkg, so you need internet access. Serve this folder over HTTP (ES modules
don't load from `file://`):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Manhunt and levels 🏃⭐

- **Multiplayer Manhunt:** choose Player or Hunter. Hunters chase players (a tracker shows the nearest
  one); players survive their goal (1, 3, 10 or 100 days) and can fight back. Players on the same
  side can't hurt each other.
- **AI Hunter:** if nobody is a Hunter, an AI Hunter chases the players. Turn it on in Create New World
  to play Manhunt on your own. It comes back 30 seconds after being beaten.
- **Super Hunter:** a human Hunter facing more than 5 players hits twice as hard, runs faster, takes
  half damage and has all their creature's powers.
- **Player list:** hold Tab (or tap List) to see everyone, their side and their hearts.
- **Quest tracker:** click a challenge on the Power Challenges screen to pin it. Pinned quests (up to 5)
  stay in a list on the side of the screen with what to do and how far along you are.
- **Levels:** the green bar above the hotbar. Experience comes from defeating monsters, mining ores,
  finishing Trials and surviving Manhunt days. There is no top level. `/xp add <n>` (cheats) adds points
  or levels.

## Title screen 🎮

- **Singleplayer:** Select World lists your saved worlds (Play, Delete). Create New World has a
  Game tab (World Name, Game Mode: Survival, Hardcore or Creative, Difficulty, Allow Cheats), a World
  tab (World Type: Default, Superflat, Amplified or Large Biomes, Seed, Generate Structures,
  Bonus Chest) and a Character tab. Worlds save in this browser, every minute and on Save and Quit.
- **Multiplayer:** has the same world options as Singleplayer (game mode, difficulty, cheats, world type,
  seed, structures, bonus chest, character). The first player in a world picks them; anyone who joins later
  gets that world's settings. Type a world name. Everyone who types the same name plays in the same world: you
  see each other, share block changes and chat. Friends need the game shared with them. A
  multiplayer world lasts while people are in it; monsters are not shared.
- **Mods:** a mod list with details; switch each one on or off.
- **Character:** the normal Minecraft Player (no powers) or one of 22 creatures. Each creature comes
  with two powers that suit it. You don't pick the powers; the creature does.
- **Seed:** type any text. The same text always makes the same world.
- **Power Challenges:** each power unlocks from one hard challenge, like defeating the Ender Dragon (see below).
- **Options:** settings (see below). Cheats are set for each world when you create it.

## Powers 🔓

Every power is locked until you beat its challenge. There are no levels: one hard challenge
unlocks one power for good. E uses a creature's first power, Q the second.
When you unlock a power, the message says whether your creature can use it, and if not, which
creatures can. To check your unlocked powers during a game, press Esc and click **Power Challenges**.

| Challenge | How to beat it | Power |
| --- | --- | --- |
| Free the End | Defeat the Ender Dragon (summon it at an End Altar) | Flight |
| Withering Heights | Defeat the Wither (summon it at a Wither Altar) | Raise the Dead |
| Trial Master | Complete 3 Trials at Trial Spawners | Lightning |
| Monster Rush | Trial: defeat 10 monsters within 60 seconds | Dash |
| Night Owl | Survive a whole night without dying | Howl |
| Dragon Slayer | Defeat 3 dragons | Fire Breath |
| Heads Up | Defeat 3 hydras | Earthquake |
| Ashes to Ashes | Defeat 3 phoenixes | Healing Light |
| Feathered Foes | Defeat 3 griffins | Gust |
| Do Not Blink | Defeat 3 basilisks | Invisibility |
| Deep Sea Fishing | Defeat 3 krakens | Tidal Rush |
| Cold Blooded | Defeat 3 wendigos | Frost Nova |
| Tall Order | Defeat 5 endermen | Blink |
| Zombie Apocalypse | Defeat 50 zombies | Life Drain |
| Defuser | Defeat 10 creepers before they explode | Blast |
| Diamonds! | Collect 10 diamonds | Fast Mine |
| Stone Cold | Mine 200 stone | Super Jump |
| Top of the World | Climb to height 45 | Glide |
| Speed Digger | Trial: dig down to height 3 within 3 minutes of pressing Play | Tunnel |
| Marathon | Walk 5000 blocks | Swift |

### Trials and bosses ⚔️

- **Trial Spawners** stand on cobblestone floors around the world (`/locate` finds the nearest
  one), or craft one from cobblestone, iron ingots and a diamond. Right click it to start a Trial:
  three waves of monsters, beaten within 4 minutes. Winning gives 2 diamonds and 4 iron ingots.
  Dying or running out of time fails it.
- **Ender Dragon:** craft an End Altar (4 diamonds, 4 iron ingots, 1 redstone), place it and right
  click it. The dragon has 400 health.
- **Wither:** craft a Wither Altar (3 coal, 3 diamonds, 3 coal), place it and right click it. The
  Wither has 300 health and breaks blocks as it flies.
- **Ancient Cities** are rare halls deep underground (`/locate city` finds the nearest one). Walk in
  down a spiral stair shaft from the surface. The floor is deepslate tiles and bricks with patches of
  sculk, lit by soul lanterns, with a portal frame of reinforced deepslate in the middle and 2 to 4
  Ancient Chests (right click one for diamonds, iron ingots and a diamond tool).
- **Warden:** wakes when you walk within 12 blocks of a city's middle, or step on a Sculk Sensor. It has
  500 health, hits harder than the Wither (14 damage) and walks slowly, so you can outrun it. You can also
  `/summon warden`.
- A purple health bar shows at the top while a boss is alive.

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

Press **How to Play** on the title or pause screen (or **H** in the game) for the full list. A small controls box also shows on the left while you play on a computer; **C** hides or shows it.

- WASD or arrow keys move (double-tap W or hold Ctrl to sprint; Run button on phones), mouse look, Space jump (or fly up), Shift sneak (or fly down)
- Hold left click to mine. Click a monster to hit it.
- Right click to place a block, open a table, or flip a lever
- 1-9 pick a hotbar slot
- **I** opens the inventory. Click a slot to pick up or put down a stack. Esc closes it.
- **V** switches between first and third person
- E and Q use your powers
- T or / opens the chat. You can start a command with `/` or with the word `command`, e.g. `command powers`. Enter sends and keeps the chat open so you can read the answer; Enter on an empty box or Esc closes it
- F1 hides the HUD, F3 shows the debug screen

### Phones and tablets 📱

The game spots a touch screen and shows touch controls:

- Left stick: walk. Drag anywhere on the right side: look around. A quick tap there hits.
- Buttons: Jump, Down (sneak or fly down), Mine / Hit (hold), Place / Use, Power E, Power Q
- Top row: Pause, Items (inventory), View (third person), Chat (commands)
- Tap a hotbar slot to pick it. Tap the inventory's Close button to go back.

Turning the phone sideways gives the most room.

## Tools ⛏️

Craft pickaxes, swords, axes and shovels at a Crafting Table, in wood (planks), stone (cobblestone),
iron and diamond, in Minecraft's shapes (a pickaxe is 3 of the material across the top and 2 sticks
down the middle).

- Stone, cobblestone, deepslate, coal and redstone ore need a **wooden pickaxe** or better
- Iron ore needs a **stone pickaxe** or better
- Diamond ore needs an **iron pickaxe** or better
- Obsidian needs a **diamond pickaxe**
- Netherrack, Nether Bricks, Nether Quartz Ore, Stone Bricks and End Stone need a **wooden pickaxe** or better
- End Portal Frames and bedrock can't be broken in Survival

With the wrong tool a block breaks very slowly and drops nothing. Better tools are faster; axes speed up
wood, shovels speed up dirt, sand and snow, and swords hit harder.

## Crafting 🛠️

Press I for the 2x2 grid. Stand at a table and right click it for the 3x3 grid.

- Inventory: planks, sticks, a Crafting Table, a Lever, a Flint and Steel (Iron Ingot + Flint, in any order),
  Stone Bricks (4 Cobblestone in a square, makes 4), Blaze Powder (a Blaze Rod makes 2) and an Eye of Ender
  (Ender Pearl + Blaze Powder, in any order)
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

## Settings and cheats ⚙️

Press **Settings** in the menu, or on the pause screen. The options are saved in this browser:
Field of View, Mouse Sensitivity, Invert Mouse, Render Distance, Brightness, Difficulty
(Peaceful, Easy, Normal, Hard), GUI Scale, View Bobbing, Auto-Jump, Show Coordinates,
Debug Screen (F3) and Allow Cheats.

With **Allow Cheats** on, press T or / in the game to type a command:

| Command | What it does |
| --- | --- |
| `/gamemode survival` or `creative` | Creative: no damage, instant mining, blocks never run out, double-tap Space to fly |
| `/give <item> [count]` | e.g. `/give diamond 64`, `/give end_altar` |
| `/time set day`, `noon`, `night`, `midnight` | Change the time |
| `/tp <x> <y> <z>` | Teleport (`~` means where you are) |
| `/summon <monster>` | e.g. `/summon ender_dragon`, `/summon wither`, `/summon end_crystal` |
| `/kill`, `/kill @e` | Kill yourself, or remove every monster |
| `/heal`, `/clear` | Full health, empty inventory |
| `/difficulty <level>` | peaceful, easy, normal or hard |
| `/locate`, `/locate city` | Where the nearest Trial Spawner or Ancient City is |
| `/locate fortress`, `/locate portal`, `/locate stronghold` | The nearest Nether Fortress (in the Nether), Ruined Portal or Stronghold (in the Overworld) |
| `/dimension overworld`, `nether` or `end` | Go there. You land in a portal (or on the End's obsidian platform), so you can get back |
| `/setblock <x> <y> <z> <block>` | Put a block somewhere, e.g. `/setblock ~ ~1 ~ obsidian`. `air` removes one |
| `/powers` or `command powers` | Show your powers and the ones still locked (works with cheats off) |
| `/unlock <power>`, `/unlock all` | Unlock powers without the challenge |
| `/seed`, `/help` | Work without cheats too |

Like Minecraft's achievements, nothing done in Creative Mode counts towards the power challenges.

## The Nether 🔥

A second world of red caves, lava seas and fortresses. It has dark red fog and no sun, so there is no day and night.

**How to get there**

1. Find a **Ruined Portal** in the Overworld (`/locate portal`): a broken obsidian frame on a netherrack
   platform. Its chest holds 10 Obsidian and a Flint and Steel. Or make your own: obsidian needs a diamond pickaxe.
2. Finish the frame. It is a rectangle of obsidian around an empty space, from 2 wide and 3 high inside up to 21 x 21,
   standing either way round. The corners are not needed.
3. Hold the Flint and Steel and right click the obsidian. The inside fills with purple portal.
4. Stand in the portal for 3 seconds (no wait in Creative) and you are in the Nether. Breaking a frame block puts the portal out.

Flint comes from Gravel (about 1 in 3 blocks). Gravel is in patches underground and on some beaches. Make a Flint and Steel
from an Iron Ingot and a Flint.

Nether coordinates are the Overworld's divided by 8 (and times 8 on the way back). You arrive in a portal. If there is no
portal within about 16 blocks, the game builds a small one on an obsidian platform, so you can always go home.
If you die in the Nether you wake up in the Overworld.

**In the Nether:** bedrock floor and ceiling, netherrack caves, lava up to height 12 (it burns you, and you keep burning
for a few seconds until you reach water), Soul Sand, Glowstone hanging from the ceilings, Nether Quartz Ore, and
**Nether Fortresses** (`/locate fortress`): nether brick halls with roofed corridors and open bridges, and chests
with diamonds, iron, a Flint and Steel and obsidian.

**Nether monsters** (only in the Nether): Blaze (near fortresses, hovers and shoots fireballs that set you on fire),
Piglin (gold, leaves you alone until you hit it), Magma Cube (hops) and Ghast (a big white flier whose fireballs explode;
it keeps its distance). They do not burn in the sun, because there is none.

**Multiplayer:** players in different dimensions can't see or hit each other, and block changes only show up for players
in the same dimension. Older pages that don't send a dimension are treated as the Overworld.

**Saves:** your changes in each dimension, which dimension you are in and where you stand are saved. Older saves load as
Overworld worlds.

## The End 🌌

A black void with one island of End Stone, a ring of tall obsidian pillars and the Ender Dragon. The sky is dark
purple with stars and there is no day and night.

**How to get there**

1. Get **Ender Pearls** (an Enderman drops one when you defeat it) and **Blaze Rods** (from Blazes in the Nether).
   Craft a Blaze Rod into 2 **Blaze Powder**, then Ender Pearl + Blaze Powder into an **Eye of Ender**.
2. Find a **Stronghold**: right click an Eye of Ender in the Overworld and it shows which way the nearest one is
   and how far (1 time in 5 the eye is used up; in Creative never). Or use `/locate stronghold`.
3. A Stronghold is deep underground (floor at height 7). A spiral stair of stone bricks leads down from the
   surface to a hall, then a corridor to the portal room: 12 **End Portal Frames** round a 3 x 3 hole over lava.
   Some frames (about 1 in 10) already have an eye.
4. Hold an Eye of Ender and right click each empty frame. When all 12 have an eye, the middle fills with black End
   Portal. Step in and you are in the End at once. Any ring of 12 frames works, so you can build your own.

**The island:** you arrive on a 5 x 5 obsidian platform at the island's edge. There are 8 obsidian pillars, each
with a pink **End Crystal** on top and a stair of End Stone up its outer side. Crystals heal the Ender Dragon
while they are alive (a little each, all the time), so break them first: one hit and a crystal explodes
(it hurts a little if you are next to it). Endermen (never more than 4) wander the island. There is nothing under the
island: if you fall below the world you die ("You fell out of the world", Creative just puts you back).

**The dragon:** going into the End wakes the Ender Dragon (400 health) if you have not beaten it in this world.
Beating it counts for the Flight power challenge, like before. It builds an **exit portal** in the middle of the
island: a bedrock fountain round End Portal blocks, with the **Dragon Egg** on top. Step into the exit portal to
go back to the Overworld spawn. Come back later and there is no dragon, and the exit portal is still there.
Dying in the End wakes you in the Overworld.

**Saves and multiplayer:** the End's changes, the dimension you are in and whether the dragon was beaten are saved with
the world (`endDefeated`). In multiplayer the End works with the same dimension rules as the Nether (players in
different dimensions can't see each other and blocks are shared per dimension), but "dragon beaten" belongs to each
player and is not saved. Monsters, the dragon and the crystals are not saved: they come back when you enter the End
if the dragon is still alive.

Not built: outer End islands, chorus plants and End Cities.

## New biomes 🌸

Seven rare biomes grow out of the old ones (find them with `/locate biome <name>`, then `/tp`):

- **Cherry Grove**: pink-leaved trees, and pink petals drifting down.
- **Mushroom Island**: a small island in the sea with mycelium and giant mushrooms. No monsters spawn here. The
  red mushroom caps are **Bouncy Mushrooms**: land on one and it launches you about 7 blocks up, with no fall damage.
- **Ice Spikes**: tall spikes of Packed Ice on the snow.
- **Badlands**: striped red, orange, yellow and white terracotta, and flat-topped mesas.
- **Bamboo Jungle**: bamboo stalks (they need an axe). **Pandas** live here: black and white, harmless, they
  munch bamboo and sometimes roll over. `/summon panda` works anywhere.
- **Candy Land** (very rare): frosting grass, chocolate dirt, candy cane blocks and lollipop trees.
- **Volcano** (rare): a basalt cone with a lava crater. It erupts every few minutes while you are within about
  80 blocks: sparks, falling lava bombs (they hurt if they hit you) and a screen shake. The bombs never break blocks.

## Underground 💎

Rare pockets under the ground (`pickaxe` needed for most of these):

- **Crystal caves** lined with glowing Blue and Pink Crystal.
- **Amethyst geodes**: a ball of Calcite and Amethyst Block with Budding Amethyst and Amethyst Clusters inside. Mining
  Budding Amethyst or a Cluster drops an **Amethyst Shard** (4 shards make an Amethyst Block).
- **Lush caves**: Moss, Azalea and hanging Glow Berries, which glow.
- **Dripstone caves**: Dripstone Block with pointed stalactites and stalagmites. Landing on a stalagmite hurts a lot.
- **Copper Ore** (needs a stone pickaxe) drops Raw Copper. Smelt it at the Smithing Table with coal for a Copper Ingot;
  9 ingots make a **Copper Block**. Copper Blocks you place slowly turn green: Copper, Exposed, Weathered, Oxidized
  (each block has a small chance every half minute while you are near).

## The Sky Kingdom ☁️

Very rare floating islands, up at height 34 to 46 (`/locate sky`). One big grassy island with trees and a small stone
brick castle, a few little ones (one has a bouncy mushroom), puffs of cloud, and bridges between them: a **Rainbow Bridge**
and paths of **Cloud** blocks. Cloud blocks are solid and white and a bit see-through. Rainbow Blocks glow. Craft 4
Rainbow Blocks at a Crafting Table from one Red, one Orange and one Yellow Terracotta, a Cactus and a Packed Ice (any order).

## Weather 🌧️

Clear, rain, snow and thunderstorms. The weather is planned from the world's seed in blocks of three in-game days, so
it is the same for everybody in a world and nothing needs to be sent over the network. Rain turns to snow in cold biomes
and high up (height 36 or more). Rain and snow are only drawn around you, the sky gets darker and greyer, and in a
thunderstorm there are flashes and lightning bolts. Lightning only starts a fire if the game has a Fire block.
`/weather clear|rain|thunder|snow` (cheat) sets it until the plan changes. Other code can call `setWeather(kind)`
from `weather.js`.

## Maps 🗺️

Craft a Map at the Cartography Table (8 planks around a stick). Hold it and a 128 x 128 block picture of the ground
appears in the top right corner. It is centred on where you first held that Map, fills in as you explore (the top block
of each column, and an arrow for you), and each Map item remembers its own picture in the saved world.

## What's in the world 🌍

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean, plus the rare ones above
- Ruined Portals: rare broken obsidian frames with a chest, in the Overworld
- Strongholds: underground stone brick halls with an End Portal, one in most 256 x 256 areas
- Gravel, Obsidian, Flint
- Water, sand beaches, caves, coal, iron, diamond and redstone ore
- Bedrock at the very bottom (it can't be broken in Survival, but Creative can break it), and Deepslate
  below about height 8. Deepslate, Cobbled Deepslate, Deepslate Bricks and Deepslate Tiles need a wooden
  pickaxe; Reinforced Deepslate can't be broken in Survival. Also Sculk, Sculk Sensor and Soul Lantern.
- Trees and cacti, with different shapes per biome
- Painted block textures (original, not copied from Minecraft), and a day and night cycle
- Health: 10 hearts. Monsters and falls hurt you, and your health slowly comes back. Monsters hit half as hard as before, and hitting anything knocks it back (monsters knock you back too).
- Monsters only spawn at night. Zombies and skeletons burn in daylight.
- Breath: underwater, 10 bubbles show how much air is left (about 15 seconds). When they run out you lose a heart every second until you come up. Creative mode doesn't drown.
- Monsters: Zombie, Skeleton, Spider, Creeper, Slime, Enderman. Mythic: Dragon, Griffin, Phoenix,
  Hydra, Kraken (lives in the sea), Basilisk, Wendigo. Nether: Blaze, Piglin, Magma Cube, Ghast.
  End: End Crystal. Endermen drop Ender Pearls and Blazes drop Blaze Rods.

## Not in it yet 🚧

Hunger and food, sound and music, key rebinding, shared monsters in multiplayer, outer End islands, chests that store
things, items dropped by explosions, and redstone beyond levers, transmitters and lamps.

## Files 📁

- `index.html`: the menu, hotbar, inventory and page styles
- `main.js`: player, powers, mining, inventory, crafting screens, redstone, achievements and the menu
- `playermodel.js`: the blocky player model used in third person
- `mods.js`: the mod list and how mods change the rules
- `powers.js`: all 20 powers
- `progress.js`: power challenges, the creature list and saved progress
- `settings.js`: the options screen
- `commands.js`: chat commands and cheats
- `mp.js`: multiplayer (other players, shared blocks, chat, Manhunt hits)
- `saves.js`: saved worlds in this browser
- `mobs.js`: monster models, spawning, AI, allies and combat
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
- `worldblocks.js`: the blocks and textures of the new biomes, caves and Sky Kingdom (ids start at 58)
- `worldfeatures.js`: volcanoes, cave pockets and the Sky Kingdom
- `weather.js`: the weather plan, rain, snow and lightning. `fx.js`: little particles. `maps.js`: Maps
- `world.js`: terrain, biomes, caves, trees, the Nether, Strongholds, the End, portals, physics and block meshes

## Tests

A zero-dependency smoke test catches bad merges (conflict markers, syntax errors, broken imports, missing HTML ids). Run it before every push; CI runs it too:

```
node test/smoke.mjs
```

The Nether tests (generation, structures, portal frames, saves) need a local copy of three.module.js:

```
THREE_MODULE=/path/to/three.module.js node test/nether.test.mjs
THREE_MODULE=/path/to/three.module.js node test/end.test.mjs
THREE_MODULE=/path/to/three.module.js node test/worldgen.test.mjs
```

`worldgen.test.mjs` covers the new biomes (each found for some seed), determinism, generation speed, the volcano, Sky Kingdom,
cave pockets and the weather plan (it skips itself without `THREE_MODULE`).

`end.test.mjs` covers the Stronghold (frames, a walkable route to the surface), filling 11 and 12 frames, the End island,
pillars, platform and exit portal, and the new recipes.
