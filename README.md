# Mythcraft 🐉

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

## Recipe Book 📖

Press **F** (or tap Recipes) for the Recipe Book (`recipebook.js`). Type an item name in the search box (names and
nicknames like "workbench" or "bomb" work; it also finds recipes that *use* the item). The list shows every recipe in
the game: crafting, the 2x2 hand grid, smithing upgrades, brewing, stonecutter, loom, furnace, smoker, blast furnace,
campfire, cooking pot and anvil repairs. Each card has the result, the station, and the exact grid with ingredient icons
(shapeless recipes are a list). A **green** card means you have everything and the station is within 5 blocks (the
hand grid needs none; the Cooking Pot must be in your pack): **click** crafts one, hover and press **Y** to craft as many
as possible. **Smelting cards (furnace, smoker, blast furnace, campfire) are information only:** never green, they never craft; you still need a real furnace and fuel. Cooking Pot cards craft only while the pot is in your pack. Other cards show missing items in red with have/need counts. Esc or F closes it (F while typing in the
search box just types). The 4th god power moved from F to **Z** (V was already third person view).

## ⚔️ Real Sword Fighting and Team Battle jobs 🩺

A world option (Create New World, **World** tab; Multiplayer screen too; saved with the world as `rs`, carried by the host's `opts`). Off by default: nothing changes when it is off.

- **50 hearts** (100 hp) for everyone. Humanoid mobs (not bosses, animals or non-humanoids) and players have six parts: head, body, left/right arm, left/right leg (`realsword.js`, pure rules; `rsrun.js` is the player's side; `limbfx.js` the poof, the limb cube and the Wounded hearts).
- A hit picks its part from the hit point's height and side (melee, arrows, other players). Head x1.5; body normal; a limb takes the same amount as the hearts do. At 0 part hp the limb pops off (a plain blocky cube and a grey poof, no gore) and 10 more hp are lost. One leg: half speed, no sprint. Both legs: 25% speed, no jump. Right arm: melee x0.5. Left arm: no shield or off-hand. Mobs get the same penalties.
- **Wounded** 🩹: after any limb hit, 1 hp every 2 s for 10 s (20 s after losing a limb, never more than 30 s).
- **Healing:** lost limbs stay lost through death and respawn (saved in the world save as `rs`). While a limb is missing nothing heals you (food, natural regeneration, Golden Apple, Regeneration): "Only a Doctor can heal you now". Only a **Doctor Potion** from a Doctor brings limbs back and stops Wounded. Food never stops Wounded. Respawn clears Wounded, Downed and Knocked out.
- HUD: a small body outline by the hearts (green, yellow, red; a lost part is grey with an ✕), 🩹 / 💔 / 💫 icons. The hit message says the part ("in the left leg").
- **Multiplayer** (no new topics): the `hit` message gets one field `p` (`'ll'|'rl'|'la'|'ra'|'h'|'b'`, validated); presence field `lp` is a short string of lost limbs; `rs` is in the world options.
- **Team Battle jobs** (`teamjobs.js`, `jobsrun.js`; pick one on the Multiplayer screen next to "My team"; presence field `jb`): 🧱 Builder (hold right click to place twice as fast, extra blocks), 🪤 Trapper (starts with traps; gm `tp` tells the team where they are, they do not hurt the team), ⚔️ Attacker (melee x1.2 within the cap), 🕵️ Spy (key F8: invisibility burst every 60 s, then enemy name tags for 5 s), 🩺 Doctor. At most 1 Doctor and 1 Spy per team: the earlier joiner keeps it.
- **Doctor rescue** (Real Sword Fighting on): a body hit in the centre of the chest can leave you 💔 **Downed** (15%, always on the final blow; 30 s, you crawl and cannot fight); a head hit that takes the last head hp leaves you 💫 **Knocked out** (60 s, you cannot move). A Doctor heals either one, restores limbs and stops Wounded with a **Doctor Potion** (item 1465; right click a teammate within 3 blocks; only a Doctor can use it; 5 at the start, +1 every 60 s up to 5; craftable from a Glass Bottle, Golden Apple and Potion of Healing). **Call Doctor** (key `-` in the Mythcraft keys, `\` in the Minecraft keys, or the touch button) sends gm `dr`: the Doctor sees "🩺 Sam needs a doctor!" and an arrow for 20 s. gm kinds added: `dr` (call), `dx` (a Doctor's heal), `tp` (a trap).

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
- **Player list:** hold F6 (or tap List) to see everyone, their side and their hearts.
- **Quest tracker:** click a challenge on the Power Challenges screen to pin it. Pinned quests (up to 5)
  stay in a list on the side of the screen with what to do and how far along you are.
- **Levels:** the green bar above the hotbar. Experience comes from defeating monsters, mining ores,
  finishing Trials and surviving Manhunt days. There is no top level. `/xp add <n>` (cheats) adds points
  or levels.

## Game modes 🎲

Pick a **Mode** on Create New World (Game tab) or on the Multiplayer screen. Multiplayer-only modes
(Hide and Seek, Snowball Fight) only show up on the Multiplayer screen. Coins, the shop, daily challenges and
trophies work in every mode. In multiplayer, the first player in a world picks the mode and later players join it.
In modes with rounds, press **R** (or the Start Round button on the pause screen) to start one.

- **Treasure Hunt:** 5 hidden Treasure Chests within about 150 blocks of spawn: on the ground, buried, in the top of a
  tree or in a cave. The same seed always hides them in the same places. You start with a Clue Scroll (right-click it to
  read the clue again). Each clue gives a direction, a rough distance and what the place is like (biome, near water, high or
  low). Open a chest (right-click) for loot, coins and the next clue. The HUD shows "Treasures 2/5". Treasure Chests can't be
  broken in Survival. Finding all 5 gives a firework show, coins and a trophy. Friends in the same world share finds.
- **Race:** a track by spawn: a loop of red and blue stripes with yellow edges, three arches for checkpoints and a black
  and white finish line. Countdown 3-2-1-GO, then 3 laps with the checkpoints in order. Your best time is saved for the
  world and shown in the Trophy room. In multiplayer, everyone races and the finishing order shows in chat.
- **Hide and Seek (multiplayer):** a random seeker is picked. The seeker's screen goes dark and frozen for 30 seconds while
  everyone else hides (hiders' name tags are hidden). Then the seeker hits hiders to tag them, and tagged hiders become
  seekers. The round ends when everyone is found or after 5 minutes. Scores show in chat.
- **Building Contest:** pick 5, 10 or 15 minutes. Everyone gets a flat 16 x 16 plot (plots stand in a row) and the Creative
  inventory, and can only build on their own plot. When time is up, everyone flies past each plot for 15 seconds and votes
  1 to 5 stars with the 1-5 keys. Results show in chat. Playing alone, you get a "Great build!" ending (take a screenshot).
- **Snowball Fight (multiplayer):** a snow fort arena by spawn, red team against blue. Right-click to throw Snowballs
  (unlimited in a round). A hit costs the other player one heart and pushes them back (never the last heart). First team to
  20 hits wins. Snowballs also work in Normal mode: breaking Snow gives some, and they only knock monsters back a little.

## Coins, shop, daily challenges and trophies 🪙

- **Coins:** earned from defeating monsters (1 to 5), treasure, race wins, contests, daily challenges and wins. The coin
  counter is on the HUD and is saved for each world.
- **Shop:** press **B**, or use Shop on the pause screen. 15 things to buy: Apples (right-click to heal), Snowballs, planks,
  stone bricks, tools, a Bed, Glowstone, Obsidian, an Ender Pearl, a Diamond and more.
- **Day counter and daily challenges:** the HUD shows "Day 12". Each new day (every 4 minutes) has one challenge in the
  quest list, like "Mine 20 stone" or "Walk 500 blocks". The same world and day always give the same challenge. Finishing it gives coins.
- **Trophies:** the Trophies screen (pause screen, or Power Challenges on the title screen) has a trophy for each boss you
  beat (Ender Dragon, Wither, Warden, Kraken, Hydra and more) and for each mode win. Locked ones are grey. Stored in this
  browser (`blockRealms.trophies`).

## Team Battle ⚔️ (multiplayer)

Two teams, **Red** and **Blue**, of any size (like 7 against 14). Pick the mode "Team Battle" on the Multiplayer screen (it
is multiplayer only). The first player in a world picks the **Battle type** (next to Mode); everyone who joins plays that
type. Everyone picks **My team**: Red, Blue, or Auto (joins the smaller team). Press **R** (or Start Round on the pause
screen) to start. **Team chat** (`/t <message>`, only your team, never from spectators), **team colours** (name tags, models,
the player list), **no friendly fire** and the **scoreboard** (F6) work the same in all three types. Multiplayer worlds are
not saved, so play a whole battle in one sitting. Files: `teambattle.js` (teams and Survive), `teamgames.js` (Capture the
Flag and Hide and Seek, pure rules plus one player's game), `flagmesh.js` (the flag model), `peace.js`, `hunterkit.js`,
`upgrades.js`, `modes.js` (wiring), `mp.js` (room options and presence), `main.js` (menu, respawn).

### Battle type 1: Survive
Hunters against Players, in **two rounds with swapped roles**. **Battle lasts** 1, 3, 5, 7, 10, 15, 20 or 100 days *per
round* (a day is 4 minutes), so "survive 10 days" and "survive 100 days" are just this type with that goal. Also **Peace
time** (0 to 3 days) and **Hunters in round 1** (Red or Blue). **Recommended:** 7 days a round with 2 days of peace is about
28 minutes a round and about 1 hour for both rounds. Peace time, Captain and Deputy, Babies and Upgrades, and the Hunter
Loadout below only exist in Survive.

- **Hunters and Players.** One team hunts and the other plays; name tags, models and the player list (F6) are in team
  colours with 🎯 for hunters. The Manhunt rules apply: Hunters pick hunter characters (with hunter powers), Players pick
  myths. The role changes by itself each round; if your character does not fit, you become the plain Player (Players) or
  the Wolf (Hunters). During peace time, **Change Character** on the pause screen lets you pick another. No AI Hunter.
- **Peace time** at the start of each round: no fighting, so teams can build secret bases and traps. Traps (TNT,
  pressure plates, tripwires, arrow dispensers, pistons, password doors, trapped chests, observers) are the normal ones
  and work on everyone, your own team too. Direct hits never hurt your own team (no friendly fire).
- **Peace time rules: no following** (`peace.js`, wired in `teambattle.js`, `modes.js`, `mp.js` and `main.js`). They apply only
  in peace time (every round) and never to spectators; they switch off when peace time ends and return in round 2's peace time.
  Enemies are invisible to each other (model and name tag hidden), the tracking powers (Scent Tracking, Sonar, Eagle Eye,
  Far Sight, Blood Scent: the radar) and the Hunter's nearest-player arrow show nothing, and an enemy who comes within 16
  blocks of you by moving closer is gently pushed away (small nudge each frame). (There used to be a Base Flag with a
  24-block zone; it was removed, and block id 464 is free again.)
- **Hardcore.** Once the battle has started, a defeated player is **out for the round**: they lose everything they
  carried (nothing drops; chests in the base keep their things) and become a **spectator** ("You're out!"): they fly around
  and watch, are invisible and can't touch blocks, hit or use team chat (normal chat still works). Before the battle
  starts, dying is normal.
- **Pick your team.** When you enter the world a screen asks for your team: Red, Blue (each shows how many players it
  has) or Surprise me (the smaller team). If you already chose Red or Blue under "My team" on the Multiplayer screen, the
  screen is skipped.
- **Captain vote.** The vote screen opens the moment you enter the world, also when you are alone on your team. Pick a
  teammate (or yourself), **Don't vote**, or **No Captain**. If No Captain gets more votes than any player, the team has
  no Captain and no Deputy and anyone on it can start the battle. If a teammate joins before the battle starts, the
  team votes again.
- **Captain and Deputy.** Each team has a Captain 👑 and a Deputy ⭐ (shown on name tags and in the scoreboard). By default
  they are the first two players to join the team. Anyone on the team can change them before peace time ends with
  `/captain <name>` and `/deputy <name>`. If the **Captain is defeated, everyone else on the team is out too, except the
  Deputy**, who loses everything they carry but becomes the new Captain (there is no new Deputy). If the Deputy is defeated
  first, the team just has no Deputy.
- **Winning a round.** When only one team has players left, it wins at once. At the day limit the team with more players
  still alive wins (a tie: more enemy defeats, else a draw). Then the round result shows, everyone is alive again with an
  empty bag, **the roles swap** (the Hunters become Players), peace time starts again and round 2 begins. Captains and
  Deputies stay unless changed. **Final result:** the team that won more rounds wins the battle; 1 to 1 goes to the team with
  more enemy defeats in total (still equal: a draw). The winners get coins and a trophy.
- **Chat:** `/t <message>` is team chat (only your team sees it, never from spectators).
- **Scoreboard (F6):** each team with its role, players alive, defeats, Captain and Deputy, the round, rounds won and days left.

### Battle type 2: Capture the Flag (`teamgames.js`)
No hunters and players, no peace time, no Captains, no Babies: two teams and two flags. **Time limit** 5, 10 or 15 minutes.
- Each team's **flag stands on a small pedestal (stone bricks, a Red or Blue block in the middle) at its team spawn**. The two
  spawns are 120 to 160 blocks apart, on opposite sides of the world spawn, picked from the world seed (`pickSites`: the
  first flat, dry pair out of 12 tries, else the least bumpy) and the ground is levelled, so every window builds the same.
- **Walk into the enemy flag** (within 2.4 blocks) to carry it: it is shown on your back (other players see a small flag, `cf`
  in presence) and you are **10% slower**. **Bring it to your own flag, which must be at home**, to score a capture; the
  enemy flag goes home. A carrier who is **defeated drops the flag** where they fell; a teammate (or the carrier) who
  **touches your own dropped flag sends it home**, and the enemy can pick a dropped flag up again. If a carrier leaves the
  game the flag goes home.
- **First to 3 captures wins**, or the most captures when the time is up (equal: a draw). The winners get coins and a trophy.
- **Not hardcore:** after a defeat you respawn after **5 seconds at your team spawn** (`Modes.respawnSeconds`, `teamSpawn`).
  Everyone gets a **basic kit** at the start and after each respawn (topped up): an iron sword, a bow, 32 arrows and 8 steaks
  (`basicKit`). Normal hits and arrows work between teams (capped like every Team Battle hit), never inside a team.

### Battle type 3: Hide and Seek (teams)
One team hides and the other seeks. **Seek time** per round: 5, 10 or 15 minutes; **Seekers in round 1**: Red or Blue.
- The hiders have **60 seconds** to hide (name tag hidden). The seekers are frozen with a dark screen and a countdown for
  those 60 seconds (like the single Hide and Seek mode). Then a seeker **tags a hider by hitting them** (no damage). A tagged
  hider becomes a **spectator** (like Survive's "out": they fly around and watch).
- A round ends when every hider is tagged or the seek time runs out. Then everyone comes back, **the teams swap** and round 2
  starts after 8 seconds. The team with **most tags in the two rounds** wins (equal: a draw).

### Ultra Hunters and Baby Players (Survive)
- **Pressure plates and tripwires** that players built (Redstone 2) are set off by every other player in the room, whatever their team: there is no team immunity (`R2.playerPresence`).
- **Hunters are always Ultra (Super) Hunters** in Team Battle, whatever the numbers: no powers, half damage, faster, hits
  hard. During peace time each hunter opens the **Hunter Loadout** (key **F7**, or the pause button) and picks one option for
  each slot; the gear arrives when peace time ends (and again in round 2 for the new hunters). Netherite tools are always
  included, and so are 16 steaks.
  - The Loadout screen (4 columns, mouse or keyboard; hover an option to read about it) has 6 armour sets, 8 weapons, 6 ranged
    weapons and 10 gadgets (pick one of each column):
  - Armour: **Netherite** (Protection IV), **Void** (new top tier, black and purple: 22 points, a bit more knockback
    resistance, blocks at most 85% even with Protection), **Dragon Scale** (diamond with Protection III, you can't burn),
    **Shadow** (20 points; name tag hidden and other players see you at half strength), **Storm** (20 points; +15% speed, half
    the knockback) and **Frost** (20 points; players who hit you are slowed for 2 seconds).
  - Weapon (Minecraft numbers; swing times too): Netherite Sword 8, **Netherite Battle Axe** 9 (slow swing), **Mace** 6 (+2
    after a fall), Trident 9, **Spear** 8 with 1 block more reach, **Scythe** 6 to every enemy in a 90 degree arc up to 3.5 blocks
    in front (even if you aim past them), **War Hammer** 8 with a huge push and a slow swing, **Twin Daggers** 4 with a very fast swing.
    The numbers are `WEAPON_STATS` in `hunterkit.js` (sword, Battle Axe, Mace and Trident take theirs from `balance.js`; Strength and the falling crit count too).
  - Ranged: Bow + 64 arrows, **Crossbow** + 64 arrows (tools feature), and four that hit at once along your aim and use no arrows
    (`HUNTER_BOWS` in `hunteritems.js`): **Light-Speed Bow** (7 damage, 64 blocks, 1.5 s), **Triple-shot Bow** (3 rays of 4, a
    little fan), **Explosive Crossbow** (6 damage plus a 3-block blast that hurts players near the hit and never changes blocks)
    and **Ice Bow** (5 damage, slows the player it hits for 3 s).
  - Gadget (one): 16 Ender Pearls, 8 Golden Apples, a Totem of Undying, a Grappling Hook, **Rocket Boots**, an **Invisibility Cloak**
    (both from the gadgets feature), the **Radar Compass** (hold it: an arrow, a name and a distance for the nearest other
    player), a **Trap Kit** (5 TNT and 5 pressure plates), 3 **Speed Potions** or the **Portal Gun**.
  - No normal hit in Team Battle does more than 18 damage (`HIT_CAP`; weapon numbers are in "Damage and balance"), except a Legend's fist (below).
- **Players start every round as a Baby:** 5 hearts at most, slow, small, can't sprint, no armour, hits only half as hard,
  pushed further and taking more damage (a 🍼 on the name tag and a Baby line on the HUD). They grow with **Upgrades**:
  press **U** (or Upgrades on the pause screen) and spend **Upgrade Points** on 8 tracks of 4 or 5 levels each (every level costs more):
  **Evolution** (Baby, Kid, Teen, Adult, Legend: size, hearts 5/7/8.5/10, slowness goes at Teen, sprinting from Teen),
  **Combat** (+10% damage a level), **Durability** (less damage and an armour slot per level), **Speed**, **Jump**,
  **Regeneration**, **Scholar** (+20% points) and **Stealth** (level 1 hides your name tag; higher levels hide you from the
  Hunters' tracker unless they are close). Points come from each day survived (3), defeating monsters (0.5, bosses 5), mining ores
  (coal 0.5 up to diamond 3) finishing Trials (4) and **treasure found** (2: opening a structure's loot chest, buried treasure or a Vault). A skilled team can reach Adult (26 points of Evolution) by the end of a
  7-day round with points to spare. **Legend** costs 30 more (56 points of Evolution in all, most of what a round gives): **50 hearts** (the HUD
  shows ten hearts for the share left and a number like `43/50`) and a fist that does about 20 damage and cuts through
  armour: it defeats an unarmoured player in one hit and an Ultra Hunter in Void armour in about 3. Everything resets at the start of each round. Hunters can't use upgrades.
- Size (and the Baby badge) are shown to other players; the Baby model is only drawn smaller (your hit box stays normal).

**Multiplayer messages:** no new room topic. Team Battle uses `gm` (kinds `sl` slowed and `kb` pushed (Loadout effects, `to` is the peer), `tb` start, `tk` defeat point, `cd` and `dd`
Captain and Deputy defeated, `rn` round over (Survive `{ w, t }`; Hide and Seek `{ rd, t, tg: [red tags, blue tags] }`), `tq`/`ts` catch-up for late joiners (`ts` carries `gs`, the Capture the Flag or Hide and Seek state)), `chat` (field `tc: 1` for team chat) and
the presence fields `tm` (team), `jt` (when they joined the team), `ot` (out), `sg` (growth stage), `su` (Stealth level),
`hd` (name tag hidden), `qt` (half visible, Shadow armour), `em` (emote). **Capture the Flag** adds the `gm` kinds `fp` (picked up: `{ t }` the flag's team), `fd` (dropped: `{ t, x, y, z }`), `fr` (returned home: `{ t }`) and `fc` (captured: `{ t, f }`), and the presence field `cf` (the team whose flag I carry). **Hide and Seek (teams)** adds the kind `hg` (a hider was tagged: `{ b }` the seeker; sent by the hider). The world options carry `bt` (`survive`, `ctf` or `hs`), `gd`, `pd`, `hf` and `cm` (minutes, shared with the Building Contest).

## Who Can You Trust? 💡😈😇 (multiplayer)

The family's own game, brought into Mythcraft as a multiplayer Mode (rules, role names and numbers are from the
`foes-and-allies` game: `src/sim.js`, `roles.js`, `ships.js`, `bots.js`). Everybody is a **lightbulb robot** on a spaceship. Roles are dealt at
random and secret. **Allies** do jobs and vote out Foes; **Foes** walk up to robots and kill; the **Death Stalker** switches between Ally and
Foe; the **Deafling** is on the Foe team and its "kill" turns a robot into a Foe. Allies win by finishing all the jobs or voting out every Foe;
Foes win when they are as many as everyone else.

**Play it:** Multiplayer screen, Mode: *Who Can You Trust?* (picking it sets Difficulty to Peaceful). The host picks the number of players (4 to 15;
robot AIs fill the empty seats), the number of Foes (fewer than half) and whether the Death Stalker and Deafling roles are in (a Deafling needs 2 or
more Foes; with 8 or more players there are 2 Death Stalkers). Friends type the same world name. **Anyone presses R in the lobby to start a round**
and becomes the host: their window runs the rules and the robot AIs, the others send what they do. If the host leaves the round ends; a player who
leaves is replaced by a robot AI after 5 seconds. Players who arrive during a round watch as ghosts.

| Key | While the mode is on (the mode owns these keys; they are listed in the controls box) |
| --- | --- |
| Q | kill (Foes; 40 s cooldown). The Deafling's Q turns the robot into a Foe (60 s). |
| R | report a body (stand close). In the lobby (or after a round) R starts a round. |
| E or right-click | use: do a job at a station, or call an emergency meeting at the red table (once, after 20 s) |
| T / Z / V / H | Death Stalker: **T** transform Ally/Foe, **Z** type a name to kill (2 times, as a Foe), **V** type a ghost's name to bring it back (your one save; the same save also lets you survive one kill), **H** half-dead: invisible, through walls, no jobs, ends by itself after 20 s |

**Role card, messages and touch (trustcard.js, trustui.js).** At round start a big **role card** shows your role, your goal and every power with what it does, how to use it, its key and its touch button name (keys come from the key map, so they match the controls). The HUD keeps a one-line role reminder and a **My role** button; the key **F9** (`roleCard` action, Numpad0 in the Minecraft preset) or the touch **Role** button reopens the card. When somebody gets you, tries to (a failed kill, a Death Stalker save, a Deafling bounce, a type-kill) or you are voted out, a big red message names who did it (a `big` flag on the existing `toast` events; on the wire the 4th item of a `t` event inside gm kind `wt` / `ev`). On touch screens a button cluster (Kill / Recruit, Switch, Type-kill, Save, Half-dead, Report, Use, Role, and Start round in the lobby) presses the same keys; the character's own Power E/Q/R/Z touch buttons hide during a round and go to the mode first, so they can no longer swallow role powers. Robot AIs vote for real (suspects, robots near the body, sometimes a hunch, otherwise skip); the result screen says "X was voted out! They were an Ally/Foe".

In the round there is **no free-text chat** (a typed message is refused, team chat is off) and names are limited to 10 letters and numbers. Meetings use
**buttons only**: preset phrases, a "SUS" button per robot (2 per meeting), a vote for each robot or Skip. Most votes ejects a robot; a tie or more
Skips ejects nobody. Ghosts fly (through walls) and are invisible to the living, can still do jobs (as in the original) and can watch meetings.

**The spaceship** is built near spawn when the round starts (`trustworld.js`), the same in every window: the *Sparkplug* layout, seven rooms in colours
(Bridge with the red meeting table in the middle, Snack Bay, Lab, Engine Room, Space Garden, Robot Repair, Charging Bunks), hallways, a ceiling with
lights. A tile of the original is 2 x 2 blocks. The ground is levelled first. Blocks are not breakable while a round is on.
**Jobs** (4 each; Foes have none) are at pillars with a coloured top: gold = hold right-click (or E) for 3 s, copper = flip four levers in the order
shown, emerald = connect the wires (same colour to same colour).

**Files:** `trustsim.js` (the rules, ported from `sim.js`/`roles.js`/`ships.js`, no DOM: `createGame`, `act`, `step`, `publicState`, `privateFor`,
role dealing, the ship, the pure parts of the three jobs), `trustbots.js` (robot AIs ported in simplified form from `bots.js`: walk to jobs, Foes
hunt robots that are alone, vote by suspicion), `trustworld.js` (the blocks), `trustui.js` (job overlays, name box, meeting and end screens, controls
box lines), `trustgame.js` (one player's copy of the game and the host's referee loop), `modes.js` (wiring), `mp.js` (room options and the look),
`playermodel.js` (the `bulb` look part), `main.js` (key and right-click hooks, ghost flying/noclip, chat off, menu rows), `test/trust.test.mjs`.
The robot look is a look string for `playermodel.js`, e.g. `ff5a5a 8a8f99 5a5f6b hair:ff5a5a bulb:ff5a5a` (`robotLook(colour)`).

**Room messages:** no new topic. It uses `gm` with the kind `wt`, sub-kind `t`: `go` (host: the roster, colours and settings), `pub` (public state: who is
alive or a ghost, bodies, job progress, the meeting), `prv` (to one player: their role, jobs and cooldowns), `ev` (to one player: toasts and
teleports), `bt` (positions of the robot AIs), `act` (a player's action, checked by the host), `q` (a late joiner asks). Secrets are only sent to the
player they belong to; this is soft secrecy (a player who reads the raw room messages could see other players' public state, but roles are never
broadcast). The world options carry `tn` (players), `tf` (Foes) and `tr` (`d` Death Stalker, `e` Deafling); the presence has `rb` (robot colour) and
`ot` (a watcher). Real players move with Mythcraft's physics; the host reads their positions from the presence.

**Tests:** `test/trust.test.mjs`: role dealing for 4 to 15 players, kill/report/meeting/vote, win checks, Death Stalker (type-kill, save, revive,
half-dead), Deafling, ghosts doing jobs, what each player may know, robot AIs playing whole games on their own, and (with `THREE_MODULE`) three fake
windows playing a round through the fake room.

## Game modes 2 🎲

More modes on the Mode choice (Create New World for the single player ones, Multiplayer for all). Press **R** to start a round.
Coins and trophies as before (the Trophies screen has a card for each).

- **Parkour:** a course of 14 platforms going north of spawn with gold checkpoints. R starts the timer; fall and you go back to
  the last checkpoint. Best time saved.
- **TNT Run:** a sand floor high up (north-west of spawn); every block you step on falls away. Your best time is saved.
- **Spleef (multiplayer):** the same floor made of snow; break the snow under the others. Last one standing wins.
- **King of the Hill (multiplayer):** a stone hill; stay on top for points for 3 minutes.
- **Zombie Waves:** a bigger wave of zombies each time (coins for each wave); best wave saved.
- **Boss Rush:** five tough creatures in a row (basilisk, griffin, wendigo, dragon, hydra).
- **Scavenger Hunt:** five things to collect, the same list for the same world; it shows in the quest list.
- **Story Mode:** 7 quests in a chain (wood, stone, a shelter, monsters, a long walk, a Trial, a boss) with coins; the quest shows
  on the HUD and in the quest list.
- **Build battle themes:** the Building Contest now gives each round a theme ("a dragon", "a pizza shop"...).
- **Achievement Book:** 18 achievements counted from your stats (Power Challenges screen, or Achievements on the pause screen).
- **Friends list:** the names of players you met in multiplayer (kept in this browser, `blockRealms.friends`) show on the Multiplayer screen.
- **Emotes:** **G** waves, **X** dances (you see yourself in third person; everyone else sees it too).
- **Not built (ideas that stay on the list):** Capture the flag, Tag, Sky wars, Block-drawing game, Pet show, Fishing contest,
  Cooking contest and Team dungeon runs.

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
- **Mods:** a mod list with categories and details; switch each one on or off, or make your own mod.
- **Character:** the normal Minecraft Player (no powers), one of 22 classic creatures, or one of about
  190 myths, gods and heroes from 20 civilisations. A picker with a search box and civilisation tabs lists
  them (see Characters below). You don't pick the powers; the character does.
- **Seed:** type any text. The same text always makes the same world.
- **Power Challenges:** each power unlocks from one hard challenge, like defeating the Ender Dragon (see below).
- **Options:** settings (see below). Cheats are set for each world when you create it.

## Powers 🔓

Every power is locked until you beat its challenge. There are no levels: one hard challenge
unlocks one power for good. E uses a character's first power, Q the second. Gods have up to four powers: R and Z use the third and fourth (F opens the Recipe Book).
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

### More characters and the Character Maker 🎨

`chars2.js` adds 50 characters: 20 heroes from public-domain legends and folk tales (civilisation "Legends and Folk
Tales", no gods), 8 Mythcraft originals, and 22 more hunter-only animals and machines. It also adds 10 powers (6 for
players, 4 hunter powers), each with one challenge and run by `powerfx.js`.

The picker has three views: **Characters**, **Make your own** and **My Characters** (`charpicker.js`, `charmaker.js`).
The maker (`customchars.js`) sets a name (16 letters), skin, shirt and pants colours, size, parts (wings, horns, antlers,
tail, ears, snout, beak, fin, cape, crown, halo, helmet, hat), a role (Player or Hunter) and up to 2 powers: only powers
you have unlocked, or all of them in Creative or with cheats; hunter powers only for the Hunter role. Characters are kept
in `blockRealms.customChars` (up to 30, validated on load), with ids like `cc-a1b2c3` that never match a built-in id.
A world stores its custom character (`custom` in the world list entry and in the world save), so it still loads after
browser storage is cleared. In multiplayer, presence carries `cl` (look string) and `cp` (power ids); other players
validate them before drawing the model.

### Character Mixes 🧬

Pick a character and press **Mix** at the top of its details (`mixpicker.js`, rules in `mixes.js`), then tap more characters to add them: the details show the mix with each part removable, and the button reads "Mix full (3/3)" at the limit. Normal players mix up
to **3**; a **Team Battle Captain** (Survive battle) can mix up to **5**. If you stop being Captain, the extra characters
are dropped at your next respawn or round and you are told. Hunters mix hunter characters, players mix player characters.
- **Look:** body colours of the first character; wings, horns, tail, halo and the other parts from all of them (each part
  once, at most 6 parts).
- **Powers:** the mix pools its members' powers (each once). You put them on the keys **E Q R Z**, and a 5-mix also gets
  **N** (the 5th key; X is dance). Only unlocked powers can be slotted (all of them in Creative or with cheats), none twice,
  and the power caps in `balance.js` still apply when a power runs.
- **Creature name:** a mix counts as its **own animal**. It gets a blended name (start of the first name, a syllable of
  each middle one, end of the last; 3 to 14 letters; Zeus + Phoenix = **Zeunix**), the same every time. You can rename it
  (letters, numbers and spaces, up to 16). "Made from: Zeus + Phoenix" is a small line under it. The HUD, name tags, scoreboard and chat
  show the creature name, and in "🧬 My Mixes" it is its own card with a 🧬 badge and its blended colours.
- **Hybrid:** civilisation label **Mythcraft Hybrids**, a one-line story ("A rare hybrid of Zeus and Phoenix, born when
  lightning met fire.") and one passive bonus from its members (`bonusFor` in `mixes.js`): a god or giant gives +2 hearts,
  a flier or runner +10% speed, a sea creature water breathing, a night creature night vision, otherwise +5% speed.
  Capped by `BONUS_CAPS`. It shows in the details.
- **Saving:** `blockRealms.mixes` in localStorage (up to 30, ids like `mx-a1b2c3`, validated on load). A mix is
  `{ id, name (made-from text), cname (creature name), role, members, look, powers }` (old mixes get a `cname` when loaded). The world keeps it too (`mix` in the world list entry and the save). In
  multiplayer, presence carries `cl` (look), `cp` (slotted power ids, up to 5) and `cn` (creature name, max 16); other players validate them.
- Tests: `test/mixes.test.mjs`.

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

## Minecraft players 🎮

For people who know real Minecraft (`mclike.js`, `keysui.js`, tested by `test/mclike.test.mjs`).

- **Control presets** (Options, Controls): **Mythcraft** (the old keys) or **Minecraft**. Minecraft turns Free Mouse off (locked mouse), sets sensitivity to 100%, and the mouse wheel scrolls the hotbar. Mythcraft is Free Mouse at 60%. Settings keys: `controlPreset`, `keyBinds` (your own changes, `{ action: code }`), `mcAsked`.
- **First start:** the first time you press Play a box asks "Do you play Minecraft?" (Yes: Minecraft controls / No: Mythcraft controls). `mcAsked` remembers the answer.
- **Change keys** (Options, Change keys...): click an action, press a key (Esc cancels). Rows that share a key turn red. "Reset to preset" clears your changes. Fixed keys that can not be given away: Esc, F2, P, the arrows, Enter.
- **Controls box:** bottom left, lists every control for the current preset (and your rebinds), scrolls if tall, and the toggle key hides it. How to Play shows both maps.
- Q drops one held item (Ctrl+Q the whole stack) as a pickup. Enchanted or special items can not be dropped yet. F swaps with the off-hand. E also closes a table screen.

| Action | Mythcraft | Minecraft |
|---|---|---|
| Walk, jump, sneak, sprint | WASD, Space, Shift, Ctrl / 2xW | same |
| Hotbar | 1-9 | 1-9 and the wheel |
| Inventory | I | E |
| Drop / off-hand | Backspace / \ | Q / F |
| Recipe Book | F | V |
| Camera view | V | F5 |
| Powers 1-4 (5th) | E Q R Z (N) | R G Z C (N) |
| Chat / command | T / / | T / / |
| Inventory (then Crafting, Recipe Book) | Tab (fixed) | Tab (fixed) |
| Player list (hold), hide HUD, debug | F6, F1, F3 | F6, F1, F3 |
| Controls box / How to Play | C / H | H / F4 |
| Shop, Overmon, Friends, Upgrades | B O K U | B O K U |
| Hunter Loadout / Squad come here! | F7 / L | F7 / L |
| Wave / dance | G / X | , / X |
| Overmon squad order | . | . |
| Carry a build: Select, Choose, Turn | ; ' , | ; ' -  |
| Next sports arena / ball / stop the song (Sports Kit) | = | = |
| Calendar, clock on screen (K10) | ` 0 | ` 0 |

Z (power 3) also starts a round. Who Can You Trust? keeps the Mythcraft keys while it is on. Keys the other features add (J, M, Y) are kept free in both presets.

- **Classic Minecraft rules** (multiplayer screen toggle, world option `cl`, checked by `cleanClassic` in `mp.js`): everyone is the plain Minecraft Player (no powers), no mods, gadgets or upgrades, and the Team Battle Hunter Loadout has only Minecraft gear: leather to netherite armour; iron, diamond and netherite swords, netherite axe, trident; bow or crossbow; shield, golden apples, potions or ender pearls. Damage numbers come from `balance.js`. Mythic Companions do not fight and there are no Overmon arena battles or squad fights in a Classic world (`noFight` in the companion and Overmon contexts); the companion, Overmon and forge items still work otherwise.

## Controls 🕹️

Press **How to Play** on the title or pause screen (or **H** in the game) for the full list. A compact controls box shows at the bottom right while you play on a computer, listing every key in groups; **C** hides or shows it. The code for the mouse rules is in `controls.js` (pure maths, tested by `test/controls.test.mjs`) and `aimfx.js` (the block outline).

- WASD move (double-tap W or hold Ctrl to sprint; Run button on phones), Space jump (or fly up), Shift sneak (or fly down)
- **Free Mouse mode** (Options, on by default): the mouse is never locked and the cursor is always shown. You mine, place and attack what is under the **cursor**. Turn the camera by holding the right button and dragging (held over 150 ms; a quick right click still places or uses), with the arrow keys, or by moving the cursor into the edge of the screen (slow). The crosshair is hidden; the block outline follows the cursor. Esc pauses and shows "Click to play". Turn Free Mouse off for the classic locked mouse (Esc frees it).
- Hold left click to mine. Click a monster to hit it.
- Right click to place a block, open a table, or flip a lever
- Aiming: the targeted block gets an outline. Options: Aim Assist (snaps to a block face within 4 degrees when you just miss), Big Crosshair (locked mouse), Camera Smoothing (default on), Mouse Sensitivity (default 60%). **[** and **]** lower and raise sensitivity by 10% with a toast.
- 1-9 pick a hotbar slot
- **I** opens the inventory. Click a slot to pick up or put down a stack. Esc closes it.
- **O** opens the Overmon screen (your box, squad and powers; Esc or O closes it). On phones, the **Overmon** button in the top row.
- **. (full stop)** gives your Overmon squad an order at what you point at: Battle! a monster or wild Overmon, Mine! a block; the same key at nothing toggles Follow / Stay (see Overmon).
- **Who Can You Trust?** (multiplayer): while a round runs the mode owns **Q** (kill), **R** (report), **E** (use a job station), **T** (transform), **H** (play half dead), **Z** (Death Stalker: type-kill) and **V** (Death Stalker: revive); outside a round (lobby or after the round) they go back to their usual jobs, except R which starts the next round.
- E, Q and R use your powers (gods also have a 4th power on Z; F opens the Recipe Book; V switches camera view). G waves, X dances. U upgrades, F7 loadout, L squad come here, B shop. Tab opens the Inventory.
- T or / opens the chat. You can start a command with `/` or with the word `command`, e.g. `command powers`. Enter sends and keeps the chat open so you can read the answer; Enter on an empty box or Esc closes it
- F1 hides the HUD, F2 photo mode, F3 shows the debug screen

### Phones and tablets 📱

The game spots a touch screen and shows touch controls:

- Left stick: walk. Drag anywhere on the right side: look around. A quick tap there hits.
- Buttons: Jump, Down (sneak or fly down), Mine / Hit (hold), Place / Use, Power E, Power Q (and R, Z for gods), Recipes
- Top row: Pause, Items (inventory), View (third person), Chat (commands), Overmon
- Tap a hotbar slot to pick it. Tap the inventory's Close button to go back.

Turning the phone sideways gives the most room.

## Tools ⛏️

Craft pickaxes, swords, axes, shovels and hoes at a Crafting Table, in wood (planks), stone (cobblestone),
iron and diamond, in Minecraft's shapes (a pickaxe is 3 of the material across the top and 2 sticks
down the middle; a hoe is 2 across the top and 2 sticks down the right).

- Stone, cobblestone, deepslate, coal and redstone ore need a **wooden pickaxe** or better
- Iron ore needs a **stone pickaxe** or better
- Gold ore needs an **iron pickaxe** or better
- Diamond ore needs an **iron pickaxe** or better
- Obsidian needs a **diamond pickaxe**
- Netherrack, Nether Bricks, Nether Quartz Ore, Stone Bricks and End Stone need a **wooden pickaxe** or better
- End Portal Frames and bedrock can't be broken in Survival

With the wrong tool a block breaks very slowly and drops nothing. Better tools are faster; axes speed up
wood, shovels speed up dirt, sand and snow, and swords hit harder.

## Crafting 🛠️

Press I for the 2x2 grid. Stand at a table and right click it for the 3x3 grid.

- Slots: left click picks up or puts down a whole stack. **Right click puts down just one** (or picks up half
  a stack), so you can spread 8 cobblestone over a recipe.
- Inventory: planks, sticks, a Crafting Table, a Lever, a Flint and Steel (Iron Ingot + Flint, in any order),
  Stone Bricks (4 Cobblestone in a square, makes 4), Blaze Powder (a Blaze Rod makes 2) and an Eye of Ender
  (Ender Pearl + Blaze Powder, in any order), String (1 Wool makes 4) and Nether Bricks (4 Nether Brick items)
- Crafting Table: furnace, chest, bed (3 wool + 3 planks), bookshelf, barrel, bread (3 wheat in a row), fishing
  rod, hoes, the other tables, Wireless Transmitter, Wireless Receiver, wands (see Magic)
- Cartography Table: map, House Blueprint (see Magic)
- Fletching Table: arrows
- Smithing Table: iron ingot (from raw iron and coal; a Furnace does it too, see below)

Tables: Crafting, Cartography, Fletching, Smithing.
Furniture: Chest, Bed, Bookshelf, Barrel. Chests and barrels hold 27 stacks each: right click to open (see Machines).

## Furnace and smelting 🔥

Craft a **Furnace** at a Crafting Table from 8 cobblestone in a ring (the middle stays empty). Place it and
right click it to open the furnace screen: an input slot on top, a fuel slot below, and the output on the right.
Put something to smelt in the top slot and fuel in the lower one. A fire shows how much fuel is left and an
arrow shows the progress. Take the result out of the right slot.

- Smelting takes 5 seconds per item and **carries on while the screen is closed** (as long as the furnace is in
  the part of the world around you). A lit furnace glows. Fuel is only used when there is something to smelt.
- Fuel: Coal and Charcoal (40 seconds each, 8 items), Blaze Rod (120), Wood (10), Planks (5), Stick (2.5)
- Smelts: Raw Iron to Iron Ingot, Raw Gold to Gold Ingot, Sand to Glass, Cobblestone to Stone, Log (Wood) to
  Charcoal, Netherrack to Nether Brick, and cooking: Raw Beef, Porkchop, Chicken, Mutton and Fish, and Potato
  (to Baked Potato). Ore blocks work too.
- Iron ore already dropped Raw Iron, and the Smithing Table already turned raw iron and coal into an ingot, so
  nothing changed there: the Furnace is a second way. The Smithing Table recipe still works.
- **Gold Ore** is new: it generates below height 16 (deeper than most iron) and needs an iron pickaxe. It drops
  Raw Gold. **Glass** is new too (it breaks without dropping anything). Mining a furnace gives back what was
  inside it.
- Furnace contents are saved with the world. In multiplayer, furnaces are your own: other players don't see inside.

## Farming 🌾

- Craft a **Hoe** (wood, stone, iron or diamond). Right click grass or dirt with it to make **Farmland**.
- Breaking grass sometimes drops **Wheat Seeds** (about 1 time in 8) and, more rarely, a **Carrot** or a **Potato**
  (about 1 in 30 each). Right click Farmland with Wheat Seeds, a Carrot or a Potato to plant it (it uses one up).
- Crops grow in 4 stages over about 3 minutes (each plant a little different). A crop remembers when it was
  planted, so one in a part of the world you walked away from catches up when you come back. Growth is saved with
  the world. Sleeping through a night grows crops too.
- Hit a crop to harvest it. Ripe wheat gives Wheat and some seeds, ripe carrots and potatoes give 1 to 3 more.
  A young plant just gives its seed back. If the farmland under a crop is dug up, the crop pops off.
- **Bread** is 3 Wheat in a row at a Crafting Table. There is no water needed and no bone meal yet.
- In multiplayer a crop only grows on the screen of the player who planted it.

## Animals 🐄

**Cows, pigs, sheep and chickens** spawn on grass in the Overworld in the daytime, in small herds near you
(never more than 14), and wander about. Hit one and it runs away for a few seconds. They drop food straight into
your inventory:

- Cow: Raw Beef and sometimes Leather
- Pig: Raw Porkchop
- Sheep (white): Raw Mutton and Wool
- Chicken: Raw Chicken and sometimes Feathers

Monster powers, your undead allies, Peaceful and `/kill @e` leave animals alone, and they don't count as
monsters for challenges. `/summon cow` (or pig, sheep, chicken) puts one in front of you. Breeding, shearing and
eggs are not in yet. **Wool** is a block you can build with. 1 Wool makes 4 **String**, and spiders drop 0 to 2
String too.

## Hunger and food 🍗

Ten drumsticks above the right side of the hotbar show how full you are (Creative has no hunger). Hunger goes down
slowly: a little with time, a little for each block you walk, more when sprinting, and a bit for each jump.

- **Eat** by holding right click with food in your hand for about 1.5 seconds. You can only eat when you are not full.
- Food: Cooked Beef and Porkchop 8, Cooked Chicken and Mutton 6, Bread, Baked Potato and Cooked Fish 5, Carrot 3,
  Raw Beef and Porkchop 3, Raw Chicken, Mutton and Fish 2, Potato 1 (points; each drumstick is 2). Raw food is fine
  to eat, it just fills you up less. Cook it in a Furnace.
- A nearly full bar (9 drumsticks or more) heals you slowly. Under 3.5 drumsticks your health stops coming back by itself.
  At 0 you slowly lose health, but it never takes you below one heart. On **Peaceful** hunger doesn't hurt.
- Dying fills the bar again. Hunger is saved with the world. `/hunger <0-20>` sets it (cheats).

## Fishing 🎣

Craft a **Fishing Rod** at a Crafting Table from 3 sticks and 2 string (sticks along the diagonal, string down the
right: `..S`, `.ST`, `S.T`). Hold it and right click while looking at water to cast a bobber. After 3 to 10
seconds a fish bites: the bobber dips, drops splash and the screen says so. Right click within 2 seconds to reel in
a Raw Fish (about 1 time in 8 something nicer: Gold Ingot, Leather, String, Flint or a Feather). Miss it and the
fish gets away, but the line stays and another one may bite. Right click with no bite to pull the line back in.
Walk too far away or put the rod away and the line comes in. Cook fish in a Furnace.

## Beds and sleeping 🛏️

Craft a **Bed** at a Crafting Table from 3 wool in a row over 3 planks. Wool comes from sheep.

- Right click a bed to set your **respawn point**, day or night. When you die you wake up next to it (or on top
  of it if there is no room). If the bed was broken or is blocked you wake up at the world spawn and are told so.
- At **night**, right click a bed to sleep: the screen fades, the time jumps to morning and the night passes for
  crops and furnaces too. If a monster is within 8 blocks you get "You may not rest now, there are monsters nearby".
- Beds only work in the Overworld.
- Multiplayer: the night only skips when everyone in the world is in bed at about the same time (within 10 seconds).
  If not, you just get the respawn point and are told the night goes on.
## Magic 🔮

Find **Magic Crystals** in the chests of **Wizard Towers** (`/locate wizard_tower`), or dig **Crystal Ore** (rare,
below height 15, needs an iron pickaxe or better).

- **Wizard Tower:** a rare tall stone brick tower with a purple roof, on flat land. A stair spiral round a bookshelf
  pillar climbs to the top room (the door is on the west side). The chest up there holds Magic Crystals, one random
  wand and two Spell Books.
- **Wands** (Crafting Table, a crystal with its element on its left and two sticks under it):
  Fire Wand (Blaze Powder), Ice Wand (Snow) and Healing Wand (Glowstone). Right click to cast. Each wand has a
  cooldown (shown on its hotbar slot) and 50 uses (the number on the slot). Creative never wears them out.
  - Fire: a fireball flies where you aim and hurts the first monster it hits. It never breaks blocks.
  - Ice: freezes monsters round the spot you aim at for 3 seconds. They stop dead and turn blue.
  - Healing: gives you 3 hearts.
- **Spell Books** (found in tower chests): right click to read one. The effect lasts 30 seconds, shown on the screen
  with the time left, and the book is used up. Levitate floats you up (Shift sinks), then a gentle fall until you
  land. Night Vision makes everything bright. Speed makes you walk 50% faster.
- **Joke Book** (inventory: 1 Planks + 1 Bookshelf): right click for a joke. It tells all 35 jokes before it repeats
  any, and is never used up.
- **House Blueprint** (Cartography Table: 2 Planks + 1 Coal, in any order): it never builds anything. Right click
  the ground to see a blue see-through ghost house, with the door towards you. It is only a picture: you can walk
  through it and it isn't saved. Build it yourself with blocks; the ghost blocks disappear as real blocks fill them,
  and the screen shows `Blueprint: 37 of 120 blocks`. Right click again (or press B) to change between 3 houses
  (Flat Cottage, Pointy House, Long Hut). Shift + right click puts it away.
- `/give` knows every one of these (`/give fire_wand`, `/give spell_book_levitate`, `/give joke_book`,
  `/give blueprint`, `/give crystal`).
## Decorations and gadgets 🎀

These use planks, sticks, snow, iron and obsidian (banners and paintings do not need wool).
All of them are in the Creative inventory and work with `/give` (for example `/give banner`, `/give grappling_hook`).

| Thing | Recipe | How it works |
| --- | --- | --- |
| Banner | Crafting Table: 6 planks (2 rows of 3) over a stick in the middle | Put it on a wall or the ground. Right click: next pattern (Stripes, Cross, Border, Half, Star, Sun, Moon); after the last one the colour changes (8 colours). Hold Redstone (red), Diamond (blue), Blaze Powder (orange), Quartz (white) or Coal (black) and right click to pick that colour |
| Sign | Crafting Table: 3 planks over a stick in the middle (makes 2) | Place it, then a box opens: 4 lines of up to 15 letters. Right click it again to change the text. Esc or Done saves |
| Item Frame | Crafting Table: 6 sticks and 1 plank, planks in the middle (makes 2) | On a wall. Right click with an item to show it; right click with an empty hand to clear it (the item is not used up) |
| Painting | Crafting Table: 8 sticks around 1 plank | On a wall. It picks one of 8 pictures (Sunset, Mountains, Dragon, Castle, Flower, Ocean, Rainbow, Cat); right click to change it |
| Ladder | Crafting Table: 7 sticks in an H shape (makes 3) | On a wall. Walk into it: forward or jump climbs, Shift holds still, otherwise you slide down slowly |
| Scaffolding | Crafting Table: 2 planks and 5 sticks (makes 4) | Stacks up and breaks at once. Jump to climb up inside it, Shift to climb down, otherwise you hold still |
| Birthday Cake | Crafting Table: 3 Snow (top row), 2 Redstone Dust (sides, middle row), 3 planks (bottom row) | On the ground. Right click eats a slice (7 of them): +1 heart and a firework |
| Glow Paint | Inventory: Glowstone + Redstone Dust (makes 8) | Right click a block to make it glow like Glowstone. Breaking the block removes the paint |
| Grappling Hook | Crafting Table: 3 Iron Ingots and 2 sticks (hook shape) | Right click: a rope flies to the block you aim at (up to 24 blocks) and pulls you there in about half a second. Waits 2 seconds between uses |
| Lava Surfboard | Crafting Table: 2 Obsidian (top corners) over 3 planks | Aim at lava or water and right click to ride: WASD glides at boat speed, lava can't hurt you. Shift gets you off at the nearest shore and you keep the board |
| Weather Wand | Inventory: Blaze Rod + Diamond | Right click: clear, rain, snow, thunder, round and round. Rain and snow fall around you, the sky goes darker, and thunder flashes |

Banners, signs, frames, paintings and cakes are drawn as small meshes only near you (30 blocks). What they remember (banner
colours, sign text, cake slices, glow paint) is saved with the world in `blockData`. In multiplayer the details come with each block
change, so others see your signs and banners; players who join later get the blocks but not the details.
The Weather Wand and the `/weather` command both call `setWeather(kind)` in `weather.js` (see Weather).
On phones and tablets there is no Shift, so ladders slide down and scaffolding holds still.

## Wireless redstone 📡

- Lever: right click to switch it on or off
- Wireless Transmitter: powers the receivers on its **channel** (inside its **range**) while a lever, button or Redstone Block touches it
- Wireless Receiver: a lamp that lights up when powered. A lit receiver also powers whatever touches it (doors, lamps, pistons, dust)
- **Channels:** right click a transmitter or receiver and type a number from 0 to 99. A receiver only turns on from transmitters (and Remotes) on its own channel. Looking at one shows its channel (and range) in the look text. Blocks from old worlds have no channel saved and count as channel 0, which is how it always worked
- **Range:** sneak + right click a transmitter to cycle 16 blocks, 64 blocks, unlimited (the default). Distance is measured in all three directions
- **Wireless Remote** (Crafting Table: Ender Pearl or Magic Crystal on top, Iron Ingot, Redstone Dust, Iron Ingot below): right click to switch its channel on and off from anywhere in the same dimension (a remote has no range limit). Sneak + right click picks the Remote's channel (it starts on 0, and forgets it when the page is closed). Each dimension has its own set of switched-on channels

Multiplayer: a channel or range change is sent with the block's details (the normal `block` message), and a Remote press goes out as a `gm` message `{ k: 'wlr', c: channel, on: 0|1, dm: dimension }`. Every player works out which receivers are lit by themselves. No new room topic.
Saved: the transmitters' and receivers' `{ ch, rng }` in `blockData`, and the channels the Remote switched on in the save field `wlOn` (`{ dimension: [channels] }`).
Code: `wireless.js` (rules and `makeWireless`), `wirelessitems.js`, `wirelessrecipes.js`; item id 1298 (Wireless Remote), no new blocks. `test/wireless.test.mjs` checks channel matching, range, the Remote, old-world defaults, messages, saving and the real redstone machines.

## Play-time limits ⏳

- **Party time limit:** on the Multiplayer screen the host picks Off, 15, 30, 45, 60 or 90 minutes. Everyone sees `⏳ m:ss left` in the HUD, gets a toast at 5 minutes and at 1 minute, and at 0 sees "Time's up! Great game 🎉" and goes back to the title. The limit travels in the world settings (`opts.tl`, minutes); the host sends `gm` `{ k: 'ptl', left: seconds }` every 10 seconds (late joiners and clocks catch up) and `{ k: 'ptd' }` when time is up.
- **Break reminders:** Options, Break Reminders: Off, every 20, 30 (the default) or 45 minutes of play. A toast says "You've played for 30 minutes — time for a stretch! 🧘". Works alone and in multiplayer; the count restarts when a world starts.
- **Grown-up settings 🔒** (Options): a grown-up picks a 4-digit PIN the first time. It is kept hashed (salted) in the browser's `localStorage` under `blockRealms.parental`, together with the daily limit (off, 30, 60, 90 or 120 minutes), optional allowed hours (for example 07:00 to 19:00, overnight works too), "allow multiplayer", the Safety rows (Chat with, Join worlds), and the play seconds for each of the last 14 dates. When the limit is reached (or it is outside the allowed hours) the world is saved and a full-screen "That's all for today! See you tomorrow 🌙" stays up. Only the PIN gets past it: it can add 15 minutes or open the settings to change the limit. Starting a world again while over the limit shows it again. Multiplayer off means the Join button says it is switched off.
- **Please note: this is a gentle limit, not a security control.** It lives in the browser, so a determined person can get around it by clearing the browser data, using another browser or profile, or editing `localStorage`.

Code: `playtime.js` (rules, no browser needed), `playtimeui.js` (screens and timers). `test/playtime.test.mjs` checks the countdown and warnings, break timing, daily tracking across dates, the PIN hash, allowed hours and the limit.

## Redstone machines ⚙️

Everything here is made at the Crafting Table unless it says Inventory. Machines react to a block changing
nearby, so they cost almost nothing when nothing is happening.

**Power.** Levers, Buttons (on for 1 second) and Redstone Blocks power things. **Redstone Dust** (hold it and
right click the floor) carries power up to 15 blocks, and climbs one block up or down. Anything touching a lit
source or lit dust is powered.

| Machine | How to make it | What it does |
| --- | --- | --- |
| Button | Inventory: Cobblestone + Redstone, makes 2 | Right click: power for 1 second |
| Redstone Block | 9 Redstone | Always powered |
| Note Block | planks around 1 Redstone | Right click to change the pitch (25 steps, shown as "Note: F#"). Plays when powered or punched. Wood below = bass, stone = drum, sand or gravel = snare, glowstone = flute, anything else = bell |
| Piston | 3 planks, 2 cobblestone, 1 iron, 1 redstone (row 1 planks, row 2 cobble-iron-cobble, row 3 cobble-redstone-cobble) | Pushes up to 12 blocks the way you were looking when you placed it (a coloured nozzle shows the front). Pulls back when the power goes. Can't push bedrock, obsidian or other unbreakable blocks |
| Sticky Piston | Inventory: Piston + Flint | Like a piston, and pulls one block back |
| TNT | Coal and Sand in a checker pattern | Light with Flint and Steel (right click) or power. 4 second fuse that flashes. Blasts other TNT nearby into the air |
| Cannon | 6 iron + TNT | Fires a primed TNT the way it faces when powered, every 1.5 seconds. It explodes when it lands |
| Hopper | 5 iron + Chest | Moves 1 item every 0.4 seconds from the container above (or an item lying above it) into the container it faces |
| Dropper | 7 cobblestone + 1 redstone | Drops one item from its 9 slots when powered |
| Rail | 6 iron + 1 stick, makes 8 | Joins up with the rails next to it, straight or round a corner |
| Powered Rail | 6 iron + stick + redstone, makes 4 | Lit by power (or by a lit powered rail up to 8 rails away): speeds carts up. Dark ones brake |
| Minecart | 5 iron | Right click it on a rail. Walk into it to push it, right click to ride (W faster, S slower, Shift to get off), hit it to pick it up |
| Jetpack | iron, redstone and blaze powder | Keep it in your inventory and hold Space to fly up. Each Redstone Dust in your inventory is 10 seconds of fuel |
| Teleporter Pads | iron, redstone, ender pearl, makes 2 | Pads link in pairs in the order you place them ("Pad A linked to pad B"). Step on one to go to the other. 3 second cool-down |
| Password Door | planks, redstone, iron | 2 blocks high. You pick the password when you place it. Right click for a keypad, or say the password in chat within 5 blocks. Open for 5 seconds |

Chests, barrels, hoppers and droppers open a screen when you right click them. A broken chest drops what is
inside on the floor. Dropped items are small blocks you walk over to pick up; they disappear after 2 minutes
and are not saved.

Machine details (which way a piston faces, what is in a chest, passwords, pad links) are saved with the world
as `blockData`. In multiplayer other players see the blocks move, but only the player who flips a switch runs
the machines, and machine details are not shared. Not built yet: sloped rails, hopper minecarts, TNT in
multiplayer, pressure plates.

## Ores are rare 💎

Ores are harder to find and slower to mine than in earlier versions: about half as many coal, iron, copper and gold ores, diamonds about a third as common and only below height 10, ore blocks take 1.5× as long to break, and smelting takes 7 seconds per item.

## Mods 🔧

Mods change the rules. Open **Mods** in the menu, pick a category tab (All, Player, Monsters, World,
Cheats, My Mods), choose a mod and press Enable. Each mod shows its category, version and author. Mods
are per player and saved in this browser (`blockRealms.mods`); they combine (numbers multiply, switches
turn things on).

- **Player:** Speedy Feet, Turbo Sprint, Super Jump, Tiny Me, Giant Me, Long Arms, Iron Skin, Glass Cannon,
  Feather Feet, Bouncy Blocks, Fire Immunity, Water Walker, No Regeneration, No Hunger
- **Monsters:** Big Monsters, Giant Monsters, Monster Shrink, Monster Party, One-Hit Monsters, Friendly Monsters
- **World:** Low Gravity, Moon Gravity, Bright Nights, Always Day, Always Night, Fast Day, Crazy Day,
  Rainbow World, Slippery World, Item Rain
- **Cheats:** Quick Hands, Super Tools, Double Ores, Treasure Luck

These 34 are free. There are 66 more in the coin shop, 100 in all: see **Coin Store and Mods**.

No Hunger keeps the hunger bar from going down (you can still eat). Double Ores also works on Gold Ore and Crystal Ore.

### Mod Maker

Press **Make a Mod**: type a name (up to 24 letters), pick a colour, then set sliders (size, reach, speeds,
jump, gravity, damage, mining, ore and chest loot, monster size/damage/count, day speed, night light) and
switches (no regeneration, no fall damage, one-hit monsters, friendly monsters, always day/night, rainbow,
item rain, bouncy, slippery, fire immunity, walk on water). Save puts it under **My Mods**, where you can
Enable, Edit or Delete it. Your mods are saved in this browser (`blockRealms.customMods`, up to 20) and
combine with the built-in mods.

## Coin Store and Mods 🪙🔧

**No real money anywhere.** Everything is bought with coins you earn by playing, or with Mythcraft Gold from boss kills.
Press **B** (the Shop). Below the normal things it has: **Mythcraft Gold**, **Today's rare item**, **Surprise Chests** and the **Mod Store**.

- **Mythcraft Gold 🥇:** a premium coin for all your worlds, saved in this browser (`blockRealms.gold`). You only get it from
  boss kills and trophies: a boss gives 3 Gold the first time and 1 after that, and each mode win gives 2 Gold once.
- **Today's rare item:** one rare thing per day (the same for everyone that day: Totem of Undying, Elytra, Trident, Netherite
  Ingot, Emerald, Phoenix Feather, Golden Apple, Ender Pearl, Diamond or Shulker Shell). It costs 1 to 5 Gold and you can buy one a day
  (`blockRealms.dailyRare`).
- **Surprise Chests:** the **Surprise Chest** costs 25 coins and gives 3 random things (planks, coal, iron, apples, now and then a Diamond or a
  Saddle). The **Golden Chest** costs 3 Gold and gives 4 better things (Diamonds, Emeralds, Golden Apples, now and then a Totem, an Elytra or a Trident).
- **Mod Store:** there are **100 mods** in all. The first 34 (Player, Monsters, World and Cheats) are free and always yours. The other 66 have a
  coin price. Buy one once and it is yours for good (`blockRealms.unlockedMods`, kept in this browser). Switch it on in **Mods** on the title
  screen (locked mods show 🔒 and the price there). In **Creative** or a world with **cheats**, every mod is free to take. Mods you switched
  on before keep working. A mod you switched on but have not bought does nothing until you buy it.
- **Content packs** (11) only work while their mod is on: their blocks and items always exist (you can `/give` them), but the recipes and what
  they do only work with the mod on. **Rule mods** (55) only change modifiers (speed, size, gravity, monsters, weather, day length, drops, colours).

All 100 mods, with the price in coins:

- **Player (28):** Speedy Feet (free), Turbo Sprint (free), Super Jump (free), Tiny Me (free), Giant Me (free), Long Arms (free), Iron Skin (free), Glass Cannon (free), Feather Feet (free), Bouncy Blocks (free), Fire Immunity (free), Water Walker (free), No Hunger (free), No Regeneration (free), Mega Jump (40), Sprint King (50), Snail Pace (10), Thick Skin (30), Paper Skin (15), Hammer Fists (30), Feather Fists (15), Eagle Eyes (25), Zoom Eyes (25), Mini Hero (20), Titan Me (70), Slow Stomach (25), Brainy (60), Reach Master (25)
- **Monsters (17):** Big Monsters (free), Giant Monsters (free), Monster Shrink (free), Monster Party (free), One-Hit Monsters (free), Friendly Monsters (free), Slow-Mo Monsters (30), Zoomy Monsters (40), Sleepy Monsters (45), Gentle Monsters (25), Brutal Monsters (20), Tiny Horde (40), Quiet Nights (30), No Monsters (80), Mega Horde (20), Big Heads (35), Hyper Giants (60)
- **World (21):** Low Gravity (free), Moon Gravity (free), Bright Nights (free), Always Day (free), Always Night (free), Fast Day (free), Crazy Day (free), Rainbow World (free), Slippery World (free), Item Rain (free), Slow Day (25), Time Warp (25), Heavy World (15), Floaty World (40), Glow Nights (30), Ice Skater (35), Bounce Castle (35), Always Rain (30), Snow Globe (30), Thunder World (45), Twilight (40)
- **Cheats (11):** Quick Hands (free), Super Tools (free), Double Ores (free), Treasure Luck (free), Triple Ores (70), Ore Flood (120), Treasure Lord (80), Lightning Hands (90), Mighty Mouse (100), Fortune Cookie (90), Creative Mining (150)
- **Packs (11):** Mega Tools (250), More Ores (300), Backpacks (180), Mini-map (120), Teleport Stones (200), Cooking Plus (150), Better Animals (160), Magic Pack (280), Pet Pack (170), Biome Pack (220), Tech Pack (350)
- **Silly (12):** Chicken Rain (60), Upside-Down Camera (20), Mirror World (20), Dizzy World (25), Rainbow Trails (40), Floaty Items (35), Retro Grey (15), Sepia Dream (15), Neon Glow (20), Inverted Colours (20), Dreamy Blur (15), Fish Eye (20)

What the content packs do:

| Pack | What you get |
| --- | --- |
| Mega Tools | **Mega Hammer** (5 diamonds, 2 sticks) mines a 3 x 3 square of stone; **Excavator** (a Diamond between 2 Iron Ingots over 2 sticks) digs a 3 x 3 square of dirt, sand and gravel |
| More Ores | Mining stone (and 3 times as often deepslate) sometimes drops a **Ruby, Sapphire or Topaz**. Each makes a pickaxe and a sword as good as diamond |
| Backpacks | **Backpack** (leather, string, a chest): right-click to open 27 more slots; the contents stay in the item (`box`, like the Shulker Box) |
| Mini-map | A map in the top right corner: 48 x 48 blocks, a red dot (you) and a line where you look |
| Teleport Stones | **Teleport Stone** (cobblestone, 4 Ender Pearls, obsidian makes 2). Right-click one to jump to the next stone you placed, round and round |
| Cooking Plus | **Pizza** (9 food), **Hearty Stew** (10), **Apple Pie** (7), **Honey Cookie** (4, makes 4) |
| Better Animals | New cows, pigs, sheep and chickens can be golden, pink, spotted or rainbow |
| Magic Pack | **Lightning Wand** (zaps monsters where you aim), **Leap Wand** (a big jump with a soft landing), **Sun Wand** (clears the weather); 20 spells each |
| Pet Pack | **Pet Treat** (heals any pet fully, tames wild animals half way) (the Pet Whistle is a Magic Gadget) |
| Biome Pack | **Candy, Crystal and Frost Seeds**: right-click the ground to grow a 9 x 9 patch of a new biome. Overworld only |
| Tech Pack | **Solar Panel**, **Battery** and **Electric Furnace**: a furnace that needs no fuel while a Solar Panel (in daylight) or a charged Battery is within 3 blocks. Batteries charge next to a Solar Panel in daylight and start empty when you load a world |

Silly rule mods: Chicken Rain (chickens fall and leave Feathers), Upside-Down Camera, Mirror World, Dizzy World, Big Heads, Rainbow Trails, Floaty
Items, Slow-Mo Monsters, and the screen colour mods (Retro Grey, Sepia Dream, Neon Glow, Inverted Colours, Dreamy Blur).

Code: `modlist.js` (the 66 store mods and their prices), `mods.js` (the 34 free ones, modifiers, `TOTAL_MODS`), `storelogic.js` (unlocking, buying, Gold, the rare item,
chests), `storeui.js` (the shop sections), `modpacks.js` (pack rules, no Three.js), `storegame.js` (the packs and silly mods running in the game),
`modgate.js` (the switch recipes and pets ask: is this mod on?). Recipes with a `mod` field in `storerecipes.js` are skipped while that mod is off.
`/give`, `/summon` and Creative can still use everything.

## Furniture 🪑📺

Part of the normal game: **no mod and no coins needed**. Furniture is a decoration block (see Decorations): it must stand on the ground, faces you when you put it down
(`blockData` `r`) and is drawn as little boxes near you. Right-click a seat to sit (move, jump or Shift to get up).

| Thing | Recipe (Crafting Table) | Right-click |
| --- | --- | --- |
| Chair (makes 2) | `P.` / `PP` / `S.` (planks, sticks) | sit |
| Table | `PPP` / `S.S` / `S.S` | |
| Sofa | `W..` / `WWW` / `PPP` (wool, planks) | sit |
| Blue Sofa | Sofa + Amethyst Shard (hand) | sit |
| Lamp | Glass, Coal, Stick in a column | |
| Shelf (makes 2) | `PPP` / empty row / `PPP` | |
| Wardrobe | `PPP` / `PCP` / `PIP` (planks, Chest, Iron Ingot) | opens 27 slots like a chest (a full block) |
| TV | `III` / `GRG` / `III` (iron, glass, redstone) | next channel: Color Bars, Dragon Flight, Bouncing Slime, Night Sky, Soup Bubbles, Snowy Screen (small animated pictures drawn on a canvas) |
| Log Chair (makes 2) | `W.` / `WW` / `W.` (logs) | sit |
| Stone Table | `CCC` / `.C.` / `.C.` (cobblestone) | |
| Mushroom Stool (makes 2) | 3 Bouncy Mushrooms over a stick | sit |
| Shell Lamp | Scute, Sea Pearl, Scute in a row | |
| Bamboo Chair (makes 2), Bamboo Table | like the log chair and the table, from Bamboo | sit |
| Flower Vase | pink flower and yellow flower over Glass | |
| Leaf Bush | 4 Leaves (hand) | |

Beds, chests, bookshelves and barrels were already there. Furniture counts for the Master Builder challenge. There is no stairs and slab shape system in the game yet, so
furniture is drawn as simple boxes (`changeBlock` in `main.js` now sets a block's details after the redstone clean-up, which used to erase them): models are in `furniture.js` (`MODELS`), the TV channels in `CHANNEL_DRAW`. Furniture blocks: ids 224-239; Wardrobe 240.

## Vehicles 🚗✈️

Part of the normal game: **no mod and no coins needed**. They are rides (see Rides and pets), so you right-click one to get in, they are saved with the world, left-click
picks them up again, and `/summon car_red|car_blue|car_green|car_yellow|bus|truck|tractor|motorbike|train|plane|helicopter` works. Put one down with right-click on the ground (a train on a rail).

| Vehicle | Recipe (Crafting Table) | Speed (blocks per second) | Notes |
| --- | --- | --- | --- |
| Car (red, blue, green, yellow) | `.C.` / `GIG` / `IRI` (glass, iron, redstone) with paint on top: Redstone, Diamond, Emerald or Gold Ingot | 14 | a horse is 9 |
| Bus | `PPP` / `GGG` / `IRI` | 10 | big |
| Truck | `G..` / `PPP` / `IRI` | 11 | |
| Tractor | `.G.` / `III` / `IRI` | 7 | slow |
| Motorbike | `.I.` / `IRI` / `I.I` | 16 | |
| Train | `III` / `IGI` / `IRI` | 12 | only moves along rails (any rail, also powered rails); stops where they end |
| Plane | `.I.` / `III` / `GRG` | 20 | flies: Space up, Shift down; Shift on the ground gets out |
| Helicopter | `III` / `.I.` / `GRG` | 11 (up 9) | flies, slower and can climb faster |

Wheeled vehicles drive like a horse (WASD steers, they hop up one block). **Not done here:** go-karts, submarines and hot-air balloons are built by another feature
(Section J), so they are not duplicated: the `boat` and `magic_carpet` rides were already there. Vehicles run on the riding system in `pets.js` (`ride: 'ground' | 'rail' | 'fly'`);
their stats and models are in `vehicles.js`.

## K7 Vehicles 🚒🛸

20 more vehicles, all in the normal game (no mod, no fuel). They are data in `k7data.js` (stats, seats, model parts, icons, and the pure rules of their powers, no Three.js); `k7fx.js` draws and runs the powers (sirens, water, snowballs, beam, wind); `k7recipes.js` has the recipes (also in the Recipe Book, F). They run on the vehicle riding of `pets.js` through a few small hooks, so right-click puts one down, right-click it to get in, left-click picks it up, they are saved with the world and `/summon fire_engine` (and the other keys below) works. Test: `test/k7.test.mjs`.

| Vehicle (`/summon` key) | Recipe (hand grid unless noted) | Speed | Notes |
| --- | --- | --- | --- |
| Fire Engine (`fire_engine`) | Truck, Water Bucket, Redstone | 10 | right-click while driving sprays water ahead and puts out burning monsters; flashing siren |
| Police Car (`police_car`) | Blue Car, Redstone, Iron Ingot | 15 | flashing red and blue light |
| Ambulance (`ambulance`) | Red Car, Wool, Apple | 13 | siren; heals the driver 0.25 HP a second, **never above 7 hearts** (cap 14) |
| Ice Cream Van (`ice_cream_van`) | Truck, Snowball, Honeycomb | 9 | right-click near an animal sells a scoop for 2 coins (when coins exist; otherwise just a happy customer) |
| School Bus (`school_bus`) | Bus, Gold Ingot, Coal | 9 | 6 seats |
| Monster Truck (`monster_truck`) | Truck, 3 Iron Ingots | 8 | hops over 2-block steps (up speed 12, a normal vehicle clears about 1) |
| Quad Bike (`quad_bike`) | Motorbike, 2 Iron Ingots | 12 | |
| Skateboard, Scooter, Bicycle (`skateboard`, `scooter`, `bicycle`) | Crafting Table: `PPP`/`C.C` (planks, coal); `.S.`/`.S.`/`CPC`; `.S.`/`CIC`/`C.C` (stick, coal, iron) | 6 / 7 / 8 | small, no fuel, **1.8 times faster on paths** (Dirt Path, Cobblestone, Stone Bricks, Planks) |
| Sailing Ship (`sailing_ship`) | Boat, 2 Wool, Stick | 6 | big boat on water; the wind slowly turns: with the wind 1.45 times faster, against it 0.55 |
| Speedboat, Jet Ski (`speedboat`, `jet_ski`) | Boat, Iron, Redstone; Boat, 2 Redstone | 15 / 12 | water only. Aim at water to put them down, like the Boat |
| Hovercraft (`hovercraft`) | Boat, 2 Iron Ingots, Redstone | 10 | drives on land and on water |
| Blimp (`blimp`) | Hot-air Balloon, Iron, Redstone | 3.5 | slow flyer: Space up, Shift down |
| Glider (`glider`) | Crafting Table: `FFF`/`.S.`/`.S.` (feathers, sticks) | 13 | only glides down (about 2 blocks a second): start on a mountain. Shift steers down faster |
| UFO (`ufo`) | Plane, Ender Pearl, Magic Crystal | 9 | flyer. Right-click above an animal lifts it under the UFO, right-click again (or 6 seconds) sets it gently down: harmless, bosses and monsters are never lifted |
| Space Shuttle | Rocket Ship, Plane, Iron Ingot | | hold it and right-click: blasts off to the Moon / Mars exactly like the Rocket Ship (it is not placed in the world) |
| Hot-rod Car (`hot_rod`) | Red Car, Redstone, Gold Ingot | 18 | the fastest car |
| Tank (`tank`) | Truck, 2 Iron Ingots, Snowball | 5 | left-click shoots a snowball: pushes a monster back, **no damage and no block damage** |

Reused, not duplicated: cars, bus, truck, tractor, motorbike, train, plane, helicopter (`vehicles.js`), Go-kart, Hot-air Balloon, Submarine and Rocket Ship (`extrasrides.js`). **Not done:** other players do not see riders (the existing riding system never did; vehicles are saved with the world). The extra seats of the bus and others are only listed (`seats`): one driver is simulated, so the ambulance heals the driver only. The Space Shuttle has no model on the pad.

**Ids and saves:** items 1311-1330 (Fire Engine, Police Car, Ambulance, Ice Cream Van, School Bus, Monster Truck, Quad Bike, Skateboard, Scooter, Bicycle, Sailing Ship, Speedboat, Jet Ski, Hovercraft, Blimp, Glider, UFO, Space Shuttle, Hot-rod Car, Tank), no blocks. No new save fields: the 19 rides are saved in `pets` like other vehicles. No new room topics.

## Settings and cheats ⚙️

Press **Settings** in the menu, or on the pause screen. The options are saved in this browser:
Field of View, Mouse Sensitivity, Invert Mouse, Render Distance, Brightness, Difficulty
(Peaceful, Easy, Normal, Hard), GUI Scale, View Bobbing, Auto-Jump, Show Coordinates,
Day Length, Music, Music Volume (see Fun extras) and Allow Cheats.

With **Allow Cheats** on, press T or / in the game to type a command:

| Command | What it does |
| --- | --- |
| `/gamemode survival` or `creative` | Creative: no damage, instant mining, blocks never run out, double-tap Space to fly |
| `/give <item> [count]` | e.g. `/give diamond 64`, `/give end_altar`, `/give furnace`, `/give wheat_seeds 5`, `/give cooked_beef 8` |
| `/time set day`, `noon`, `night`, `midnight` | Change the time |
| `/time add <seconds>` | Skip ahead: crops grow and furnaces smelt (the time of day moves on too) |
| `/hunger <0-20>` | Set your hunger bar (20 is full) |
| `/tp <x> <y> <z>` | Teleport (`~` means where you are) |
| `/summon <monster>` | e.g. `/summon ender_dragon`, `/summon wither`, `/summon end_crystal`. Also the animals: `/summon cow`, `pig`, `sheep`, `chicken` |
| `/summon cod`, `axolotl gold`, `frog warm`, `allay`, `sniffer`, `bee`, `mermaid` ... | The new creatures (see Creatures). `/creature list`, `grow`, `honey` help to try them out |
| `/summon fire_fox`, `sand_worm`, `mimic`, `treasure_goblin` ... | The Mythcraft creatures (see Mythcraft creatures). `/myth list`, `clear` |
| `/kill`, `/kill @e` | Kill yourself, or remove every monster |
| `/heal`, `/clear` | Full health, empty inventory |
| `/difficulty <level>` | peaceful, easy, normal or hard |
| `/locate`, `/locate city` | Where the nearest Trial Spawner or Ancient City is |
| `/locate <place>` | The nearest mythical place (see Mythical places) |
| `/locate village`, `outpost`, `monument`, `shipwreck`, `desert_temple`, `jungle_temple`, `mansion`, `mineshaft`, `buried_treasure` | The nearest Minecraft-style structure (see Minecraft structures) |
| `/raid`, `/trader` | Get a Bad Omen (a raid starts in a village), or call a Wandering Trader |
| `/locate fortress`, `/locate portal`, `/locate stronghold` | The nearest Nether Fortress (in the Nether), Ruined Portal or Stronghold (in the Overworld) |
| `/locate wizard_tower` | The nearest Wizard Tower (Overworld) |
| `/locate end_city` | The nearest End City on the outer End islands (then `/dimension end` and `/tp`) |
| `/locate ice_dragon`, `pirate_ship`, `goblin_shop`, `haunted_house`, `slime_arena`, `moon_base` | The nearest Legends place (see Legends; `moon_base` works on the Moon) |
| `/locate mermaid_kingdom` | The nearest sunken Mermaid Kingdom (deep ocean) |
| `/dimension overworld`, `nether`, `end`, `moon`, `mars`, `upside`, `dream` or `crystal` | Go there. You land in a portal (or on the End's obsidian platform), so you can get back |
| `/extras party`, `winter`, `season <name>`, `eggs`, `photo` | Try the Fun extras (see Fun extras) |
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

### The outer End 🏰🪽

Beating the dragon opens the rest of the End.

**The End Gateway:** when the dragon dies, a small **gateway** also appears on the west side of the island (a 3 x 3
bedrock plinth with corner posts and a glowing End Gateway block in the middle; it can't be broken in Survival). Worlds
where the dragon was beaten before this existed get one the next time you enter the End. Step into it and you arrive
about 200 blocks away on an outer island, next to a gateway that takes you back.

**Outer islands:** End Stone islands float in the void from about 200 blocks out (radius 11 to 22, one at most in each
64 x 64 square, about 3 in 4 squares have one). They always come out the same for a seed. **Chorus plants** grow on them:
branching purple towers with a pale **Chorus Flower** on every tip. Breaking any chorus block drops **Chorus Fruit**.
Right click Chorus Fruit to eat it: you teleport to a random safe spot up to 8 blocks away (also a bit of hunger; in
Creative it is not used up). If there is no safe spot nearby, nothing happens.

**End Cities:** on islands with a radius of 16 or more (about 3 in 5) stands a 9 x 9 **purpur** tower, 15 high plus roof,
battlements and a spire. A 1-block-high stair of purpur blocks winds up inside on each floor (4 steps, you walk up them),
there are windows, a door on the south side and lamps. The first floor is a hall, the second is split by a wall with a
doorway (a chest room behind it), the third is a hall. Each of the three floors has an **End City Chest** that gives its
loot when you right click it (diamonds, iron, a plain tool, sometimes gold, Firework Rockets and **Shulker Shells**).
Some cities (about half) have an **End Ship** floating beside the tower: a purpur ship with a cabin, a **Dragon Head** on
the prow and an **End Ship Chest** that always holds an **Elytra**, rockets, a diamond and iron. `/locate end_city`
finds the nearest city, then `/dimension end` and `/tp`.

**Shulkers:** purple boxes sit in niches in the walls of the second and third floor (so each city has 2). They never
move. A closed Shulker takes only 30% of the damage. Within 20 blocks one opens and shoots a slow bullet that follows
you; a hit makes you **float up for 3 seconds** (then you drift down slowly, so it never hurts). They are 30 health and
drop 1 or 2 **Shulker Shells**. A beaten Shulker does not come back in this play session; when you reload the game they
come back (they are not saved). Not shot in Peaceful. `/summon shulker` puts one next to you.

**Shulker Boxes:** craft 2 Shulker Shells + a Chest (any order, in the inventory grid). It is a 27 slot chest. Break it
and it drops as one item **with everything inside it** (stored on the inventory stack as `box`, saved with the world);
place it and the contents are back. Boxes and Elytras never stack. (You can still put a box inside another box, which
Minecraft does not allow.)

**Elytra:** wings. There is no armour screen, so the Elytra counts as **worn when it is anywhere in your hotbar** (the
9 slots). **Jump while you are falling** to start gliding (not on the ground, not in water, not flying in Creative);
the game says "Gliding!" and the HUD shows your speed. Look **down** to speed up and sink, look **up** to slow down and sink
less, look level for a long slow glide (about 16 blocks a second, sinking 3 a second). **Shift** folds the wings; touching
down gently never hurts and does not count as a fall. Landing or hitting a wall faster than 12 blocks a second hurts (1
heart per 2 blocks a second over). The physics is Minecraft's glider in 1/20 second steps (`endextras.js`). The only
ways to get an Elytra are an End Ship chest and `/give elytra`.

**Firework Rocket:** stick + feather + blaze powder (any order, inventory grid) make 3. Right click one **while gliding**
for a 1 second push of about 22 blocks a second in the direction you look. Used on the ground it just tells you how.

**Commands:** `/give elytra`, `/give shulker_box`, `/give chorus_fruit`, `/give firework_rocket`, `/give shulker_shell`,
`/summon shulker`, `/locate end_city`. **Saves:** nothing new beyond the box contents on inventory stacks and the
gateway blocks (they are ordinary block edits).

Not built: more than one gateway pair, enchantments, End Rods, shulker colours, a
visible wing model on the player.

## Bosses 🐙🐍

Two lair bosses, besides the Ender Dragon and the Wither. Each lair is made once per world and is always in
the same place for a seed. Use `/locate kraken` or `/locate hydra` (cheats) to find one. Beating a lair boss is
remembered in the world save; its lair stays quiet after that. Both fights count towards the Kraken and Hydra
challenges, give as much experience as the Wither, and drop treasure plus a Kraken Tooth or a Hydra Scale.

- **Kraken's Lair:** a round crater in the deep ocean floor with 8 dark prismarine pillars (lit on top) and a
  Lair Chest. Swim within 16 blocks and the Kraken (350 health) wakes, once per session. It slams with its 8
  tentacles when you are close, pulls you in a little, and squirts ink that hides the screen for 3 seconds.
- **Hydra Lair:** a mossy brick ring on flat forest or jungle ground, with a Hydra Altar and a Lair Chest.
  Right click the altar to wake the Hydra (300 health). It starts with 3 heads, and the front head takes the
  hits. When a head is cut off, two grow back after 5 seconds, up to 7 heads, unless you hit the hydra again
  in that time. More heads means harder bites. The boss bar shows the head count and a bar for each head.
- **Cheats:** `/summon kraken_boss` and `/summon hydra_boss`. (Summoned bosses do not count as beating a lair.)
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
`/weather clear|rain|thunder|snow` (cheat) sets it until the plan changes. The Weather Wand (see Decorations) steps through
clear, rain, snow and thunder with `nextWeather()`; it and the command both use `setWeather(kind)` in `weather.js`.

## Maps 🗺️

Craft a Map at the Cartography Table (8 planks around a stick). Hold it and a 128 x 128 block picture of the ground
appears in the top right corner. It is centred on where you first held that Map, fills in as you explore (the top block
of each column, and an arrow for you), and each Map item remembers its own picture in the saved world.

## What's in the world 🌍

- Biomes: Plains, Forest, Desert, Snowy Tundra, Jungle, Mountains and Ocean, plus the rare ones above
- Ruined Portals: rare broken obsidian frames with a chest, in the Overworld
- Wizard Towers: rare tall towers with a magic chest, and Crystal Ore deep underground (see Magic)
- Strongholds: underground stone brick halls with an End Portal, one in most 256 x 256 areas
- Gravel, Obsidian, Flint
- Water, sand beaches, caves, coal, iron, gold, diamond and redstone ore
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
  End: End Crystal. Legends: Ice Dragon, Pirates and their Captain, Goblin, Ghosts, Giant Slime, Moon Bunny, Alien. Endermen drop Ender Pearls and Blazes drop Blaze Rods. Animals: Cow, Pig, Sheep, Chicken.

## Mythical places 🏛️

Fourteen super-rare places from old stories hide in the Overworld. Each kind has about one in every
1024 x 1024 blocks (and some areas have none), so use `/locate <place>` (cheats on) to find one, then `/tp`.
Each has a **Mythic Chest** with treasure that fits the place (right click it). The first time you arrive at
each place a toast says "You discovered ...!" (saved for each world). They are not made in Superflat or when
Generate Structures is off.

| `/locate` name | Place |
| --- | --- |
| `labyrinth` | A real stone maze. Daedalus' workshop chest is in the middle, guarded by the **Minotaur** (strong, 220 health). The entrance is on the south side |
| `olympus` | A marble temple on a cloud island, with a marble stair up from the ground |
| `asgard` | A golden hall on a sky island. Walk up the rainbow bridge (Bifrost) |
| `vanaheim` | A green grove of tall trees round a mossy altar |
| `folkvangr` | A flower field with Freyja's hall (flower roof) |
| `valhalla` | A great wooden hall with a roof of shields |
| `atlantis` | A sunken city of marble domes in the sea. Swim to the tower and climb down the stair into the dry domes |
| `avalon` | A misty island in the sea with a stone circle and the sword in the stone |
| `camelot` | A castle with the Round Table in its keep |
| `el_dorado` | A golden step pyramid and golden houses |
| `xibalba` | A Maya underworld hall deep underground (a stair comes out on the surface) |
| `pyramid_of_ra` | A sandstone pyramid with a golden top and a burial chamber inside |
| `kunlun` | A tall snowy mountain with a jade path and a jade palace on top |
| `babylon` | The blue Ishtar Gate and a stepped ziggurat with hanging gardens |

New blocks for building: Gold Block, Marble, Cloud (solid, you can walk on it), Rainbow, Mossy Bricks, Shield,
Pink Flowers, Yellow Flowers, Sandstone, Hieroglyphs, Jade, Blue Glazed Brick, Clay Brick and the Mythic Chest.
The code is in `places.js`.

## Minecraft structures 🏘️

Ten classic Minecraft-style structures, all made from the world seed (the same seed always gives the same ones, and
none are made in Superflat or when Generate Structures is off). Each one is walkable and never a trap. With cheats on,
`/locate <name>` finds the nearest one and `/tp` takes you there. Arriving shows a toast with a hint.

| `/locate` name | What it is |
| --- | --- |
| `village` | 5 to 10 small houses along crossing gravel/dirt paths, a well and a bell in the middle, farm plots (wheat, carrots, potatoes, pumpkins), lamp posts and an Iron Golem or two. Plains, savanna (orange terracotta), desert (sandstone) and snow (dark wood) variants follow the biome. One villager lives in each house |
| `outpost` | A dark wooden Pillager Outpost tower with an outside stair up to a deck, an Outpost Chest and pillagers. The leader is the **Pillager Captain** with a red banner on his head |
| `monument` | A big flooded prismarine Ocean Monument with sea lanterns, gates, an air-filled treasure room with Gold Blocks and a Monument Chest, 8 **Guardians** and one **Elder Guardian** |
| `shipwreck` | A broken wooden ship on the sea floor or a beach, with 2 chests (one may hold a **Treasure Map**) |
| `buried_treasure` | One buried chest two blocks under beach sand: dig where a Treasure Map shows the X |
| `desert_temple` | A sandstone pyramid with a pillared hall and a stair down to a secret room with 4 chests and a pressure plate over TNT |
| `jungle_temple` | A mossy cobblestone temple with a tripwire that shoots arrows, and a three-lever puzzle that opens a hidden chest |
| `mansion` | A rare 3-floor dark wood house in forests, about 15 rooms on each floor joined by doors and stair wells, with chests, **Evokers** and **Vindicators** (Woodland Mansion) |
| `mineshaft` | Underground tunnels with wooden supports, rails, cobwebs, chests and **Cave Spiders**, reached by a stair from the surface |

**Villagers and trading.** Villagers wear a robe in the colour of their job (farmer, librarian, smith, fisher,
cartographer). They wander near their house by day, go inside at night and run from monsters. Right-click one to trade:
every villager has 3 to 5 trades that are always the same for that villager (farmer: 20 wheat for an Emerald, an Emerald for
6 bread; smith: iron and coal for Emeralds, Emeralds for iron and diamond tools; librarian: joke book and spell books;
fisher: fish for Emeralds, fishing rods; cartographer: a Map and a **Treasure Map**). Each trade can be used a few times
a day and everything **restocks when a new day begins**. The villager's chest and the village bell (right-click rings it:
villagers hurry home) are in the village.

**Emeralds.** The Emerald item (the money of the trades) comes from trading, from Emerald Ore (rare single ores in
mountains, needs an iron pickaxe) and from loot. 9 Emeralds make an Emerald Block (and back).

**Golems.** Iron Golems live in villages and hit monsters hard. Build your own: 4 Iron Blocks in a T (9 iron ingots make
a block) with a Carved Pumpkin on top (find a Pumpkin on a village farm, carve it in your inventory). A **Snow Golem** is
2 Snow blocks with a Carved Pumpkin on top; it throws snowballs at monsters.

**Raids.** Beat a Pillager Captain at an outpost to get **Bad Omen** (shown on the left). When you walk into a village with it,
a raid starts: 3 waves of pillagers, vindicators and (wave 3) an evoker attack, with a red raid bar at the top. Beat all three to
become the **Hero of the Village** (toast, and cheaper trades for one day). If you die or run away, the raiders leave.
`/raid` (cheats) gives you a Bad Omen.

**Guardians and Mining Fatigue.** Guardians shoot a beam from a distance (a few hearts, never the last one). The Elder
Guardian's beam also gives **Mining Fatigue**: mining takes 3 times longer for 60 seconds (shown on the left).

**Shipwrecks, Treasure Maps and buried treasure.** Hold a Treasure Map and the HUD says "Treasure X: 123 blocks north-east".
Walk there; "The X is right here! Dig down!" shows near it. The buried chest holds diamonds, gold, iron, emeralds and a
**Heart of the Sea**. (`/give treasure_map` gives one to the nearest buried treasure.)

**Temples.** Desert temple: stepping on the pressure plate in the secret room sets off the TNT under the floor after 2 seconds:
a short blast that can hurt (never takes the last heart and is gentler on Easy) but the floor and the chests stay.
Jungle temple: stepping on the tripwire in the corridor makes the arrow dispensers shoot (2 damage each, never the last heart).
The three levers on the back wall have a red block (switch it on) or a blue block (leave it off) above them: match them all
and the wall in front of the hidden chest opens.

**Trial Keys and Vaults.** Winning a Trial now also gives a **Trial Key**. Each Trial Chamber has a **Vault** next to its
spawner: right-click it with a key for loot (diamonds, emeralds, iron, a golden apple, maybe an ender pearl). A vault opens
once for each player (saved for each world) and can't be broken.

**Wandering Trader and llamas.** In the daytime, now and then, a Wandering Trader appears near you with 2 llamas and stays
for about 4 minutes. It sells 5 fun things for Emeralds (glowstone, bamboo, bouncy mushrooms, a saddle, a golden apple...;
always the same for that trader). Llamas spit at monsters; tame one with an apple (or ride it until it is tame), saddle it
and ride (it uses the horse riding of Rides and pets). `/trader` (cheats) calls one.

Loot chests (Village, Shipwreck, Temple, Mansion, Mineshaft, Outpost, Buried Treasure and Monument chests) work like the
Mythic Chests: right-click once for the loot, then they are ordinary Chests.

New blocks: Emerald Ore, Emerald Block, Village Bell, Dark Log, Prismarine Bricks, Sea Lantern, Mossy
Cobblestone, Pumpkin, Carved Pumpkin, Iron Block, Dirt Path, Hay Bale, Pressure Plate, Tripwire, Arrow Dispenser, Vault, Cobweb
and the 8 loot chests (Dark Planks is the Legends block). New items: Emerald, Treasure Map, Trial Key, Heart of the Sea, Prismarine Shard, Golden Carrot (food).
Recipes: Iron Block, Emerald Block (and back), Carved Pumpkin, Prismarine Bricks, Golden Carrot.
The code: `structures.js` (where they are and what they are built of), `structblocks.js`, `structlogic.js` (trades, raid waves,
loot, hints), `structmobdefs.js` and `structmobs.js` (the mobs), `structfx.js` (villages, raids, traps, the trader; the hooks
`main.js` calls) and `structui.js` (the trade screen and raid bar).

## Rides and pets 🐴🐺🐉

Animals live in their own list, so monsters never touch them. Pets never despawn, and tamed animals, pets,
boats and carpets are saved with the world (name, spot, saddle, wolf armor, dragon age, and what you were riding).
Wild ones come and go (at most 14 around you).

**Riding:** right-click a ride to climb on. The camera stays first person but is higher. WASD steers, Space jumps
(or goes up on a flyer), Shift gets off (a flyer has to be on the ground; in the air Shift goes down).

| Ride | Where | How to get it | Notes |
| --- | --- | --- | --- |
| Horse | Plains, 6 coats | Ride it bareback: it bucks you off 3 times, then it is tame. Apples help (2 apples). Then right-click with a Saddle | Fast, jumps 2 blocks |
| Camel | Desert | Same as the horse | Tall, slow. Sprint dashes. It has two seats, but singleplayer uses one |
| Unicorn | Plains (rare) | Feed a Golden Apple (or 3 Apples) | White, gold horn, rainbow mane. Fast, leaves a rainbow trail and slowly heals its rider. No saddle needed |
| Royal Griffin | Mountains (rare, flying) | 2 meat (any raw or cooked beef, porkchop, chicken or mutton), then a Saddle | Flies: Space up, Shift down |
| T-Rex, Triceratops | Jungle | T-Rex 2 meat, Triceratops 2 Apples, then a Saddle | Original blocky dinosaurs |
| Boat | Water | Craft it | Fast on water, stops at the shore. Left-click the empty boat to pick it up |
| Magic Carpet | Anywhere | Craft it | Flies slowly, no fall damage. Left-click to pick it up |

**Pets:** tame them, then right-click to make them sit or follow. They teleport to you if you get far away.
- **Wolf** (forests, snow): 3 Bones. Fights what you hit and what hits you. A pet that is hurt too much rests for a bit.
  Right-click with **Wolf Armor** (4 Scutes) and it takes half damage.
- **Cat** (plains): 3 meat. Creepers keep away from a tamed cat.
- **Pet Slime** (low ground, or rarely at night): a Slimeball, Apple or meat. Bounces after you and never hurts you.
- **Armadillo** (desert): rolls into a ball when scared. Right-click it for a **Scute** (once every 45 seconds).
- **Robot Miner:** craft it, place it, right-click: **Mine!** Every 10 seconds it mines one ore (coal, iron, diamond,
  redstone, quartz) within 6 blocks and gives it to you. Right-click again to stop. It does not keep track of blocks
  you placed, so it only looks at ore ids.
- **Pet Dragon:** after the Ender Dragon is beaten, right-click the **Dragon Egg**. It wobbles for 60 seconds and a baby
  dragon hatches and flies beside you. After 10 minutes of being your pet (or 20 meat) it grows up: ride it,
  Space up, Shift down, left-click shoots a fireball (hurts monsters, never blocks).

**Phoenix Feather:** flying monsters sometimes drop one (and Ancient Chests). If you would die while you have one,
it burns up and you come back on the spot with 4 hearts.

**New items:** Bone (skeletons, zombies), Slimeball (slimes), Apple (5% from leaves, the same Apple as the game modes),
Saddle (3 leather + 2 iron ingots at a Crafting Table), Boat (5 planks in a U), Magic Carpet (3 planks over a diamond),
Robot Miner (2 rows: iron, redstone, iron / three iron), Golden Apple (apple + diamond), Scute,
Wolf Armor, Phoenix Feather.

**Commands (cheats):** `/summon horse|unicorn|camel|wolf|cat|pet_slime|armadillo|royal_griffin|trex|triceratops|pet_dragon|boat|magic_carpet|robot_miner`,
`/give <item>`, and `/pet grow|tame|saddle|come|hatch|list` for the newest pet within 15 blocks (`hatch` makes eggs hatch now). With cheats on, the Dragon Egg hatches even before the dragon is beaten.

Not done: riders are not shown to other players in multiplayer, and the second camel seat is only a look.

## Legends: dragons, pirates, goblins, ghosts, slime and the Moon 🌙

Five rare places in the Overworld and a whole new dimension. All of them are made from the seed (the same world always
has them in the same spots), are not made in Superflat or with Generate Structures off, and have a `/locate` name (cheats).
Beating a boss stays remembered in the world save (`legends.done`); cheat-summoned bosses never count as beating a place.

| `/locate` name | What it is |
| --- | --- |
| `ice_dragon` | A frozen lair on an ice mound in the snow (Snowy Tundra or Ice Spikes): packed ice, ice spikes, a back wall and the Ice Dragon's chest |
| `pirate_ship` | A ship on the deep sea: black sail, 4 cannons, a captain's cabin, and a hold with a treasure chest (hatch in the deck, scaffolding ladder down) |
| `goblin_shop` | A stair going down into a hill, then a small brick cave shop with a goblin |
| `haunted_house` | A dark two-storey house in a forest or on the plains, with ghosts, a creaky dark floor and a secret room behind a bookshelf |
| `slime_arena` | A mossy swamp crater with pools, dripstone pillars and glowing berries, where the Giant Slime lives |
| `moon_base` | On the Moon only (`/dimension moon` first): a glass dome with an airlock, a bed, a crafting table and supplies |

- **Ice Dragon** (400 health, boss bar): wakes when you come within 30 blocks (once per session, until beaten). It circles you in the
  air and every few seconds breathes a cone of frost: it hurts, **slows you down** while you are in it, and **freezes water into Ice**.
  It bites if you are right next to it. Beating it gives 6 Diamonds, 6 Iron, an **Ice Dragon Scale**, and the lair chest holds more.
- **Pirate ship:** pirates (Zombie and Skeleton Pirates) and the **Pirate Captain** (120 health, mini-boss with a boss bar) wake when you come
  within 45 blocks. The **cannons** fire cannonballs at you from up to 32 blocks (every 3 to 4 seconds): they hurt a bit if they land next to you, make a
  small puff and **never break blocks**. Break a cannon block and it stops. The ship is anchored; it does not sail.
- **Goblin gem shop:** right click the goblin (friendly, can't be hurt). Sell and buy **Diamonds, Magic Crystals, Amethyst Shards, Nether Quartz,
  Blue and Pink Crystal and Amethyst Blocks** for coins (the world's coins from the Coin Shop; in a world without coins, in diamonds). It also buys Ice Dragon Scales.
- **Haunted house:** **friendly ghosts** float about, see-through, and never hurt you. Right click one for a joke or a riddle (right click again within 15
  seconds for the riddle's answer). Walking on the dark planks creaks. Mine one of the three middle bookshelves in the big room to find the secret room and its chest.
- **Giant Slime** (8 x 8 x 8, 240 health, boss bar): when it dies it splits into **2 medium slimes** (4 x 4 x 4), and each of those into **2 small slimes**
  (2 x 2 x 2); small ones just die. That is 7 slimes in all. It drops lots of Slimeballs and a **Slime Crown** (wear it: it is shown on your head in third person while it is in your bag).
- **`/summon`:** `ice_dragon`, `pirate_zombie`, `pirate_skeleton`, `pirate_captain`, `goblin`, `ghost`, `giant_slime`, `slime_medium`, `slime_small`, `moon_bunny`, `alien`.

### The Moon 🌙

1. Craft **Moon Portal Frames** at a Crafting Table: 6 Iron Ingots in the top and bottom rows, 2 Amethyst Shards (or 2 Magic Crystals) either side of 1 Redstone in
   the middle row. It makes 4, and a portal needs 10, so craft 3 times.
2. Build a frame like the Nether's: a rectangle of Moon Portal Frames around an empty inside (2 wide and 3 high inside, up to 21 x 21, either way round,
   corners not needed: a 4 x 5 frame). Hold a **Flint and Steel**, right click a frame block: the inside fills with a pale portal. Stand in it 3 seconds.
   Breaking a frame block puts it out. Or use `/dimension moon`.
3. The Moon is the same size as the Overworld, x and z stay the same. If there is no portal within about 16 blocks, the game builds a little one on a panel platform, so you can go home.

**On the Moon:** a grey cratered ground (Moon Dust over Moon Rock, bedrock at the bottom), a black starry sky with the big blue-green **Earth** hanging in it,
**low gravity** (0.3 times: you jump about 4 times as high and fall slowly; fall damage counts the fall at 0.3), no water and no air problems (there is no air mechanic).
**Moon Cheese Ore** (yellow, needs a wooden pickaxe) drops **Moon Cheese**, which you can eat (5 hunger points). Moon Rock, Moon Dust, Moon Base Panels (4 from 4 Moon Rock in the inventory), plus some
iron, diamonds and crystal ore. **Moon Bases** (about one in every 160 x 160 blocks) have a glass dome, an airlock door and a chest.
**Mobs:** friendly **Moon Bunnies** hop about and can't be hurt; tiny green **Aliens** (8 health, light hits) come out at night (the sun still sets).
Dying on the Moon wakes you at home. Block changes on the Moon are saved (`dimBlocks.moon`) and shared in multiplayer like the Nether's (`dm: 'moon'`).

## Damage and balance ⚖️

All damage uses Minecraft (Java) numbers. The numbers live in `balance.js` (no Three.js); test: `test/balance.test.mjs`.

| Weapon | Wood | Gold | Stone | Iron | Diamond | Netherite |
| --- | --- | --- | --- | --- | --- | --- |
| Sword | 4 | 4 | 5 | 6 | 7 | 8 |
| Axe | 3 | 3 | 4 | 5 | 6 | 7 |
| **Battle Axe** (slow swing, 1 s) | 5 | 5 | 6 | 7 | 8 | 9 |

- **Fist 1.** Trident 9 melee, 8 thrown. Mace 6, plus a bonus for the fall. Bow 1 to 9 by how far you draw (Power adds 25% a level),
  Crossbow 6 to 9. A hit **while falling is critical (x1.5)**. Sharpness adds 1, 1.5, 2, 2.5, 3. Strength potions and powers multiply.
  Swing times: swords and fist 0.4 s, axes 0.5 s, Mace 0.8 s, Battle Axes 1 s (`swingCooldown`). Between players the same weapon numbers apply
  (arrows at most 9, any normal hit at most 18).
- **Gold Sword and Gold Axe** (ids 1269, 1270) are new. **Battle Axes** (ids 1271-1276: wood, stone, iron, gold, diamond, netherite) are crafted like an
  axe with more material: `MMM / MSM / .S.` (planks, cobblestone, iron, gold or diamond, and sticks). The Netherite one comes from the Smithing Table
  (Diamond Battle Axe + Netherite Ingot). The Hunter Loadout's "Netherite Axe" is now the Netherite Battle Axe.
- **Armour** works like Minecraft: damage x (1 - min(20, max(points / 5, points - damage / (2 + toughness / 4))) / 25). Toughness is added up per piece:
  diamond 2, netherite 3, Void 3, Shadow, Storm and Frost 3. **Protection** takes 4% a level more, and armour plus Protection never block more than 80%
  (Void Armour, a Team Battle hunter item, 85%). Falls and drowning ignore armour. Example, 10 damage: full diamond 3, full netherite 2.8.
- **Mobs** hit like Minecraft on Normal (zombie 3, spider 2, skeleton arrow 3, and so on); the bosses keep their numbers.
- **Powers** (characters, hunters, wands) are capped: no single hit over 10 damage (players over 8), damaging powers wait at least 3 seconds,
  areas are 6 blocks across at most, freezes and fear last 4 seconds at most, speed and strength buffs are at most x1.5 and a shield takes at least half
  the damage. The data follows the caps and `powerfx.js` applies `capFx` as well, so a new power can't go over. Dash now has a 3 second wait.
- **Legend** (Team Battle upgrades) is the only exception: 50 hearts and about 20 damage melee (it cuts through armour).

## Netherite and fighting gear ⚔️

- **Ancient Debris:** a very rare block deep in the Nether (y 4 to 20, buried in the rock). It needs a **diamond pickaxe**
  (or better), is blast-proof (creepers and ghast fireballs can't break it) and gives 10 XP. Smelt it in a Furnace to get
  **Netherite Scrap**. **Netherite Ingot** = 4 Netherite Scrap + 4 Gold Ingots (any order, at the Crafting Table).
- **Smithing Table upgrade:** open the Smithing Table, put a **diamond tool or armour piece** and a **Netherite Ingot** in the
  grid, and take the netherite version. It keeps the enchantments and the share of wear that was left. Netherite tools are
  tier 5, faster than diamond. **Only the Netherite Pickaxe breaks Bedrock** (Reinforced Deepslate, End Portal Frames and
  Treasure Chests still can't be broken, and Bedrock gives nothing).
- **Armour:** helmet, chestplate, leggings and boots in leather, iron, diamond (crafted in Minecraft's shapes from leather,
  iron ingots or diamonds) and netherite (smithing). The inventory screen has four **armour slots and an off-hand slot** beside
  the grid. Right click armour in your hand to wear it. Points (like Minecraft): leather 7, iron 15, diamond 20, netherite 20.
  Each point blocks 4% of a hit, at most 80%. Falling and drowning ignore armour. Netherite also resists knockback (10% a piece).
  The **armour bar** (shields) shows above the hearts. Armour wears out (a bar under the icon) and breaks at 0. It shows on
  the player model in third person (V). Armour and the off-hand are saved with the world (`armor`, `off`).
- **Bow and arrows:** a Bow is 3 sticks and 3 string. Hold right click to draw (full power after 1 second, a quick tap does
  nothing), let go to shoot. It uses an Arrow from your inventory (a Fletching Table makes 4 from a stick and coal). Arrows hurt
  monsters, and Manhunt players on the other side (same hit message as a normal hit, at most 8). Arrows that landed in a
  block can be picked up again by walking over them. **Skeletons now shoot arrows** from a distance.
- **Shield:** a Battle Shield is 6 planks and an iron ingot. Hold it in the hand or the **off-hand** and hold right click: hits
  from the front are blocked (the shield wears down), you walk slower and get pushed back much less. Hits from behind still hurt.
- **Enchanting Table** (a Book, 2 diamonds and 4 obsidian; a Book is leather and 3 planks): right click it, put a tool, sword,
  armour piece, bow or shield in the slot and pick one of three offers that cost **1, 2 or 3 levels**. The offers change
  after every enchanting. Enchantments: Sharpness (+1 damage a level), Fire Aspect (sets monsters on fire), Efficiency, Fortune
  (more ore drops), Protection, Feather Falling, Unbreaking and Power (bows). They are stored on the item (`ench`), shown with a
  purple shimmer, and listed when the mouse rests on the slot.
- **Brewing and potions:** a Brewing Stand is a Blaze Rod and 3 cobblestone. Craft Glass Bottles (3 glass), right click water
  with one for a **Water Bottle**, then open the Brewing Stand: its 3 x 3 grid takes 1, 2 or 3 Water Bottles with one
  ingredient and makes that many potions. Healing: Glowstone. Swiftness: Feather. Strength: Blaze Powder. Night Vision: Magic
  Crystal. Fire Resistance: Nether Quartz. Water Breathing: Raw Fish. Hold right click for a moment to drink (you get the Glass
  Bottle back). Timers show on the HUD (Swiftness and Night Vision use the same timers as the spell books).
- **Totem of Undying:** found in Ancient chests (15%) and dropped by **Evokers** (with some Emeralds). Hold it, or keep it in the off-hand: when you would die you live on with
  1 heart and regeneration, with a burst of gold, and the totem is used up. It shares the code path of the Phoenix Feather.
- **Super Hunters** also start with full netherite armour, a shield, a bow, arrows and a totem.
- **In chests:** slots you fill by hand keep the whole stack (enchantments, wear, a Shulker Box's contents). Hoppers and droppers move one plain item at a time, so they drop the enchantments (known limitation).
- **Commands:** `/give` works for everything (`/give netherite_ingot`, `/give potion_of_healing`, `/give ancient_debris`...).
  `/enchant <name> [level]` enchants what you hold (sharpness, fire_aspect, efficiency, fortune, protection, feather_falling,
  unbreaking, power).

## Material Forge and enchant everything 🔨✨

Make armour and tools out of **any block**, and enchant **anything**. Files: `forgeblocks.js` (the block, 9 item ids, textures), `matforge.js` (stats, names, specials, `/give` parsing), `enchantx.js` (the extra enchantments, enchanted block effects), `forgeui.js` (the screen's buttons), `forgerecipes.js`. Test: `test/enchant.test.mjs`.
- **Material Forge** (3 iron ingots and a Crafting Table, needs a pickaxe to mine fast): right click it, put a stack of any block in the slot and pick a piece. Costs (Minecraft's counts): helmet 5, chestplate 8, leggings 7, boots 4, sword 2, pickaxe 3, axe 3, shovel 1, battle axe 5. Creative is free. The Recipe Book lists the nine pieces as info cards.
- **One id per piece, material on the stack.** Items 1299-1307 (`Material Helmet` ... `Material Battle Axe`); the stack field `mat` is the block id. Names read "Bedrock Chestplate", "Dirt Sword", "Plank Slab Helmet". The icon is tinted with the block's texture colour and the worn armour shell too. `mat` is kept by `packStack`/`unpackStack` (saves, chests, Shulker Boxes), and checked on load (a bad `mat` is dropped).
- **Stats from hardness** (`matStats`): grade 0..1 from the block's `hard` (dirt about leather = 7 points, stone about iron, obsidian and bedrock the top). Tool tier: soft blocks 1, stone-like 2, iron-like 3, obsidian 4, unbreakable blocks (Bedrock) 5 (a Bedrock Pickaxe breaks Bedrock like a Netherite one). Damage comes from the `balance.js` tables by tier. **Caps:** never better than netherite per piece (points 3/8/6/3, toughness 3), weapons at most 8 (sword), 7 (axe), 9 (battle axe), so Void Armour stays best. **Bedrock armour has no durability: it never wears out.** A **slab** is half the stats (and one tier lower).
- **Specials** (a short table, `SPECIALS` in `matforge.js`): Glass armour is see-through, Glowstone armour glows, Slime armour takes no fall damage, a TNT sword makes a small blast on a hit (3 second cooldown, breaks no blocks), Ice armour is slippery, Honey armour is slow but knockback-proof, Gold armour is "piglin friendly" (the flag is there; piglins stay neutral because they have no hostile mode to turn off).
- **Enchant everything:** the Enchanting Table and `/enchant` take any stack: tools, armour, food, a stack of dirt. 39 enchantments, each with a list of item kinds (`on`): the old 8, plus Looting, Knockback, Sweeping Edge, Lifesteal (at most a heart a hit), Thorns, Fire/Blast/Projectile Protection, Respiration, Aqua Affinity, Swift Sneak, Depth Strider, Frost Walker, Soul Speed, Infinity, Flame, Multishot, Quick Charge, Piercing, Loyalty, Riptide, Mending, Silk Touch, Luck of the Sea, Lure, and Mythcraft's **Bouncy, Glowing, Featherweight** (fit anything) and the block-only **Sturdy, Healing, Speedy**. Anything that is not gear still gets the fun ones. Working now: Looting, Knockback, Sweeping Edge, Lifesteal, Thorns (monster hits), Respiration, Depth Strider, Soul Speed, Infinity, Flame, Multishot, Mending (XP repairs), Silk Touch, Featherweight, and all block effects. Typed Protection counts when a hit has that source (`fire`, `explosion`, `arrow`). Stored but not wired yet: Aqua Affinity, Swift Sneak, Frost Walker, Quick Charge, Piercing, Loyalty, Riptide, Luck of the Sea, Lure.
- **Enchanted blocks:** an enchanted block stack stacks only with the same enchantments, and placing it keeps them in the block details (`blockData`, field `ench`, shimmer purple tint, saved and shared in multiplayer). Breaking it drops the enchanted block again. Bouncy (bounce like slime), Glowing (glows), Sturdy (survives TNT and creepers, 3 times longer to mine), Healing (stand on it: 1 hit point every 3 seconds, up to 7 hearts), Speedy (1.3 times faster), Featherweight (no fall damage).
- **Commands:** `/give bedrock_chestplate`, `/give dirt_sword 2`, `/give glass_helmet` (`<block>_<piece>`, pieces: helmet, chestplate, leggings, boots, sword, pickaxe, axe, shovel, battle_axe). `/enchant bouncy` on a stack of dirt.
- **Ids:** block 464 (Material Forge), items 1299-1307. Stack fields: `mat` (block id) and the existing `ench`; block details field: `ench`.

## Creatures 🐸🐝🧜

New animals and helpers with their own code (`creatures.js`, rules in `creaturelogic.js`). They are friendly, and `/summon`
works for all of them (`/summon cod|salmon|tropical|axolotl|tadpole|frog|allay|sniffer|bee|mermaid|mermaid_queen`; add a colour
for `axolotl pink|blue|gold|cyan` and `frog temperate|cold|warm`). `/creature list|grow|honey` helps when trying things out.
There is a spawn cap for each kind, so the world never fills up.

**Buckets.** Craft a **Bucket** at a Crafting Table from 3 iron ingots in a V. Right click water with it for a **Water Bucket**, or
lava for a **Lava Bucket**; right click a block to pour it out again (water dries up in the Nether and the End). Right click an
axolotl, a fish (cod, salmon, tropical) or a tadpole with a Water Bucket to carry it home (**Bucket of Axolotl**, **Bucket of Cod**...),
and right click a block with that bucket to let it go. Water is a single block (it doesn't flow).

| Creature | Where | What it does |
| --- | --- | --- |
| **Fish** (cod, salmon, tropical) | Ocean water, 3 or more deep | Swim about. Hit one for Raw Fish |
| **Axolotl** (pink, cyan, gold, rare blue) | Water pools in lush caves (lush caves now have a pool on the floor) | Fights sea monsters (water monsters like the Kraken), plays dead for 6 seconds and heals when hurt |
| **Frog** (green, cold green-white, warm orange) | Low ground near water (the colour follows the biome) | Hops, and chases and eats slimes |
| **Tadpole** | Shallow fresh water | Grows into a frog after 10 minutes; the frog's colour comes from the biome where it grew up |
| **Allay** | Rare in forests and cherry groves, by day | Right click it holding an item: it collects that item lying nearby and brings it to you, or to a note block it heard. It dances when a note block plays. Right click with an empty hand to stop |
| **Sniffer** | Hatches from a **Sniffer Egg** (rare in Ancient chests, Atlantis chests and the Queen's treasure). Right click the ground with the egg; it hatches in 60 seconds | Sniffs and digs up **Torchflower Seeds** and **Pitcher Pods**. Right click grass or dirt with a seed to grow a Torchflower or a Pitcher Plant |
| **Bee** | Cherry groves, flowers, and around Bee Nests | Visits flowers (Pink and Yellow Flowers, ancient flowers, cherry blossom) and carries pollen home |

**Bees and honey.** Bee Nests hang under the leaves of some oak and cherry trees. Each trip a bee makes with pollen adds honey; a hive is
full at 5 (right click it to see how full). Right click a full hive with an empty hand for 3 **Honeycomb**, or with a **Glass Bottle**
(3 glass in a V) for a **Honey Bottle** (food, 6 points). A **Beehive** is 6 planks around 3 honeycomb, and bees move in to a Beehive
too. Break a hive or nest and 4 angry bees chase you and sting (1 heart each).

**The Mermaid Kingdom.** `/locate mermaid_kingdom`. A rare sunken city on the deep sea floor (one in some 192 x 192 areas): a bowl
of coral blocks with a palace, a throne room, four towers, four little houses, lit paths and a ring of kelp. In the palace water you
can breathe (air bubbles). **Mermaids** are friendly: give one a fish (or a Kraken Tooth) and they give you a **Sea Pearl** (or 5).
The **Mermaid Queen** on her throne gives you her **Trident** once for each world when you bring her 10 pearls. The chest in the
palace has pearls, diamonds, sea lanterns and sometimes a Sniffer Egg.

**Trident.** Hits for 9, and right click throws it: it flies out, hits monsters on the way (8 damage), and comes back.
It never leaves your inventory.

**Saves.** The world save has a `creatures` field: kept animals (the ones you let out of a bucket, hatched sniffers, allays), eggs,
honey in each hive and whether the Queen gave the Trident. Wild animals and the mermaids are not saved (they come back).
Beehives and bee nests, coral, kelp and the ancient flowers are blocks 215 to 223 (the Sea Lantern is the Structures one).

## Building blocks 🧱
## Redstone 2 🔴

Stairs, slabs, fences, doors and friends are not cubes. A block with a **`shape`** (`slab`, `stairs`, `fence`, `gate`, `pane`, `door`,
`trapdoor` or `box`, a fixed list of small boxes: torches, lanterns, chains, candles, carpets, pots, campfires) gets its boxes from
`shapeBoxes()` in `buildblocks.js`. The **same boxes** are drawn by the chunk mesher (`addShape` in `world.js`) and used for walking into
the block (`collidesBox`), so a slab really is half a block high and a fence 1.5 high to jump. Shaped blocks are `clear` (not opaque), so the
blocks next to them still draw their faces. Their details live in `blockData` with `s: 1`: `f` facing (0-3 north, east, south, west),
`t` upper half, `o` open, `u` upper half of a door. Fences and panes join their neighbours by looking around when the chunk is built. The
old `blockData` rules still apply (a changed block loses decoration details; shape details go too).

- **Placing:** stairs and slabs face the way you look (the high step is at the back); aim at the upper half of a block's side, or the
  underside of a block, to put them upside down / in the top half. A door is two blocks (it needs 2 free blocks); breaking either half removes both.
- **Right click:** doors, trapdoors and fence gates open and close. A Candle lights with Flint and Steel (right click a lit one to blow it out).
  Right click a Campfire with raw food (or a potato) to cook it: it pops out after 6 seconds. Campfires puff smoke.
- **Colours:** 16 dyes (`I.DYE_*`, ids 1160-1175). From the world: coal = black, redstone = red, yellow and pink flowers, cactus = green,
  crystal = blue, snow = white, Torchflower = orange, Pitcher Plant = cyan. Mixes (2 dyes make 2): red + blue = purple, red + green = brown,
  purple + pink = magenta, blue + white = light blue, green + white = lime, black + white = gray, gray + white = light gray.
  Wool + dye = coloured wool (hand craft); 2 wool in a row = 3 carpets; 8 glass round a dye = stained glass; 8 sandstone round a dye = glazed
  terracotta (4 patterns); glowstone + dye = a coloured light; 4 sand + 4 gravel + dye = 8 concrete powder, which **turns into concrete when
  it touches water** (checked every second for placed powder).
- **Stairs and slabs** for Planks, Cobblestone, Stone Bricks, Sandstone, Quartz and Mud Bricks (one generator in `buildblocks.js`, `MATERIALS`).
  There are no double slabs yet. Quartz Block (4 Nether quartz), Quartz Pillar, Mud Bricks (4 dirt), Tuff (stone + gravel), Tuff Bricks.
- **Redstone:** a Redstone Lamp lights while powered; a Copper Bulb flips on and off at each new pulse (`evalMachine` in `redstone.js`).
- Torches, lanterns and lit candles use the glowing mesh but do not light their surroundings (the game has no block light).
- Test: `test/blocks.test.mjs`.
## More Minecraft mobs 🐐🦊🧙
Twenty-two more mobs from Minecraft, in the game's blocky style (`mobs2.js`, no Three.js; behaviour is called from `mobs.js`). All of them work with `/summon <name>`.
- **Friendly:** goats (they **ram** you when you come close, in mountains), rabbits, parrots (jungles; they **dance** for a few seconds when a note block plays nearby), mooshrooms (mushroom islands), turtles (they lay baby turtles that grow up; drop Scutes), bats (caves and night), squid and glow squid (deep ocean; they squirt ink when hurt), and **dolphins** (swim in circles around you, and swimming near one makes you faster). Polar bears (snow) only fight back if you hit them.
- **Pets (pets.js):** **foxes** (forests, snow) and **ocelots** (jungles; they like fish) trust you when you feed them, then follow you (ocelots scare creepers). **Striders** live on the Nether's lava: give one a Saddle and ride it **across lava**.
- **Monsters:** husks (desert night), strays (snowy night, slow arrows), drowned (ocean night, 10% Trident), **witches** (rare; they keep away and throw potions, and sip a healing potion), silverfish (mountain caves), endermites (the End), hoglins (the Nether) and **phantoms**.
- **Phantoms** come after **3 nights without sleeping** in a bed (one more each extra night, up to 4). They circle and dive; sunlight hurts them. Sleeping in a bed sets the count back to 0 (saved as `insomnia`).
- **The Creaking** walks only when you are **not looking** at it: look at it and it freezes. It lives in patches of dark forest at night (and in a Pale Garden biome if the game has one: `BIOME.PALE_GARDEN`; the check works when that does not exist).
- Spawn tables per biome and caps for each kind are in `spawnTable` and `CAPS` (mobs2.js); test: `test/mobs2.test.mjs`. No new item or block ids.
## Mythcraft creatures 🦊🐋🍄

Twenty original, kid-friendly blocky creatures (ideas 201-220). `/summon <name>` works for every one (cheats). Summoned ones are
saved with the world; wild ones come and go, with a spawn cap for each kind and 24 wild ones in all (`/myth list|clear`).

**Pets and rides** (in the pet system, `mythpets.js`: they tame, follow, sit, ride and save like the other pets):

| Pet | Where | How to get it | Notes |
| --- | --- | --- | --- |
| Fire Fox | Deserts, badlands, volcanoes | 3 meat | Follows you |
| Cloud Whale | Rare, flying, plains, mountains, cherry groves | 3 Apples (or a Golden Apple), no saddle | Ride it: Space up, Shift down |
| Mini Dragons (5 colours) | Rare, flying, mountains, badlands, volcanoes | 2 meat | Small, fly beside you |
| Robot Dog | Craft it: 3 iron on top, then iron, redstone, bone (Crafting Table), place it | Yours at once | Follows you and fights monsters. Left-click picks it up |
| Star Deer | Forests and cherry groves, only at night | 3 Apples or a Golden Apple, no saddle | Ride it; it leaves a trail of sparkles |
| Baby Yeti | Snow and ice spikes | 2 fish (raw or cooked) | Follows you |

**Other creatures** (`mythcreatures.js`, rules and spawn tables in `mythlogic.js`, models in `mythmodels.js`):

| Creature | Where | What it does |
| --- | --- | --- |
| Rainbow Fish | Deep ocean | Swims about; hit one for Raw Fish |
| Giant Turtle | Deep ocean (rare) | Paddles slowly at the surface with a little island (sand, grass, palm) on its shell: a picture on its back, not world blocks. Right-click for a Scute |
| Moon Dolphin | The Moon (no water there, so they leap and glide over the grey ground) | Friendly |
| Sand Worm | Deserts and badlands | A ripple of sand follows you, then it bursts out and bites (3 damage), then sinks again. Hit it while it is up. Drops sand, gold, rarely a diamond |
| Lava Snake | Nether lava | Swims in lava, follows you along the shore and bites if you stand close. Drops Blaze Powder and Coal |
| Flower Fairy | Forests and flower fields, by day | Flits about. Right-click for a flower |
| Ice Penguin | Snow and ice spikes | Waddles and belly-slides. Give it a fish for feathers |
| Treasure Goblin | Rare, anywhere on the surface, by day | Runs away in zig-zags, rests now and then, vanishes after 80 seconds. Catch it (hit it) for gold, emeralds, diamonds and crystals |
| Mimic Chest | Rare, on the surface and in caves | Looks like a chest. Open it (right-click) and it bites (4 damage), then hops after you. Beat it for loot |
| Shadow Cat | Only at night | Almost invisible, with glowing yellow eyes. Keeps its distance and fades away in the day |
| Sky Jellyfish | Around Sky Kingdoms | Glowing, see-through, drifts and bobs |
| Mushroom Person | Mushroom Islands | Friendly. Trades mushrooms: an Apple gives 3 Bouncy Mushrooms and 2 Mushroom Stems, Wheat or a Carrot gives Brown Mushroom Caps, Bread gives both, a Golden Apple gives a lot |
| Honey Bear | Forests, cherry groves, jungles and bamboo, by day | Friendly. Give it an Apple for 2 Honeycomb |
| Crystal Golem | Caves (rare) | Gentle. An Amethyst Shard gives a Crystal. Hit it and it chases you for 10 seconds. Drops Crystals and Amethyst |

In Peaceful, the Sand Worm, Lava Snake and Mimic never bite. `/summon rainbow_fish|giant_turtle|moon_dolphin|sand_worm|lava_snake|flower_fairy|ice_penguin|treasure_goblin|mimic|shadow_cat|sky_jellyfish|mushroom_person|honey_bear|crystal_golem|fire_fox|cloud_whale|mini_dragon|robot_dog|star_deer|baby_yeti`
(fairies take `pink|yellow|blue|purple`, jellyfish `pink|blue|purple|mint`, mushroom people `red|brown`). **Saves:** the world save has a `myth` field
(summoned creatures: kind, spot, colour, health, dimension). Pets use the existing `pets` field. Not done: you cannot stand on the turtle's island.
## Overmon 🐾

The family's own game **Overmon Win**, brought into Mythcraft (`overmon.js` the game side, `overmonlogic.js` the rules with no Three.js, `overmonui.js` the screens,
`overmonmodel.js` the blocky models, `overmonplaces.js` Orb Stops and Arenas, `overmonitems.js` and `overmonrecipes.js` the Catch Orb).

- **13 Overmon, 5 elements.** Ember > Bloom > Stone > Volt > Tide > Ember: a hit on the element it beats does x1.4, on the element that beats it x0.75. 5 common (Flarret, Puddlup,
  Mossnib, Zaplet, Pebblor), 5 uncommon (Glimmoth, Frostusk, Thornox, Magmaw, Boulderam) and 3 rare (Solarynx, Aurorak, Tidalune). Each has HP, Atk, speed and a range (melee or ranged). A level adds 12% of the base
  stats; a level needs 30 x level XP.
- **First time:** a few seconds after a new world starts (singleplayer or a new multiplayer world) the "Choose your first Overmon" screen opens by itself ("Not now" to choose later); or press **O** (or right-click a wild Overmon, or walk into an Arena) and choose a starter: Flarret, Puddlup or Mossnib, at level 2. `/overmon open` does the same.
- **Wild Overmon** spawn near you by place: Ember in desert, badlands, volcano and the Nether; Tide in oceans (floating on the sea), on beaches and in snowy or swampy places; Bloom in forest, jungle, cherry grove, meadow and plains;
  Volt on mountains and jagged peaks and in thunderstorms; Stone in caves, deepslate and on mountains. Rarity 65% common, 28% uncommon, 7% rare. Their level is 1 up to one above your squad's top level. They are not saved and never hurt you.
- **Catch Orbs** (item 1297): 2 from 4 Iron Ingots and a Magic Crystal (or an Amethyst Shard) in the crafting grid, or from **Orb Stops**. Right-click a wild Overmon holding an orb: a ring shrinks on screen; throw (click, Space or the button)
  when it is small. The chance is 50% / 32% / 18% (common / uncommon / rare) + up to 40% for a small ring - 1.5% a level (8% to 96%). A broken-out Overmon runs off 30% of the time. Caught ones go in your **box** (up to 60) and join the squad
  if there is room. If you are hurt in the world the catch or battle is called off.
- **Squad of up to 3** follows you and fights monsters with you using its element moves (melee ones bite, ranged ones fire bolts). No Overmon hit does more than 10 damage (`HIT_CAP`, the same cap as powers in `balance.js`; a hit is 40% of its Atk).
  Monsters next to an Overmon hurt it; at 0 health it faints for 25 seconds and comes back at half health. A resting squad heals slowly. Right-click your own Overmon to read its stats.
- **Orb Stops** (`/locate orb_stop`): a small stone-brick platform with a quartz pillar and a Sea Lantern. Right-click the pillar for 3 Catch Orbs; it refills after 45 seconds (saved per stop).
- **Overmon Arenas** (`/locate overmon_arena`): round stone-brick arenas with a lantern in the middle; the coloured ring shows the tier (1 green, 2 gold, 3 obsidian and glowstone). Walk onto the middle and confirm. It is a real-time auto-battle on a screen:
  your squad against a foe squad (tier 1, 2 or 3 foes) plus a core each, two wisps a side every 8 seconds, 150 seconds, a knocked-out Overmon is back after 6 seconds. You tap to **Spark** and use **trainer powers** (Spark, Mend, Guard, Rush, Snare,
  Second Wind, Starfall) from an energy bar (fills 1.2 a second). A win gives 30 x tier **star shards**, 25 x tier XP for each squad Overmon and 2 Catch Orbs (a loss 8 shards and 8 XP). Spend shards on the Overmon screen: learn a power for 40 / 80 / 130 / 160 / 220 shards
  and upgrade it (50 x level + half the unlock) up to level 3 (+30% strength a level). Trainer level comes from trainer XP.
- **Squad orders (key . (full stop, rebindable), or the Orders buttons on the Overmon screen; `overmoncmd.js` has the rules).** The squad follows you everywhere: it pops next to you after every dimension change, teleport (portals, pads, magic mirror, `/tp`, ender pearls) and
  loading a world, keeps up on rides, and teleports to you when more than 24 blocks away. **Follow** / **Stay** (the order key at nothing toggles them, or `/overmon follow|stay`; Stay still comes with you through a dimension change).
  **Battle!**: press the order key (.) while pointing at a monster or a wild Overmon (animals only when "Battle animals" is on in the Overmon screen; an enemy player only in Team Battle or a manhunt, never teammates or friends). The squad
  runs to it and hits with element moves (x1.4 / x0.75 by element, never more than 10 a hit). **Mine!**: point at a block and press the order key (.); the squad mines it, and the 3x3 around it when all nine are the same kind (at most 9), a block every
  second or two, drops go to your bag. The pickaxe tier follows the squad's top level: 1-2 wood, 3-5 stone, 6-8 iron, 9+ diamond (same needs as you); bedrock and unbreakable blocks never, nor portals or blocks with contents.
- **Battle to capture:** when your squad brings a **wild** Overmon (in the world, not in an Arena) to 0 HP it is caught: "You caught Tidalune!" with a ring of sparks; it joins your squad if there is room, else your box, at its level with full health,
  and works like your starter. Wild Overmon that are hit fight back with their element moves (also capped at 10). Catch Orbs still work. Orders are not saved.
- **Overmon Orbs (items 1350-1362, one per species; `overmonorb.js`):** every Overmon you own can be carried in your bag as an unstackable orb named like "Flarret Lv 4" (the stack has `om: { uid, sp, lvl, xp }`, drawn as the Overmon inside a glass orb).
  Starters, Catch Orb catches, battle captures and `/overmon give` all get an orb when the bag has room (otherwise they wait in the box; the Overmon screen has "Make an orb"). **Right-click an orb** to send it out (it joins the following squad, max 3, and its name shows "(out)") or to recall it.
  An orb that leaves the bag (a chest, an ender chest) keeps its Overmon out of the squad until it is back. Bundles refuse orbs. The Overmon screen still lists everything; "Call back to box" turns an orb that is somewhere else into a boxed Overmon.
  Old saves get orbs for the squad and box while there is room. In Team Battle, when you are out and lose your bag, the Overmon go to the box (`orb` is 1 carried, 0 box on each saved Overmon).
- **Overmon screen (O):** the box with levels, stats, XP and squad buttons, and the powers. Keys 1-6 cast powers in a battle, Esc gives up.
- **Multiplayer:** other players see your squad following you (presence field `ov`: `"flarret:4,puddlup:3"`, up to 3 species with levels, validated by `unpackSquad`). Battles and catching stay on your own screen. No new room topic.
- **Save field:** `overmon: { started, shards, txp, wins, uid, powers: { id: level }, squad: [uids], team: [{ uid, sp, lvl, xp }], stops: { "x,z": readyAtSeconds } }` (validated on load by `importState`).
- **Commands:** `/summon flarret` (any species), `/overmon open|list|orbs [n]|heal|give <species> [level]|shards [n]`, `/locate orb_stop|overmon_arena`.
- **Ids:** item 1297 (Catch Orb); no new blocks (the places use stone bricks, quartz, Sea Lanterns, Emerald, Gold, Obsidian and Glowstone). Places are written first in a chunk, so villages and other structures win where they meet.
- **Test:** `test/overmon.test.mjs` (element chart, catch chance, levelling, squad limit, arena rules and payouts, powers and upgrades, saves, presence, recipes, places).

## Mythcraft places and new dimensions 🚂🌱🙃

Seventeen rare, walkable places (never a trap), each with a themed loot chest. Find them with `/locate <name>`
(`underwater_train`, `candy_castle`, `toy_land`, `lava_falls`, `dino_island`, `tree_village`, `pirate_airship`, `ice_palace`,
`desert_oasis`, `beanstalk`, `ninja_dojo`, `wizard_school`, `space_station`, `dwarf_city`, `volcano_lair`, `rainbow_island`,
`hedge_maze`; short words like `train`, `candy`, `maze` work too). They need Generate Structures. Each 800 x 800 area has a 5 x 5 grid of slots,
one per place, so these places never overlap each other. Highlights:

- **Underwater train:** a glass tunnel with rails in a trench under the sea, a station at each end with a Minecart in the chest, and a
  scaffolding shaft up to a kiosk above the waves. **Giant beanstalk:** climb the vine (jump or walk forward) up to a cloud castle at the top
  of the world. **Space station:** floats over the Moon (`/dimension moon` first); climb the spiral stair. The pirate airship and the
  rainbow island float too, with a spiral stair up from the ground. **Lava waterfall caves** and the **dwarf city** are under a hill
  (a stair down from a small hut); the lava stays behind glass. The **dinosaur** and **volcano** can be walked into.
- **Three new dimensions** (`mythdims.js`, `/dimension upside|dream|crystal`): the **Upside-down World** (the land hangs from the sky, a
  sea of cloud below to walk on, normal gravity), the **Dream World** (pastel floating islands joined by cloud stepping stones, you fall
  slowly with no damage and the clouds carry you back to an island if you fall out) and the **Crystal World** (caverns of glowing ground
  and crystals). They are quiet: no monsters. Each has its own craftable portal frame block; build a rectangle (2 x 3 inside or bigger,
  corners not needed) and right-click it with Flint and Steel, like the Moon portal. Recipes (4 frames each): Upside-down = 6 iron, 2 Ender
  Pearls, 1 redstone; Dream = 6 gold ingots, 2 quartz, 1 Magic Crystal; Crystal = 6 iron, 2 Magic Crystals, 1 diamond. Edits are saved per
  dimension in `dimBlocks` like the other dimensions, and multiplayer sends `dm: 'upside' | 'dream' | 'crystal'`.
- Code: `mythplaces.js` (the sites and builders, no Three.js), `mythloot.js` (chests), `mythdims.js` (the three dimension generators, look and
  gravity), `mythblocks.js` (13 blocks), `mythrecipes.js`.
## Fun extras 🎢🎈🚀

New in this update (ideas 281-300). Everything has a Crafting Table recipe (see the list below); nothing needs the cheats except the `/extras` command.

- **Day length (Options):** a slider from 1 to 20 minutes for a whole day and night. 4 minutes is the normal game.
- **Skin and Cape (pause screen):** paint the Minecraft Player: skin, hair, shirt, pants, a shirt pattern (stripes, dots, checks, stars, zigzag) and a cape with its own colour and pattern. Saved in this browser (`mythcraft.skin`) and sent to other players in multiplayer as a 33 character string (`sk` in the presence message). Only the plain Minecraft Player wears it; myths and gods keep their own look. Press V to see yourself.
- **Photo mode (F2):** hides the HUD and pauses the game; WASD, Space and Shift fly a free camera, Ctrl is faster, **P** saves a PNG picture, F2 goes back.
- **Music (Options):** little made-up tunes played with WebAudio (nothing copied): Meadow Walk by day, Starry Night at night and on the Moon and Mars, Sleepy Cave in the Nether and End. Music on/off and Music Volume are in Options (on, 30% to begin with).
- **Arcade Machine:** glass, redstone and planks. Right click it to play Snake or Block Breaker on a small screen (arrow keys or WASD, or tap the board on a phone). A finished game pays up to 10 coins.
- **Seasons:** every 6 in-game days the season changes (spring, summer, autumn, winter; a year is 24 days). It follows the day count, so a world is always in the same season on the same day. Grass and leaves change colour (pink-green spring, orange autumn, white winter), petals and leaves drift down in spring and autumn, and snow falls in winter (not in caves). The season shows in the top right. `/extras season <name>` tries one.
- **Birthday party:** on the pause screen press **Party Mode**. Balloons float round you, confetti falls and you get a Birthday Cake. Saved with the world.
- **Winter holiday event:** from December 1 to 31 (by your computer's date) it snows, trees near you hang coloured lights, and presents lie about (about 1 in 5 chunks, the same every time). Walk up to one to open it: a few apples, snowballs, bread, coal, honeycomb or coins. `/extras winter` switches it on or off to try it.
- **Firework Launcher:** craft it from cobblestone, a Firework Rocket and redstone. Right click it to pick a colour, a wait (0 to 5 seconds), a height and a shape (ball, ring, fan). Power it with redstone (lever, button, wire) and it fires after the wait. Put a row of them with different waits for a show. Settings are saved with the world.
- **Roller coaster:** Coaster Track (8 gold ingots and a stick make 8) is a flat track you can lay up and down hills: each track can sit at the same height or one block higher or lower than the one before it. A **Coaster Cart** (Minecart + gold ingot) right clicked on a track takes you for a ride: a chain lift pulls it up, gravity rushes it down. S slows down, Shift gets off. No loops. (The ordinary Rail and Minecart are unchanged and stay flat.)
- **Water slide:** Water Slide blocks (glass over planks). Build a staircase going down and stand on top: it pushes you along, down the steps, with splashes. No end block is needed.
- **Trampoline:** bounces you back up (the harder you fall, the higher, up to about 8 blocks; hold Space for a bit more) and you take no fall damage.
- **Zip line:** two Zip Line Posts in a straight row up to 40 blocks apart get a rope between them. Right click a post with the **Zip Line Handle** to slide to the other one. It speeds up downhill.
- **Go-kart, Hot-air Balloon, Submarine:** right click the item on the ground (kart, balloon) or on water (submarine). Kart: W, S, A, D. Balloon: Space up, S down, W A D drift, and Shift to get off once you are close to the ground. Submarine: W goes where you look, S backs up, Space rises, Ctrl dives, it stays in the water and you can breathe inside. Shift gets off and the item comes back. The vehicles are not saved: they come back to your bag when you leave.
- **Rocket ship and Mars:** craft the Rocket Ship (iron, a diamond and a Firework Rocket), right click, 3 2 1 and blast off to the next planet: Earth, the Moon, **Mars**, Earth again. The rocket stays in your bag. Mars is a new dimension (`/dimension mars`) with red dust and rock, mesas, canyons, iron, an orange sky, stars at night and low gravity (0.38). It is a plain red world with no portals.
- **Treehouse Kit:** right click the ground by a tree for a ghost treehouse (a ladder, four stilts, a floor 3 up, walls, a door and a roof), drawn with the same blue ghost as the House Blueprint. Build it yourself. Shift + right click puts it away.
- **Golden Easter Eggs:** 10 hidden golden eggs, in the same places for a seed, between 20 and 290 blocks from the middle. They glow and sparkle when you are near. Touch one for 2 coins and a hint where the next is. Finding all 10 gives 25 coins, fireworks and a trophy (Easter Egg Hunt in the Trophies screen). A counter shows at the top right. `/extras eggs` says how many and where the nearest one is.

Recipes: Arcade Machine (glass row, then planks-redstone-planks, then a planks row), Trampoline x2 (3 wool over iron, empty, iron), Water Slide x4 (3 glass over 3 planks), Coaster Track x8 (gold ingots round a stick, like a Rail), Coaster Cart (Minecart + gold ingot), Zip Line Post x2 (log, log, iron ingot in a column), Zip Line Handle (iron, empty, iron over a stick), Firework Launcher (cobblestone ring with a Firework Rocket and redstone), Go-kart (3 planks over iron, redstone, iron), Hot-air Balloon (6 wool over a plank), Submarine (glass on top, 6 iron ingots under), Rocket Ship (iron, then iron-diamond-iron, then iron-rocket-iron), Treehouse Kit (3 leaves, 3 planks, a stick). `/extras party|winter|season <name>|eggs|photo` (cheats) tries the party, the winter event, a season, the egg count and photo mode.

## Building and blocks K1 🚪🛗🌉
Doors that slide, lifts that go up, bridges that build themselves, statues, wallpaper and cosy rooms. Files: `k1blocks.js` (ids, shapes, textures), `k1logic.js` (pure rules), `k1game.js` (play time and the redstone links), `k1recipes.js`; hooks in `main.js`, `blocks.js`, `items.js`, `recipes.js`, `buildblocks.js` (new shapes `fbox`, and `slide: true` doors) and `buildlogic.js` (every door block drops its other half). Test: `test/k1.test.mjs`. Everything works from the placed blocks, a few cheap scans a second near you, and the shape system, so it stays light.
- **Doors.** *Glass Door* (see-through) and *Sliding Door* (opens by itself when you walk within about 2 blocks and slides to the side). Both are two blocks high and also open with a click. *Stained Glass Panes*: 16 colours, 16 panes from 6 stained glass.
- **Elevator Pad.** Stand on a pad: **Jump** goes to the next pad above (up to 40 blocks, with room on top), **Sneak** to the next below, with a sparkle. **Escalator** (stairs shape, rises the way you looked) carries you up; **House Slide** carries you down; **Conveyor Belt** moves you the way it faces (arrow on top). Items and mobs are not moved.
- **Moving Platform.** Click to start: it glides back and forth up to 12 blocks, 1 block per 0.6 s, carries you, and turns round at a wall. Click again to stop (it stops when the game closes).
- **Bridge Starter.** Faces the way you looked. Click it facing a gap: it lays a plank bridge one block per 0.3 s, level with the ground, until it reaches land or a wall, at most 32 long.
- **Fountain** (splashing water), **Fireplace** (flames and smoke, and within 4 blocks you heal half a heart every 4 s, **up to 8 hearts only**), **Hot Tub** (walk in: bubbles heal half a heart every 3 s, **up to 9 hearts only**), **Pool Tile** (craft with stone bricks and glass; use the normal Ladder for pool ladders and place water), **Bunk Bed** (click to sleep like a bed), **Ceiling Fan** (spins; click to stop it).
- **Statues.** **Sculptor Chisel** (iron + stick, items). Click a stone, cobblestone, stone bricks, sandstone, deepslate, quartz, tuff or mossy brick block to carve a small stone statue of a kid or a mob. Click the statue with the chisel to change what it is (15 kinds; the next carving uses the last pick). It is drawn from the mob's own model in stone grey. A broken statue is cobblestone.
- **Wallpaper.** **Wallpaper Roll** (4 wool). Click the face of a plain block to paint that face (8 patterns in 6 colours); click it again to try the next pattern; Shift+click picks a pattern without painting. Each face remembers its own. Only plain cubes can be painted.
- **Light Switch.** Click to flip every **Room Lamp**, **Lantern** and **Candle** within 7 blocks (Lanterns dim to *Lantern (off)* and drop as Lanterns). A switch that is on is also a redstone power source, so Redstone Lamps and dust next to it work. **Room Lamp** also follows redstone power.
- **Secret Bookshelf Door** (looks like a bookshelf, opens on click or redstone) and **Trapdoor Floor** (a hatch that drops you through; click or redstone). They open on a new signal and close when it goes.
- **Recipes.** Glass Door 6 glass (2); Sliding Door 4 iron + glass; Elevator Pad 8 iron + piston (2); Escalator 6 iron (4); Moving Platform 3 planks + 2 iron + redstone; Conveyor 3 iron + 3 redstone (4); Bridge Starter 8 planks + redstone; Fountain bucket of water + 3 stone bricks; Light Switch cobble + redstone (2); Room Lamp 4 glass + redstone (2); Ceiling Fan 3 iron + redstone; Fireplace 8 stone bricks + coal; Bunk Bed 2 beds + planks; Hot Tub 7 planks + water bucket; House Slide 6 planks (4); Secret Door bookshelf + redstone; Trapdoor Floor trapdoor + 3 planks.
- **Ids and saves.** Blocks 465-504 (Glass Door ... Room Lamp (on), then the 16 panes), items 1311-1312 (Chisel, Wallpaper Roll). No new top-level save fields: they use block details (`blockData`): statue `{ s, k, f }`, fan `{ s, o }`, wallpaper `wp: { e|w|u|d|s|n: style }` on any plain block, and `{ s, f, t, o, u }` for facing and open on doors, belts and platforms. No new room topics.

## Minecraft-style screens and world settings 📖⚒️🌍

Code: `mcui.js` (the rules: panel filtering, auto-fill, Book offers, Anvil), `mcuiui.js` (the DOM), `mcuiitems.js` (the Enchanted Book), `worldrules.js` (modes, world types, Game Rules). `test/mcui.test.mjs` checks them.

- **Recipe Book button.** In the inventory and every crafting screen (Crafting Table, Smithing, Stonecutter, Loom, Cartography, Fletching, Brewing) a green book button sits left of the grid. It opens a panel beside the grid with the tabs All, Building, Tools & Weapons, Redstone, Food, Misc, a **Craftable** toggle, a search box and a grid of icons for THIS station only (the inventory shows 2x2 recipes, the table 3x3 ones, Smithing only smithing). Craftable icons first and normal; the others are greyed and red-tinted (hover shows what is missing). **Click** a recipe to fill the grid from your inventory (what was in the grid goes back first); **Shift-click** fills as many crafts as you have (up to a stack of 64 per cell). If you lack items nothing is placed and a faint **ghost** of the recipe shows in the grid. Open or closed, the tab and the Craftable toggle are remembered in `localStorage` (`mythcraft.recipePanel`). It uses `recipebook.js` (`collectRecipes`, `search` with nicknames, `plan`, `missing`), so the F Recipe Book stays as it was and both share the data and the search.
- **Enchanting Table: Books.** Put a **Book** (leather + planks, the Fighting items) in the Enchanting Table: the three offers can be any enchantment (1, 2 and 3 levels); pick one and one Book becomes an **Enchanted Book** (item 1347). The enchantment is stored on the stack as `ench` like on any item; Enchanted Books never stack. Chests sometimes hold one (30%): Ancient and Mythic chests, and temple, mansion, buried-treasure and shipwreck chests.
- **Anvil screen.** Right-click an Anvil (holding a Name Tag still renames the old way). Two input slots, an output, a rename box and the cost in levels. Item + Enchanted Book adds the enchantments that fit the item (`enchantsFor`) and skip the ones that clash (Protection with the other protections, Fortune with Silk Touch, Infinity with Mending, Multishot with Piercing, Depth Strider with Frost Walker, Loyalty with Riptide); equal levels become the next level. Two of the same item repair (plus a bonus) and merge their enchantments. A repair material repairs a quarter for 1 level each. Book + Book merges. Rename costs 1 level. Each use adds `work` to the item and makes the next job dearer (2^work - 1). A cost of **40 levels or more** says "Too expensive!" and cannot be taken; Creative is free. The stack field `work` is saved.
- **World settings (Create New World and Multiplayer).** Game Mode: Survival, Hardcore, Creative, **Spectator** (fly through blocks, cannot touch anything, mobs ignore you, no item pickup; also `/gamemode spectator`). Difficulty, Allow Commands, World Type: **Default, Superflat, Large Biomes** (climate patches 4 times wider), **Amplified** (deeper valleys, 1.5 times taller mountains, always inside the 4..40 height range) and **Single Biome** (pick one of 19 biomes; no volcanoes). Seed, Generate Structures, Bonus Chest and a **Game Rules** screen. A multiplayer host's choices (type, biome, rules) are shared with everyone who joins.
- **Game Rules** (also `/gamerule <name> [value]`, needs commands): `keepInventory` (off: your things drop where you fell for 5 minutes; the default stays ON like before), `doDaylightCycle`, `doMobSpawning`, `doWeatherCycle`, `mobGriefing` (creepers, mob block breakers and TNT leave blocks alone), `naturalRegeneration`, `doInsomnia` (phantoms), `showCoordinates`, `fallDamage`, `drowningDamage`, `fireDamage` (fire and lava), `announceAdvancements` (the unlock message), `spawnRadius` (0 to 32). `doFireTick` is stored but hidden because there is no fire block. Rules are saved in the world's details as `rules` (only the ones that differ from the defaults); a world with no `rules` is an old world and plays exactly as before (spawn radius 0).
- **Ids:** item 1347 (Enchanted Book); no new blocks. Save fields: world details `type` (now also `single`), `biome`, `rules`, `mode` (now also `spectator`); stack field `work`; the saved `gamemode` can be `spectator`.

## Not in it yet 🚧

Breeding, shearing, bone meal and watering farmland, key rebinding and shared monsters in multiplayer.

## Tools and workstations 🧭

Rules and numbers are in `tools.js`, the clicking in `toolgame.js`; blocks and items in `toolblocks.js` and `toolitems.js`, recipes in `toolrecipes.js`.

- **Compass** (hold it: a line on the screen shows an arrow to spawn and how far) and **Recovery Compass** (points to where you last died). **Clock** shows the time.
- **Spyglass:** hold right click to zoom in. **Goat Horn:** right-click for a loud horn.
- **Lead:** right-click an animal or pet and it follows you; again lets go. **Name Tag:** right-click an animal to name it (pets keep the name when saved); at an **Anvil** it renames the item in the next slot.
- **Shears:** right-click a sheep for wool (90 seconds to regrow); breaking leaves, cobwebs and wool with them keeps the block.
- **Crossbow:** hold right click about a second to load one arrow, then right-click to shoot (strong and fast). **Mace:** a hit while falling adds 2 damage a block fallen and cancels the fall.
- **Brush and archaeology:** Suspicious Sand and Gravel sit in desert temple halls, beside shipwrecks and around ruined portals. Hold right click on one with a Brush for 2 seconds: pottery sherds, emeralds, gold, and rarely a Sniffer Egg.
- **Jukebox and Music Discs:** a ring of coal around redstone, quartz, an amethyst shard or a gold ingot makes one of four original tunes (made with WebAudio). The disc is stored in the block's details, so it saves with the world.
- **Anvil:** hold a damaged item and right-click: it uses a repair material from your inventory or joins a second copy (enchantments merge). 1 level. **Grindstone:** takes enchantments off the held item for experience.
- **Smoker and Blast Furnace:** furnaces at twice the speed; the smoker only cooks food, the blast furnace only ores and metal. A furnace save entry has a `kind`.
- **Stonecutter** (stone and cobble to stone bricks and more) and **Loom** (wool to banners) are crafting stations. **Lectern:** put a book on it and right-click to read (tips, jokes); Shift + right-click takes it back.
- **Ender Chest:** **every time** you open any Ender Chest it asks **Password?** (1 to 12 letters or numbers, empty at first; a **Use last** button fills in the last password you used). The password picks the storage: the same password opens the same 27 slots from any Ender Chest, a different password is a different (maybe empty) storage, so someone who types 11 does not see what is stored under 10. The code on the block (older saves) is ignored. The title shows `Ender Chest #10`. The save has `tools.ender = { code: [stacks] }`; an older save's single storage becomes code `0`. **Bundle:** right-click holds the item in the next slot (up to 64 in all) or gives the last kind back.
- Save fields: `tools: { death: [x, y, z, dimension], ender: [stacks] }`; stacks may have `name`, `bundle` and `loaded`.
## Magic gadgets 🪄

Craft these at a Crafting Table (the Photo Album in your inventory grid: Book + Glass). Code: `gadgetitems.js` (ids, icons),
`gadgets.js` (rules, no Three.js), `gadgetrecipes.js`, `gadgetfx.js` (what they do in the game). Right click uses a gadget.
Boots, the cloak, skates and the magnet work while they are anywhere in your hotbar; the umbrella works in your hand.

- **Magic Paintbrush:** right-click a block to tint it; click the same colour again to wipe it off; sneak + click picks the next
  of 9 colours. Banners cycle their own colours. Paint is saved with the world (up to 400 blocks) but not shared in multiplayer.
- **Shrink Ray / Grow Ray:** aim at a monster or animal to make it half size with half the health, or double size with double
  health (bosses are too big). Aim at nothing and the ray hits you: Tiny or Giant for 90 seconds (like the Tiny Me and Giant Me mods).
- **Gravity Boots:** low gravity, higher jumps, no fall damage. **Rocket Boots:** hold Space in the air to fly up for 2.5 seconds of
  fuel; it refills on the ground. **Ice Skates:** run faster, much faster on Ice and Snow. **Umbrella:** hold it to fall slowly.
- **Invisibility Cloak:** monsters ignore you (the Invisibility power) while it is in the hotbar.
- **Time-Stop Clock:** every creature within 40 blocks freezes for 5 seconds (the Ice Wand's freeze). 30 second recharge.
- **Pet Whistle:** all your tamed pets run to you. **Magic Mirror:** takes you home to your bed, or the world spawn.
- **Portal Gun:** right-click a block face for the blue portal, again for the orange one, again to move the blue one. Step into one and
  you come out of the other. Sneak + click removes them. Portals are not saved or shared.
- **Bubble Wand:** bubbles that slow down monsters they touch. **Candy-Rain Wand:** sweets rain for 6 seconds; catch them to heal.
- **Builder Wand:** copies the block you aim at into a row of 5 beside it (takes the blocks from your bag in Survival).
- **X-Ray Goggles:** for 5 seconds every ore within 12 blocks glows through the stone. 20 second recharge.
- **Item Magnet:** pulls dropped items (from hoppers and droppers) to you.
- **Cooking Pot:** right-click with food in your bag. Meat Stew (any meat + potato + carrot), Fish Chowder (fish + potato), Veggie Soup
  (carrot + potato), Apple Pie (apple + 2 wheat). If you have no recipe it lists them.
- **Megaphone:** opens the chat; what you send shows as big text on every screen in the world (it is chat that starts with 📢, so
  it uses the normal multiplayer chat topic).
- **Camera + Photo Album:** the camera takes a picture of the game screen and keeps the last 12 in this browser
  (`blockRealms.photos`, size-capped); the album shows them, tap one to enlarge or delete it.

Saved with the world: `gadgets` (`paint`, `brush`). Photos live in localStorage.

## K3 Weapons and armour 🗡️🛡️
Ten new weapons and ten costume or suit armour sets, all kept under the balance caps (nothing hits harder than the Netherite Sword's 8, specials are small and have cooldowns). Files: `k3items.js` (ids 1313 to 1346, the numbers and drawings, no imports), `k3logic.js` (the rules, no Three.js; tested by `test/k3.test.mjs`), `k3.js` (thrown things, melee tricks, what the suits do), `k3recipes.js`; small hooks in `main.js`, `items.js`, `recipes.js`, `fighting.js`, `balance.js`, `mobs.js`, `pets.js`. All have crafting recipes (so they are in the Recipe Book).

**Weapons** (right-click to use; most wear out like other gear):
| Item | What it does |
| --- | --- |
| Boomerang | Flies out 12 blocks, hits monsters on the way (4), and comes back to you. One at a time, 1.5 s cooldown |
| Slingshot | Shoots a pebble (costs 1 Cobblestone), 3 damage |
| Water Gun | Hold right-click: a stream that pushes monsters and puts them (and a wall fire beside you) out. 0 damage, never wears out |
| Snowball Cannon | 3 snowballs in a fan from 1 Snowball, 1 damage each but a big knockback, 1.2 s cooldown |
| Ninja Star | Thrown and used up, 3 damage, stacks to 16 (the recipe makes 4) |
| Whip | 4 damage, reaches half a block further, pulls the monster toward you a bit |
| Lance | 5 damage on foot; charging on a mount adds up to 3 more by speed (8 at most) |
| Shockwave Hammer | 7 damage, slow swing; a hit also sends a shockwave (3 damage, radius 3.5) every 4 s. It is not the Hunter War Hammer |
| Ice Sword | 6 damage; slows the monster to half speed for 3 s |
| Lightning Spear | Right-click: throws a spear for 6 damage and a small lightning flash where it lands (no fire), 3 s cooldown; melee 6 |

**Armour** (modest points, never more than iron's 15 a set; bonuses are small):
| Set | Pieces | Bonus |
| --- | --- | --- |
| Knight | helmet, chestplate, leggings, boots | resists knockback (8% a piece) |
| Samurai | 4 pieces | swing up to 15% faster (full set) |
| Viking Helmet | 1 | +5% melee damage |
| Pirate Hat | 1 | boats go 25% faster |
| Wizard Hat and Robe | 2 | wand cooldowns x0.85 with both |
| Superhero Cape | chestplate slot | slow fall: never sinks faster than 4 blocks a second, no fall damage |
| Invisibility set | hood, coat, trousers, shoes | the full set: monsters lose track of you beyond 6 blocks (the Invisibility Cloak is 3), not perfect |
| Jetpack Armour | chestplate slot | hold Jump to rise gently, hold Sneak to hover; 5 seconds of fuel, refills on the ground (made from a Jetpack and an Iron Chestplate) |
| Diving suit | helmet, suit, flippers | helmet and suit: breathe underwater; each piece swims 10% faster |
| Space suit | helmet, suit, boots | on the Moon and Mars (no air mechanic there): 15% faster, 15% better jump, no fall damage |

**Save fields:** none (the gear is ordinary inventory and armour stacks with `dur` and `ench`). No new blocks or room topics. Pets: no new ones. Projectiles only hit monsters and animals, not other players.
## K2 Traps and redstone 🪤
Traps, security gear, locks and redstone computer blocks. Files: `trapblocks.js` (ids, block list, textures, the two items), `traplogic.js` (all the rules, plugs into `redstone.js` through its registries, no drawing, tested by `test/k2.test.mjs`), `trapgame.js` (what you see and hear, damage, the camera view, snowballs, robot guards, the Maze Builder), `traprecipes.js`; small hooks in `main.js`, `blocks.js`, `items.js`, `recipes.js`, `machines.js` (exports `MARKER_COLOR` so gates and lasers show their front), `friendsui.js` (`isFriend`) and `modes.js` (`snowFightOn`). **Traps work on everyone** (you, friends, mobs); locks and guards look at friends and teams. Every player works the redstone out alone (like the Wireless network), so there is no new room topic and no new message.
- **Caps** (`CAPS` in `traplogic.js`, kept under the `balance.js` numbers): Spike Trap 3 damage per 0.5 s, Flame Jet 2 per 0.5 s (and it never burns blocks or spreads fire), Arrow Wall 4 (the Dispenser arrow, 1.2 s between volleys), Robot Guard 3 per second, turret snowballs 0 (1 in a Snowball Fight).
- **Floor and pit traps** (step on them, or give them a redstone pulse): *Spike Trap*, *Falling Floor* (shakes 0.4 s, then it and the floor beside it, up to 9 blocks, drop away; there is no falling-block entity, so they turn to air and come back after 3 s), *Net Trap* (roots you or a mob for 3 s), *Flame Jet* (a 1 s burst, 3 s pause), *Water Trap* (a 3 x 3 pit, one block below it to two above: empty cells fill with water, and drain again after 6 s; it only ever replaces air). Sticky honey floors are the existing Honey Block.
- **Arrow Wall** and **Auto Turret** have a front. The wall shoots when something stands in its line (6 blocks, not through blocks). The turret shoots snowballs at the nearest hostile mob (or enemy player in a team game) within 10 blocks it can see: knockback, 0 damage. Neither shoots you unless you walk in front of the wall.
- **Alarm Bell:** a redstone pulse (or a right click) rings it with a sound and a chat line for everyone within 40 blocks, then 3 s quiet. **Laser Emitter:** two emitters facing each other (up to 12 blocks, clear air) show a red beam; anything walking through lights both (white beam, power all round) until it is clear. **Motion Sensor:** powers all round while anything moves within 6 blocks. **Security Camera + Monitor:** a Monitor links to the nearest camera within 48 blocks; right click the Monitor to look through the camera (it sweeps left and right; any key leaves, damage leaves too).
- **Locks:** *Keypad Lock* asks for a code when placed; right click and type it for a 3 s pulse. *Fingerprint Door* (block data `o` = placer's device id, `tm` = team): opens for 3 s for the placer, their friends (your own friends list has the placer) and their team (`canOpen`); it waits while someone is in the doorway. *Teleport Trap Chest*: a normal 27 slot chest for the placer and team; anyone else is thrown 20 blocks away to solid ground (the same spot each time). *Fake Floor* looks like stone (same tile) and is not solid.
- **Robot Guard** (item): right click a block to put it down, right click it to pick it up (4 at a time). It patrols near its post and chases only hostile mobs and enemy-team players, never you, your team or animals.
- **Maze Builder** (item): builds a deterministic 15 x 15 maze three blocks high in front of you (hedge, or stone bricks while sneaking), only into empty cells over solid ground, with a way in and a way out; one use in Survival.
- **Redstone computer blocks** (all have a front that shows as a little marker): *Memory Cell* (latch: power on the left side sets it, on the right side clears it, both change nothing; powers its front), *Counter* (a new pulse into its back adds 1, 0 to 15 then back to 0; a pulse on either side resets; the count is its output power level in front; it shows its number), *Number Display* (shows the power level 0 to 15 it receives from any side), *AND / OR / XOR* gates (inputs left and right, output front) and *NOT* (input at the back, output front, on while there is no input). Gates take one redstone tick (0.1 s).
- **Ids:** blocks 505-566 (30 blocks with their on states, then the 16 Counter numbers and 16 Display numbers; the lit / open / number states are hidden from the creative inventory and drop the base block), items 1348 Robot Guard and 1349 Maze Builder.
- **Saves:** owners, codes, facings and counts are in the normal `blockData` (`o`, `tm`, `pw`, `f`, `n`, `link`; checked with `cleanData` when another player sends them). World save field `traps: { v: 1, logic: { restore: [[x,y,z,id]], flood: [[x,y,z]] }, guards: [[x, y, z, dimension]] }`: floor blocks that are gone and trap water come straight back / drain on load, robot guards return to their posts. Test: `test/k2.test.mjs`.
## Carry a build 📦
Pick up a whole build, put it in your bag as ONE item, and set it down somewhere else.
- **Select** (touch button, or `;`, an action you can rebind): while it is on, tapping or clicking a block picks it (orange outline); tap a picked block to unpick it. Quick box: tap one corner, then hold (half a second) on the opposite corner to pick everything between. Up to 2000 blocks. Bedrock and other unbreakables, portals, water and lava can not be picked. The HUD shows the count.
- **Choose** (touch button, or `'`): asks for a name (you have to label it: 1 to 24 letters, numbers and spaces), then makes **📦 name (N blocks)**. In Survival the blocks leave the world (you carry them); in Creative they are copied. Chests keep what is inside them.
- **Put it back**: hold the item and right click / Place. A see-through ghost follows where you aim (blue; red where something is in the way). **Turn** (touch button, or `,` in the Mythcraft keys, `-` in the Minecraft keys where `,` is Wave) turns it 90 degrees. Right click again to put it down; if anything is in the way it refuses and shows where. Sneak + right click cancels. Survival uses the item up; Creative keeps it.
- Block facings (stairs, doors) are copied as they were, they do not turn with the ghost.
- Data: item id 1363 (`CARRY_BUILD`, unstackable). The stack holds `carry: { name, blocks: [[dx, dy, dz, id, dataOrNull], ...] }`, positions relative to the smallest x, y and z. `packStack`/`unpackStack` keep it (and drop a carry item with no valid blocks); chests, shulker boxes and ender chests copy stacks whole. Block changes go out as ordinary block messages; the item itself is local. No new save fields besides `carry` inside inventory stacks.
- Code: `carrylogic.js` (rules), `carry.js` (outline, ghost, prompt), `carryitems.js`; `test/carry.test.mjs`.
## K4 Creatures 🦋🐼🦣

More animals, **baby animals** and a goldfish bowl (`k4logic.js` rules, `k4models.js` models, `k4.js` game side, `pandaplay.js`, `k4blocks.js`, `k4recipes.js`; hooks in `animals.js`, `animallogic.js`, `animalmodels.js`, `animalpets.js`, `mobs.js`, `blocks.js`, `recipes.js`, `main.js`, `commands.js`). Test: `test/k4.test.mjs`. They are all in the Animal Book (53 entries now, each with one real fact) and `/summon <name>` works for them.

**New wild animals** (the same spawn system as the real animals; `/summon` names in brackets):

| Where | Animals |
| --- | --- |
| Meadows, plains, forests, jungle (day) | **Butterfly**, **Ladybird**, **Hummingbird** (tiny; they do not use up the wild cap) |
| Forests, meadows, jungle (night) | **Firefly** (tiny, it glows) |
| Damp woods | **Snail** (very slow) |
| Jungle, savanna | **Peacock** (spreads its tail like a fan when you come near) |
| Shores (savanna, mangrove, desert...) | **Flamingo** (herds of 2 to 5); rivers and lakes: **Platypus** (`platypus`) |
| Bamboo jungle (a few in forests and taiga) | **Red Panda** (`red_panda`) |
| Frozen ocean | **Narwhal**; warm ocean: **Manta Ray** (`manta_ray`); deep ocean: **Blue Whale** (`blue_whale`: rarer and bigger than the whale, cap 1) |
| **Ice Age / Prehistoric** (rare) | **Woolly Mammoth** (`mammoth`, snow; neutral, charges if you hit it), **Sabre-tooth Tiger** (`sabre_tooth`, taiga and snow; neutral), **Pterodactyl** (flies high over mountains and the jungle, by day) |

Mammoths drop leather, peacocks and flamingos feathers. No bite does more than 2 hearts (the same rules as the other real animals).

**Baby animals.** Every land animal (the real animals, cows, pigs, sheep, chickens and pandas) can be a baby: **half size**, a bit **faster**, it **follows a grown-up of its kind** and never bites. About one in five wild animals spawns with a baby, and **after 10 minutes** it grows up. Water animals and the tiny ones have no babies. **Breeding:** hold the animal's food and right-click two grown-ups close together (30 seconds of hearts): they have a baby, then rest for 5 minutes. Food: cow and sheep Wheat, pig Carrot, chicken Seeds, panda Bamboo; deer, giraffes and the other plant eaters Wheat, Carrot or Apple; lions, bears and the other hunters raw meat; penguins, seals and flamingos Raw Fish; toucans and peacocks Seeds. Cheat: `/animals baby <animal>`.

**Pets: Hamster and Guinea Pig** (plains and meadows): give seeds or a carrot (2 each) and they follow you like the other small pets.

**Fish Bowl** (block 576): 5 Glass round a Raw Fish (`G.G / GFG / .G.`). A glass bowl with a goldfish that swims round and round.

**Pandas that play:** besides eating bamboo and rolling, pandas now sneeze (a jump back) and play with a bamboo stick, tossing it up and catching it.

**Saves:** no new world save field. A baby that was summoned (or born from kept animals) is saved in `animals.list[].b` (its age in seconds); wild babies and farm babies come and go like the other wild animals. Block id 465 (Fish Bowl); no new items.
## K9 Games and fun ⚽🏀⛳🎳🏁🎤
Sports, courses, parks, stages and toys. Files: `k9blocks.js` (ids, blocks, items, textures), `k9logic.js` (pure rules: ball physics, scoring, arena layouts, courses, votes, songs, sled and plane flight), `k9game.js` (play time and the game modes), `k9modes.js` (the mode list), `k9recipes.js`; small hooks in `main.js`, `modes.js`, `mp.js`, `shop.js` (trophies), `mclike.js` (one key), `extrasaudio.js` (`beatNow`, `playNote`), `blocks.js`, `items.js`, `recipes.js`. Test: `test/k9.test.mjs`. All the recipes are in the Recipe Book.
- **Sports Kit** (leather, sticks, iron): right-click builds the chosen arena in front of you (facing the way you look); press **=** (key `k9cycle`, both key sets) to choose the next one: football pitch, basketball court, tennis court, golf hole, bowling lane, racing track, obstacle course, trampoline park, water park, ski slope, ice rink, dance floor, karaoke stage, talent stage, fireworks stage, fishing pond, diving pool. Up to 24 are remembered; in multiplayer your friends' games build the same one (`gm` kind `k9b`). Sports arenas also put down a ball.
- **Balls** (Sports Ball item, **.** picks football, basketball, tennis, golf or bowling): walk into one to kick it, or left-click it (up to 3.6 blocks, in front of you). Golf: hold the **Golf Club** and hold left-click to charge, let go to hit. Real bounce, rolling, water floating, sand that slows, ice that does not. Goals (football, shows the score), hoops (basketball baskets), the golf cup (shots counted, ball returns to the tee), bowling pins (they knock each other over), a tennis rally counter. At most 8 balls.
- **Game modes** (pick when making a world; **R** starts; best times and scores in the modes save): Football Match (2 min; multiplayer Red against Blue), Basketball Shootout (60 s), Mini Golf (no R), Bowling (3 racks), Obstacle Course (hurdles, stepping stones, ice, stairs, checkpoints, falling sends you back), Racing Track (3 laps, boost pads), Fishing Tournament (3 min, fish 1 point, treasure 3, you get a Rod), Treasure Dive (6 gold treasures in 90 s), Fireworks Contest and Talent Show (90 s show, then the 1-5 keys vote for another player; alone, three silly judges give stars). Trophies are in the trophy list.
- **Fun gear.** Sled (right-click, A/D steer, W push, S brake, Shift off: fast downhill on snow and ice); Skis (hold them: 1.9 times as fast on snow and ice, and a push downhill); Kite (right-click, it flies above you in the day's wind); Paper Plane (a Book makes 4; right-click throws one, it glides and tells you how far it flew). Ice Skates (Gadgets) work on the ice rink. Trampolines and water slides (Extras) are used by the parks.
- **Dance floors** (4 coloured blocks) rotate their colours on every beat of the music player's tune (Settings: music on). **Karaoke Stage** block: right-click to sing one of 4 silly songs written for Mythcraft, line by line with a little tune; **.** stops it. **Talent Stage** block: right-click for a trick.
- **Blocks:** Dance Floor red, blue, green, yellow, Karaoke Stage, Talent Stage, Track Tile, Boost Pad (push forward while you stand on it), Goal Net, Turf, Wood Court, Tennis Court, Bowling Lane, Basketball Hoop. **Save fields:** `k9: { arenas: [{ t, x, y, z, f }], bests: { plane }, sport, arena }` in the world save (validated on load; arenas max 24); the mode bests are `k9: { football, basket, golf, bowling, obstacle, track, fishing, dive }` in the modes save. No new room topics (new `gm` kind `k9b`, `mg` sub kinds `ball`, `goal`, `score`, `vote`).
## K10 Social and world 🏛️💌
Mail, shops, a bank, a town with a mayor, jobs, land claims, a newspaper, festivals and a calendar, pet birthdays, clubs, group quests, map codes, photo contests and a museum. Files: `k10logic.js` (pure rules, tested by `test/k10.test.mjs`), `k10game.js` (play time, saving, multiplayer messages), `k10ui.js` (the screens), `k10blocks.js`, `k10recipes.js`; small hooks in `main.js`, `blocks.js`, `items.js`, `recipes.js`, `mclike.js`, `modes.js` (`editHooks`), `shop.js` (`trophyHooks`), `friendsui.js`, `maps.js`.
- **Ids.** Blocks 604-615: Mailbox, Shop Counter, Bank, Town Hall, Land Claim, Guild Hall, Museum Plinth, Paper Lantern, then four Guild Banners (red, blue, green, gold; the Guild Hall sells them for 10 coins). Items 1463-1464: Newspaper, Party Hat. All the blocks but the banners can be crafted.
- **Mailbox.** Write a letter to a friend or a villager: a ready-made line (8 choices) plus up to 120 letters of your own words (no links, e-mail addresses or long numbers). The Grown-up "chat with" setting rules it: Nobody sends and keeps only the ready-made lines, Friends only drops letters from non-friends, blocked people are ignored. Letters belong to the device (`blockRealms.k10mail`: inbox up to 30, outbox up to 20). A letter to a friend who is in the same multiplayer world arrives at once; otherwise it waits in the outbox and goes when they show up. Villagers write back the next day, sometimes with a gift. **Friend gifts**: tick "send my held item" (up to 16 of a plain item) and it travels in the letter.
- **Shop Counter.** The owner puts held items on the shelf with a price in coins (0 = free), others buy one at a time; the earnings wait on the counter. When you are away villagers buy cheap things each morning.
- **Bank.** Keeps up to 2000 coins safe; each new day 2% interest, at most 10 coins a day, at most 5 days at once.
- **Town Hall.** The first one sets the town centre (48 blocks). Anyone can run for mayor and everyone in the world votes (one vote each, can change); the leader is the mayor and names the town (16 letters), shown on the screen near the hall. **Jobs**: farmer (ripe crops), builder (blocks placed), chef (cooked and baked food), miner (stone and ores), explorer (walking); a coin per bit of work, at most 30 a day. Festival prize, Newspaper, Calendar, photo contest and the clock option are on this screen too.
- **Land Claim.** Right-click one: a 16 x 16 plot costs 50 coins (4 plots each, give back for half). Others cannot break or place there, except friends, group mates and team mates. Claims do not apply during Team Battle. The screen shows "Your plot" or the owner's name when you stand in one.
- **Newspaper.** Hold it and right-click (or `/paper`): today's and yesterday's stories made from events (bosses, trophies, builds, mayor, claims, museum, festivals, birthdays, group quests, gifts). Other players' events travel as fixed kinds, never free text.
- **Festivals and calendar.** A year is 24 days (4 seasons of 6). Spring Fair (year day 3), Lantern Festival (9), Harvest Festival (15) and Winter Feast (21), with confetti, a banner on the screen and one prize a day from the Town Hall. Lantern Festival: placing a Paper Lantern gives 2 coins (5 a day). Calendar: key **.** or `/calendar`. Clock on screen: key **'** or `/clock` (12 or 24 hour in the Calendar).
- **Pet birthdays.** Every tamed pet has a birthday 12 days after the day it was first noticed, and every 12 days after: a Party Hat, a few coins and a toast with sparkles.
- **Neighbours.** With a home (a bed or a Mailbox) a villager sometimes leaves a note with a gift, and now and then a trade (4 Wheat for 12 coins).
- **Guild Hall.** Turn your Friends group into a guild with a name and a banner colour; banners are placeable flags. **Group quests**: a quest every 3 days (dig, build, walk, monsters, craft); the numbers of all group members in the world add up; it also works alone (group "SOLO").
- **Kindness achievements** (Achievement Book): Kind Giver, Caring Friend, Pen Pal, Helping Hand.
- **Map codes.** `/mapcode` (or the Mailbox button) shows the code of the Map you hold; `/mapcode <code>` or the paste box makes a new Map with that picture.
- **Photo contest.** Multiplayer only: enter a photo from your album, everyone votes (not for their own). Others see a tiny preview (only when it fits in a message). A new contest each day.
- **Museum Plinth.** Records what is around it (9 x 9 wide, 8 high) as a snapshot and shows a front picture in a gallery (12 builds).
- **Keys.** `k10Calendar` (`` ` ``, the backquote key) and `k10Clock` (`0`) in the key map, both presets. They sit on keys nothing else uses, because `.` is the Overmon squad order and `'` is carry Choose.
- **Saves.** World save field `k10: { bank:{c,d}, town:{name,hall,mayor,cands,votes}, job:{j,u,e,d}, claims, news, born, fest, gq, museum, vis, hud, k }`; in multiplayer worlds the same object is kept in `blockRealms.k10.<world id>`. Block details (all with `s: 1`): Shop Counter `{ o, on, st:[{i,n,p}], e }`, Guild Hall `{ g, n, c, o }`, Mailbox, Bank and Town Hall `{ s: 1 }`.
- **Multiplayer.** No new room topics. `gm` kinds: `k10m` letter, `k10v` run or vote, `k10t` town name, `k10c` claim or release, `k10n` news, `k10q` group quest progress, `k10p` photo entry, `k10pv` photo vote. Every one checks the sender's friend id from presence.

## Mods from Block Lab 🧩
- `modrun.js` runs mods made in Block Lab (`MC1:` codes, parsed strictly by `blocklabrun.js`). In the chat: `/mod <MC1:code>` runs one (cheats on), `/mod stop` stops it. Only one mod runs at a time.
- Block, item and mob names come from the game's own lists (same names as `/setblock`, `/give`, `/summon`). `placeBlock` and `teleport` are relative to where you stood when the mod started. Limits: 50 actions a second, 2000 blocks a run, 64 items per `giveItem`, blocks only inside the world height.
- Actions: placeBlock, giveItem, spawnMob, setTime, chat (shown as "🧩 mod"), teleport, plus setGravity, jump and movePlayer. Triggers: start, key, every N seconds. Keys are ignored while typing, dead or spectating.
- Test launch: open `index.html#blocklab` with the code in `sessionStorage['mythcraft.blocklabMod']`. The game skips the menus and plays a temporary creative flat world "Block Lab Test" that is never saved. A parent page can send `{type:'blocklab-mod', code}` or `{type:'blocklab-stop'}` (same origin only); the pause menu has "📨 Send to Claude" which posts `{type:'blocklab-send'}` to the parent.
- Cows are called Florence: hit one and she talks (bubble, chat line, a moo and a voice; `florence.js`).
- Tests: `test/modrun.test.mjs`.

## The Platform World 🏁
- A kid's idea: "a mini platformer game you can get, through a portal". The **`platform` dimension** (`/dimension platform`, or `/platform [1-6]` with cheats; the level number starts there) is a bright sky with no ground and a side-scrolling obstacle course along +X: 6 levels in a row, each longer and harder, from the seed (`platformdim.js`, pure: `courseOf(seed)`). Floating platforms of coloured concrete with gaps, stairs, stepping stones, beams, Slime Block springs, **Oops Block** strips (touch one: back to the checkpoint, no damage), Gold Coins, a checkpoint flag about every 30-40 blocks (red cloth turns green) and a goal flag in front of a castle at the end of each level (the next level starts right there).
- **Always jumpable:** every link between two platforms is checked against the player's real jump (`PHYS`, `maxGap`, `springGap`: JUMP 9, WALK 5.5, GRAVITY 28, with a block to spare; gaps are 3 or less, springs bounce 16). `test/platform.test.mjs` re-derives the reach from the physics, checks the constants still match `main.js`, and checks the route, checkpoints, hazards and goals for several seeds.
- **Side view** (`platformgame.js`): the camera looks from +Z toward -Z (so +X is to the right) and follows along X; the player is kept in the lane `LANE_Z`. Left/right (A/D, arrows, joystick left/right) run along the course; forward/back (W/S, joystick up/down) do too, so the joystick works any way you push it. Jump is the normal Jump. The **View button / V / F5** cycles side view, first person, third person, side view (no new keys). The course blocks can't be broken or built on in Survival (Creative can).
- No ground: below y 8 you are put back at the last checkpoint (no void damage), and there is no fall damage or hostile mob in this dimension. HUD (bottom centre): level, coins in this level, stars. "Checkpoint!" and "Level complete! ⭐" toasts; each level completed first gives one **Platform Star** (item 1480). Save field `plat`: `{ coins: [indexes], best: levels completed, entry: { x, z } }` (the Overworld spot of the portal, so the way home is short). Collected coins and green flags are normal block edits of the dimension.
- **Platform Portal Frame** (block 621): 2 Gold Ingots + 2 Slimeballs make 4 (hand grid); 3 crafts make a portal. Place a rectangle (at least 2 wide, 3 high inside, like a Nether portal) and light it with Flint and Steel (`PLATFORM_KIT` in `world.js`, `DIM_KITS`). The start platform has the lit return portal (frame along Z so you walk into it along X). Sky and light come from `MYTH_LOOK` (`mythdims.js`) like the other portal dimensions. No room topics: multiplayer just shares block edits.
- Blocks 621-624 (Platform Portal Frame, Platform Portal, Gold Coin, Oops Block), item 1480 (Platform Star; 1481-1483 are free). Files: `platformdim.js`, `platformgame.js`, `platformblocks.js`, `platformrecipes.js`; small hooks in `main.js` (side camera, steering, `PlatG.update`), `world.js`, `mythdims.js`, `blocks.js`, `items.js`, `recipes.js`, `commands.js`, `mobs.js` (quiet dimension), `craftall.js`.
- Tests: `test/platform.test.mjs`.

## The Void 🌌 and Craft anything 🔨
- **Void Block** (id 616): exactly one per world, in the Nether, 190-450 blocks from the Nether origin, buried in a 3x3x3 of netherrack. It looks exactly like Netherrack. Where it is comes from the seed alone (`voidgen.js`, `voidSpot`). It is unbreakable (`UNBREAKABLE`) except for the **Bedrock Pickaxe** (a Material Forge pickaxe made of Bedrock, now tier 6 with `bedrock: true`, `matforge.js`); anything else shows "This block won't break... Try a Bedrock Pickaxe". Mining it gives 1 Void Block. Once mined, `voidBlockMined()` (world.js) reads the Nether edits and the compass says so.
- **Void Compass** (item 1466): Echo Shard + Recovery Compass + Compass (shapeless). Held, the HUD shows an arrow and the distance from anywhere in the Nether, and the exact coordinates within 100 blocks ("Void Block at X Y Z"). In other dimensions: "The void is in the Nether...". **Echo Shard** (1467) is new: Sculk + Amethyst Shard.
- **1 Void Block makes 64** (shapeless, hand grid, on purpose). The 3x3 craft in `main.js` `takeOutput` and the Recipe Book (`craftOnce` rolls back) both refuse a craft that does not fit.
- **Void Armour** is the Team Battle set (ids 1224-1227, 22 points, the 85% cap exception in `reduceDamage`), now crafted from Void Blocks in the usual shapes. **Nightmare Armour** (1468-1471, dark red-black, netherite points, 80% cap) is crafted from Magma Blocks. Both enchant like any armour and the Anvil repairs them (Void Blocks / Magma Blocks).
- **Void damage** (`voidgame.js`, `voidlogic.js`): below y -3 in Survival you take 4 hp every 0.5 s (armour does not help: `src: 'void'`). With a full set of Void or Nightmare armour you take none, fall slowly (1.5 blocks a second) and after 3 seconds you are put back on the last safe spot you stood on. Creative and flying take none (Creative keeps the old respawn at y -10). The Dream World keeps its own cloud rescue.
- **Craft anything** (`craftall.js`): a recipe for every block and item that had none, looked up by name. Ores are 8 rock around what they give (and the raw thing comes back out of the ore 1 for 1), colours come from dyes, terrain and plants from their base blocks, hunter gear from iron, flint or the matching block. Left out on purpose (`excludedReason`): technical blocks and state variants (portals, fluids, Bedrock, powered/open/stage blocks, Farmland, Vault), loot chests in structures, boss and rare trophies (Dragon Egg and Head, Kraken Tooth, Hydra Scale, Scute, Phoenix Feather, Elytra, Shulker Shell, Ice Dragon Scale, Slime Crown, Totem, Heart of the Sea, Sniffer Egg, Treasure Map, Trial Key, Enchanted Book, Carried Build) and caught creatures (Orbs, Buckets of fish). The five old duplicate grids are still the only ones.
- Tests: `test/void.test.mjs`, `test/craftall.test.mjs`.

## Ids (for developers) 🔢

Every block and item has a number. **Blocks are 1 to 999** and **items start at `ITEM_BASE`, 1000**
(`blocks.js` exports `ITEM_BASE` and `isBlock(id)`; never write 100 or 99 for this boundary). Chunks store blocks as
`Uint16Array`. Ids are handed out in the order the features were merged, and each block list is in the same order as
its ids (`BLOCKS[id]`):

| Feature | Blocks | Items |
| --- | --- | --- |
| Base game (up to the End) | 1-57 | 1000-1032 (tools 1010-1025) |
| Survival | 58-75 | 1033-1060 |
| Places | 76-89 | |
| Magic | 90-92 | 1061-1069 |
| Game modes | 93-97 | 1070-1072 (Snowball, Clue Scroll, Apple) |
| Bosses | 98-100 (Mossy Bricks is the Places block) | 1073-1074 |
| Decorations | 101-107 | 1075-1078 |
| Redstone machines (`machineblocks.js`) | 108-133 | 1079-1080 |
| World features (`worldblocks.js`, `FIRST_ID`) | 134-166 (Cloud and Rainbow are the Places blocks) | 1081-1083 |
| Rides and pets (`petitems.js`) | | 1084-1093 (Apple is the Game modes one) |
| Outer End (`endblocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 167-176 (Purpur Block, Purpur Pillar, End Stone Bricks, Chorus Plant, Chorus Flower, End Gateway, Shulker Box, Dragon Head, End City Chest, End Ship Chest) | 1094-1097 (Elytra, Chorus Fruit, Firework Rocket, Shulker Shell) |
| Legends (`legendblocks.js`, `legenditems.js`) | 177-186: Moon Rock, Moon Dust, Moon Cheese Ore, Moon Base Panel, Moon Portal Frame, Moon Portal, Slime Block, Ice, Dark Planks, Ship Cannon | 1098-1100: Ice Dragon Scale, Moon Cheese, Slime Crown |
| Netherite and fighting (`fightblocks.js`, `fightitems.js`) | 187-189 (Ancient Debris, Enchanting Table, Brewing Stand) | 1101-1135 (netherite, armour, Bow, Battle Shield, Glass Bottle, Water Bottle, Book, potions, Totem of Undying) |
| Structures (`structblocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 190-214 (Emerald Ore, Emerald Block, Bell (Dark Planks is the Legends block), Dark Log, Prismarine Bricks, Sea Lantern, Mossy Cobblestone, Pumpkin, Carved Pumpkin, Iron Block, Dirt Path, Hay Bale, Pressure Plate, Tripwire, Arrow Dispenser, Vault, Cobweb, 8 loot chests) | 1136-1141 (Emerald, Treasure Map, Trial Key, Heart of the Sea, Prismarine Shard, Golden Carrot) |
| Creatures (`creatureblocks.js`, `creatureitems.js`, `FIRST_ID`, `FIRST_ITEM_ID`) | 215-223 (Beehive, Bee Nest, 4 Coral Blocks, Kelp, Torchflower, Pitcher Plant; the Sea Lantern is the Structures block) | 1142-1159 (Bucket, Water and Lava Bucket, 4 Axolotl buckets, Cod, Salmon, Tropical Fish and Tadpole buckets, Honey Bottle, Honeycomb, Sea Pearl, Trident, Torchflower Seeds, Pitcher Pod, Sniffer Egg; the Glass Bottle is the fighting item) |
| Building blocks (`buildblocks.js`, `buildlogic.js`, `buildrecipes.js`, `FIRST_ID`, `FIRST_ITEM`) | 224-367 (15 coloured Wools (White Wool is the Survival block), 16 Carpets, 16 Concretes, 16 Concrete Powders, 16 Stained Glasses, 16 Glazed Terracottas, 16 Coloured Lights, Quartz Block and Pillar, Mud Bricks, Tuff, Tuff Bricks, Stairs and Slabs of Planks, Cobblestone, Stone Bricks, Sandstone, Quartz and Mud Bricks, Fence, Fence Gate, Wooden Door, Trapdoor, Glass Pane, Torch, Lantern, Campfire, Chain, Candle, Lit Candle, Flower Pot, Redstone Lamp (and on), Copper Bulb (and on)) | 1160-1175 (the 16 Dyes) |
| Tools and workstations (`toolblocks.js`, `toolitems.js`, `FIRST_ID`, `FIRST_ITEM_ID`) | 368-378 (Jukebox, Anvil, Grindstone, Smoker, Blast Furnace, Stonecutter, Loom, Lectern, Ender Chest, Suspicious Sand, Suspicious Gravel) | 1176-1195 (Compass, Clock, Spyglass, Lead, Name Tag, Shears, Crossbow, Mace, Brush, Goat Horn, Recovery Compass, Bundle, 4 Music Discs, 4 Pottery Sherds) |
| Minecraft places (`mcplacesblocks.js`, `FIRST_ID`) | 379-399 (Birch, Spruce, Acacia, Mangrove and Pale Oak logs, Mangrove Roots, 4 new leaves, Pale Moss, Mud, Crimson and Warped Nylium and Stems, 2 Wart Blocks, Shroomlight, Blackstone, Gilded Blackstone) | |
| Redstone 2 (`redstoneblocks.js`, `redstone2.js`) | 400-422 (Observer, Repeater, Comparator, Daylight Sensor, Target Block each with an (on) state; Honey Block, Magma Block, Crafter, Dispenser, Trapped Chest (+open), Armour Stand, Redstone Clock (+on), Tripwire Hook (+on), Stone Pressure Plate (+on)) | 1196-1197 (Hopper Minecart, TNT Minecart) |
| Mythcraft creatures (`mythitems.js`) | | 1198 (Robot Dog) |
| Mythcraft places (`mythblocks.js`, `FIRST_ID`) | 423-435: Upside-down, Dream and Crystal portal frames and portals (6), Dream Pink, Blue and Mint Rock, Glowing Ground, Beanstalk, Beanstalk Vine, Upside-down Grass | |
| Gadgets (`gadgetitems.js`, `FIRST_ITEM_ID`) | none | 1199-1223 (Magic Paintbrush, Shrink Ray, Grow Ray, Gravity Boots, Invisibility Cloak, Time-Stop Clock, Pet Whistle, Magic Mirror, Portal Gun, Rocket Boots, Bubble Wand, Candy-Rain Wand, Builder Wand, X-Ray Goggles, Item Magnet, Cooking Pot, Ice Skates, Umbrella, Megaphone, Camera, Photo Album, Veggie Soup, Fish Chowder, Meat Stew, Apple Pie) |
| Team Battle hunters (`hunteritems.js`, `FIRST_ITEM`) | none | 1224-1228 (Void Helmet, Void Chestplate, Void Leggings, Void Boots, Light-Speed Bow), 1277-1296 (Spear, Scythe, War Hammer, Twin Daggers, Triple-shot Bow, Explosive Crossbow, Ice Bow, Radar Compass, 4 Shadow, 4 Storm and 4 Frost armour pieces) |
| Fun extras (`extrasblocks.js`, `extrasitems.js`, `FIRST_ID`, `FIRST_ITEM`) | 436-443 (Arcade Machine, Trampoline, Water Slide, Coaster Track, Zip Line Post, Firework Launcher, Mars Dust, Mars Rock) | 1229-1235 (Coaster Cart, Go-kart, Hot-air Balloon, Submarine, Zip Line Handle, Rocket Ship, Treehouse Kit) |
| Balance (`balance.js`, `balancerecipes.js`, `FIRST_ITEM`) | none | 1269-1276 (Gold Sword, Gold Axe, 6 Battle Axes) |
| Overmon (`overmonitems.js`) | none | 1297 (Catch Orb), 1350-1362 (Overmon Orbs) |
| Coin Store (`storeblocks.js`, `FIRST_ID`, `FIRST_ITEM_ID`) | 444-463: 16 furniture decorations (Chair, Table, Sofa, Blue Sofa, Lamp, Shelf, TV, Log Chair, Stone Table, Mushroom Stool, Shell Lamp, Bamboo Chair, Bamboo Table, Flower Vase, Leaf Bush, Teleport Stone), Wardrobe, Solar Panel, Battery, Electric Furnace | 1236-1268: 4 Cars, Bus, Truck, Tractor, Motorbike, Train, Plane, Helicopter, Mega Hammer, Excavator, Ruby, Sapphire, Topaz, 6 gem tools, Backpack, Pizza, Hearty Stew, Honey Cookie (the Apple Pie is the Gadgets one), Lightning, Leap and Sun Wands, Pet Treat (the Pet Whistle is the Gadgets one), 3 biome seeds |
| K3 Weapons and armour (`k3items.js`, `FIRST_ITEM`) | none | 1313-1346 (10 weapons, 24 armour pieces) |
| Material Forge (`forgeblocks.js`, `FIRST_ID`, `FIRST_ITEM_ID`) | 464 (Material Forge) | 1299-1307 (Material Helmet, Chestplate, Leggings, Boots, Sword, Pickaxe, Axe, Shovel, Battle Axe: the material is `mat` on the stack) |
| K1 building (`k1blocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 465-504 (Glass Door ... Room Lamp (on), 16 panes) | 1311-1312 (Chisel, Wallpaper Roll) |
| Carry a build (`carryitems.js`) | none | 1363 (Carried Build) |
| Minecraft screens (`mcuiitems.js`) | none | 1347 (Enchanted Book) |
| K2 Traps and redstone (`trapblocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 505-566 (Spike Trap, Falling Floor, Net Trap, Arrow Wall, Flame Jet, Water Trap, Alarm Bell, Laser Emitter (+tripped), Security Camera, Monitor, Motion Sensor (+on), Keypad Lock (+open), Fingerprint Door (+open), Auto Turret, Teleport Trap Chest, Fake Floor, Memory Cell (+on), AND, OR, NOT, XOR gates (+on each), 16 Counters, 16 Number Displays) | 1348-1349 (Robot Guard, Maze Builder) |
| K7 Vehicles (`k7data.js`, `K7_FIRST_ITEM`) | none | 1364-1383 (20 vehicles: Fire Engine ... Tank) |
| K6 Food and cooking (`k6blocks.js`, `k6items.js`, `FIRST_ID`, `FIRST_ITEM`) | 567-575 (Pizza Oven, Ice Cream Machine, BBQ Grill, Toaster, Microwave, Popcorn Maker, Fridge, Shop Counter, Picnic Blanket) | 1384-1429 (ingredients, dishes, one Recipe Card per dish) |
| K4 Creatures (`k4blocks.js`, `FIRST_ID`) | 576 (Fish Bowl) | |
| Magic and powers (`k8blocks.js`, `k8items.js`, `FIRST_ID`, `FIRST_ITEM`) | 577-589: Spell Table, Potion Cauldron, Teleport Circle, Summoning Circle, Crystal Ball, Wishing Well, Fairy Ring, Speed, Healing and Jump Rune Stones, Enchanted Leaves, Time Portal Frame, Time Portal | 1430-1455: 16 Spell Scrolls (fire, water, earth, air x bolt, ring, shield, wave), 4 Element Runes, Potions of Invisibility, Shrinking, Growth and Shape-shifting, Book of Gravity, Broomstick |
| K9 games (`k9blocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 590-603 (4 Dance Floors, Karaoke Stage, Talent Stage, Track Tile, Boost Pad, Goal Net, Turf, Wood Court, Tennis Court, Bowling Lane, Basketball Hoop) | 1456-1462 (Sports Kit, Sports Ball, Golf Club, Sled, Skis, Kite, Paper Plane) |
| K10 Social and world (`k10blocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 604-615 (Mailbox, Shop Counter, Bank, Town Hall, Land Claim, Guild Hall, Museum Plinth, Paper Lantern, 4 Guild Banners) | 1463-1464 (Newspaper, Party Hat) |
| Void (`voidblocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 616 (Void Block) | 1466-1471 (Void Compass, Echo Shard, 4 Nightmare Armour pieces) |
| Bedrock Dimension (`bedrockblocks.js`) | 617-620 (Bedrock Portal Frame, Bedrock Portal, Glowing Bedrock, Bedrock Bricks) | 1472-1477 (Bedrock Shard, 4 Bedrock Armour pieces, Bedrock Blade), 1484-1485 (Time Shard, Time Machine) |
| Platform World (`platformblocks.js`, `FIRST_ID`, `FIRST_ITEM`) | 621-624 (Platform Portal Frame, Platform Portal, Gold Coin, Oops Block) | 1480 (Platform Star; 1481-1483 free) |

A new feature takes the next free ids (blocks 617 and up, items 1472 and up; 616 is the Void Block, 1466-1471 the Void Compass, Echo Shard and Nightmare Armour; 1465 is the Doctor Potion; 1308-1310 are the Companion offerings, 1311-1312 the K1 building items, 1313-1346 the K3 weapons and armour, 1347 the Enchanted Book, 1348-1349 the K2 Robot Guard and Maze Builder, 1350-1362 the Overmon Orbs, 1363 the Carried Build, 1364-1383 the K7 vehicles, 1384-1429 the K6 food items; blocks 505-566 are K2 traps, 567-575 K6 appliances, 576 the K4 Fish Bowl, 577-589 K8 magic, 590-603 K9 games, 604-615 K10 town life; 1430-1455 are the K8 magic items, 1456-1462 the K9 games items, 1463-1464 the K10 Newspaper and Party Hat; 1298 is the Wireless Remote; 464 and 1299-1307 are the Material Forge). **One id per concept:** the Glass Bottle (fighting, used by Water and Honey Bottles), the Sea Lantern (Structures) and Dark Planks (Legends) each exist once and every feature points at that id; creatures' `CI.GLASS_BOTTLE` and `CREATURE_B.SEA_LANTERN` are aliases of them. The texture atlas is a square grid of 16 pixel tiles (`ATLAS_GRID`): 16 x 16
(256 tiles) now, and it grows to 32 x 32 by itself when there are more tiles (all 256 are used, so the next new tile makes it 32 x 32).

**Saves** have a version (`v`, now 2; see `saves.js`). Version 1 saves (no `v`) stored item ids 100-159, so on load every
stored item id from 100 to 999 moves up by 900: the inventory, furnaces, chests and other containers and item frames
(`blockData`), and the challenge stats keyed by item (`item:104`). Ids this version does not know (for example from a
newer save) are dropped instead of crashing. If you add something that stores item ids in a save, add it to `migrateSave`
in `saves.js` and to `test/migrate.test.mjs`.

**Structure saves:** a world save has `struct: { omen, hero, vaults, cleared, won }` (Bad Omen, the day Hero of the Village ends, opened vault
positions as "x,y,z", outposts and monuments whose defenders were beaten, raids won). A Treasure Map is an inventory slot with `mid: "t<x>,<z>"`
(where the X is). Villagers, golems and raiders are not saved: they come back when you walk near (villagers and their trades are the same every time).

**Fun extras saves:** a world save has `extras: { eggs: [found egg numbers], presents: ["year:cx,cz"], party, launchers: { "x,y,z": { c, delay, h, shape } } }`; the skin is in `localStorage` (`mythcraft.skin`). The presence message carries an optional `sk` (skin string) and `dm` can be `mars`.

**Multiplayer topics** (the room `emit` names, see `mp.js`): `opts`, `block`, `hello`, `sync`, `hit`, `died`, `chat`,
`gm` (game mode messages) and `emp` (a hunter's EMP). No feature since added a topic (Team Battle and the Game modes 2 use `gm`, `chat` with a `tc` field, and presence fields; see Team Battle) (Legends, Structures, Creatures and fighting all use these; the Moon is `dm: 'moon'` in `block`). A `sync` message carries at most 50 block changes, so each one
stays under 4 KiB.

## Files 📁

- `index.html`: the menu, hotbar, inventory and page styles
- `carry.js`, `carrylogic.js`, `carryitems.js`: carry a build (see Carry a build)
- `wireless.js`, `playtime.js`, `playtimeui.js`: wireless channels/range/Remote, and the play-time limits (see Wireless redstone and Play-time limits)
- `trapblocks.js`, `traplogic.js`, `trapgame.js`, `traprecipes.js`: K2 traps, locks, security monitors, robot guards, the Maze Builder and the redstone computer blocks (see K2 Traps and redstone)
- `main.js`: player, powers (the older ones), mining, inventory, crafting screens, wireless redstone, achievements and the menu
- `redstone2.js`, `redstoneblocks.js`: Redstone 2 (observers, repeaters, comparators, crafter, dispenser, slime pushing...)
- `redstone.js`: machine rules (dust power, pistons, rails, hoppers, pads, doors) and the saved `blockData`; `machines.js`: what you see and hear (TNT, minecarts, items, jetpack, sounds); `machineblocks.js`: their blocks and textures
- `playermodel.js`: the blocky player model, drawn from a look (colours, wings, horns, tail...)
- `characters.js`: the myth, god, hero and hunter characters, civilisations and the newer powers with their challenges
- `charpicker.js`: the searchable character picker with civilisation tabs
- `powerfx.js`: the shared engine for data-driven powers
- `mods.js`: the mod list, the Mod Maker controls and how mods change the rules
- `powers.js`: all the powers (20 classic ones, the rest come from `characters.js`)
- `progress.js`: power challenges, the classic creature list, the full character list and saved progress
- `settings.js`: the options screen
- `commands.js`: chat commands and cheats
- `mp.js`: multiplayer (other players, shared blocks, chat, Manhunt hits)
- `saves.js`: saved worlds in this browser
- `mobs.js`: monster models, spawning, AI, allies and combat
- `survival.js`: smelting, furnaces, crops, hunger, fishing, beds and animal drops (plain rules and saved state)
- `bosses.js`: Hydra head rules (no graphics, so it can be tested)
- `blocks.js`: block types, the painted texture atlas and block icons
- `items.js`: items that aren't blocks, and their icons
- `recipes.js`: crafting recipes and the matcher
- `places.js`: the 14 mythical places (where they are and what they are built of)
- `mythcreatures.js`, `mythlogic.js`, `mythmodels.js`, `mythpets.js`, `mythitems.js`: the Mythcraft creatures (the game side: AI, spawning, clicks, saves; rules, spawn tables, loot, trades and saves with no Three.js; blocky models; the six myth pets, merged into `petlogic.js`; the Robot Dog item)
- `endblocks.js`, `endgen.js`, `endextras.js`, `endmain.js`, `shulker.js`: the outer End. Its blocks, items and icons (no imports); the islands, cities, ships, chorus plants and gateways (the same every time, one 64 x 64 cell at a time, no Three.js); glide physics, Chorus Fruit, Shulker Box contents and loot (no Three.js); the game side (gateway, chests, spawning Shulkers, gliding); the Shulker and its bullets
- `structures.js`, `structblocks.js`, `structlogic.js`, `structmobdefs.js`, `structmobs.js`, `structfx.js`, `structui.js`, `structrecipes.js`: the Minecraft-style structures (see Minecraft structures)
- `pets.js`, `petlogic.js`, `petitems.js`, `petrecipes.js`: rides and pets (models, AI, riding), their rules and save format (no Three.js), their items and icons, their recipes
- `overmon.js`, `overmonlogic.js`, `overmoncmd.js` (squad orders, mining and capture rules), `overmonorb.js` (Overmon Orbs in the bag), `overmonui.js`, `overmonmodel.js`, `overmonplaces.js`, `overmonitems.js`, `overmonrecipes.js`: Overmon (see Overmon)
- `balance.js`, `balancerecipes.js`: Minecraft damage numbers, the armour formula, power caps, Gold tools and Battle Axes; `peace.js`: Team Battle (Survive) peace time rules (hidden enemies, no following); `teamgames.js`, `flagmesh.js`: Team Battle Capture the Flag and Hide and Seek (teams); `recipebook.js`: the Recipe Book on F; `controls.js`, `aimfx.js`: Free Mouse maths and the aim outline
- `teambattle.js`, `upgrades.js`, `hunterkit.js`, `hunteritems.js`: Team Battle (teams, rounds, Captain and Deputy, no Three.js), the Baby upgrades, the Hunter Loadout, and the hunter items (Void, Shadow, Storm and Frost Armour, the hunter bows, Spear, Scythe, War Hammer, Twin Daggers, Radar Compass); `minigames.js`: Parkour, TNT Run, Spleef, King of the Hill, Zombie Waves, Boss Rush, Scavenger Hunt and the Story; `social.js`: the Achievement Book, Friends list and Emotes
- `fighting.js`: armour maths, durability, enchantments, bows, shields, potions, the totem and the bedrock rule (no Three.js beyond the item tables); `fightitems.js`, `fightblocks.js`, `fightrecipes.js`: their items, blocks and recipes; `arrows.js`: arrows in flight
- `world.js`: terrain, biomes, caves, trees, the Nether, Strongholds, Wizard Towers, the End, portals, physics and block meshes
- `magic.js`: wands, spell books and the joke book
- `blueprint.js`: the three ghost houses; `ghost.js` draws them; `magicfx.js` has the spell flashes
- `decor.js`: banners, signs, item frames, paintings, birthday cakes, fireworks and the sign editor
- `worldblocks.js`: the blocks and textures of the new biomes, caves and Sky Kingdom (ids start at 134)
- `worldfeatures.js`: volcanoes, cave pockets and the Sky Kingdom
- `legends.js`: the five Legends places (where they are and what they are built of); `moon.js`: the Moon's ground, craters and Moon Bases; `legendmobs.js`: the new mobs, slime splitting, ghost jokes, gem prices and the Ice Dragon's moves (no Three.js); `legendgame.js`: waking things up, cannons, the frost breath, the goblin shop and the Moon's sky; `legendblocks.js`, `legenditems.js`, `legendrecipes.js`: their blocks, items and recipes
- `mobs2.js`: Minecraft mobs part 2 (definitions, biome spawn tables and caps, phantom night counter, the Creaking's look rule, drops, behaviour for mobs.js; no Three.js)
- `creatures.js`, `creaturelogic.js`, `creatureitems.js`, `creatureblocks.js`, `creaturerecipes.js`: fish, axolotls, frogs, allays, sniffers, bees, mermaids, buckets and the Trident (models, AI, clicks and saves; rules, spawn tables and the kingdom's layout with no Three.js; the items; the blocks; the recipes)
- `buildblocks.js`, `buildlogic.js`, `buildrecipes.js`: building blocks (the block list and shapes with no Three.js, placing and using them, the recipes)
- `mythplaces.js`, `mythloot.js`, `mythdims.js`, `mythblocks.js`, `mythrecipes.js`: the Mythcraft places and the Upside-down, Dream and Crystal dimensions (see above)
- `k5places.js`, `k5crit.js`: the K5 places and their zoo and aquarium animals (see above)
- `extras.js`, `extrasblocks.js`, `extrasitems.js`, `extrasrecipes.js`, `extrasfx.js`, `extrasrides.js`, `extrasui.js`, `extrasaudio.js`: the fun extras. The rules (day length, skins, seasons, eggs, presents, coaster and slide maths, mini-games, Mars, tunes; no Three.js); the blocks, items and recipes; seasons, party, winter event, eggs, fireworks and photo mode; the rides, trampolines and slides; the skin, arcade and launcher screens; the music
- `k7data.js`, `k7fx.js`, `k7recipes.js`: the K7 vehicles (stats, models, icons and rules; sirens, water, beam, wind; recipes)
- `storeblocks.js`, `furniture.js`, `vehicles.js`, `storerecipes.js`: the Coin Store update's blocks, items and icons; furniture models and the TV; vehicle stats and models; the recipes
- `modlist.js`, `storelogic.js`, `storeui.js`, `modpacks.js`, `storegame.js`, `modgate.js`: the 66 store mods, buying and Gold, the shop sections, the pack rules, the packs running in the game, and the "is this mod on" switch
- `weather.js`: the weather plan, rain, snow and lightning, and the Weather Wand's cycle. `fx.js`: little particles. `maps.js`: Maps

## K5 Places 🏙️ (ideas 381 to 400)

Twenty towns and landmarks in the Overworld, found with `/locate <name>`: `theme_park`, `zoo`, `aquarium`, `museum`, `library`, `primary_school`, `hospital`, `fire_station`, `police_station`, `train_station`, `airport`, `harbour`, `farm_village`, `castle_town`, `space_port`, `bunker`, `ancient_ruins`, `cloud_temple`, `crystal_palace`, `haunted_mansion` (some also answer to a second word, see `K5_WORDS`). No new blocks or items: they reuse furniture, decor, concrete, wool, glass, crystals, rails and the existing loot items.
- `k5places.js`: one blueprint per place (size, chest, stand spot, builder using the shared helpers `hall`, `pen`, `tank`, `disc`), placed like `mythplaces.js` (a 5 x 5 grid of slots in each 800 x 800 area, 90% chance, only on flat dry land; the harbour is on a shallow coast with a causeway to land, the cloud temple floats at y 34 with a spiral stair, the bunker is 10 blocks under a hut). Every place is walkable, has a Lair Chest with themed loot (`k5Loot`) and is never a trap. The train station lays rails out to both sides; the airport has a block plane; the harbour has block boats.
- Real animals: the zoo (lions, tigers, giraffes, rhinos, gorillas, monkeys, penguins, seals) and aquarium (sharks, jellyfish, octopus, seahorses in glass tanks) list `pens`. `k5crit.js` puts the animals in as you come near, tagged `rec.pen`; `animals.js` runs `penStep` for them (a slow wander inside the pen box, no attacking) and they are not saved.
- Hooks: `world.js` (`createK5`, `findK5`, `k5ChestAt`, `k5PensNear`), `commands.js` (`/locate`), `main.js` (chest opening, `k5Tick`, `locateK5`). Test: `test/k5.test.mjs`.

## Tests

A zero-dependency smoke test catches bad merges (conflict markers, syntax errors, broken imports, missing HTML ids). Run it before every push; CI runs it too:

```
node test/smoke.mjs
```

Every other test is a Node script in `test/`. Most import `world.js`, which imports Three.js, so point `THREE_MODULE` at a
local copy of `three.module.js` (version 0.160.0); without it they skip themselves. Run them all with:

```
for t in test/*.test.mjs; do THREE_MODULE=/path/to/three.module.js node $t; done
```

- `blocks.test.mjs`: building blocks: ids, shape boxes and walking into them, recipes and all 16 dyes reachable, concrete powder, doors, candles, campfire, lamps and bulbs.
- `nether.test.mjs`: dimensions, structures, portal frames and saves. `end.test.mjs`: the Stronghold (frames, a walkable
  route to the surface), filling 11 and 12 frames, the End island, pillars, platform, exit portal and the new recipes.
- `endextras.test.mjs`: outer islands and End Cities (same every time, 200+ blocks out, a walkable route up the tower), ships, chorus plants, both gateways, Shulker Box contents through break and place, glide physics, Chorus Fruit, loot and the new recipes.
- `survival.test.mjs`: recipes, smelting, crop growth and catching up, hunger, bed spots, fishing odds, animals and the furnace and crop saves.
- `structures.test.mjs`: each Minecraft structure found for some seed, the same every time and walkable (a breadth-first walk reaches
  every chest), villager trades (same every time, 3 to 5 offers, restock, Hero prices), raid waves, treasure map hints, loot, vaults and the `struct` save field.
- `places.test.mjs`: the 14 mythical places. `magic.test.mjs`: magic recipes, the Wizard Tower (same every time, a walkable
  route to its chest), the jokes and the three blueprint shapes. `bosses.test.mjs`: the Hydra head rules (cut, regrow, cancel,
  cap of 7) and where the lairs go.
- `loadout.test.mjs`: the Hunter Loadout (options, kits, weapon numbers that match `balance.js`, sweeps, radar arrows, armour specials, ids). `peace.test.mjs`: the peace time rules (and that the Base Flag is gone). `ctf.test.mjs`: Capture the Flag and team Hide and Seek rules (pickup, drop, return, capture only with your own flag home, win at 3, sites, kit; no Three.js). `modes2.test.mjs` also plays Capture the Flag and Hide and Seek (teams) through a fake room. `recipebook.test.mjs`: every recipe source, search, can-craft, craft-max, and smelting cards being info only. `controls.test.mjs`: sensitivity keys, the right button, cursor rays, turning, aim assist and the Free Mouse wrapper (all need `THREE_MODULE` except controls).
- `k2.test.mjs`: K2 traps and redstone: gate truth tables (through real levers), memory cell, counter (0 to 15, wrap, reset) and display, spike / flame / arrow damage caps, falling floor, net, water trap (fills only air, drains), alarm bell, laser and motion sensors, keypad, fingerprint, trap chest, monitor, turret, robot guard targets, the maze (deterministic, solvable), recipes and saves (needs `THREE_MODULE`).
- `balance.test.mjs`: the weapon table (axe < sword < Battle Axe), crits, bow and crossbow, the armour formula, Protection and Void caps, power caps over every character, the Legend exception (needs `THREE_MODULE`).
- `modes2.test.mjs`: Team Battle (a fake room with five windows: teams, no friendly fire, peace time, the Captain rule, the role swap after round 1), upgrades, the Hunter Loadout and the new game modes. `modes.test.mjs`: the game modes. `mods.test.mjs`: combining mods, custom mods and cleaning saved data (needs no Three.js).
- `store.test.mjs`: exactly 100 mods and their prices, unlocks saved in `blockRealms.unlockedMods`, buying, Gold, the daily item, chests, pack rules, recipes (furniture and vehicles need no mod, packs do), furniture and vehicle stats. Needs `THREE_MODULE` like the other block tests.
- `decor.test.mjs`: decoration recipes, block details (banner, sign, glow paint) and their save round-trip, and weather.
  `redstone.test.mjs`: dust power, pistons, rails, hoppers, pads, doors, and the `blockData` save round-trip.
- `worldgen.test.mjs`: the new biomes (each found for some seed), determinism, generation speed, the volcano, Sky Kingdom,
  cave pockets and the weather plan. `pets.test.mjs`: rides and pets rules, saves and recipes.
- `creatures.test.mjs`: spawn tables and caps, tadpole growth, buckets, hives, trading, the Trident, saves, and the Mermaid Kingdom (same place and blocks for a seed; the world checks need `THREE_MODULE`).
- `mythcreatures.test.mjs`: spawn tables per biome and dimension and caps, loot, mushroom trades, the worm's burrow cycle, the goblin's flight, the shadow cat's fade, saves, models, the myth pets (taming, riding, night and biome spawns) and ids (the id checks need `THREE_MODULE`).
- `k4.test.mjs`: K4 creatures: spawn tables per biome, no copies of existing animals, caps and ambient animals, baby growth, following and breeding (food, love, rest), Animal Book entries, models, pets, the Fish Bowl, the panda's games and the baby save (the id and block checks need `THREE_MODULE`).
- `animals.test.mjs`: real animals: spawn tables per biome and caps, no copies of animals that already exist, predator rules (lions at night, crocodiles, sharks, hippos), taming items (elephant apples, lion cub meat, zebra and ostrich saddles), loot, the monkey's pick, the Animal Book and its seen-list save (the id and biome checks need `THREE_MODULE`).
- `overmon.test.mjs`: Overmon (see Overmon; the recipe, id, biome and place checks need `THREE_MODULE`).
- `extras.test.mjs`: the fun extras: ids and recipes, day length, skin strings, seasons, eggs and presents, coaster, slide, trampoline and zip line maths, fireworks, Mars (same every time, red blocks), the arcade games, tunes and the treehouse ghost.
- `characters.test.mjs`: every power exists and has exactly one challenge, ids are unique, gods come only from the allowed
  civilisations, and hunters and players stay separate.
- `mythplaces.test.mjs`: each of the 17 places is found for a seed, whole, with its chest, the same every time, inside H = 48 and walkable to the chest; the three dimensions are deterministic; portal frames of each kind are detected and do not match each other.
- `k5.test.mjs`: each of the 20 K5 places is found for a seed, whole, with its chest, the same every time, inside H = 48 and walkable to the chest; the zoo and aquarium pens hold real animals that stay in their box; /locate words do not clash with Mythcraft ones.
- `legends.test.mjs`: the five Legends places (same every time, built with their chests), slime splitting (1 + 2 + 4), the Moon (same every time, craters, cheese ore, a Moon Base, saves) and the Moon portal frame detection and recipes.
- `k8.test.mjs`: ids and textures, every spell under the balance caps, school levels, brewing, rune auras, daily gifts, teleport circle pairing, the carpet course, duel rules (best of 3), Long Ago and the Enchanted Forest worldgen, the Recipe Book cards and save cleaning.
- `enchant.test.mjs`: Material Forge stats from hardness and caps, slab halving, unbreakable Bedrock armour, specials, stack round-trips (saves, bundles, boxes), enchant applicability, enchanted block effects and `/give` parsing.
- `fighting.test.mjs`: netherite and armour recipes, armour maths, durability, enchant offers and saves, bows, shields, brewing, the totem, the bedrock rule and where Ancient Debris generates.
- `migrate.test.mjs`: a version 1 save (item 104) loads as 1004, including furnaces, containers, item frames and
  challenge stats, and unknown ids do not crash.

Multiplayer message types (`world.emit('<topic>', ...)` / `world.on('<topic>', ...)` in `mp.js`) must be string literals and must be added to `room-topics.json`, mapping each topic to its access level (`"interact"` or `"admin"`). The game is published with that file as its room topics, and a topic missing from it is silently dropped for non-editor players. The smoke test fails if the code and the file disagree.

## Minecraft places 🌲 (biomes and structures)

- **Overworld biomes** (appended to `BIOME` in `world.js`, indices 14 to 24): Meadow, Mangrove Swamp, Dark Forest, Birch Forest, Taiga, Savanna, Frozen Ocean (ice sheet, icebergs), Coral Reef, Jagged Peaks, Pale Garden (pale oak, pale moss, dim grey fog) and Deep Dark (sculk caves at y 4 to 9, never at an Ancient City). They grow out of the old biomes (`subBiome`, `mcpLandBiome`), so the old ones keep about the same share. Trees are in `mcplacestrees.js`.
- **Nether biomes** (indices 25 to 29, `mcplacesnether.js`): Nether Wastes, Crimson Forest, Warped Forest (nylium floors, giant fungi), Soul Sand Valley, Basalt Deltas. **Bastion Remnants** are Nether structures (blackstone, gold blocks, chests, a treasure room under the floor; piglins gather there).
- **Structures** (`mcplacesstructs.js`, run by `structures.js`): ocean ruins, igloos with a secret basement (plank hatch, scaffolding shaft), trail ruins (loot buried under gravel), desert wells.
- `/locate biome <name>`, `/locate bastion`, `/locate igloo|ocean_ruins|trail_ruins|desert_well`. Test: `test/mcplaces.test.mjs`.

## Friends and groups
Files: `friends.js` (pure logic and storage, tested by `test/friends.test.mjs`), `friendsui.js` (the Friends screen, pop-ups, group chat), small hooks in `main.js`, `mp.js`, `maps.js`, `settings.js`.
- **Identity.** Presence only gives a per-session peer label and the typed name, so there is no stable user id. Friends are keyed by a random **device id** saved in localStorage (`blockRealms.deviceId`) and sent in presence as `fid`. **Friends are per device, and names cannot be verified**: anyone can type any name, so only friend people you know. Clearing site data makes a new id.
- **Friend requests.** In a multiplayer world press **K** (or Friends 👫 on the title and pause screens). The player you look at shows first (👀). Add friend sends a request; the other player gets a pop-up with Accept ✅ / Decline ❌ (also listed in the screen). Both asking each other is a yes. Friends show 🟢 here now, 🟡 seen in the last 10 minutes, ⚪ away. Remove any time.
- **Groups.** Make a group (name: 16 letters, numbers, spaces) and get a 4-letter code (consonants only). Invite present friends; they accept. Typing the code as the **world name** in Multiplayer puts members in the same world (`party-<code>`). Group chat is `/g message`. Members get a 👫 name tag and a pink dot on the Map. Max 8 members shown/invited.
- **Safety (Grown-up settings 🔒, behind the PIN).** Chat with: Everyone / Friends only / Nobody. Join worlds: Any / Only with friends present (the first player in an empty world is always let in). Block 🚫 in the Friends screen: their chat is hidden, their requests are ignored, and they are removed from your friends. No reporting. The two rows (keys `safeChat` and `safeJoin`) are no longer in plain Options: they live in the Grown-up settings screen and are saved with the PIN data in `blockRealms.parental`. Until a grown-up has set a PIN the defaults apply (Everyone / Any), and the rows appear once the PIN is made (Options → Grown-up settings 🔒). Without a PIN, saved safety values are ignored.
- **Storage** (all try/catch, validated on load): `blockRealms.friends2` (max 100), `blockRealms.blocked2` (max 100), `blockRealms.deviceId`, `blockRealms.group`. The older recent-players list `blockRealms.friends` still exists.
- **Messages.** No new room topics. `gm` kinds: `frq` request, `fra` accepted, `frd` declined, `gin` group invite, `gac` joined group, `gch` group chat. Presence fields `fid`, `gc`. Chat messages may carry `fo:1` (sender is in Friends-only mode). Messages to one player carry `to` (device id) and `f` (sender id, must match their presence).

## Mythic Companions 🐲
Tame the wild myths and everything you can play as, and they work for you. Files: `companionlogic.js` (pure rules, tested by `test/companions.test.mjs`), `companions.js` (wild myths, taming, companions, riding), `companionsui.js` (the Companion Book and the command menu), `companionremote.js` (other players see your companions), `companionitems.js`, `companionrecipes.js`; small hooks in `main.js`, `mp.js`, `items.js`, `recipes.js`, `commands.js`, `index.html`. Pet dragon, griffin and unicorn (pets.js) are unchanged.
- **Wild myths.** Every playable character (myths, gods, heroes, hunters) can appear rarely, drawn with its player look. At most **4** are loaded; a try every 6 s makes one about 12% of the time, from a generator seeded by the world seed. Civilisations live in fitting biomes (Greek: mountains, meadow, peaks; Norse: taiga, snow; Egyptian: desert; Japanese: cherry, bamboo ...), sea myths float in oceans, flyers also like mountains and the Sky Kingdom. **Gods** only appear near a matching mythical place (Olympus for Zeus, Asgard for Thor ...; sea gods near Atlantis) or, very rarely, in a Sky Kingdom. Wild ones are neutral and wander. Hit one and it defends itself with one power (damage capped); hit it 3 times and it flies off.
- **Taming.** Hold the offering and right-click it; a hearts bar fills. Creatures (Medusa, Cyclops ...): **Myth Treat** (3). Dragons and beasts (anything with wings, a tail, horns ... also the hunter animals): any **raw or cooked meat** (5). Heroes: **Hero's Banner** (3). Gods: **Golden Offering** (6, the hardest). Recipes: Myth Treat = Golden Apple + Magic Crystal (hand, makes 2); Golden Offering = Gold Block + Diamond + Magic Crystal (crafting table); Hero's Banner = Stick + Leather + Gold Ingot (hand). Items 1308 to 1310.
- **Companions.** Up to **3** follow you; the rest rest in the Companion Book. Right-click one for the menu, or press **M** to give all of them the next order: **Follow, Stay, Guard here, Help mine, Fight with me**. They use ONE of their character's powers on monsters (the first attacking power; healers heal you; others strike), capped by `balance.js`, with a cooldown of at least 4 s. In Team Battle or a manhunt they may also hit enemy players (never teammates), for at most the player cap. Help mine: a small chance of an extra drop when you mine. Helping gives xp (level 1 to 10: more damage and health). Hostile monsters can hurt them; at 0 health they rest in the book.
- **Riding.** Flying creatures (dragon, griffin, Pegasus, Thunderbird ...) can be ridden: Shift + right-click, or Ride in the menu or book. WASD flies, Space up, Shift down (land to get off), left-click uses the power.
- **Companion Book.** Press **J** (touch: Pals): every companion with a renameable name (16 letters), level, xp, health, bring out or send home, and orders. Commands: `/companion list|wild <character>|tame <character>|level <n>` (for example `/companion wild dragon`).
- **Saves and multiplayer.** World save field `companions: { list: [{ c: id, n: name, xp, hp, a: active, s: order, gx, gy, gz }] }` (up to 40, validated on load: unknown or repeated characters dropped, at most 3 active). Presence field `mc`: `"dragon:3,pegasus:1"` (up to 3 active, with levels, validated); other players see them trail behind you. Fights stay local. No new room topics.
## Real animals 🦁🐘🦈

36 real animals (36 entries in the Animal Book), all with blocky designs. None of them copies an animal the game already had (cows, pigs, sheep, chickens, horses, wolves, cats, foxes, ocelots, goats, polar bears, pandas, rabbits, bees, dolphins, turtles, parrots, frogs, axolotls, fish, squid, armadillos, camels, llamas and bats are older; the Ice Penguin stays and the new one is the **Emperor Penguin**). `/summon <name>` works for all of them (cheats); `/animals list|clear|book`. Right-click any animal to read one true fact about it.
Files: `animallogic.js` (kinds, spawn tables and caps, predator rules, loot, Animal Book facts, saves; no Three.js), `animalmodels.js` (the blocky models, also drawn in the book), `animals.js` (spawning, behaviour, clicks, saves), `animalpets.js` (the four pets and rides), `animalbook.js` (the screen), small hooks in `main.js`, `pets.js`, `petlogic.js`, `commands.js`, `index.html`. Test: `test/animals.test.mjs`.

**Pets and rides** (in the pet system: they tame, follow, ride and save like the other pets; savanna):

| Animal | How to get it | Notes |
| --- | --- | --- |
| Elephant | 3 Apples (or a Golden Apple), no saddle | Ride it. Hit it and it sprays water from its trunk. Drops nothing |
| Zebra | Ride it until it is tame (like a horse), then a Saddle | Fast |
| Ostrich | Ride it until it is tame, then a Saddle | The fastest ride |
| Lion Cub | 3 pieces of raw meat | Follows you |

**Wild animals** (spawn near you by biome, small caps, and in herds, prides and troops of 1 to 4; passive unless noted):

| Where | Animals |
| --- | --- |
| Savanna | Lion (neutral by day; at night a pride hunts you if you come close; hit one and it fights back), Giraffe (walks to treetops and nibbles leaves), Rhino (charges if you hit it), Hippo and Crocodile (by water; hippos are grumpy and bite if you come too close; crocodiles hunt at night), Cheetah (very fast, shy), Meerkat (stands up to look around, ducks into its hole when you come close), Kangaroo (hops, boxes if hit) |
| Jungle and bamboo | Tiger (neutral), Gorilla (beats its chest, neutral), Monkey (sneaks up, takes one plain item from your bag, runs away, and **drops it back into your bag** 12 to 30 seconds later; enchanted or damaged items are never taken), Sloth (very slow), Toucan, Python (a weak bite only if you step on it), Crocodile |
| Forest, taiga, snow | Brown Bear (neutral; fishes at rivers), Deer (drops raw meat, shy), Moose (neutral), Owl (night), Hedgehog (curls up), Beaver (at water; every so often puts a log in the water next to the shore: at most 6 logs, a small dam), Koala (near trees), Emperor Penguin, Arctic Fox, Walrus and Seal (frozen ocean, snowy beaches) |
| Ocean and reef | Shark (bites you if you swim near), Whale (huge, slow, sings blue notes; too big to hit), Octopus (changes colour, squirts ink), Jellyfish (stings if you touch it), Seahorse, Crab (beaches, walks sideways) |
| Desert and badlands | Scorpion (the only hostile one: not in Peaceful), Kangaroo, Python |

No bite does more than 2 hearts, nothing attacks in Peaceful, and animals never gore: deer, moose and kangaroos drop raw meat like the farm animals, birds and fish eaters drop feathers or raw fish, and elephants, whales and the big cats drop nothing. Up to 36 wild ones at once, and each kind has its own cap (`animallogic.js`). The turtle already exists, so there is no new sea turtle.

**Animal Book** (key **Y**, or the Animals button on touch screens, or `/animals book`): every animal you have seen (within 24 blocks, wild, summoned or a pet) with a picture, where it lives and one real fact. Animals you have not met yet are dark shapes with "???". A toast says when a new one is added. Esc or J closes it.

**Save fields:** `animals: { list, seen }` in the world save (`list`: summoned animals `{ k, x, y, z, yw, v, h }`; `seen`: the Animal Book's kinds). The four pets are saved in `pets` like other pets. No new room topics, blocks or items.

## Food and cooking 🍕🍦 (ideas 401-420)

Cook real dishes in kitchen appliances, store food in a Fridge, sell it at a Shop Counter and eat it on a picnic blanket.
Files: `k6blocks.js` (9 blocks and their textures), `k6items.js` (46 items), `k6logic.js` (dishes, recipes, cooking, counters, saves; no Three.js), `k6recipes.js` (crafting recipes), `k6game.js` (right-click rules, the cook and shop screens, villager visits), `k6cook.js` (the Cooking Competition mode), small hooks in `blocks.js`, `items.js`, `recipes.js`, `recipebook.js`, `shop.js`, `minigames.js`, `modes.js`, `mp.js` and `main.js`. Test: `test/k6.test.mjs`.

- **Ids:** blocks 567-575 (Pizza Oven, Ice Cream Machine, BBQ Grill, Toaster, Microwave, Popcorn Maker, Fridge, Shop Counter, Picnic Blanket). Items 1384-1429: ingredients 1384-1389 (Flour, Sugar, Rice, Corn, Cocoa Beans, Lemon), dishes 1390-1409, Recipe Cards 1410-1429 (one per dish, in the same order).
- **Ingredients:** Flour = Wheat; Sugar = Apple (1) or Honeycomb (3); Rice and Corn drop from grass now and then; Lemons (a tree fruit) and Cocoa Beans drop from leaves now and then. All are in the coin shop too.
- **Appliances** (right-click: a small cook screen, or hold an ingredient and right-click to cook the dish that uses it; the first time you make a dish you also get its Recipe Card):

| Appliance | Dishes (hunger) |
| --- | --- |
| Pizza Oven | Pizza Pie 12, Veggie Pizza 10, Birthday Cupcakes x2 (6 each) |
| Ice Cream Machine | Ice Cream 8, Chocolate Ice Cream 10, Apple Smoothie 8, Carrot Smoothie 7, Lemonade 6 |
| BBQ Grill | Burger 12, Hot Dog 9, Grilled Corn 6 |
| Toaster | Toast 6, Honey Toast 9 |
| Microwave | Hot Chocolate 7, Pancake Stack 9, Fries 7, Chocolate Bars x2 (4 each) |
| Popcorn Maker | Popcorn x2 (4 each), Candy Floss 4 |
| 2x2 crafting grid | Sushi x2 (8 each) = Raw Fish + Rice |

- **Fridge:** a 27-slot chest. There is no food spoilage in the game, so it is just storage. Breaking it returns what is inside.
- **Shop Counter** (lemonade stand, bakery or restaurant: it is named from what is on sale): right-click with a dish to put it on sale, or open it to sell, take back and collect coins. A price is half the dish's hunger. Every 40-90 seconds a villager stops by a counter within 40 blocks and buys one portion (chairs and tables near the counter add a tip). Counters are local to your world; other players cannot buy from them.
- **Picnic Blanket:** a flat walk-over block; right-click to hop on. Eating on or next to it heals one extra heart.
- **Recipe Cards:** hold one and right-click to read the recipe. All appliance dishes are in the Recipe Book (F) as info cards and sushi is a normal hand recipe.
- **Cooking Competition** (a game mode, "Cooking Competition" in the mode list): press R, get a basket of food and a little kitchen east of spawn, cook for 5 minutes (new dishes score extra). On your own the judge gives 1-5 stars and coins; in multiplayer every cook is shown in turn and the others vote with keys 1-5 (like the Building Contest); the winner gets 50 coins.
- **Save fields:** `k6: { fr: [[dim, x, y, z, [[id, count] | 0 x27]]], sh: [[dim, x, y, z, [[id, n]], till]], cooked: [dish keys] }` in the world save (validated on load). Mode messages reuse the `mg` kind of the `gm` topic (`g: "cook"`, `sub`: `score` or `vote`). No new room topics.
## Magic and powers 🔮✨
Files: `k8logic.js` (all rules, tested by `test/k8.test.mjs`), `k8.js` (the game side), `k8blocks.js`, `k8items.js`, `k8recipes.js`, `k8dims.js` (the Long Ago land and the Enchanted Forest patches), `k8modes.js` (two game modes); small hooks in `main.js`, `blocks.js`, `items.js`, `recipes.js`, `world.js`, `mythdims.js`, `powerfx.js` (`useList`), `gadgetfx.js` (`setScale`), `minigames.js`, `modes.js`, `mp.js`, `shop.js`, `recipebook.js`. No new room topics (the duel uses `gm` messages of kind `mg`). Everything is in the Recipe Book (F): crafting recipes as usual, and the Spell Table, the cauldron brews and the Time Travel portal as info cards under "Magic".
- **Spell crafting and the Magic Schools.** An element rune (Fire, Water, Earth, Air Rune: stone + crystal + blaze powder / fish / dirt / feather, makes 2) and a shape (bolt, ring, shield, wave) make a **Spell Scroll** at the **Spell Table** (crafting: 2 crystals, a book, 3 planks). Hold a rune and right-click the table; sneak + right-click picks the shape. Each scroll also costs a Magic Crystal. Right-click a scroll to cast it (cooldown 3.5 s, it never wears out). The spells are the `powerfx.js` kinds (`proj`, `area`, `buff`) and always go through `balance.js` caps. Casting a school's spells **10 times** raises that school one level (max 5): +4% a level, capped at +20%, and still under the balance caps.
- **Wizard Duel** (mode, multiplayer, 1 against 1) and **Magic Carpet Race** (mode, single player). The duel uses spells only, 10 duel hearts a round (not real health), shields halve hits, best of 3; you get four free scrolls. The race puts 8 golden rings in the sky north of spawn; press R, a Magic Carpet pet appears, hop on and fly through them in order. Best time is saved.
- **Potion Cauldron** (7 iron ingots and a Glass Bottle): right-click with a Glass Bottle's worth of ingredient (Ender Pearl: Invisibility, Slimeball: Shrinking, Golden Carrot: Growth, Amethyst Shard: Shape-shifting; uses a Glass Bottle). It brews for 20 s; right-click again to collect. Drinking (right-click) lasts 60 s. Shrinking and Growth reuse the Shrink and Grow Ray size. **Shape-shifting** puts a little blocky animal around you (local only) with one small trait (jump, speed or no fall damage).
- **Book of Gravity** (book + feather + crystal): low gravity for 20 s. **Broomstick** (stick and wheat): right-click to fly (Space up, Shift down, faster), right-click again to land. **Weather control** is the existing Weather Wand (`setWeather`).
- **Teleport Circles** (2 from crystals, an ender pearl and stone): stand on one for a moment and you go to the nearest other circle in the same dimension (up to 256 blocks). **Summoning Circle**: right-click for a friendly spirit that follows you and zaps monsters (3 damage every 2.5 s) for 60 s. **Crystal Ball** (crystals and glass): right-click shows a top-down picture of the nearest village (or, with sneak + right-click, mineshaft, shipwreck, ocean monument, mansion, outpost, desert temple) for 8 s.
- **Rune Stones** (a rune, 2 stones and one more thing): Speed (+15%), Healing (0.3 health a second) and Jump (+20%) within 5 blocks, the best of each kind only, capped at 1.2x, 0.4 hp/s and 1.25x.
- **Fairy Rings** (mushrooms) give one small random gift once per in-game day each (right-click or step on). **Wishing Wells** (cobblestone and a water bucket): throw a Gold Ingot in for a small prize, once a day per well. **Enchanted Forest patches** appear in the Overworld (glowing Enchanted Leaves trees, pink flowers, a Fairy Ring in the middle; about 4 in 10 cells of 160 blocks, only on grass above sea level).
- **Time Travel portal** to **Long Ago** (`longago` dimension, `/dimension longago`): Time Portal Frames (4 gold, 4 stone, 1 crystal make 4) in a rectangle like a Nether portal, lit with Flint and Steel. Long Ago is a jungle of giant trees and lagoons with volcanoes (lava craters); friendly T-Rex and Triceratops pets are summoned when you arrive (if the pet system has them) and go away when you leave. There are no mammoths in the game, so none appear.
- **Save:** world save field `k8: { schools: {fire, water, earth, air: casts}, shape, used: { "dim:x,y,z": day }, brews: { "dim:x,y,z": { out, t } }, circles: [[dim, x, y, z]], bestCarpet, duelWins }`, all validated on load. Test: `test/k8.test.mjs`.

## Team Battle Captain vote 🗳️👑
`captainvote.js` (pure rules + one state machine per team), `captainvoteui.js` (the blocking overlay), wired in `teambattle.js` and `modes.js`. When you create or join a Team Battle (all three battle types) a screen blocks the game: alone you see "You are the Captain!" with an OK button; with teammates a big 🗳️ Vote button, then one big button per teammate (name + look colour). The vote ends when everybody voted or after 30 s. Most votes = 👑 Captain, second most = 🎖️ Deputy; if nobody but the Captain got votes, a deputy-only vote follows (the Captain cannot be chosen). Ties: earliest vote, then name. Players who join after it ended just see the result; a friend joining a host who was alone (before the battle starts) starts a vote. The Captain starts the battle (Start / Q; others are told who can), `/ping` pings the team (15 s cooldown), `/captain <name>` and `/deputy <name>` hand jobs over. `/banish <name>` lets the Captain put a teammate out for the round (they become a spectator; banishing the Deputy leaves no Deputy; gm kind `bx` `{t,f}`, only obeyed from your own team's Captain; test `test/banish.test.mjs`). If the Captain leaves, the Deputy is Captain and a new deputy vote runs (no blocking vote once the battle started: the first to join takes the job). This replaces the old join-time default and the old `tr` message (it never arrived: Treasure Hunt's `tr` case came first). Captains can mix 5 characters in every battle type now.
- New gm kinds: `cv` vote `{t,n,f,at}`, `cr` result/state `{t,rv,ph,c,d,el}` (sent by the first player to join), `cq` "how does the vote stand" (late joiners), `ch` hand-over `{t,c,d}`, `cp` ping `{t,x,z}`. New presence field `cr` (1 Captain, 2 Deputy). No new room topic. Test: `test/captainvote.test.mjs`.

## The Bedrock Dimension 🪨 (and the Time Machine ⏱️)
Designed by a 7-year-old. Everything here is bedrock, and the golems are as tall as the sky.
- **Getting there:** make a **Bedrock Portal Frame** (8 Obsidian around a Netherite Ingot makes 4; a portal needs about 10) and light it with Flint and Steel like the other portals. Cheat: `/bedrock` (or `/dimension bedrock`). The sky is dark grey. Terrain (`bedrockdim.js`): bedrock hills, caves, pillars, arches, floating rings and spikes, all Bedrock, **Bedrock Bricks** or **Glowing Bedrock** (a light source). Nothing else.
- **Mining bedrock:** like everywhere, only a **Netherite Pickaxe** breaks Bedrock (and Glowing Bedrock and Bedrock Bricks). In the Bedrock Dimension it takes about a second a block and drops a **Bedrock Shard** (elsewhere it still drops nothing).
- **Bedrock Armour** (helmet, chestplate, leggings, boots; 5, 8, 7 and 4 shards in the usual shapes): the top tier (4, 9, 7, 4 points, more than netherite), never wears out. **Bedrock Blade**: 2 shards on a stick, tier 6, never wears out. `/give bedrock_shard 64` for testing.
- **Bedrock Golem** (`bedrockmob.js`; `/summon bedrock_golem`): 48 blocks tall (the build height, 10 boxes), 400 hp, walks slowly. At most 3, far apart, only in this dimension; none in Peaceful. Its hands only reach **5 blocks** from the edge of its body and about 30 blocks up. It raises an arm for 1.4 seconds first, so walk away! If you are still in reach: every worn armour piece that is **not Bedrock or better** breaks ("Your diamond chestplate broke!"). Then, with **full Bedrock Armour** you take a big hit (6 hearts); otherwise (partial or no Bedrock armour) the hit is an **instant defeat**: "The Bedrock Golem hit you for 1,000,000,000,000,000,000,000 hearts!" (a Totem of Undying still saves you; Creative and Spectator are not hurt).
- **Hitting a golem:** only a Bedrock Blade (tier 6, or a Material Forge tool made of an unbreakable block) hurts it. Any other sword or tool **shatters in one hit** ("Your iron sword shattered on the Bedrock Golem!"); a fist or arrows do nothing. In Creative nothing breaks. A beaten golem drops 8-12 Bedrock Shards and exactly 1 **Time Shard**. Golems are local to your game (not shared in multiplayer).
- **Time Machine** (`timelogic.js`, `timegame.js`): 8 Time Shards around a Clock. Right-click (Place/Use on touch) opens a menu of 4 powers, each with its own cooldown: **Rewind** (go back to **any time from 1 second to 5 minutes ago**: a big slider plus quick buttons 1 s, 5 s, 30 s, 1 min, 5 min; one snapshot a second of place and look direction, current dimension only; if you ask for more than it remembers you go to the oldest one and it says so. **It rewinds the world too:** every block change near you in the last 5 minutes, by anyone (you, other players, TNT, creepers, fire), is logged in `timelogic.js` (hooked into `world.js` `setBlock`, so every source is covered, last 20 000 changes) and everything within 48 blocks is undone newest first through the normal block edit path, so saving, meshing and multiplayer sync work. Chests and other block details are not restored: a restored chest comes back empty. While a game mode other than Normal is on, only you go back, not the world. **Keep my hearts and items** (default on) keeps your current health and bonus hearts; off puts health and food back to what they were. Items always stay as they are now. Cooldown: 10 s + a fifth of how far back you went, at most 70 s), **Freeze Time** (monsters, golems and animals within 32 blocks freeze for 10 s, 90 s), **Skip Time** (day <-> night, 30 s) and **Travel to Long Ago** (use again there to return to where you left, 30 s). Rewind and Freeze are local-only in multiplayer.
