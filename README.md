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
- **Super Hunter:** a human Hunter facing more than 5 players hits twice as hard, runs faster and takes
  half damage. Super Hunters have **no powers**: they can't use or unlock any.
- **Hunter characters:** a Hunter picks a hunter character (Wolf, Eagle, Shark, Cheetah, Owl, Robot,
  Drone, Mech Suit or Cyborg) or the plain Minecraft Player. Each has two hunter-only powers, unlocked by
  hunter challenges (hit and catch players). They only work, and only count, in Manhunt games.
  Players can't pick hunter characters, and Hunters can't pick myths.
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
- **Character:** the normal Minecraft Player (no powers), one of 22 classic creatures, or one of about
  190 myths, gods and heroes from 20 civilisations. A picker with a search box and civilisation tabs lists
  them (see Characters below). You don't pick the powers; the character does.
- **Seed:** type any text. The same text always makes the same world.
- **Power Challenges:** each power unlocks from one hard challenge, like defeating the Ender Dragon (see below).
- **Options:** settings (see below). Cheats are set for each world when you create it.

## Powers 🔓

Every power is locked until you beat its challenge. There are no levels: one hard challenge
unlocks one power for good. E uses a character's first power, Q the second. Gods have up to four powers: R and F use the third and fourth.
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

### More powers from myths and hunters

The newer powers are described by data in `characters.js` and run by one shared engine (`powerfx.js`): projectiles,
area effects, leaps, buffs, shields, summons, radar, a bridge and more. Each still needs its own challenge.
Hunter powers (🎯) need hunter challenges and only work in Manhunt.

| Challenge | How to beat it | Power |
| --- | --- | --- |
| Deep Diver | Dig down to height 10 or lower | Water Breathing |
| Moon Watcher | Survive 3 whole nights | Night Vision |
| Cloud Hopper | Climb to height 60 | Wing Leap |
| Above the Clouds | Climb to height 70 | Cloud Somersault |
| Long Walk | Walk 12000 blocks | Winged Sandals |
| Eye Contact | Defeat 8 basilisks | Stone Gaze |
| Monster Hunter | Defeat 150 monsters | Divine Shield |
| Heavy Hitter | Mine 600 stone | Heavy Throw |
| Brighter Than Fire | Defeat 6 phoenixes | Sun Blast |
| Kraken Catcher | Defeat 6 krakens | Trident Bolt |
| Fletcher | Craft arrows 16 times at the Fletching Table | Arrow Shot |
| Weaponsmith | Craft 3 diamond swords | Spear Throw |
| Strongest Around | Defeat 300 monsters | Mighty Strength |
| Web Cleaner | Defeat 40 spiders | Venom Spit |
| Bone Collector | Defeat 60 skeletons | Hex |
| Storm Chaser | Complete 8 Trials | Thunderstorm |
| Lumberjack | Chop 300 logs | Wild Growth |
| Battle Frenzy | Trial: defeat 25 monsters within 60 seconds | War Cry |
| Desert Digger | Mine 300 sand | Sandstorm |
| Pack Leader | Defeat 15 endermen | Call the Pack |
| Fire Fighter | Defeat 15 blazes | Inferno |
| Cool Down | Defeat 25 magma cubes | Whirlpool |
| Sweet Dreams | Defeat 5 ghasts | Lullaby |
| Obsidian Miner | Mine 12 obsidian with a diamond pickaxe | Far Sight |
| Quiet Please | Defeat the Warden | Soul Harvest |
| Master Builder | Craft 12 furniture blocks (chests, beds, shelves, barrels) | Shining Bridge |
| Cobble Maker | Mine 400 cobblestone | Net Trap |
| Good Vibrations | Collect 60 redstone | Rally Song |
| Wanderer | Walk 25000 blocks | Fairy Mist |
| Pot of Gold | Collect 64 iron ingots | Lucky Find |
| 🎯 First Catch | Catch a player as a hunter | Scent Tracking |
| 🎯 Sharp Eyes | Catch 3 players as a hunter | Eagle Eye |
| 🎯 Deep Sea Hunter | Catch 6 players as a hunter | Blood Scent |
| 🎯 Sneak Attack | Hit players 20 times as a hunter | Pounce |
| 🎯 Top Predator | Hit players 60 times as a hunter | Dive Attack |
| 🎯 Feeding Frenzy | Trial: hit players 10 times within 30 seconds | Frenzy |
| 🎯 Double Catch | Trial: catch 2 players within 2 minutes | Sprint Burst |
| 🎯 Target Locked | Catch 10 players as a hunter | Laser Beam |
| 🎯 Power Cut | Hit players 150 times as a hunter | EMP Pulse |
| 🎯 Rocket Scientist | Catch 15 players as a hunter | Rocket Boost |
| 🎯 Big Stomper | Catch 20 players as a hunter | Mech Stomp |
| 🎯 Night Shift | Catch 4 players as a hunter | Night Sight |
| 🎯 Full Upgrade | Catch 30 players as a hunter | Overclock |


### Characters 🧙

Every character is a row in `characters.js`: name, civilisation, kind (creature, god or hero), a one-line story,
colours and extras (wings, horns, tail, crown...) for the blocky model, and its powers. The picker on Create New
World and Multiplayer shows the civilisation, kind, story, each power with its description and 🔒 or ✅, and for gods
a "story" line with abilities that aren't game powers. Saved worlds keep the character by its id.

Gods come only from ancient religions that few people practise today (Greek, Roman, Egyptian, Norse, Celtic,
Mesopotamian, Maya, Aztec, Inca and Slavic). For traditions that are still lived today (Indian, Chinese, Japanese,
Persian, African, Polynesian, Aboriginal Australian, Native American, Korean, Arabian) there are only creatures and
folk heroes.

| Civilisation | Characters | Gods |
| --- | --- | --- |
| 🐉 Classic Creatures (23) | Minecraft Player, Dragon, Phoenix, Hydra, Necromancer, Lich, Vampire, Werewolf, Wendigo, Yeti, Griffin, Valkyrie, Djinn, Pixie, Centaur, Unicorn, Mermaid, Kraken, Troll, Minotaur, Golem, Sphinx, Kitsune | - |
| 🏛️ Greek (18) | Medusa, Pegasus, Cerberus, Cyclops, Siren, Daedalus, Icarus, Hercules, Perseus, Achilles, Atalanta | Zeus, Poseidon, Athena, Hermes, Artemis, Apollo, Hades |
| 🦅 Roman (10) | Romulus, Aeneas, Lupa | Jupiter, Mars, Neptune, Minerva, Mercury, Vulcan, Diana |
| 🔺 Egyptian (10) | Ammit, Apep, Bennu | Ra, Anubis, Horus, Isis, Thoth, Bastet, Sobek |
| ⚡ Norse (10) | Fenrir, Sleipnir, Frost Giant, Beowulf | Thor, Odin, Loki, Freyja, Heimdall, Skadi |
| 🍀 Celtic (11) | Kelpie, Leprechaun, Cu Chulainn, King Arthur, Merlin | The Dagda, Lugh, The Morrigan, Brigid, Cernunnos, Manannan mac Lir |
| 🏺 Mesopotamian (10) | Lamassu, Anzu, Gilgamesh, Enkidu | Marduk, Ishtar, Enki, Shamash, Ereshkigal, Enlil |
| 🦚 Persian (10) | Simurgh, Peri, Div, Karkadann, Azhdaha, Huma Bird, Rakhsh, Rostam, Kaveh the Blacksmith, Arash the Archer | - |
| 🐘 Indian (10) | Naga, Garuda, Makara, Airavata, Yali, Jatayu, Arjuna, Bhima, Karna, Savitri | - |
| 🐲 Chinese (10) | Chinese Dragon, Qilin, Fenghuang, Nian, Jiangshi, Pixiu, Huli Jing, Sun Wukong, Mulan, Hou Yi | - |
| 🦊 Japanese (10) | Tengu, Kappa, Oni, Tanuki, Yuki-onna, Ryu, Baku, Momotaro, Kintaro, Issun-boshi | - |
| 🐯 Korean (10) | Dokkaebi, Haetae, Gumiho, Bulgasari, Imugi, Samjoko, Bonghwang, Chollima, Hong Gildong, Jumong | - |
| 🌽 Maya (10) | Hero Twins, Camazotz, Seven Macaw, Alux, Zipacna | Kukulkan, Itzamna, Chaac, Ixchel, Ah Puch |
| 🦜 Aztec (10) | Ahuizotl, Cipactli, Xoloitzcuintli, Eagle Warrior | Quetzalcoatl, Huitzilopochtli, Tlaloc, Tezcatlipoca, Xolotl, Chalchiuhtlicue |
| 🏔️ Inca (10) | Amaru, Apu Kuntur, Ukuku, Chullachaqui, Manco Capac | Inti, Viracocha, Mama Quilla, Illapa, Mama Cocha |
| 🕷️ African (10) | Anansi, Ninki Nanka, Grootslang, Mokele-mbembe, Impundulu, Tikoloshe, Kongamato, Abada, Adze, Sundiata Keita | - |
| 🌺 Polynesian (10) | Maui, Rata, Kupe, Taniwha, Moo, Menehune, Patupaiarehe, Pouakai, Manaia, Marakihau | - |
| 🦘 Aboriginal Australian (9) | Bunyip, Yowie, Tiddalik, Muldjewangk, Min Min Light, Burrunjor, Drop Bear, Yara-ma-yha-who, Quinkan | - |
| 🦅 Native American (9) | Thunderbird, Mishipeshu, Horned Serpent, Piasa Bird, Sasquatch, Pukwudgie, Wampus Cat, Ogopogo, Memegwesi | - |
| 🪆 Slavic (10) | Baba Yaga, Koschei, Firebird, Leshy, Ilya Muromets | Perun, Veles, Svarog, Dazhbog, Morana |
| 🐪 Arabian (10) | Roc, Ghoul, Marid, Ifrit, Sand Jinn, Sinbad, Aladdin, Ali Baba, Scheherazade, Flying Carpet | - |
| 🎯 Hunters (9) | Wolf, Eagle, Shark, Cheetah, Owl, Robot, Drone, Mech Suit, Cyborg | - |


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
- E and Q use your powers; gods also have R and F
- T or / opens the chat. You can start a command with `/` or with the word `command`, e.g. `command powers`. Enter sends and keeps the chat open so you can read the answer; Enter on an empty box or Esc closes it
- F1 hides the HUD, F3 shows the debug screen

### Phones and tablets 📱

The game spots a touch screen and shows touch controls:

- Left stick: walk. Drag anywhere on the right side: look around. A quick tap there hits.
- Buttons: Jump, Down (sneak or fly down), Mine / Hit (hold), Place / Use, Power E, Power Q (and R, F for gods)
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

## What's in the world 🌍

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean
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
- `main.js`: player, powers (the older ones), mining, inventory, crafting screens, redstone, achievements and the menu
- `playermodel.js`: the blocky player model, drawn from a look (colours, wings, horns, tail...)
- `characters.js`: the myth, god, hero and hunter characters, civilisations and the newer powers with their challenges
- `charpicker.js`: the searchable character picker with civilisation tabs
- `powerfx.js`: the shared engine for data-driven powers
- `mods.js`: the mod list and how mods change the rules
- `powers.js`: all the powers (20 classic ones, the rest come from `characters.js`)
- `progress.js`: power challenges, the classic creature list, the full character list and saved progress
- `settings.js`: the options screen
- `commands.js`: chat commands and cheats
- `mp.js`: multiplayer (other players, shared blocks, chat, Manhunt hits)
- `saves.js`: saved worlds in this browser
- `mobs.js`: monster models, spawning, AI, allies and combat
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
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
THREE_MODULE=/path/to/three.module.js node test/characters.test.mjs
```

`characters.test.mjs` checks the character data: every power exists and has exactly one challenge, ids are unique,
gods come only from the allowed civilisations, and hunters and players stay separate. It skips itself without `THREE_MODULE`.

`end.test.mjs` covers the Stronghold (frames, a walkable route to the surface), filling 11 and 12 frames, the End island,
pillars, platform and exit portal, and the new recipes.
