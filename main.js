import * as THREE from 'three';
import { POWERS, POWER_KEYS } from './powers.js';
import { BLOCKS, B, makeAtlas, blockColor, UNBREAKABLE, ITEM_BASE, isBlock, isSolidId } from './blocks.js';
import { I, itemIcon, itemName, toolOf, isValidId } from './items.js';
import { findRecipe, STATION_SIZE, STATION_NAME, TABLE_SCREEN, FURNITURE } from './recipes.js';
import * as S from './survival.js';
import { CHALLENGES, CHARACTERS, characterById, canPick, progressText, loadUnlocked, saveUnlocked, loadStats, saveStats } from './progress.js';
import { lookFor, parseLook } from './characters.js';
import { makePicker, civName, kindName } from './charpicker.js';
import { presenceFields, registerCustom, registerAllCustom, defOf } from './customchars.js';
import * as MX from './mixes.js';
import { createFx } from './powerfx.js';
import { loadSettings, saveSettings, buildSettingsUI } from './settings.js';
import * as Ctl from './controls.js';
import { createAimBox } from './aimfx.js';
import { runCommand, modNames } from './commands.js';
import { moo } from './extrasaudio.js';
import { speakFlorence, setFlorenceVolume } from './florence.js';
import * as ModRun from './modrun.js';           // mods made in Block Lab (modrun.js)
import { createSpriteStage } from './blsprites.js';      // Block Lab sprites: one entity per sprite with its own look (blsprites.js, blslook.js)
import { spriteParts } from './blslook.js';
import { cleanSetup, cleanName } from './trustsim.js';          // Who Can You Trust? (trustgame.js)
import { placeTitle } from './places.js';
import * as MP from './mp.js';
import * as M from './machines.js';
import * as RS from './redstone.js';
import * as PTm from './playtime.js';
import { initPlaytime } from './playtimeui.js';       // party time limit, break reminders, grown-up daily limit (playtime.js)
import { createCarry } from './carry.js';            // carry a whole build in your inventory (carry.js, carrylogic.js)
import { carryLabel } from './carrylogic.js';
import * as WLm from './wireless.js';             // wireless channels, range and the Remote (wireless.js)
import { createEndExtras } from './endmain.js';
import * as Modes from './modes.js';
import * as TG from './teamgames.js';
import { STEALTH_RANGE } from './upgrades.js';
import { HUNTER_BOWS, HIT_CAP } from './hunteritems.js';
import * as Social from './social.js';
import * as ZC from './zombiecurse.js';          // Zombie Curse: lightning turns you into a zombie (zombiecurse.js)
import * as Friends from './friendsui.js';        // friends, groups and kid-safety chat rules (friends.js)
import * as Store from './storegame.js';
import { usableMods, loadUnlocked as loadUnlockedMods } from './storelogic.js';
import { storeFoods } from './modpacks.js';
import { isFurniture } from './storeblocks.js';
import { createK6 } from './k6game.js';             // kitchen appliances, Fridge, Shop Counter, Picnic Blanket (k6game.js, k6logic.js)
import { MODS, MOD_AUTHOR, MOD_VERSION, CATEGORIES, MOD_CONTROLS, DEFAULTS, MAX_CUSTOM, loadMods, saveMods, combineMods,
  loadCustomMods, saveCustomMods, cleanCustomMod, newCustomId } from './mods.js';
import { listWorlds, saveWorldMeta, loadWorldData, saveWorldData, deleteWorld, migrateSave, SAVE_VERSION } from './saves.js';
import { buildPlayer } from './playermodel.js';
import * as XF from './extrasfx.js';
import * as R2 from './redstone2.js';           // plates and tripwires: other players set them off too (redstone2.js)
import { awardTrophy } from './shop.js';
import { dayLengthSeconds, planetGravity, nextPlanet } from './extras.js';
import * as F from './fighting.js';
import * as MF from './matforge.js';          // Material Forge: armour and tools from any block (matforge.js)
import * as EX from './enchantx.js';          // enchant everything, enchanted blocks (enchantx.js)
import * as MCU from './mcui.js';             // Recipe Book panel, Enchanted Books, Anvil screen: the rules (mcui.js)
import * as MUI from './mcuiui.js';           // ... and their screens (mcuiui.js)
import * as RSR from './rsrun.js';              // Real Sword Fighting: the player's body parts (rsrun.js, rules in realsword.js)
import * as RW from './realsword.js';
import * as TJ from './teamjobs.js';
import * as JR from './jobsrun.js';             // Team Battle jobs, Doctor Potions, Call Doctor (jobsrun.js)
import { updateLimbFx, clearLimbFx } from './limbfx.js';
import * as WR from './worldrules.js';        // game modes, world types and Game Rules (worldrules.js)
import { FORGE_B, FORGE_NEEDS } from './forgeblocks.js';
import * as K1 from './k1game.js';                 // K1 doors, lifts, belts, bridges, statues, switches, fireplaces (k1game.js)
import { K1_NEEDS, K1_B } from './k1blocks.js';
import * as K9 from './k9game.js';                 // K9 sports, balls, sled, skis, kite, planes, dance floors, karaoke (k9game.js)
import * as K10 from './k10game.js';                // K10 mail, shops, bank, town hall, claims, guild hall, museum, calendar (k10game.js)
import { K10_NEEDS } from './k10blocks.js';
import * as ForgeUI from './forgeui.js';
import { shootArrow, updateArrows, clearArrows } from './arrows.js';
import {
  WANDS, WAND_USES, FIRE_DAMAGE, FIRE_SPEED, ICE_RADIUS, ICE_SECONDS, ICE_RANGE, HEAL_AMOUNT, UNSTACKABLE,
  SPELLS, SPELL_SECONDS, SPELL_MUL, LEVITATE_UP, LEVITATE_SINK, LEVITATE_TAIL, LEVITATE_FALL, towerLoot, makeJokeBag,
} from './magic.js';
import { DESIGNS, DESIGN_COUNT, facingFromYaw, houseCells } from './blueprint.js';
import { createGhost } from './ghost.js';
import { flashSphere, updateFx } from './magicfx.js';
import {
  BIOME_NAMES, generateWorld, initRender, rebuildMesh, findSpawn, getBlock, setBlock, inBounds,
  biomeAt, raycast, moveBody, collidesBox, explode, findBlocks, surfaceY, exportBlocks, importBlocks,
  updateChunks, setViewRadius, CHUNK, findAncientCity, ancientCityWithin, SEA,
  dimension, setDimension, setBlockIn, exportOtherBlocks, findPortalFrame, portalBlocksNear, findPortalNear,
  buildPortalAt, NETHER_KIT, MOON_KIT, findNetherSpot, findNetherFortress, netherFortressWithin, findRuinedPortal, spawnY,
  findStronghold, findPlace, placeAround, endPortalRing, endPillars, buildEndExit, buildEndGateway, END_TOP, END_PLATFORM, chunkLoaded, isSolid, findWizardTower,
  BIOME, findKrakenLair, findHydraLair, krakenLairWithin, findMermaidKingdom, mermaidKingdomWithin,
  H, findBiome, findNetherBiome, netherBastionWithin, findNetherBastion, locateVolcano, volcanoWithin, locateSkyKingdom, editedBlocksOf,
  getData, setData, exportBlockData, importBlockData, DIM_KITS, FRAME_DIMS, PORTAL_DIMS, findMyth, worldSeed, findK5, k5ChestAt, k5PensNear, voidBlockMined,
} from './world.js';
import { createTimeMachine } from './timegame.js';      // the Time Machine: rewind, freeze, skip time, Long Ago (timegame.js)
import { createBedrock } from './bedrockgame.js';      // Bedrock Golems and what they do to armour and swords (bedrockgame.js)
import { BED_NEEDS } from './bedrockblocks.js';
import { bedrockFloor } from './bedrockdim.js';
import { createVoid } from './voidgame.js';      // the Void Compass, void damage and rescue (voidgame.js)
import { hasRoomFor } from './voidlogic.js';
import { createPlatform } from './platformgame.js';      // the Platform World: side camera, coins, checkpoints (platformgame.js)
import { ARRIVAL as PLATFORM_ARRIVAL } from './platformdim.js';
import { PLAT_NEEDS, PLAT_B } from './platformblocks.js';
import { MYTH_DIMS, MYTH_DIM_NAMES, MYTH_DIM_TITLES, MYTH_DIM_ICONS, MYTH_DIM_TEXT, MYTH_LOOK, gravityMulOf, DREAM_FALL_SPEED, nearestDreamSpot, UPSIDE_FLOOR } from './mythdims.js';
import * as Pets from './pets.js';
import { createTools } from './toolgame.js';      // compass, crossbow, brush, anvil, jukebox... (toolgame.js, tools.js)
import * as TL from './tools.js';
import * as BAL from './balance.js';      // weapon numbers, armour formula, power caps (balance.js)
import { TOOL_NEEDS } from './toolblocks.js';
import { TI } from './toolitems.js';
import * as M2 from './mobs2.js';
import { PET_I } from './petitems.js';
import { CI as CRI } from './creatureitems.js';
import * as SX from './structfx.js';          // villages, raids, outposts, monuments... (structfx.js)
import { findStructure, onBlockChange } from './world.js';
import * as Creatures from './creatures.js';
import * as RB from './recipebook.js';             // the Recipe Book on F (recipebook.js)
import * as Build from './buildlogic.js';        // stairs, doors, campfires, concrete powder... (buildlogic.js)
import { cleanShape } from './buildblocks.js';
import * as Myth from './mythcreatures.js';
import * as K3 from './k3.js';                 // K3 weapons and armour: boomerang, slingshot, water gun, whip, lance, suits and costumes (k3.js)
import * as KT from './trapgame.js';              // K2 traps, locks, security monitors, robot guards, the maze builder (trapgame.js, traplogic.js)
import { k5Tick, k5Loot, K5_CHEST_TITLE } from './k5crit.js';        // K5 places: zoo and aquarium animals, loot chests (k5places.js)
import * as Comp from './companions.js';          // Mythic Companions: wild myths, taming, companions that follow, fight and can be ridden (companions.js)
import * as K4 from './k4.js';                          // baby farm animals, breeding, the Fish Bowl's goldfish (k4.js, k4logic.js)
import * as Animals from './animals.js';              // real animals: elephants, lions, sharks... (animals.js, animallogic.js)
import * as AnimalBook from './animalbook.js';        // the Animal Book screen (key Y)
import * as Overmon from './overmon.js';          // Overmon: wild ones, catching, your squad, Orb Stops and Arenas (overmon.js)
import * as KM from './mclike.js';              // control presets, key rebinding, Classic Minecraft rules (mclike.js, keysui.js)
import { openKeysScreen, askMinecraftControls } from './keysui.js';
import * as K8 from './k8.js';                 // magic: spell scrolls, potions, circles, brooms, the Spell Table... (k8.js, k8logic.js)
import { K8_NEEDS, K8_B } from './k8blocks.js';
import * as Gadgets from './gadgetfx.js';          // magic gadgets: paintbrush, rays, portal gun, camera... (gadgetfx.js)
import { PET_KEYS } from './petlogic.js';
import {
  initDecor, clearDecor, updateDecor, decorCount, updateBursts, burst, initData, cleanData, hasData, cycleBanner, cyclePainting, openSignEditor,
  DYES, PATTERNS, COLOR_NAMES, PAINTINGS,
} from './decor.js';
import { COPPER_STAGES } from './worldblocks.js';
import * as Legends from './legendgame.js';
import { LEGEND_XP } from './legendmobs.js';
import { LEGEND_FOODS } from './legenditems.js';
import { initFx, fxSpawn, fxBurst, fxUpdate, fxClear } from './fx.js';
import { initWeather, updateWeather, weatherLook, setWeather, getWeather, resetWeather, hideWeather, nextWeather } from './weather.js';
import { newMapId, showMap, hideMap, exportMaps, importMaps, setGroupMarks } from './maps.js';
import {
  mobsWithin, spawnTick, updateMobs, raycastMobs, hitMob as hitMobRaw, setCowTalkListener, clearMobs, blastMobs, setKillListener, raiseAllies, setRealSword, mobList,
  hostilesWithin, nearestHostile, hostilesInCone, freezeMobs, fearMobs, pushMobs, robots, removeRobots, igniteMob,
  spawnMob, freezeAllNear, mobsOfKey, mobAt, bossStatus, mobAlive, trialAlive, clearTrial, clearHostiles, MOBS, animalTick, launchFireball, shootPlayerFireball, iceMobs,
} from './mobs.js';

// ---------- config ----------
let REACH = 5;                       // (the Mods can change REACH and the player's size)
const DAY_LENGTH = 240;              // seconds for a full day and night at the normal setting
const dayLen = () => dayLengthSeconds(settings.dayLength);       // the Day Length slider in Options (extras.js)
const MINE_BASE = 0.6;               // seconds per hardness point
const GRAVITY = 28;
const BOUNCE = 19.8;                 // bouncy mushroom launch speed: about 7 blocks high
const JUMP = 9;
const WALK = 5.5;
let HALF = 0.3, PLAYER_H = 1.8, EYE = 1.6;
const SKY_DAY = new THREE.Color(0x87bfff);
const NETHER_SKY = new THREE.Color(0x3a0a0a);     // dark red fog, no sun
const NETHER_LIGHT = new THREE.Color(0xff9a70);
const END_SKY = new THREE.Color(0x0b0614);        // dark purple-black, no sun
const END_LIGHT = new THREE.Color(0xc8b0ff);
const MOON_SKY = new THREE.Color(0x000004);       // black sky with stars and the Earth
const PORTAL_TIME = 3;               // seconds standing in a portal before it takes you
const NIGHT_SKY = new THREE.Color(0x060a1f);
const STACK = 64;
const AIR_MAX = 15;                  // seconds of breath underwater, like Minecraft's 10 bubbles
const NEIGH = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// ---------- state ----------
const $ = id => document.getElementById(id);
const keys = {};
let mouseLeft = false, attackQueued = false, carryLong = false;
let mouseRight = false, rightEat = false, eatT = 0;   // holding right click with food in hand eats it
let openFurnace = null;              // the furnace whose screen is open: [x, y, z]
let sleep = null;                    // going to bed: { t, done } while the screen fades and the night passes
let bedRest = 0;                     // multiplayer: seconds left that this player counts as asleep
let fishing = null;                  // a cast line: { x, y, z, t, wait, bite, biteT, bobber, line }
const splashes = [];                 // little water drops from a bite
let scene, camera, held, solidMat, waterMat, sun, ambient, playerModel, rendererRef = null;
let char = null, builtSeed = null;
// Out of a Team Battle, or in Spectator mode: watch only (fly through blocks, touch nothing).
const spectating = () => Modes.spectating() || gamemode === 'spectator';
const extraHp = () => ((char && char.bonus && char.bonus.hp) || 0) + (RSR.active() ? RSR.maxHp() - 20 : 0);      // a hybrid's Giant Heart
let world = null;                    // the world being played: its saved details (name, mode, cheats, ...)
let saveT = 0;                       // autosave timer
// Every block and item, for the Creative inventory. Lit levers and lamps are left out.
const CREATIVE_ITEMS = [
  ...BLOCKS.map((b, id) => id).filter(id => id > 0 && id !== B.LEVER_ON && id !== B.WIRELESS_RX_ON && id !== B.NETHER_PORTAL
    && id !== B.MOON_PORTAL && !PORTAL_DIMS.has(id) && id !== B.END_PORTAL && id !== B.END_GATEWAY && id !== B.END_PORTAL_FRAME_EYE && !M.HIDDEN_BLOCKS.has(id) && id !== B.FURNACE_LIT && !BLOCKS[id].plant),
  ...Object.values(I),
];
let dayTime = 0.25;                  // 0.25 = noon, 0.75 = midnight
let insomnia = M2.newInsomnia();     // nights without sleeping (phantoms come after three)
let lastLight = 1;                   // how bright the sky was last frame (the Tech Pack's solar panels work by day)
let dayCount = 0;                    // whole days gone by since the world began (the weather plan follows it)
let attackCd = 0, mineProgress = 0, lookTarget = '';
let slot = 0;                        // selected hotbar slot, 0-8
let screen = null;                   // null, or 'hand' / 'crafting' / 'cartography' / 'fletching' / 'smithing'
let craft = [];                      // crafting grid cells: null or {id, count}
let cursorItem = null;
let view3 = false;                   // third-person view (V key)
let redTimer = 0;
let redstoneDirty = true;            // look for redstone blocks again only after a block changes                    // redstone checks twice a second
const inv = new Array(36).fill(null);  // slots 0-8 are the hotbar, 9-35 the rest
// Fighting gear: the four armour slots (helmet, chestplate, leggings, boots), the off-hand (a shield or a totem),
// potion effect timers, and the state of drawing a bow, drinking a potion and blocking with a shield.
const loadout = { armor: [null, null, null, null], off: null };
let effects = F.newEffects();
let enchSeed = 1;                    // changes after every enchanting, so the three offers change
let bowT = 0, drinkT = 0, blocking = false;
let healBlockT = 0;                   // seconds on a Healing block
let armorKey = '';                   // which armour the player model is showing
let unlocked = loadUnlocked();       // powers unlocked by challenges
let stats = loadStats();             // lifetime counters for the challenges
const recent = {};                   // stat -> [[time, amount]] for timed trials
let runBest = {};                    // best height/depth since pressing Play (race trials)
let runTime = 0;                     // seconds since pressing Play
let statsDirty = false, statsSaveT = 0;
let settings = loadSettings();
settings.keyBinds = KM.cleanBinds(settings.keyBinds);
settings.controlPreset = KM.cleanPreset(settings.controlPreset);
// The keys in use: the preset plus the player's own changes (Who Can You Trust? keeps the Mythcraft keys, it owns them).
const MYTH_MAP = KM.presetMap('Mythcraft');
let kmapSig = '', kmapVal = MYTH_MAP;
function kmap() {
  if (Modes.controlLines()) return MYTH_MAP;
  const sig = settings.controlPreset + JSON.stringify(settings.keyBinds);
  if (sig !== kmapSig) { kmapSig = sig; kmapVal = KM.effectiveMap(settings.controlPreset, settings.keyBinds); }
  return kmapVal;
}
const isMcPreset = () => settings.controlPreset === 'Minecraft';
const keyLabel = id => KM.keyName(kmap()[id]);
let gamemode = 'survival';           // 'survival' or 'creative'
let lastSpace = 0;                   // double-tap Space to fly in Creative
// Manhunt: players try to survive `goalDays` days; hunters (or an AI Hunter) try to defeat them.
let manhunt = null;                  // null, or { role: 'player' | 'hunter', goalDays, days, robot, won, robotT }
let lastAttacker = '';               // who hit this player last (for "defeated by" messages)
let listOpen = false;                // player list (hold Tab, or the List button)
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
let sprinting = false, lastForward = 0;   // sprint: double-tap W (or Up), hold Ctrl, or the Run button
let emote = null;                    // the emote being played: { kind, t } (G waves, X dances)
let friendsT = 0;
let hudHidden = false;               // F1
let chatOpen = false;
let trial = null;                    // the running Trial: { pos, wave, time }
const TRIAL_WAVES = 3, TRIAL_TIME = 240;
const TRIAL_MOBS = ['zombie', 'skeleton', 'spider', 'slime', 'creeper', 'wendigo', 'basilisk'];
let wasNight = null, nightAlive = false;  // for "Survive a whole night"
let bobT = 0;
let fps = 0, fpsT = 0, fpsN = 0;
const DIFFICULTY_DMG = { Peaceful: 0, Easy: 0.5, Normal: 1, Hard: 1.5 };
const MONSTER_HIT = 0.5;              // monsters hit half as hard as their listed damage
let meshDirty = false;               // a block changed somewhere else (multiplayer): rebuild once this frame

// Phones and tablets: no mouse lock, so the game runs while `touchPlaying` is true.
const TOUCH = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let touchPlaying = false;
const touchMove = { x: 0, y: 0 };   // joystick, -1..1 (y down is positive)

// Is the player in control right now (mouse locked, or playing on a touch screen)?
// Free Mouse mode (the default on a computer): the mouse is never locked; `freePlaying` is true while the game has control.
const freeMode = () => !TOUCH && !!settings.freeMouse;
let freePlaying = false;
const cursor = { x: 0, y: 0, inside: false };        // the mouse position as -1..1 (x right, y up)
const arrowKeys = {};                                 // arrow keys that turn the camera in Free Mouse mode
let pendYaw = 0, pendPitch = 0;                       // mouse turn waiting to be smoothed in
let rightDown = null;                                 // Free Mouse: { t, moved, state } for the right button
let aimBox = null;
const active = () => freeMode()
  ? (freePlaying && !screen && !chatOpen && !player.dead)
  : (!!document.pointerLockElement || (TOUCH && touchPlaying && !screen && !chatOpen && !player.dead));

// The "Click to play" box: shown whenever the game is waiting for you to click.
function syncHint() {
  const playing = freeMode() ? freePlaying : !!document.pointerLockElement;
  $('clickHint').style.display = playing || player.dead || screen || chatOpen ? 'none' : 'flex';
  $('hintTip').textContent = TOUCH ? '' : freeMode() ? 'Click to play · Esc pauses · you can use the mouse any time' : 'Click to play · Esc frees the mouse';
}

// Every menu and screen calls document.exitPointerLock(). In Free Mouse mode there is no lock, so that call pauses instead.
const realExitLock = document.exitPointerLock ? document.exitPointerLock.bind(document) : () => {};
document.exitPointerLock = () => {
  realExitLock();
  if (freeMode() && freePlaying) { freePlaying = false; rightDown = null; for (const k of Object.keys(keys)) keys[k] = false; for (const k of Object.keys(arrowKeys)) arrowKeys[k] = false; mouseLeft = false; mouseRight = false; syncHint(); paintPauseButtons(); }
};

// Take control again after a menu closes: lock the mouse, or carry on with touch controls.
function resume() {
  if (TOUCH) { touchPlaying = true; $('clickHint').style.display = 'none'; return; }
  if (freeMode()) { freePlaying = true; syncHint(); paintPauseButtons(); return; }
  try {
    const r = $('game').requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (e) { /* some browsers can't lock the mouse */ }
}
let activeMods = loadMods();
let customMods = loadCustomMods();
let mods = combineMods(activeMods, customMods);

// Combine the active mods again, and resize the player (Tiny Me, Giant Me, Long Arms).
let unlockedMods = loadUnlockedMods();            // store mods you bought (storelogic.js)
// Of the mods that are switched on, the ones that work: free ones, bought ones, and all of them in Creative or with cheats.
const freeAllMods = () => gamemode === 'creative' || !!(world && world.cheats);
const workingMods = () => (world && world.cl ? new Set() : usableMods(activeMods, unlockedMods, freeAllMods()));     // Classic Minecraft rules: no mods
function refreshMods(bump = false) {
  unlockedMods = loadUnlockedMods();
  const working = workingMods();
  mods = combineMods(working, customMods);
  Store.refresh(mods, working);                 // content packs and silly effects (storegame.js)
  if (typeof camera !== 'undefined' && camera) { camera.fov = settings.fov * mods.fovMul; camera.updateProjectionMatrix(); }
  const s = mods.playerScale * Gadgets.playerScale();      // (the Shrink and Grow Rays change it for a while)
  HALF = 0.3 * s; PLAYER_H = 1.8 * s; EYE = 1.6 * s;
  REACH = 5 * mods.reachMul * Math.max(1, s);
  player.body.half = HALF; player.body.height = PLAYER_H;
  if (playerModel) playerModel.group.scale.setScalar(s);
  if (bump && collidesBox(player.body.pos.x, player.body.pos.y, player.body.pos.z, HALF, PLAYER_H)) player.body.pos.y += 1;   // grew into a ceiling
}

const strengthMul = () => (effects.strength > 0 ? F.STRENGTH_MUL : 1) * Modes.damageMul();      // Potion of Strength

// Monster hits: Glass Cannon and friends make them stronger, One-Hit Monsters kills non-bosses at once.
function hitMob(m, dmg, from, at) {
  hitMobRaw(m, mods.oneHit && !m.boss ? 9999 : dmg * mods.hitMul, from, at);
}

const player = {
  body: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), half: HALF, height: PLAYER_H,
          onGround: false, bumpX: false, bumpZ: false },
  yaw: 0, pitch: 0,
  flying: false,
  dashT: 0, dashDir: new THREE.Vector3(), dashHit: new Set(),
  rushT: 0, invisT: 0,
  cd: {},
  health: 20, invuln: 0, sinceHurt: 99, hurtFlash: 0,
  fallPeak: 0, wasOnGround: true, dead: false, lastMineKey: null,
  walked: 0, lastX: null, lastZ: null, frameWalk: 0,
  xp: 0,                               // experience points; the level comes from these
  knockT: 0, kx: 0, kz: 0,
  air: AIR_MAX, drownT: 0,             // breath underwater, in seconds
  burnT: 0, burnTick: 0, lavaT: 0,     // seconds left on fire, and the timers for burning and lava damage
  hunger: S.newHunger(),               // food 0-20 (10 drumsticks)
  spawn: null,                         // [x, y, z] of the bed you last used
};

// ---------- achievements and toasts ----------
let toastTimer = 0;
function toast(title, text) {
  $('toastTitle').textContent = title;
  $('toastText').textContent = text;
  $('toast').style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').style.display = 'none'; }, text.length > 90 ? 9000 : 5000);
}

// A Super Hunter: a human hunter facing more than 5 players is stronger, but has no powers at all.
const superHunter = () => !!manhunt && manhunt.role === 'hunter' && (manhunt.team || MP.players().filter(o => o.role === 'player').length > 5);     // Team Battle hunters are always Ultra Hunters
const SLOT_KEYS = ['KeyE', 'KeyQ', 'KeyR', 'KeyZ', 'KeyN'];       // a god can have four powers: E, Q, R, Z (F opens the Recipe Book); a 5-mix (Team Battle Captain) also has N
const slotName = i => keyLabel(`power${i + 1}`);      // the key for power 1-5 (depends on the controls preset)
const KIND_ICONS = { creature: '🐾', god: '⚡', hero: '🛡️' };
// Hunter powers only work for a hunter in a manhunt game.
const roleAllows = k => !POWERS[k].hunter || (!!manhunt && manhunt.role === 'hunter');
const hasPower = k => !!char && !superHunter() && char.powers.includes(k) && unlocked.has(k) && roleAllows(k);

// ---------- quest tracker ----------
// Challenges pinned on the Power Challenges screen show in a list in the corner while you play.
const TRACK_KEY = 'blockRealms.tracked';
const MAX_TRACKED = 5;
let tracked = (() => {
  try { return new Set(JSON.parse(localStorage.getItem(TRACK_KEY) || '[]')); } catch (e) { return new Set(); }
})();
function saveTracked() {
  try { localStorage.setItem(TRACK_KEY, JSON.stringify([...tracked])); } catch (e) { /* storage blocked */ }
}
function toggleTracked(power) {
  if (tracked.has(power)) tracked.delete(power);
  else if (tracked.size >= MAX_TRACKED) { toast('📌 Quest list is full', `You can pin up to ${MAX_TRACKED}. Unpin one first.`); return; }
  else tracked.add(power);
  saveTracked();
  refreshMenuAchievements();
}
function renderQuests() {
  const box = $('questList');
  const pinned = CHALLENGES.filter(ch => tracked.has(ch.power));
  const extra = Modes.questRows();                    // the daily challenge and the treasure clue
  box.hidden = pinned.length === 0 && extra.length === 0;
  if (box.hidden) return;
  const rows = $('questRows');
  rows.innerHTML = '';
  for (const q of extra) {
    const row = document.createElement('div');
    row.className = 'quest' + (q.done ? ' done' : '');
    row.innerHTML = '<b></b><span></span>';
    row.children[0].textContent = q.title;
    row.children[1].textContent = q.text;
    rows.appendChild(row);
  }
  for (const ch of pinned) {
    const done = unlocked.has(ch.power);
    const row = document.createElement('div');
    row.className = 'quest' + (done ? ' done' : '');
    row.innerHTML = '<b></b><span></span>';
    row.children[0].textContent = `${done ? '✅' : '📌'} ${ch.title} → ${POWERS[ch.power].name}`;
    row.children[1].textContent = done ? 'Unlocked!' : `${ch.text} ${progressText(ch, stats)}`.trim();
    rows.appendChild(row);
  }
}

// ---------- levels (experience) ----------
// Points needed to go from level L to L + 1, the same steps as Minecraft. There is no top level.
const xpToNext = L => (L < 16 ? 2 * L + 7 : L < 31 ? 5 * L - 38 : 9 * L - 158);
function levelInfo(xp) {
  let L = 0;
  while (xp >= xpToNext(L)) { xp -= xpToNext(L); L++; }
  return { level: L, frac: xp / xpToNext(L) };
}
// Experience for defeating each monster.
const XP_FOR = {
  zombie: 5, skeleton: 5, spider: 5, creeper: 5, slime: 3, enderman: 8, dragon: 30, griffin: 25, phoenix: 25,
  hydra: 40, kraken: 30, basilisk: 20, wendigo: 30, robot_hunter: 50, ender_dragon: 500, wither: 300, kraken_boss: 300, hydra_boss: 300,
  witch: 10, phantom: 8, creaking: 15, hoglin: 8, drowned: 6, husk: 6, stray: 6, endermite: 3, silverfish: 3, polar_bear: 5,
  blaze: 10, piglin: 6, magma_cube: 6, ghast: 15, end_crystal: 5,
};
Object.assign(XP_FOR, LEGEND_XP);                  // Legends: ice dragon, pirates, giant slime, aliens
function addXp(n) {
  if (gamemode === 'creative' || !n) return;
  const before = levelInfo(player.xp).level;
  player.xp += n * mods.xpMul;      // Brainy mod
  F.mend([...loadout.armor, loadout.off, inv[slot]], n);       // Mending: experience repairs worn gear
  const after = levelInfo(player.xp).level;
  if (after > before) toast(`⭐ Level ${after}!`, after % 10 === 0 ? 'Ten more levels. Amazing!' : 'Keep going!');
}

function unlockPower(power, title, text) {
  if (unlocked.has(power) || superHunter()) return;      // Super Hunters can't unlock powers
  unlocked.add(power);
  saveUnlocked(unlocked);
  const name = POWERS[power].name;
  let how;
  if (char && char.powers.includes(power)) {
    how = `You can use it now: press ${slotName(char.powers.indexOf(power))}.`;
  } else {
    const who = CHARACTERS.filter(c => c.powers.includes(power)).map(c => c.name);
    const list = who.length > 4 ? `${who.slice(0, 4).join(', ')} or ${who.length - 4} more` : who.join(' or ');
    how = `${char ? char.name : 'Your character'} doesn't have this power. Play as ${list} to use it.`;
  }
  if (WR.rule('announceAdvancements')) toast(`🏆 ${title}`, `${text} Power unlocked: ${name}. ${how} (${unlocked.size} of ${CHALLENGES.length} unlocked)`);
  refreshMenuAchievements();
}

// Has a challenge been done?
function challengeDone(ch) {
  if (ch.type === 'window') {
    const now = performance.now() / 1000;
    let sum = 0;
    for (const [ts, amount] of recent[ch.stat] || []) if (now - ts <= ch.secs) sum += amount;
    return sum >= ch.goal;
  }
  const v = ch.type === 'race' ? runBest[ch.stat] : stats[ch.stat];
  if (v === undefined) return false;
  if (ch.type === 'race' && runTime > ch.secs) return false;
  return ch.lower ? v <= ch.goal : v >= ch.goal;
}

// Check every challenge that counts this stat.
function checkChallenges(stat) {
  for (const ch of CHALLENGES) {
    if (ch.stat === stat && !unlocked.has(ch.power) && challengeDone(ch)) unlockPower(ch.power, ch.title, `${ch.text}. ${ch.joke}`);
  }
}

// Count something that happened, then check the challenges that count it.
function record(stat, amount = 1) {
  if (gamemode === 'creative') return;   // Creative doesn't count, like Minecraft's achievements
  Modes.onStat(stat, amount);
  K10.onStat(stat, amount);               // jobs and group quests
  stats[stat] = (stats[stat] || 0) + amount;
  const now = performance.now() / 1000;
  const list = recent[stat] || (recent[stat] = []);
  list.push([now, amount]);
  while (list.length && now - list[0][0] > 300) list.shift();
  statsDirty = true;
  checkChallenges(stat);
}

// Keep the best (highest or lowest) value of a stat, ever and since pressing Play.
function recordBest(stat, value, lower) {
  if (gamemode === 'creative') return;
  const better = (a, b) => (b === undefined || (lower ? a < b : a > b));
  if (better(value, stats[stat])) { stats[stat] = value; statsDirty = true; }
  if (better(value, runBest[stat])) runBest[stat] = value;
  checkChallenges(stat);
}

// Something happened, like 'kill' + 'zombie'. Count it towards the challenges.
function fire(kind, value) { record(`${kind}:${value}`); }

// ---------- tools ----------
// Blocks that need a pickaxe, and the lowest pickaxe tier (1 wood, 2 stone, 3 iron, 4 diamond).
// Without it a block breaks very slowly and drops nothing, like in Minecraft.
const NEEDS_PICKAXE = {
  [B.STONE]: 1, [B.COBBLE]: 1, [B.COAL]: 1, [B.REDSTONE_ORE]: 1,
  [B.IRON]: 2,
  [B.DIAMOND]: 3,
  [B.GOLD_ORE]: 3,                     // gold needs an iron pickaxe
  [B.FURNACE]: 1, [B.FURNACE_LIT]: 1,
  [B.CRYSTAL_ORE]: 3,                  // Crystal Ore needs an iron pickaxe or better
  [B.DEEPSLATE]: 1, [B.COBBLED_DEEPSLATE]: 1, [B.DEEPSLATE_BRICKS]: 1, [B.DEEPSLATE_TILES]: 1,
  [B.NETHERRACK]: 1, [B.NETHER_BRICKS]: 1, [B.NETHER_QUARTZ_ORE]: 1,
  [B.STONE_BRICKS]: 1, [B.END_STONE]: 1, [B.PRISMARINE]: 1, [B.MOSSY_BRICKS]: 1,
  [B.OBSIDIAN]: 4,                     // only a diamond pickaxe breaks obsidian
  ...SX.NEEDS,
  ...FORGE_NEEDS,
  ...K1_NEEDS,
  ...K8_NEEDS,
  ...BED_NEEDS,                        // the Bedrock Portal Frame
  ...PLAT_NEEDS,
  ...K10_NEEDS,
  ...TOOL_NEEDS,                       // anvil, grindstone, smoker, blast furnace, stonecutter, ender chest                         // emerald ore, prismarine bricks, iron and emerald blocks...
  [B.COPPER_ORE]: 2,
  [B.ANCIENT_DEBRIS]: 4,               // a diamond pickaxe or better
  [B.BEDROCK]: 5,                      // only a Netherite Pickaxe (see fighting.js, canBreakUnbreakable)
  ...Object.fromEntries([B.TERRA_RED, B.TERRA_ORANGE, B.TERRA_YELLOW, B.TERRA_WHITE, B.BASALT, B.CALCITE, B.AMETHYST_BLOCK,
    B.BUDDING_AMETHYST, B.AMETHYST_CLUSTER, B.CRYSTAL_BLUE, B.CRYSTAL_PINK, B.DRIPSTONE, B.STALAGMITE, B.STALACTITE,
    B.PACKED_ICE, B.MOON_ROCK, B.MOON_CHEESE_ORE, B.MOON_PANEL, B.MOON_PORTAL_FRAME, B.SHIP_CANNON, ...COPPER_STAGES].map(id => [id, 1])),
};
const PICKAXE_NAMES = ['', 'Wooden Pickaxe', 'Stone Pickaxe', 'Iron Pickaxe', 'Diamond Pickaxe', 'Netherite Pickaxe'];
// What each other tool is good at.
const AXE_BLOCKS = new Set([B.WARDROBE, B.BAMBOO, B.MUSH_STEM, B.MUSH_RED, B.MUSH_BROWN, B.WOOD, B.PLANKS, B.CRAFTING, B.CARTOGRAPHY, B.FLETCHING, B.CHEST, B.BOOKSHELF, B.BARREL, B.LEVER_OFF, B.LEVER_ON, B.DARK_PLANKS]);
const SHOVEL_BLOCKS = new Set([B.MOON_DUST, B.MYCELIUM, B.FROSTING, B.CHOCOLATE, B.MOSS, B.GRASS, B.DIRT, B.SAND, B.SNOW, B.GRAVEL, B.SOUL_SAND, B.FARMLAND]);
const heldTool = () => (inv[slot] ? (MF.isMatItem(inv[slot].id) ? MF.toolOfStack(inv[slot]) : toolOf(inv[slot].id)) : null);      // Material Forge tools take their tier from the block
// Melee damage of what is in your hand (Minecraft numbers: fist 1, swords 4-8, axes 3-7, Battle Axes 5-9) with Sharpness.
// `crit` (falling) makes it x1.5. Strength and powers are multiplied in by the caller.
const meleeBase = (crit = true) => {
  const s = inv[slot], t = heldTool(), k = t && (t.kind === 'sword' || t.kind === 'axe');
  const hit = (s && MF.isMatItem(s.id) ? MF.weaponDamageOf(s) : BAL.weaponDamage(s ? s.id : 0, t)) + (k ? F.sharpnessBonus(s) : 0);      // a Material Forge weapon: from its block, capped by balance.js
  return hit * (crit ? BAL.critMul(player.body.onGround, player.body.vel.y, !player.flying) : 1);
};
const swingTime = () => BAL.swingCooldown(inv[slot] ? inv[slot].id : 0, heldTool());

// How long a block takes to break with what's in your hand, and whether it drops anything.
const ORE_BLOCKS = new Set(['COAL', 'IRON', 'DIAMOND', 'REDSTONE_ORE', 'GOLD_ORE', 'COPPER_ORE', 'CRYSTAL_ORE', 'NETHER_QUARTZ_ORE', 'ANCIENT_DEBRIS']
  .map(k => B[k]).filter(v => v !== undefined));

function mineInfo(id) {
  const tool = heldTool();
  const need = NEEDS_PICKAXE[id] || 0;
  let time = (BLOCKS[id].hard || 1) * MINE_BASE;
  if (ORE_BLOCKS.has(id)) time *= 1.5;               // ores are slow to mine on purpose
  let drops = true;
  const tier = tool ? tool.tier : 0;
  const right = tool && ((tool.kind === 'pickaxe' && (need || id === B.SMITHING)) ||
    (tool.kind === 'axe' && AXE_BLOCKS.has(id)) || (tool.kind === 'shovel' && SHOVEL_BLOCKS.has(id)));
  if (id === B.BEDROCK && dimension() === 'bedrock') time = Math.min(time, 3);        // the whole Bedrock Dimension is bedrock: quick enough with a Netherite Pickaxe
  if (need && !(tool && tool.kind === 'pickaxe' && tier >= need)) { time *= 5; drops = false; }
  else if (right) time /= (1 + tier * 0.5) * F.efficiencyMul(inv[slot]);          // better tools are faster (and Efficiency)
  return { time, drops, need };
}

// ---------- inventory ----------
// What a broken block gives you. 0 means nothing.
const isOre = id => id === B.GOLD_ORE || id === B.CRYSTAL_ORE || id === B.COAL || id === B.IRON || id === B.DIAMOND || id === B.REDSTONE_ORE || id === B.NETHER_QUARTZ_ORE || SX.isOre(id);

// What the ground and the armour do to walking: { speed, slip }. A Speedy block is 1.3 times faster; honey armour is slower; ice armour slides.
function groundEffects() {
  const sp = MF.wornSpecials(loadout.armor);
  let speed = sp.slow, slip = sp.slip;
  const b = player.body;
  if (b.onGround) {
    const e = EX.blockEnchants(getData(Math.floor(b.pos.x), Math.floor(b.pos.y - 0.1), Math.floor(b.pos.z)));
    if (e && e.speedy) speed *= EX.SPEEDY_MUL;
  }
  const boots = loadout.armor[3];
  if (boots && F.enchLevel(boots, 'depth_strider') && getBlock(Math.floor(b.pos.x), Math.floor(b.pos.y + 0.5), Math.floor(b.pos.z)) === B.WATER) speed *= 1 + 0.15 * F.enchLevel(boots, 'depth_strider');
  if (boots && F.enchLevel(boots, 'soul_speed') && getBlock(Math.floor(b.pos.x), Math.floor(b.pos.y - 0.1), Math.floor(b.pos.z)) === B.SOUL_SAND) speed *= 1 + 0.15 * F.enchLevel(boots, 'soul_speed');
  return { speed, slip };
}

// Walking speed: slippery ground (Slippery World) slides toward the wanted speed instead of jumping to it.
function slideTo(body, tx, tz, dt, slip = false) {
  const k = mods.slippery || slip ? Math.min(1, dt * 1.2) : 1;
  body.vel.x += (tx - body.vel.x) * k;
  body.vel.z += (tz - body.vel.z) * k;
}

function dropOf(id) {
  const machine = M.dropOf(id);
  if (machine !== undefined) return machine;
  const struct = SX.dropOf(id);
  if (struct !== undefined) return struct;
  const built = Build.dropOf(id);
  if (built !== undefined) return built;
  switch (id) {
    case B.GRASS: return B.DIRT;
    case B.STONE: return B.COBBLE;
    case B.DEEPSLATE: return B.COBBLED_DEEPSLATE;
    case B.ANCIENT_CHEST: case B.RUINED_CHEST: case B.MYTHIC_CHEST: case B.LAIR_CHEST: return B.CHEST;
    case B.GRAVEL: return Math.random() < 1 / 3 ? I.FLINT : B.GRAVEL;     // flint about 1 time in 3
    case B.NETHER_QUARTZ_ORE: return I.QUARTZ;
    case B.COAL: return I.COAL;
    case B.MOON_CHEESE_ORE: return I.MOON_CHEESE;
    case B.DIAMOND: return I.DIAMOND;
    case B.CRYSTAL_ORE: return I.CRYSTAL;
    case B.WIZARD_CHEST: return B.CHEST;
    case B.IRON: return I.RAW_IRON;
    case B.GOLD_ORE: return I.RAW_GOLD;
    case B.GLASS: return 0;                                  // glass breaks
    case B.FARMLAND: return B.DIRT;
    case B.FURNACE_LIT: return B.FURNACE;
    case B.SUSPICIOUS_SAND: return B.SAND;                   // (brush it first to find the treasure)
    case B.SUSPICIOUS_GRAVEL: return B.GRAVEL;
    case B.REDSTONE_ORE: return I.REDSTONE;
    case B.COPPER_ORE: return I.RAW_COPPER;
    case B.AMETHYST_CLUSTER: case B.BUDDING_AMETHYST: return I.AMETHYST_SHARD;
    case B.MYCELIUM: return B.DIRT;
    case B.END_PORTAL_FRAME_EYE: return B.END_PORTAL_FRAME;     // (Creative only: the frames can't be broken in Survival)
    case B.LEAVES: return Math.random() < 0.05 ? I.APPLE : 0;            // now and then an apple (horses like them)
    case B.CHORUS_PLANT: case B.CHORUS_FLOWER: return I.CHORUS_FRUIT;                 // chorus plants drop Chorus Fruit
    case B.END_CITY_CHEST: case B.END_SHIP_CHEST: return B.CHEST;
    case B.WATER: case B.LAVA: case B.NETHER_PORTAL: case B.MOON_PORTAL: case B.END_PORTAL: case B.END_GATEWAY: return 0;
    case B.UPSIDE_PORTAL: case B.DREAM_PORTAL: case B.CRYSTAL_PORTAL: case K8_B.TIME_PORTAL: case B.BEDROCK_PORTAL: return 0;
    case B.BEDROCK: return gamemode === 'creative' ? id : dimension() === 'bedrock' ? I.BEDROCK_SHARD : 0;     // a Netherite Pickaxe breaks it, but it gives nothing (a Bedrock Shard in the Bedrock Dimension)
    case B.GLOWING_BEDROCK: case B.BEDROCK_BRICKS: return gamemode === 'creative' ? id : dimension() === 'bedrock' ? I.BEDROCK_SHARD : 0;
    case PLAT_B.PLATFORM_PORTAL: return 0;
    default: return id;
  }
}

// Everything a broken block gives you, as a list of item ids: its own drop (if `gives`), seeds from grass, the
// harvest from a crop, and whatever was left inside a furnace (you always get that back).
function blockDrops(id, x, y, z, gives) {
  const out = [];
  out.push(...Tg.brokenDrops(id, x, y, z));                       // the disc in a jukebox, the book on a lectern
  out.push(...K6.drops(id, x, y, z, gives));                      // what was in a fridge or shop counter; rice, corn, lemons, cocoa from plants
  if (TL.isAnyFurnace(id) || id === B.ELECTRIC_FURNACE) {
    const f = S.furnaceAt(dimension(), x, y, z);
    if (f) for (const s of f.slots) if (s) for (let n = 0; n < s.count; n++) out.push(s.id);
    S.removeFurnace(dimension(), x, y, z);
  }
  if (!gives) return out;
  if (S.cropOfBlock(id)) {
    for (const [item, n] of S.cropDrops(id)) for (let k = 0; k < n; k++) out.push(item);
    return out;
  }
  const d = dropOf(id);
  if (d) out.push(d);
  out.push(...Store.extraDrops(id));                       // More Ores: gems in stone
  if (id === B.GRASS) {                                    // grass sometimes gives seeds, and now and then a carrot or a potato
    const r = Math.random();
    if (r < 0.12) out.push(I.WHEAT_SEEDS); else if (r < 0.15) out.push(I.CARROT); else if (r < 0.18) out.push(I.POTATO);
  }
  return out;
}

// `extra` is for items that must stay apart, like a Map (each has its own picture): { mid }.
function addItem(id, extra) {
  fire('item', id);
  const plain = !extra || Object.keys(extra).every(k => k === 'ench' || k === 'mat');       // enchanted blocks stack with the same enchantments
  if (plain && !UNSTACKABLE.has(id)) for (const s of inv) if (s && s.id === id && !s.mid && s.count < STACK && EX.sameKind(s, { id, ...extra })) { s.count++; return true; }
  const empty = inv.findIndex(s => !s);
  if (empty < 0) return false;
  inv[empty] = { id, count: 1, ...extra };
  return true;
}

function consumeSelected() {
  const s = inv[slot];
  if (!s) return;
  s.count--;
  if (s.count <= 0) inv[slot] = null;
}

// Q (Minecraft keys): drop one of the held item in front of you (Ctrl+Q: the whole stack). Anyone nearby can pick it up.
// Items with extra details (enchantments, wear, a Material Forge material, a map) are kept: they can not be dropped yet.
function dropHeld(all) {
  const st = inv[slot];
  if (!st || player.dead || spectating()) return;
  if (Object.keys(st).some(k => k !== 'id' && k !== 'count')) { toast('🖐️ Keep it safe', 'This special item cannot be dropped. Put it in a chest instead.'); return; }
  const n = all ? st.count : 1, d = lookDir(), e = eyePos();
  M.spawnItem(st.id, n, e.x + d.x * 0.6, e.y - 0.4, e.z + d.z * 0.6, d.x * 3.5, d.y * 3.5 + 1.5, d.z * 3.5);
  st.count -= n;
  if (st.count <= 0) inv[slot] = null;
}
// F (Minecraft keys): swap the held item with the off-hand (the slot next to the armour).
function swapOffhand() {
  if (player.dead || spectating() || (!inv[slot] && !loadout.off)) return;
  if (!RSR.canShield()) { toast('💨 No left arm', 'No shield or off-hand without your left arm.'); return; }
  [inv[slot], loadout.off] = [loadout.off, inv[slot]];
  toast('🖐️ Off-hand', loadout.off ? `${MF.stackName(loadout.off) || itemName(loadout.off.id)} is in your off-hand.` : 'Your off-hand is empty.');
}

// What the rides-and-pets code can use from the game.
const petCtx = {
  get scene() { return scene; },
  player,
  held: () => inv[slot],
  consume: () => { if (gamemode !== 'creative') consumeSelected(); },
  addItem: id => addItem(id),
  takeItem: id => {                       // remove one of an item from anywhere in the inventory
    const i = inv.findIndex(s => s && s.id === id);
    if (i < 0) return false;
    if (--inv[i].count <= 0) inv[i] = null;
    return true;
  },
  toast: (t, x) => toast(t, x),
  heal: n => heal(n),
  coins: (n, why) => Modes.giveCoins(n, why),                          // ice cream van (k7fx.js)
  rocket: () => XF.Rides.use(I.ROCKET_SHIP, null, lookDir()),          // space shuttle blast-off (k7fx.js)
  dim: () => dimension(),
  night: () => dayTime > 0.5,
  canHatch: () => endDefeated || !!(world && world.cheats),
  setBlock: (x, y, z, id) => { changeBlock(x, y, z, id); rebuildMesh(); },
  // the Robot Miner mined this ore: give its drop to the player. Returns the item's name.
  mineBlock: (x, y, z) => {
    const id = getBlock(x, y, z);
    changeBlock(x, y, z, 0);
    rebuildMesh();
    const drop = dropOf(id);
    if (drop && addItem(drop)) return itemName(drop);
    return null;
  },
};

// What the gadgets (paintbrush, rays, portal gun, camera, megaphone...) can use from the game.
const gadgetCtx = {
  held: () => inv[slot],
  inv: () => inv,
  gamemode: () => gamemode,
  toast: (t, x) => toast(t, x),
  raycast: (o, d, r) => raycast(o, d, r),
  eyePos: () => eyePos(),
  lookDir: () => lookDir(),
  rightFlat: () => rightFlat(),
  reach: () => REACH,
  sneaking: () => !!(keys.ShiftLeft || keys.ShiftRight),
  body: () => player.body,
  player: () => player,
  dimension: () => dimension(),
  getBlock: (x, y, z) => getBlock(x, y, z),
  getData: (x, y, z) => getData(x, y, z),
  setDecor: (x, y, z, d) => setDecor(x, y, z, d),
  isOre: id => isOre(id),
  changeBlock: (x, y, z, id) => changeBlock(x, y, z, id),
  rebuild: () => rebuildMesh(),
  collides: (px, py, pz, x, y, z) => px + HALF > x && px - HALF < x + 1 && pz + HALF > z && pz - HALF < z + 1 && py + PLAYER_H > y && py < y + 1,
  heal: n => heal(n),
  addItem: id => addItem(id),
  takeItem: id => crCtx.takeItem(id),
  countItem: id => crCtx.countItem(id),
  refreshSize: () => refreshMods(true),
  goHome: () => respawn(true),                       // the Magic Mirror: your bed, or the world spawn
  openChat: prefix => openChat(prefix),
  // pause the game while a screen of ours is open; the function it returns carries on
  pauseFor: () => {
    chatOpen = true;
    for (const k of Object.keys(keys)) keys[k] = false;
    mouseLeft = false;
    document.exitPointerLock();
    $('clickHint').style.display = 'none';
    return () => { chatOpen = false; resume(); };
  },
};

// What K3 weapons and armour (k3.js) can use from the game.
const k3Ctx = {
  held: () => inv[slot], gamemode: () => gamemode, toast: (t, x) => toast(t, x), active: () => active() && !screen,
  eyePos: () => eyePos(), lookDir: () => lookDir(), body: () => player.body, player: () => player, dimension: () => dimension(),
  worn: () => loadout.armor, mouseRight: () => mouseRight,
  takeItem: id => crCtx.takeItem(id),
  wearHeld: n => { const st = inv[slot]; if (st && gamemode !== 'creative' && F.wear(st, n)) { inv[slot] = null; toast('💥 It broke!', 'Craft a new one.'); } },
};

// What the creatures (fish, frogs, allays, bees, mermaids, buckets...) can use from the game.
const crCtx = {
  get scene() { return scene; },
  player,
  held: () => inv[slot],
  consume: () => { if (gamemode !== 'creative') consumeSelected(); },
  addItem: id => addItem(id),
  takeItem: id => {                       // remove one of an item from anywhere in the inventory
    const i = inv.findIndex(s => s && s.id === id);
    if (i < 0) return false;
    if (--inv[i].count <= 0) inv[i] = null;
    return true;
  },
  countItem: id => inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
  // the held item turns into another (a bucket fills up): one of a stack changes, the rest stay
  swapHeld: id => {
    const s = inv[slot];
    if (!s || s.count <= 1) { inv[slot] = { id, count: 1 }; return; }
    s.count--;
    if (!addItem(id)) toast('🎒 Inventory full', 'The bucket was left behind.');
  },
  toast: (t, x) => toast(t, x),
  inventory: () => inv,                   // the monkey picks a plain item from here (animals.js)
  takeSlot: i => { const st = inv[i]; if (!st) return 0; const id = st.id; if (--st.count <= 0) inv[i] = null; return id; },
  openBook: () => openAnimalBook(),
  hurt: (n, from) => { damage(n); knockPlayer(from, 4); },
  dim: () => dimension(),
  night: () => dayTime > 0.5,
  peaceful: () => settings.difficulty === 'Peaceful',
  setBlock: (x, y, z, id) => { changeBlock(x, y, z, id); rebuildMesh(); },
  attackDamage: () => meleeBase() * fx.strMul(),
};

// What the Mythic Companions (companions.js) can use from the game.
const compCtx = {
  get scene() { return scene; },
  player,
  held: () => inv[slot],
  consume: () => { if (gamemode !== 'creative') consumeSelected(); },
  toast: (t, x) => toast(t, x),
  heal: n => heal(n),
  hurt: (n, from) => { damage(n); knockPlayer(from, 4); },
  dim: () => dimension(),
  peaceful: () => settings.difficulty === 'Peaceful',
  sneaking: () => !!(keys.ShiftLeft || keys.ShiftRight),
  enemies: () => enemyPlayers(),                         // only in a manhunt or Team Battle, and never your teammates
  myTeam: () => { const t = Modes.teamBattle(); return (t && t.team && t.team()) || ''; },
  hitPlayer: (peer, dmg) => hitPlayer(peer, dmg),
  pause: () => gadgetCtx.pauseFor(),
  noFight: () => !!(world && world.cl),                  // Classic Minecraft rules: companions do not fight
};

// What the K2 traps (trapgame.js) can use from the game.
const trapCtx = {
  get scene() { return scene; },
  player, eye: () => eyePos(), look: () => lookDir(), dim: () => dimension(),
  set: (x, y, z, id) => changeBlock(x, y, z, id), rebuild: () => rebuildMesh(),
  toast: (t, x) => toast(t, x), chat: text => chatLines([text]),
  addItem: id => addItem(id), consume: () => consumeSelected(), gamemode: () => gamemode,
  sneaking: () => !!(keys.ShiftLeft || keys.ShiftRight),
  hurt: (n, from) => { if (JR.teamTrap(from)) return; damage(n, 'trap', from); },      // a Trapper's traps do not hurt their team
  teleport: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  enemies: () => enemyPlayers(), hitPlayer: (peer, dmg) => hitPlayer(peer, dmg),
  remotePlayers: () => R2.playerPresence(MP.players(), dimension()),
  myId: () => { try { return Friends.myId() || ''; } catch (e) { return ''; } },
  myTeam: () => { const t = Modes.teamBattle(); return (t && t.team && t.team()) || ''; },
  isFriend: id => { try { return Friends.isFriend(id); } catch (e) { return false; } },
  snowFight: () => Modes.snowFightOn(),
  anyInput: () => mouseLeft || mouseRight || Object.values(keys).some(Boolean),
  health: () => player.health,
  share: (x, y, z, id) => MP.sendBlock(x, y, z, id, dimension(), getData(x, y, z)),
};

// What Overmon (overmon.js) can use from the game.
const ovCtx = {
  get scene() { return scene; },
  player,
  held: () => inv[slot],
  addItem: id => addItem(id),
  takeItem: id => crCtx.takeItem(id),
  countItem: id => crCtx.countItem(id),
  toast: (t, x) => toast(t, x),
  dim: () => dimension(),
  storm: () => getWeather().kind === 'thunder',
  health: () => player.health,
  dead: () => !!player.dead,
  sneaking: () => !!(keys.ShiftLeft || keys.ShiftRight),
  pause: () => gadgetCtx.pauseFor(),
  noFight: () => !!(world && world.cl),                  // Classic Minecraft rules: no Overmon battles or squad fights
  // squad orders (Battle!, Mine!)
  raycast: (o, d, r) => raycast(o, d, r),
  raycastPlayers: (o, d, r) => MP.raycastPlayers(o, d, r),
  enemyPlayers: () => enemyPlayers(),
  hitPlayer: (peer, dmg) => hitPlayer(peer, dmg),
  isFriend: peer => { const o = MP.players().find(p => p.peer === peer); return !!o && Friends.isFriend(o.fid); },
  needTier: id => NEEDS_PICKAXE[id] || 0,
  unbreakable: id => UNBREAKABLE.has(id),
  minable: id => !!id && !!BLOCKS[id] && id !== B.WATER && id !== B.LAVA && id !== B.NETHER_PORTAL && id !== B.END_PORTAL && !hasData(id),
  mineBlock: (x, y, z) => petCtx.mineBlock(x, y, z),
  // Overmon Orbs in the bag
  inventory: () => inv,
  cursor: () => cursorItem,
  addStack: stack => { const i = inv.findIndex(s => !s); if (i < 0) return false; inv[i] = stack; return true; },
  // Overmon Keepers, "Show me" arrows and trading with players
  day: () => dayCount,
  tp: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  arrow: (x, z) => arrowTo(x, z),
  players: () => MP.players(),
  sendGm: m => MP.sendGame(m),
};

// What the magic (k8.js) can use from the game.
K8.init({
  get scene() { return scene; },
  player, get fx() { return fx; },
  held: () => inv[slot],
  gamemode: () => gamemode,
  toast: (t, x) => toast(t, x),
  consume: () => consumeSelected(),
  addItem: id => addItem(id),
  takeItem: id => crCtx.takeItem(id),
  countItem: id => crCtx.countItem(id),
  itemName: id => itemName(id),
  heal: n => heal(n),
  day: () => dayCount,
  sneaking: () => !!(keys.ShiftLeft || keys.ShiftRight),
  eyePos: () => eyePos(),
  lookDir: () => lookDir(),
  tp: (x, y, z) => commandCtx.tp(x, y, z),
  setScale: (lvl, secs) => Gadgets.setScale(lvl, secs),
  locate: kind => commandCtx.locateStructure(kind),
  hasPet: kind => PET_KEYS.includes(kind),
  summonPet: (kind, x, y, z) => Pets.summon(scene, kind, { x, y, z }),
  removePet: p => Pets.removePetNow(p),
});

// The Animal Book (animalbook.js): the animals you have seen. Key J, the touch button or /animals book.
function openAnimalBook() { AnimalBook.toggle({ seen: () => Animals.seenSet(), pause: () => gadgetCtx.pauseFor() }); }

// Click a slot in any grid (inventory or crafting). Picks up, puts down, merges or swaps.
function clickIn(arr, i) {
  const a = arr[i];
  if (!cursorItem) {
    if (a) { cursorItem = a; arr[i] = null; }
  } else if (!a) {
    arr[i] = cursorItem; cursorItem = null;
  } else if (EX.sameKind(a, cursorItem) && a.count < STACK && !UNSTACKABLE.has(a.id)) {
    const t = Math.min(STACK - a.count, cursorItem.count);
    a.count += t;
    cursorItem.count -= t;
    if (cursorItem.count <= 0) cursorItem = null;
  } else {
    [arr[i], cursorItem] = [cursorItem, a];
  }
  renderScreen();
}

// Right click a slot: with an empty hand pick up half the stack; holding something, put down just one.
// (This is how you spread a stack over a recipe, like the 8 cobblestone of a furnace.)
let screenOpenedAt = 0;               // the right click that opens a screen must not also click a slot under the pointer
function rightClickIn(arr, i, accepts) {
  if (performance.now() - screenOpenedAt < 400) return;
  const a = arr[i];
  if (!cursorItem) {
    if (a) {
      const take = Math.ceil(a.count / 2);
      cursorItem = { ...a, count: take };
      a.count -= take;
      if (a.count <= 0) arr[i] = null;
    }
  } else if (!accepts || accepts(cursorItem.id)) {
    if (!a) { arr[i] = { ...cursorItem, count: 1 }; cursorItem.count--; }
    else if (EX.sameKind(a, cursorItem) && a.count < STACK && !UNSTACKABLE.has(a.id)) { a.count++; cursorItem.count--; }
    if (cursorItem.count <= 0) cursorItem = null;
  }
  renderScreen();
}

// Take the result of the current recipe.
function takeOutput() {
  const size = STATION_SIZE[screen];
  const recipe = findRecipe(craft.map(c => (c ? c.id : 0)), size, screen);
  if (!recipe) return;
  if (!hasRoomFor(inv, recipe.out[0], recipe.out[1], STACK, UNSTACKABLE.has(recipe.out[0]))) { toast('🎒 Inventory full', 'Make some room first.'); return; }      // big crafts (1 Void Block makes 64) never lose items
  const kept = recipe.upgrade ? F.upgradeExtras(craft.find(c => c && c.id === recipe.upgrade[0]), recipe.upgrade[1]) : null;
  for (let i = 0; i < craft.length; i++) {
    if (craft[i]) {
      craft[i].count--;
      if (craft[i].count <= 0) craft[i] = null;
    }
  }
  const [id, n] = recipe.out;
  for (let k = 0; k < n; k++) addItem(id, id === I.MAP ? { mid: newMapId() } : kept && Object.keys(kept).length ? kept : undefined);
  fire('craft', id);
  if (FURNITURE.includes(id)) fire('craft', 'furniture');
  renderScreen();
}

const iconURLs = {};
function iconURL(id) {
  if (!iconURLs[id]) iconURLs[id] = itemIcon(id).toDataURL();
  return iconURLs[id];
}

// Material Forge pieces are tinted with the colour of the block they are made of.
function stackIconURL(it) {
  if (!MF.isMatItem(it.id) || it.mat === undefined) return iconURL(it.id);
  const tint = MF.iconColor(it), key = `${it.id}:${tint}`;
  if (!iconURLs[key]) iconURLs[key] = itemIcon(it.id, tint).toDataURL();
  return iconURLs[key];
}

function setSlot(el, item) {
  const img = el.querySelector('img'), em = el.querySelector('em');
  if (item) {
    const url = stackIconURL(item);
    if (img.dataset.src !== url) { img.src = url; img.dataset.src = url; }
    img.hidden = false;
    em.textContent = item.count > 1 ? item.count : WANDS[item.id] ? (item.left ?? WAND_USES) : '';
    el.title = [item.carry ? carryLabel(item.carry) : item.name || MF.stackName(item) || itemName(item.id), ...F.enchantLines(item), item.bundle ? `Bundle: ${TL.bundleCount(item)}/${TL.BUNDLE_MAX}` : '', F.hasDurability(item.id, item) ? `Durability ${F.durOf(item)}/${F.maxDurability(item.id, item)}` : MF.isMatArmour(item.id) && item.mat !== undefined && F.armorOfStack(item).unbreakable ? 'Unbreakable' : '', ...(MF.isMatItem(item.id) && item.mat !== undefined && MF.matStats(item.mat) && MF.matStats(item.mat).special ? [MF.matStats(item.mat).special.text] : [])].filter(Boolean).join('\n');   // the name shows when the mouse rests on the slot
    el.classList.toggle('ench', !!item.ench);         // enchanted: a purple shimmer
    setDurBar(el, item);
  } else {
    el.classList.remove('ench');
    setDurBar(el, null);
    el.title = '';
    img.hidden = true;
    img.dataset.src = '';
    em.textContent = '';
  }
}

// A thin bar under a worn tool, armour piece, bow or shield: green, then yellow, then red.
function setDurBar(el, item) {
  let bar = el.querySelector('.dur');
  const max = item ? F.maxDurability(item.id, item) : 0;
  if (!max || item.dur === undefined || item.dur >= max) { if (bar) bar.hidden = true; return; }
  if (!bar) { bar = document.createElement('u'); bar.className = 'dur'; bar.appendChild(document.createElement('b')); el.appendChild(bar); }
  const f = Math.max(0, item.dur / max);
  bar.hidden = false;
  bar.firstChild.style.width = `${Math.round(f * 100)}%`;
  bar.firstChild.style.background = f > 0.5 ? '#4cd137' : f > 0.2 ? '#f5c518' : '#e84118';
}

function makeSlot(onClick, onRightClick) {
  const el = document.createElement('div');
  el.className = 'slot';
  el.innerHTML = '<img alt=""><em></em>';
  if (onClick) el.addEventListener('click', onClick);
  if (onRightClick) el.addEventListener('contextmenu', e => { e.preventDefault(); onRightClick(); });
  return el;
}

function renderHotbar() {
  const bar = $('hotbar');
  for (let i = 0; i < 9; i++) {
    const el = bar.children[i];
    setSlot(el, inv[i]);
    el.classList.toggle('sel', i === slot);
    const wandCd = inv[i] && WANDS[inv[i].id] ? player.cd[`wand:${inv[i].id}`] || 0 : 0;   // a wand shows its cooldown
    if (wandCd > 0) el.querySelector('em').textContent = `${Math.ceil(wandCd)}s`;
    el.style.opacity = wandCd > 0 ? '0.5' : '';
  }
}

function buildCraftGrid(size, cells = size * size) {
  const grid = $('craftGrid');
  grid.innerHTML = '';
  grid.style.gridTemplateColumns = `repeat(${size}, 40px)`;
  for (let i = 0; i < cells; i++) grid.appendChild(makeSlot(() => clickIn(craft, i), () => rightClickIn(craft, i)));
  $('craftOut').onclick = takeOutput;
}

// The furnace that is open, or null (it was broken, or no screen is open).
const currentFurnace = () => (openFurnace ? S.furnaceFor(dimension(), ...openFurnace) : null);

// Click one of the furnace's slots: 0 input, 1 fuel, 2 output. Only things that smelt go in the input, only fuel
// in the fuel slot, and the output is take-only.
function clickFurnace(i) {
  const f = currentFurnace();
  if (!f) return;
  if (i === 2) {
    const out = f.slots[2];
    if (out && !cursorItem) { cursorItem = out; f.slots[2] = null; }
    else if (out && cursorItem.id === out.id && cursorItem.count + out.count <= STACK) { cursorItem.count += out.count; f.slots[2] = null; }
  } else {
    const ok = id => (i === 0 ? !!S.SMELTS[id] : !!S.FUELS[id]);
    if (cursorItem && !ok(cursorItem.id)) { toast(i === 0 ? '🔥 Not for smelting' : '🔥 Not a fuel', i === 0 ? 'Try ore, sand, raw meat, a potato or a log.' : 'Try coal, charcoal, wood, planks or a blaze rod.'); return; }
    clickIn(f.slots, i);
  }
  renderScreen();
}

function renderFurnace() {
  const f = currentFurnace();
  if (!f) return;
  setSlot($('fIn'), f.slots[0]);
  setSlot($('fFuel'), f.slots[1]);
  setSlot($('fOut'), f.slots[2]);
  $('fArrowFill').style.width = `${Math.round(100 * f.cook / S.SMELT_TIME)}%`;
  $('fFlameFill').style.height = f.burnMax > 0 ? `${Math.round(100 * f.burn / f.burnMax)}%` : '0%';
}

// Show or hide the open screen and redraw it.
// The Recipe Book (F): what it needs from the game. `near` looks for a station block within reach.
let bookShown = false;
const bookCtx = {
  inv, get bookKey() { return kmap().book; },
  iconURL: id => { if (!iconURLs[id]) iconURLs[id] = itemIcon(id).toDataURL(); return iconURLs[id]; },
  near: ids => {
    const p = player.body.pos, R = RB.REACH;
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      if (ids.includes(getBlock(Math.floor(p.x) + dx, Math.floor(p.y) + dy, Math.floor(p.z) + dz))) return true;
    }
    return false;
  },
  addItem: id => addItem(id),
  toast: (t, x) => toast(t, x),
  close: () => closeScreen(),
  changed: () => updateHud(),
};

function renderScreen() {
  const overlay = $('inv');
  if (screen === 'book') { overlay.style.display = 'none'; $('cursor').hidden = true; if (!bookShown) { bookShown = true; RB.open(bookCtx); } return; }
  if (bookShown) { bookShown = false; RB.hide(); }
  if (!screen) { overlay.style.display = 'none'; return; }
  overlay.style.display = 'flex';
  const furnaceScreen = screen === 'furnace', enchantScreen = screen === 'enchant', forgeScreen = screen === 'forge', anvilScreen = screen === 'anvil';
  $('screenTitle').textContent = furnaceScreen ? 'Furnace' : STATION_NAME[screen];
  $('craftArea').hidden = furnaceScreen || enchantScreen || forgeScreen || anvilScreen;
  MUI.anvilVisible(anvilScreen);
  $('furnaceArea').hidden = !furnaceScreen;
  $('enchantArea').hidden = !enchantScreen;
  $('forgeArea').hidden = !forgeScreen;

  if (furnaceScreen) {
    renderFurnace();
  } else if (anvilScreen) {
    renderAnvil();
  } else if (enchantScreen) {
    renderEnchant();
  } else if (forgeScreen) {
    renderForge();
  } else {
    const grid = $('craftGrid');
    const box = screen === 'chest';      // chests, hoppers and droppers show their slots in place of the crafting grid
    const size = box ? 3 : STATION_SIZE[screen];   // 2 for the inventory, 3 for tables
    if (box) {
      const cols = craft.length === 27 ? 9 : craft.length === 5 ? 5 : 3;
      if (grid.children.length !== craft.length) buildCraftGrid(cols, craft.length);
    } else if (grid.children.length !== size * size) { buildCraftGrid(size); craft = new Array(size * size).fill(null); }
    $('craftArrow').style.display = $('craftOut').style.display = box ? 'none' : '';
    [...grid.children].forEach((el, i) => setSlot(el, craft[i]));

    const recipe = box ? null : findRecipe(craft.map(c => (c ? c.id : 0)), size, screen);
    setSlot($('craftOut'), recipe ? { id: recipe.out[0], count: recipe.out[1] } : null);
  }

  const invGrid = $('invGrid');
  [...invGrid.children].forEach(el => setSlot(el, inv[Number(el.dataset.i)]));
  [...$('gearCol').children].forEach((el, i) => {            // armour slots and the off-hand
    const item = i < 4 ? loadout.armor[i] : loadout.off;
    setSlot(el, item);
    el.classList.toggle('empty', !item);
    if (!item) el.title = el.dataset.label;
  });

  MUI.renderPanel(panelCtx);                        // the Recipe Book panel beside the crafting grid
  MUI.applyGhost(panelCtx, craft);

  // Creative: a palette of everything, like Minecraft's creative inventory
  const creative = gamemode === 'creative' && screen === 'hand';
  $('creativeArea').hidden = !creative;
  if (creative && !$('creativeGrid').children.length) {
    for (const id of CREATIVE_ITEMS) {
      const el = makeSlot(() => { cursorItem = { id, count: UNSTACKABLE.has(id) ? 1 : STACK }; renderScreen(); });
      setSlot(el, { id, count: 1 });
      $('creativeGrid').appendChild(el);
    }
  }

  const c = $('cursor');
  if (cursorItem) {
    c.hidden = false;
    setSlot(c.querySelector('.slot'), cursorItem);
  } else {
    c.hidden = true;
  }
}

function openScreen(name) {
  if (screen === name) { closeScreen(); return; }
  if (screen) closeScreen();
  screen = name;
  MUI.setGhost(null);
  for (const k of Object.keys(keys)) keys[k] = false;
  mouseLeft = false;
  mouseRight = false;
  screenOpenedAt = performance.now();
  document.exitPointerLock();
  renderScreen();
}

// Open a chest, barrel, hopper or dropper: its slots (a list the machine keeps) take the place of the crafting grid.
function openContainer(slots, title) {
  if (screen) closeScreen();
  STATION_NAME.chest = title;
  screen = 'chest';
  craft = slots;
  for (const k of Object.keys(keys)) keys[k] = false;
  mouseLeft = false;
  document.exitPointerLock();
  $('craftGrid').innerHTML = '';
  renderScreen();
}

// Put a stack back in the inventory, keeping its enchantments, wear and map picture.
function giveBack(s) {
  const extra = F.stackExtras(s);
  for (let n = 0; n < s.count; n++) addItem(s.id, Object.keys(extra).length ? { ...extra } : undefined);
}

// ---------- armour slots, the off-hand and the Enchanting Table ----------
// Click an armour slot (0-3) or the off-hand (4). Armour only goes in its own slot.
function clickGear(i) {
  if (cursorItem && i < 4) {
    const a = F.armorOfStack(cursorItem);
    if (!a || a.slot !== i) { toast('🛡️ Wrong slot', `This slot is for ${F.ARMOR_slotName(i).toLowerCase()}.`); return; }
  }
  if (i < 4) clickIn(loadout.armor, i);
  else { const box = [loadout.off]; clickIn(box, 0); loadout.off = box[0]; }
  renderScreen();
}

// Points of experience at the start of a level, and spending whole levels (the bar keeps its fraction).
const xpAt = L => { let t = 0; for (let i = 0; i < L; i++) t += xpToNext(i); return t; };
function spendLevels(n) {
  const lv = levelInfo(player.xp);
  const to = Math.max(0, lv.level - n);
  player.xp = xpAt(to) + lv.frac * xpToNext(to);
}

function clickEnchantSlot() {
  clickIn(craft, 0);                       // anything can be enchanted now (even a stack of dirt)
}

function renderEnchant() {
  const st = craft[0] || null;
  setSlot($('eSlot'), st);
  const level = levelInfo(player.xp).level;
  const free = gamemode === 'creative';
  const offers = st ? (MCU.isEnchBook(st) ? [] : MCU.isBook(st) ? MCU.bookOffers(enchSeed) : F.enchantOffers(st.id, enchSeed)) : [];
  [...$('eOpts').children].forEach((b, i) => {
    const o = offers[i];
    b.textContent = o ? `${F.enchantName(o.key, o.level)}  (${o.cost} level${o.cost > 1 ? 's' : ''})` : '-';
    b.disabled = !o || (!free && level < o.cost);
  });
  $('eNote').textContent = !st ? 'Put anything in the slot: tools, armour, a Book, or even a stack of blocks.'
    : MCU.isEnchBook(st) ? 'This book is already enchanted. Use an Anvil to put it on an item.'
    : MCU.isBook(st) ? (free ? 'Creative: enchanting is free. A Book becomes an Enchanted Book.' : `A Book becomes an Enchanted Book. You have level ${level}.`)
    : !offers.length ? 'This cannot be enchanted.'
    : free ? 'Creative: enchanting is free.' : `You have level ${level}. Fight monsters and mine ores for more.`;
}

function doEnchant(i) {
  const st = craft[0];
  if (!st) return;
  const book = MCU.isBook(st);
  const o = (book ? MCU.bookOffers(enchSeed) : MCU.isEnchBook(st) ? [] : F.enchantOffers(st.id, enchSeed))[i];
  if (!o) return;
  if (gamemode !== 'creative') {
    if (levelInfo(player.xp).level < o.cost) { toast('✨ Not enough levels', `You need ${o.cost} level${o.cost > 1 ? 's' : ''}.`); return; }
    spendLevels(o.cost);
  }
  if (book) {                              // one Book at a time becomes an Enchanted Book
    const eb = MCU.enchantedBook(o.key, o.level);
    if (st.count <= 1) craft[0] = eb;
    else { st.count--; if (!addItem(eb.id, { ench: eb.ench })) { cursorItem = cursorItem || eb; } }
    enchSeed++;
    toast('✨ Enchanted Book!', F.enchantName(o.key, o.level));
    renderScreen();
    return;
  }
  F.applyEnchant(st, o.key, o.level);
  enchSeed++;
  toast('✨ Enchanted!', `${MF.stackName(st) || itemName(st.id)}${st.count > 1 ? ` x${st.count}` : ''}: ${F.enchantName(o.key, o.level)}`);
  renderScreen();
}

// ---------- the Material Forge ----------
function renderForge() {
  const st = craft[0] || null;
  setSlot($('fSlot'), st);
  const creative = gamemode === 'creative';
  ForgeUI.showForgeOptions($('fOpts'), MF.forgeOptions(st ? st.id : 0, st ? st.count : 0, creative));
  $('fNote').textContent = st && MF.canMake(st.id) ? MF.describeMaterial(st.id) : 'Put any block in the slot (dirt, stone, glass, even Bedrock), then pick what to make.';
}

function doForge(i) {
  const st = craft[0];
  if (!st) return;
  const o = MF.forgeOptions(st.id, st.count, gamemode === 'creative')[i];
  if (!o || !o.ok) { toast('🔨 Material Forge', o ? `You need ${o.need} blocks.` : 'Nothing to make.'); return; }
  const made = MF.makeStack(o.key, st.id);
  if (gamemode !== 'creative') { st.count -= o.need; if (st.count <= 0) craft[0] = null; }
  if (!addItem(made.id, { mat: made.mat })) { toast('🔨 Material Forge', 'Your inventory is full.'); return; }
  toast('🔨 Forged!', MF.stackName(made));
  renderScreen();
}

function openForge() {
  openScreen('forge');
  craft = [null];
  renderScreen();
}

// ---------- the Anvil screen (mcui.js, mcuiui.js) ----------
const anvilCompute = () => MCU.anvilResult(craft[0], craft[1], MUI.anvilName(), gamemode === 'creative');
function renderAnvil() {
  const a = MUI.anvilEls();
  if (!a) return;
  setSlot(a.l, craft[0] || null);
  setSlot(a.r, craft[1] || null);
  const r = anvilCompute();
  setSlot(a.out, r.out && !r.tooExpensive ? r.out : null);
  MUI.paintAnvil(r, levelInfo(player.xp).level);
}
function clickAnvilSlot(i) {
  clickIn(craft, i);
  if (i === 0) MUI.setAnvilName(craft[0] ? craft[0].name || '' : '');
  renderScreen();
}
function takeAnvilOutput() {
  const r = anvilCompute(), level = levelInfo(player.xp).level;
  if (!r.out) return;
  if (r.tooExpensive) { toast('⚒️ Too expensive!', 'Anvil jobs of 40 levels or more are too much. Try a smaller job.'); return; }
  if (!MCU.canTake(r, level)) { toast('⚒️ Not enough levels', `This needs ${r.cost} level${r.cost === 1 ? '' : 's'}. You have ${level}.`); return; }
  if (cursorItem) { toast('⚒️ Hands full', 'Put down what you are holding first.'); return; }
  if (!r.free) spendLevels(r.cost);
  craft[0] = null;
  if (craft[1]) { craft[1].count -= r.use; if (craft[1].count <= 0) craft[1] = null; }
  cursorItem = r.out;
  MUI.setAnvilName('');
  toast('⚒️ Done!', r.note || 'Your item is ready.');
  renderScreen();
}
function openAnvil() {
  STATION_NAME.anvil = 'Repair & Name';
  openScreen('anvil');
  craft = [null, null];
  MUI.setAnvilName('');
  renderScreen();
}

// The Recipe Book panel: what it needs from the game. Clicking a recipe fills the crafting grid from the inventory.
const panelCtx = {
  inv, iconURL, screen: () => screen, hasGrid: s => !!STATION_SIZE[s], refresh: () => renderScreen(),
  fill: (e, all) => {
    const r = MCU.autoFill(e, STATION_SIZE[screen], craft, inv, all);
    if (r.noRoom) toast('📖 No room', 'Your inventory is full.');
    MUI.setGhost(r.ghost);                              // not enough items: a faint picture of where they go
    renderScreen();
  },
};

function openEnchant() {
  openScreen('enchant');
  craft = [null];
  renderScreen();
}

function closeScreen() {
  const wasBox = screen === 'chest';
  screen = null;
  openFurnace = null;
  if (wasBox) $('craftGrid').innerHTML = '';       // what is inside stays in the machine; rebuild the grid next time
  else for (const c of craft) if (c) giveBack(c);
  craft = [];
  if (cursorItem) {
    giveBack(cursorItem);
    cursorItem = null;
  }
  renderScreen();
  resume();
}

// ---------- movement helpers ----------
const forwardFlat = () => new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
const rightFlat = () => new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
// Where the camera points.
function camDir() {
  const cp = Math.cos(player.pitch);
  return new THREE.Vector3(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
}
// Where you are aiming: the camera centre, or in Free Mouse mode the point under the cursor.
function lookDir() {
  if (!freeMode() || !freePlaying || !camera) return camDir();
  camera.updateMatrixWorld();
  const q = camera.quaternion;
  const basis = {
    fwd: new THREE.Vector3(0, 0, -1).applyQuaternion(q).toArray(),
    right: new THREE.Vector3(1, 0, 0).applyQuaternion(q).toArray(),
    up: new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray(),
  };
  const d = Ctl.cursorRayDir(cursor.x, cursor.y, camera.fov, camera.aspect, basis);
  if (!view3) return new THREE.Vector3(d[0], d[1], d[2]);
  // third person: the ray starts at the camera, so aim from the eyes at the point it points to
  const far = camera.position.clone().add(new THREE.Vector3(d[0], d[1], d[2]).multiplyScalar(14));
  return far.sub(eyePos()).normalize();
}
// A block ray with a little aim assist: if the straight line misses, take the nearest block face within a few degrees.
function reachHit(eye, dir, reach) {
  const hit = raycast(eye, dir, reach);
  if (hit || !settings.aimAssist) return hit;
  return Ctl.assistedHit(a => raycast(eye, new THREE.Vector3(a[0], a[1], a[2]), reach), dir.toArray());
}
// Where the player's eyes are. Raycasts start here, even in third-person view.
function eyePos() {
  const p = player.body.pos;
  return new THREE.Vector3(p.x, p.y + EYE, p.z);
}
// In water if your feet or your middle are in it (landing in even shallow water breaks a fall, like Minecraft).
const inWater = () => {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  return getBlock(x, Math.floor(p.y + 0.9), z) === B.WATER || getBlock(x, Math.floor(p.y + 0.1), z) === B.WATER;
};

// A spot within the Spawn radius game rule of the world spawn (the spawn itself when the radius is 0 or the spot is bad).
function spawnSpotNear(s) {
  const base = { x: s.x + 0.5, y: s.y, z: s.z + 0.5 };
  const r = WR.rule('spawnRadius');
  if (!(r > 0)) return base;
  const q = WR.spawnSpot(s.x, s.z, r);
  const y = surfaceY(q.x, q.z);
  return y > SEA && getBlock(q.x, y + 1, q.z) === 0 && getBlock(q.x, y + 2, q.z) === 0 ? { x: q.x + 0.5, y: y + 1, z: q.z + 0.5 } : base;
}

// Game Rules: Keep inventory off. Everything you carry drops where you fell (it lasts 5 minutes, then it is gone).
function dropInventory() {
  const p = player.body.pos;
  const drop = st => { if (st) M.spawnItem(st.id, st.count, p.x, p.y + 0.8, p.z, (Math.random() - 0.5) * 3, 3, (Math.random() - 0.5) * 3, Object.keys(F.stackExtras(st)).length ? F.stackExtras(st) : null, true); };
  inv.forEach((st, i) => { drop(st); inv[i] = null; });
  loadout.armor.forEach((st, i) => { drop(st); loadout.armor[i] = null; });
  drop(loadout.off); loadout.off = null;
  armorKey = '';
}

function respawn(announce = true) {
  if (world && characterById(world.charId).mix) applyCharacter(characterById(world.charId), world.playerName);      // a mix over the member limit is trimmed
  Pets.dropRider();
  XF.Rides.dismount(true);
  End.stop();
  endHook(); endBoard(false);
  if (dimension() !== 'overworld') { setDimension('overworld'); clearMobs(scene); portalT = 0; portalLocked = true; }   // you wake up at home
  const s = findSpawn();
  let at = spawnSpotNear(s);
  const ts = Modes.teamSpawn();                        // Capture the Flag: back at your team's flag
  if (ts) { at = { x: ts.x, y: ts.y, z: ts.z }; }
  else if (player.spawn) {                             // wake up at your bed, if it is still there
    const spot = bedSpot();
    if (spot) at = spot;
    else {
      player.spawn = null;
      if (announce) toast('🛏️ No bed', 'Your bed was gone or blocked, so you are back at the world spawn.');
    }
  }
  player.body.pos.set(at.x, at.y, at.z);
  player.body.vel.set(0, 0, 0);
  player.flying = false;
  player.fallPeak = at.y;
}

// ---------- health ----------
// `src` is what hurt you ('fall' and 'drown' ignore armour) and `from` is where a hit came from ({ x, z }), which lets a
// shield block it. Returns true if a shield blocked the whole hit.
function damage(n, src = '', from = null, part = '', hit = null) {
  if (player.dead || player.invuln > 0 || n <= 0 || gamemode === 'creative' || gamemode === 'spectator') return false;
  if (RSR.koActive()) return false;                 // Real Sword Fighting: a Knocked out player can't be hurt more
  if (src === 'fall' && !WR.rule('fallDamage')) return false;               // Game Rules: fall, drowning and fire damage
  if (src === 'drown' && !WR.rule('drowningDamage')) return false;
  if (superHunter()) n /= 2;              // Super Hunters take half damage
  if (blocking && from && src !== 'fall' && src !== 'drown') {      // a shield held up blocks hits from the front
    const f = forwardFlat(), p = player.body.pos;
    if (F.shieldBlocks({ x: f.x, z: f.z }, from.x - p.x, from.z - p.z)) {
      player.invuln = 0.4;
      wearShield(1 + Math.floor(n));
      fxBurst(p.x + f.x * 0.6, p.y + 1.1, p.z + f.z * 0.6, 6, 0xdddddd, 2, 0.4);
      return true;
    }
  }
  if (src === 'fall') n = F.featherFall(n, F.enchLevel(loadout.armor[3], 'feather_falling'));
  n *= Modes.takeMul();                    // Team Battle: Babies take more damage, Durability upgrades less
  const worn = loadout.armor.map((a, i) => (i < Modes.armorSlots() ? a : null));        // Babies can't use armour yet
  n = src === 'legend' ? F.reduceDamage(n, { points: F.armorPoints(worn) * 0.15, protection: 0, src: 'pvp' })       // Legend hits barely feel armour
    : F.reduceDamage(n, { points: F.armorPoints(worn), toughness: F.armorToughness(worn), protection: F.protectionLevels(worn, src), src });   // armour like Minecraft
  n = Math.max(1, Math.round(n * mods.takeMul));   // Iron Skin, Glass Cannon
  n *= fx.shieldMul();                    // Divine Shield and friends
  let rsStatus = '';
  if (RSR.active() && src !== 'fall' && src !== 'drown') {      // Real Sword Fighting: a body part takes the hit (head x1.5, a limb may pop off)
    const hp = part || RW.attackPart(1.8);
    const r = RSR.onDamage(n, hp, { fy: hit ? hit.fy : 0.5, lat: hit ? hit.lat : 0, health: player.health });
    n = r.n; rsStatus = r.status; lastHitPart = r.part;
  }
  player.health = rsStatus ? Math.max(1, player.health - n) : Math.max(0, player.health - n);      // Downed / Knocked out: you do not die from this hit
  player.invuln = 0.5;
  player.sinceHurt = 0;
  player.hurtFlash = 0.35;
  if (src !== 'fall' && src !== 'drown' && src !== 'void') wearArmor(n);
  if (player.health <= 0) die();
  return false;
}

// Armour wears down a little every time you are hit (a hit of 8 or more wears it 2).
function wearArmor(n) {
  const uses = Math.max(1, Math.floor(n / 4));
  loadout.armor.forEach((st, i) => {
    if (st && F.wear(st, uses)) {
      loadout.armor[i] = null;
      toast('💥 Armour broke!', `${itemName(st.id)} is worn out.`);
    }
  });
}

// The shield that is up: the one in your hand, else the one in your off-hand.
const shieldStack = () => (inv[slot] && inv[slot].id === I.BATTLE_SHIELD ? inv[slot] : loadout.off && loadout.off.id === I.BATTLE_SHIELD ? loadout.off : null);
function wearShield(uses) {
  const st = shieldStack();
  if (st && F.wear(st, uses)) {
    if (inv[slot] === st) inv[slot] = null; else loadout.off = null;
    blocking = false;
    toast('💥 Shield broke!', 'Craft a new one from planks and iron.');
  }
}

// Shows who or what is hurting you, e.g. "Zombie is hitting you" or "Sam is hitting you with Diamond Sword".
let hitByT = 0, lastHitPart = '';
function showHitBy(who, weapon = '', text = '', part = '') {
  const el = $('hitBy');
  if (!el) return;
  const where = RSR.active() && part ? ` ${RW.hitPhrase(part)}` : '';        // Real Sword Fighting: "in the leg"
  el.textContent = text || (weapon ? `⚠️ ${who} is hitting you${where} with ${weapon}` : `⚠️ ${who} is hitting you${where}`);
  el.hidden = false;
  clearTimeout(hitByT);
  hitByT = setTimeout(() => { el.hidden = true; }, 2500);
}

// A monster (or its arrow) hit you from `from`.
function mobHurt(n, from, who = 'A monster', mobH = 1.8, at = null) {
  lastAttacker = '';
  const before = player.health;
  Pets.playerHurt(player.body.pos);      // tamed wolves defend you
  lastHitPart = '';
  const blocked = damage(n, 'mob', from, RSR.active() ? (at ? arrowPart(at) : RW.attackPart(mobH)) : '');       // Real Sword Fighting: the mob's attack height picks the part (an arrow: where it hit)
  if (player.health < before) showHitBy(who, '', '', lastHitPart);
  if ((player.health < before || blocked) && from) knockPlayer(from, 8);
  if (player.health < before) {                       // Thorns: the attacker takes a little damage
    const th = loadout.armor.reduce((a, st) => a + EX.thornsDamage(F.enchLevel(st, 'thorns'), Math.random()), 0);
    if (th > 0 && from) for (const m of hostilesWithin(player.body.pos, 3).slice(0, 1)) hitMob(m, Math.min(4, th), player.body.pos);
  }
}
// Real Sword Fighting: the body part an arrow hit on the player (from its height and side).
function arrowPart(at) {
  const b = player.body.pos;
  return RW.pickPart((at.y - b.y) / PLAYER_H, RW.sideOf(at.x, at.z, b.x, b.z, player.yaw, 0.35));
}
const mobDmgMul = () => mods.dmgMul * DIFFICULTY_DMG[settings.difficulty] * MONSTER_HIT;

// Push the player away from a point, like being hit in Minecraft.
function knockPlayer(from, force) {
  if (player.flying || player.dead) return;
  force *= Modes.knockMul() * (blocking ? F.SHIELD_KNOCK : 1) * (1 - F.knockResist(loadout.armor));       // a shield and netherite resist the push
  const p = player.body.pos;
  const dx = p.x - from.x, dz = p.z - from.z;
  const l = Math.hypot(dx, dz) || 1;
  player.kx = dx / l * force;
  player.kz = dz / l * force;
  player.knockT = 0.25;
  player.body.vel.y = Math.max(player.body.vel.y, 5);
}

function heal(n) {
  if (player.dead) return;
  n = RSR.healAmount(n);                 // Real Sword Fighting: nothing heals while a limb is missing (except a Doctor Potion)
  if (n <= 0) return;
  player.health = Math.min(Math.max(20, (Modes.maxHealth() + extraHp())), player.health + n);
}

// A Totem of Undying in your hand or off-hand: you live on with one heart and regeneration.
function totemSave() {
  if (!F.useTotem(inv, slot, loadout)) return false;
  const pl = player;
  pl.health = F.TOTEM_HEALTH;
  pl.invuln = 3;
  pl.burnT = 0;
  effects.regen = F.TOTEM_REGEN_SECONDS;
  for (const c of [0xffd24a, 0xfff2a0, 0xe8a020]) fxBurst(pl.body.pos.x, pl.body.pos.y + 1, pl.body.pos.z, 14, c, 3.5, 1.6);
  toast('✨ The Totem of Undying shatters!', 'You came back to life with 1 heart, and you are healing.');
  return true;
}

function die(reason, force) {
  if (!force && (totemSave() || Pets.phoenixSave(petCtx))) return;       // a Totem of Undying or a Phoenix Feather brings you back
  if (Modes.onDeath()) {                                                    // Team Battle: no respawning, you become a spectator
    if (MP.active()) MP.sendDied(lastAttacker);
    spectate(lastAttacker ? `${lastAttacker} defeated you.` : 'You were defeated.');
    lastAttacker = '';
    return;
  }
  Pets.dropRider();
  if (!WR.rule('keepInventory') && gamemode === 'survival' && !(world && world.mode === 'hardcore')) { dropInventory(); toast('💀 You dropped your things', 'Your items are where you fell. Go and pick them up!'); }
  Tg.died(player.body.pos.x, player.body.pos.y, player.body.pos.z, dimension());
  XF.Rides.dismount(true);
  player.dead = true;
  ZC.onDeath();                                // Zombie Curse: death lifts it
  nightAlive = false;
  stopFishing();
  sleep = null; bedRest = 0;
  $('sleepFade').style.opacity = '0';
  if (trial) { clearTrial(scene); trial = null; toast('💀 Trial failed', 'You died. Try the Trial Spawner again!'); }
  const rs = Modes.respawnSeconds();                                          // Capture the Flag: back after 5 seconds, never hardcore
  const hardcore = world && world.mode === 'hardcore' && !rs;
  $('deadTitle').textContent = hardcore ? 'Game over! 💀' : 'You died! 💀';
  $('deadText').textContent = hardcore ? 'Hardcore mode: you only get one life. This world is over.' : '';
  $('respawn').hidden = hardcore || rs > 0;
  if (hardcore) { world.gameOver = true; saveWorldMeta(world); }
  if (MP.active()) MP.sendDied(lastAttacker);
  const by = lastAttacker;
  if (manhunt && manhunt.role === 'player' && !rs) $('deadText').textContent = lastAttacker ? `${lastAttacker} got you. The hunters win this round!` : 'The hunters win this round!';
  lastAttacker = '';
  if (reason && !hardcore) $('deadText').textContent = reason;
  if (rs) {
    $('deadText').textContent = `${by ? `${by} defeated you.` : reason || 'You were defeated.'} Back at your team spawn in ${rs} seconds...`;
    setTimeout(() => { if (player.dead && !(world && world.gameOver)) revive(); }, rs * 1000);
  }
  $('dead').style.display = 'flex';
  document.exitPointerLock();
}

// Team Battle: you are out. Everything you carried is gone (chests in your base keep their things), and you fly around
// and watch. Nothing you do touches the world; other players can't see or hurt you.
function clearAllItems() {
  Overmon.orbsLost([...inv, cursorItem]);                 // Overmon Orbs in the bag: their Overmon go to the Overmon box
  for (let i = 0; i < inv.length; i++) inv[i] = null;
  loadout.armor = [null, null, null, null];
  loadout.off = null;
}
function spectate(why) {
  Pets.dropRider();
  stopFishing();
  if (trial) { clearTrial(scene); trial = null; }
  clearAllItems();
  player.health = RSR.startHp();
  player.dead = false;
  player.flying = true;
  toast("👻 You're out!", `${why} You can fly around and watch the battle.`);
}

// Team Battle: this round's role (Hunter or Player). A character that does not fit the role is swapped for the plain
// Minecraft Player or a Wolf; during peace time the player can pick another one (pause screen, Change Character).
function teamRole(role) {
  if (!manhunt) return;
  manhunt.role = role;
  const cur = characterById(world.charId);
  if (!canPick(cur, role)) {
    const c = characterById(role === 'hunter' ? 'wolf' : 'player');
    world.charId = c.id;
    applyCharacter(c, world.playerName);
    toast(`🎭 You are a ${role === 'hunter' ? 'Hunter' : 'Player'}`, `Your character is now ${c.name}. Pick another in peace time (pause screen, Change Character).`);
  } else if (cur.mix) applyCharacter(cur, world.playerName);       // a mix is trimmed if you are no longer the Captain
}
// Round 2 of a Team Battle: alive again, bag emptied, back at the spawn.
function newRound() {
  clearAllItems();
  Pets.dropRider();
  player.health = RSR.startHp();
  RSR.onRespawn();
  player.hunger = S.newHunger();
  player.dead = false;
  player.flying = false;
  player.invuln = 2;
  $('dead').style.display = 'none';
  clearMobs(scene);
  respawn(false);
}

function revive() {
  $('dead').style.display = 'none';
  player.health = RSR.startHp();
  RSR.onRespawn();             // Real Sword Fighting: Downed, Knocked out and Wounded are cleared (lost limbs stay lost)
  player.hunger = S.newHunger();
  player.dead = false;
  player.air = AIR_MAX;
  player.drownT = 0;
  player.cd = {};
  player.rushT = 0;
  player.invisT = 0;
  fx.reset();
  clearMobs(scene);
  respawn();
  Modes.onRespawn();                                   // Capture the Flag: the basic kit again
  resume();
}

// ---------- generic powers (powerfx.js) ----------
// Hit another player. A hunter's hits count for the hunter challenges.
// The point on the line of sight at distance t (Real Sword Fighting: where a melee hit lands).
function hitPointOf(t) { const e = eyePos(), d = lookDir(); return { x: e.x + d.x * t, y: e.y + d.y * t, z: e.z + d.z * t }; }
// The body part of a hit on another player: from the aim point if we are looking at them, else the body.
function partOfPeer(peer, hit) {
  if (!RSR.active()) return '';
  const h = hit && hit.peer === peer ? hit : MP.raycastPlayers(eyePos(), lookDir(), 8);
  return h && h.peer === peer ? RW.pickPart(h.fy, h.lat) : 'b';
}
function hitPlayer(peer, dmg, part = '', hit = null) {
  MP.sendHit(peer, dmg, inv[slot] ? itemName(inv[slot].id) : 'their fist', part || partOfPeer(peer, hit));
  Overmon.assist({ peer }, ovCtx);                     // your Overmon squad joins in
  if (manhunt && manhunt.role === 'hunter') record('hunt:hit');
}
// The players on the other side of a manhunt (empty when there is no manhunt).
// Is this player on the other side? In a Team Battle that is the other team (all three battle types); in a manhunt, the other role.
const isEnemyOf = o => (manhunt.team ? Modes.isEnemy(o) : o.role !== manhunt.role);
const enemyPlayers = () => (manhunt ? MP.players().filter(o => !o.isMe && !Modes.peaceHides(o.peer) && isEnemyOf(o) && o.dim === dimension() && Number.isFinite(o.x)) : []);
const fx = createFx({
  get scene() { return scene; },
  player, eye: eyePos, dir: lookDir, forward: forwardFlat, heal, hitPlayer,
  enemies: enemyPlayers, players: () => MP.players().filter(o => !Modes.peaceHides(o.peer)), arrow: arrowTo,        // tracking powers skip hidden enemies (peace time)
  getBlock, changeBlock, rebuild: () => rebuildMesh(), giveItem: id => addItem(id), toast,
  sendEmp: secs => MP.sendEmp(secs),
});

// ---------- powers ----------
// slotIdx 0 is E, 1 is Q, 2 is R, 3 is Z. Creatures have two powers; gods can have up to four.
function activatePower(slotIdx) {
  const k = char.powers[slotIdx];
  if (!k) return;
  if (superHunter()) { toast('⚡ Super Hunter', 'Super Hunters are strong enough without powers.'); return; }
  if (!unlocked.has(k)) { toast('🔒 Locked', `${POWERS[k].name} unlocks with a challenge. Check the menu to see which.`); return; }
  if (!roleAllows(k)) { toast('🎯 Hunters only', `${POWERS[k].name} only works for a hunter in a manhunt game.`); return; }
  if (POWERS[k].type !== 'active') return;
  if (fx.emped()) { toast('⚡ EMP!', 'Your powers are switched off for a moment.'); return; }
  const cd = player.cd;
  if ((cd[k] || 0) > 0) return;
  const body = player.body;
  const eye = eyePos();
  const dir = lookDir();
  const at = body.pos;
  switch (k) {
    case 'dash':
      player.dashT = 0.2;
      player.dashDir.copy(forwardFlat());
      player.dashHit = new Set();
      cd[k] = 3;
      break;
    case 'superJump':
      if (!body.onGround) return;
      body.vel.y = 18;
      cd[k] = 1;
      break;
    case 'flight':
      player.flying = !player.flying;
      body.vel.set(0, 0, 0);
      cd[k] = 0.3;
      break;
    case 'blink': {
      let best = null;
      for (let d = 0.5; d <= 8; d += 0.5) {
        const cx = at.x + dir.x * d, cy = at.y + dir.y * d, cz = at.z + dir.z * d;
        if (collidesBox(cx, cy, cz, HALF, PLAYER_H)) break;
        best = [cx, cy, cz];
      }
      if (best) {
        body.pos.set(best[0], best[1], best[2]);
        body.vel.set(0, 0, 0);
        cd[k] = 2.5;
      }
      break;
    }
    case 'tidalRush':
      player.rushT = 4;
      cd[k] = 10;
      break;
    case 'tunnel': {
      const x = Math.floor(at.x), z = Math.floor(at.z), y = Math.floor(at.y);
      for (const dy of [1, 2]) {
        const id = getBlock(x, y - dy, z);
        if (id !== 0 && id !== B.WATER) changeBlock(x, y - dy, z, 0);
      }
      rebuildMesh();
      cd[k] = 1;
      break;
    }
    case 'blast': {
      const cx = Math.floor(at.x), cy = Math.floor(at.y + 1), cz = Math.floor(at.z);
      blastBlocks(cx, cy, cz, 2.5);
      blastMobs(cx, cy, cz, 4, 10);
      rebuildMesh();
      cd[k] = 3;
      break;
    }
    case 'earthquake':
      for (const m of hostilesWithin(at, 5)) hitMob(m, 6, at);
      pushMobs(at, 5, 10);
      cd[k] = 6;
      break;
    case 'gust':
      pushMobs(at, 6, 14);
      cd[k] = 4;
      break;
    case 'howl':
      fearMobs(at, 6, 4);
      cd[k] = 12;
      break;
    case 'frostNova':
      freezeMobs(at, 5, 4, 0.3);
      for (const m of hostilesWithin(at, 5)) hitMob(m, 2, at);
      cd[k] = 8;
      break;
    case 'fireBreath':
      for (const m of hostilesInCone(eye, dir, 6, Math.cos(Math.PI / 6))) hitMob(m, 8, eye);
      cd[k] = 4;
      break;
    case 'lightning': {
      const t = nearestHostile(at, 12);
      if (t) hitMob(t, 10, at);
      cd[k] = 5;
      break;
    }
    case 'lifeDrain': {
      const t = nearestHostile(at, 5);
      if (t) { hitMob(t, 6, at); heal(3); }
      cd[k] = 3;
      break;
    }
    case 'raiseDead':
      raiseAllies(scene, at, 2);
      cd[k] = 15;
      break;
    case 'healingLight':
      heal(8);
      cd[k] = 10;
      break;
    case 'banish': {
      // the monster you look at (up to 24 blocks away), else the nearest one within 12. Any monster: bosses and Bedrock Golems too.
      let t = null, bd = Infinity;
      for (const m of hostilesInCone(eye, dir, 24, Math.cos(Math.PI / 12))) {
        const d = Math.hypot(m.pos.x - at.x, m.pos.y - at.y, m.pos.z - at.z);
        if (m.hp > 0 && !m.def.invulnerable && d < bd) { bd = d; t = m; }
      }
      t = t || nearestHostile(at, 12);
      if (!t || t.hp <= 0 || t.def.invulnerable) { toast('💀 Banish', 'No monster close enough to banish.'); return; }
      t.hp = 0;
      t.playerHit = 5;                 // counts as your kill, so it drops its loot
      toast('💀 Banished!', `${t.def.name || 'The monster'} is gone.`);
      cd[k] = 20;
      break;
    }
    case 'invisibility':
      player.invisT = 6;
      cd[k] = 20;
      break;
    default:
      // newer powers are described by data in characters.js and run by powerfx.js
      if (POWERS[k].fx && fx.use(k)) cd[k] = POWERS[k].cd;
  }
}

// ---------- survival: furnaces, crops, hoes, fishing, beds ----------
let cropT = 0;
const cropIO = { loaded: chunkLoaded, get: getBlock, set: (x, y, z, id) => changeBlock(x, y, z, id) };

// Move furnaces and crops forward by `dt` seconds (also used to skip a night). Only furnaces and crops that
// were registered are looked at, and only in chunks that are loaded.
function stepSurvival(dt, force) {
  S.advanceClock(dt);
  const dim = dimension();
  let changed = false;
  S.tickFurnaces(dim, dt, chunkLoaded, (x, y, z, lit) => {
    const id = getBlock(x, y, z);
    if (id === B.FURNACE || id === B.FURNACE_LIT) { changeBlock(x, y, z, lit ? B.FURNACE_LIT : B.FURNACE); changed = true; }
  }, Store.furnacePowered);                       // Tech Pack: the Electric Furnace smelts without fuel while it has power
  cropT -= dt;
  if (cropT <= 0 || force) { cropT = 1; if (S.tickCrops(dim, S.clock(), cropIO)) changed = true; }
  if (changed) rebuildMesh();
}

function tickSurvival(dt) {
  stepSurvival(dt, false);
  if (screen === 'furnace') renderScreen();
}

// Right click with a hoe, seeds, carrots, potatoes or a fishing rod in hand. Returns true if it did something.
function useHeld(hit) {
  const it = inv[slot];
  if (!it) return false;
  if (it.id === I.TIME_MACHINE) { TM.open(); return true; }       // the Time Machine menu (timegame.js)
  if (useFightItem(it)) return true;
  const tool = toolOf(it.id);
  if (tool && tool.kind === 'hoe') {                  // till grass or dirt into farmland
    if (!hit) return false;
    const id = getBlock(hit.x, hit.y, hit.z);
    if ((id === B.GRASS || id === B.DIRT) && getBlock(hit.x, hit.y + 1, hit.z) === 0) {
      changeBlock(hit.x, hit.y, hit.z, B.FARMLAND);
      rebuildMesh();
      return true;
    }
    return false;
  }
  const kind = S.cropForItem(it.id);
  if (kind && hit && getBlock(hit.x, hit.y, hit.z) === B.FARMLAND && getBlock(hit.x, hit.y + 1, hit.z) === 0) {
    changeBlock(hit.x, hit.y + 1, hit.z, S.plantCrop(dimension(), hit.x, hit.y + 1, hit.z, kind));
    if (gamemode !== 'creative') consumeSelected();
    rebuildMesh();
    return true;
  }
  if (it.id === I.FISHING_ROD) return useRod(hit);
  return false;
}

// Right click with armour (wear it), a Glass Bottle (fill it at water). Returns true if it did something.
function useFightItem(it) {
  const a = F.armorOfStack(it);
  if (a) {
    const old = loadout.armor[a.slot];
    loadout.armor[a.slot] = it;
    inv[slot] = old;                                  // whatever you wore comes into the hand
    toast('🛡️ Armour on', `${MF.stackName(it) || itemName(it.id)}: ${F.armorPoints(loadout.armor)} armour points.`);
    return true;
  }
  if (it.id === I.GLASS_BOTTLE && findWater(eyePos(), lookDir(), REACH)) {
    if (gamemode !== 'creative') consumeSelected();
    addItem(I.WATER_BOTTLE);
    return true;
  }
  return false;
}

// ----- fishing -----
const FISH_RANGE = 12;
let splashGeo = null;

// The top water block along a look ray, if the ray reaches water before anything solid.
function findWater(o, d, maxD) {
  for (let t = 0.3; t <= maxD; t += 0.2) {
    const x = Math.floor(o.x + d.x * t), y = Math.floor(o.y + d.y * t), z = Math.floor(o.z + d.z * t);
    if (getBlock(x, y, z) === B.WATER) {
      let top = y;
      while (getBlock(x, top + 1, z) === B.WATER) top++;
      return { x, y: top, z };
    }
    if (isSolid(x, y, z)) return null;
  }
  return null;
}

function useRod(hit) {
  if (fishing) { reelIn(); return true; }
  const w = findWater(eyePos(), lookDir(), Math.min(FISH_RANGE, hit ? hit.t : FISH_RANGE));
  if (!w) { toast('🎣 Aim at water', 'Look at a lake or the sea, then right click to cast.'); return true; }
  const bobber = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0xd62b2b }));
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  cap.position.y = 0.15;
  bobber.add(cap);
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)),
    new THREE.LineBasicMaterial({ color: 0xffffff }));
  line.frustumCulled = false;
  scene.add(bobber);
  scene.add(line);
  fishing = { x: w.x + 0.5, y: w.y + 0.85, z: w.z + 0.5, t: 0, wait: S.fishWait(), bite: false, biteT: 0, bobber, line, bob: 0 };
  bobber.position.set(fishing.x, fishing.y, fishing.z);
  toast('🎣 Line cast', 'Wait for the bobber to dip, then right click to reel in.');
  return true;
}

function stopFishing() {
  if (!fishing) return;
  for (const o of [fishing.bobber, fishing.line]) {
    scene.remove(o);
    o.geometry.dispose();
    o.material.dispose();
  }
  fishing = null;
}

function reelIn() {
  const caught = fishing.bite;
  stopFishing();
  if (!caught) { toast('🎣 Nothing yet', 'Wait for the bobber to dip, then reel in.'); return; }
  const item = S.rollCatch();
  addItem(item);
  K9.fished(item);
  addXp(3);
  toast(`🎣 You caught ${itemName(item)}!`, item === I.RAW_FISH ? 'Cook it in a furnace to eat it.' : 'A little treasure!');
}

// A few white drops jump up where a fish bites.
function splash(x, y, z) {
  if (!splashGeo) splashGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(splashGeo, new THREE.MeshBasicMaterial({ color: 0xdff2ff }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    const a = (i / 8) * Math.PI * 2;
    splashes.push({ mesh, vx: Math.cos(a) * 1.2, vy: 3 + Math.random(), vz: Math.sin(a) * 1.2, life: 0.6 });
  }
}

function updateFishing(dt) {
  for (let i = splashes.length - 1; i >= 0; i--) {
    const d = splashes[i];
    d.life -= dt;
    d.vy -= 12 * dt;
    d.mesh.position.x += d.vx * dt; d.mesh.position.y += d.vy * dt; d.mesh.position.z += d.vz * dt;
    if (d.life <= 0) { scene.remove(d.mesh); d.mesh.material.dispose(); splashes.splice(i, 1); }
  }
  const f = fishing;
  if (!f) return;
  const p = player.body.pos;
  // the line comes in if you walk away, change dimension or put the rod away
  if (Math.hypot(p.x - f.x, p.z - f.z) > FISH_RANGE + 4 || !(inv[slot] && inv[slot].id === I.FISHING_ROD)) { stopFishing(); return; }
  if (!f.bite) {
    f.t += dt;
    if (f.t >= f.wait) { f.bite = true; f.biteT = S.BITE_WINDOW; splash(f.x, f.y, f.z); }
  } else {
    f.biteT -= dt;
    if (f.biteT <= 0) { f.bite = false; f.t = 0; f.wait = S.fishWait(); toast('🎣 It got away', 'Be quicker next time. Another fish may bite.'); }
  }
  f.bob += dt;
  f.bobber.position.y = f.y + (f.bite ? -0.3 + Math.sin(f.bob * 20) * 0.06 : Math.sin(f.bob * 3) * 0.03);   // dips when a fish bites
  const e = eyePos(), r = rightFlat(), fw = forwardFlat();
  const pos = f.line.geometry.attributes.position;
  pos.setXYZ(0, e.x + r.x * 0.35 + fw.x * 0.4, e.y - 0.35, e.z + r.z * 0.35 + fw.z * 0.4);
  pos.setXYZ(1, f.bobber.position.x, f.bobber.position.y + 0.1, f.bobber.position.z);
  pos.needsUpdate = true;
  if (f.bite) lookTarget = '🐟 A fish is biting! Right click to reel in!';
}

// ----- beds and sleeping -----
// Everyone in the multiplayer world, with whether they are in bed (this player counts while bedRest runs).
const sleepers = () => MP.players().map(p => ({ sleeping: p.isMe ? bedRest > 0 : p.sleeping }));

function useBed(x, y, z) {
  if (dimension() !== 'overworld') { toast('🛏️ Not here', 'Beds only work in the Overworld.'); return; }
  player.spawn = [x, y, z];
  if (!S.isNight(dayTime)) { toast('🛏️ Respawn point set', 'You can only sleep at night. Come back when it is dark.'); return; }
  if (hostilesWithin(player.body.pos, S.MONSTER_RANGE).length) { toast('🛏️ You can\'t sleep', 'You may not rest now, there are monsters nearby.'); return; }
  if (MP.active() && MP.playerCount() > 1) {
    bedRest = 10;
    if (!S.allSleeping(sleepers())) {
      toast('🛏️ Respawn point set', 'Not everyone is sleeping yet, so the night goes on. Everyone needs to get into bed at about the same time.');
      return;
    }
  }
  startSleep();
}

function startSleep() {
  sleep = { t: 0, done: false };
  bedRest = 0;
  stopFishing();
  eatT = 0;
}

// The screen fades to black, the night is skipped, and it fades back in.
function updateSleep(dt) {
  sleep.t += dt;
  if (!sleep.done && sleep.t >= 1) {
    sleep.done = true;
    const skipped = S.secondsToMorning(dayTime);
    const before = dayTime;
    dayTime = S.MORNING;
    M2.sleepNow(insomnia);                              // a night in a bed: no phantoms
    if (manhunt && dayTime < before) newDay();
    stepSurvival(skipped, true);                       // crops and furnaces get the night too
    toast('☀️ Good morning!', 'You slept through the night. This bed is now your respawn point.');
  }
  const a = sleep.t < 1 ? sleep.t : sleep.t < 1.4 ? 1 : Math.max(0, 1 - (sleep.t - 1.4));
  $('sleepFade').style.opacity = String(a);
  if (sleep.t >= 2.4) { sleep = null; $('sleepFade').style.opacity = '0'; }
}

// Where to stand when respawning at the bed, or null if it is gone or blocked.
function bedSpot() {
  if (!player.spawn) return null;
  const [x, y, z] = player.spawn;
  if (getBlock(x, y, z) !== B.BED && getBlock(x, y, z) !== K1_B.BUNK_BED) return null;
  return S.bedSpawnSpot(player.spawn, getBlock, isSolid);
}

// ---------- block placing and using ----------
// Change a block because of something this player did, and share it with other players.
// `data` is what a decoration needs to remember (colour, text...); decorations always get some.
function changeBlock(x, y, z, id, data) {
  const old = getBlock(x, y, z);
  setBlock(x, y, z, id);
  if (!data && hasData(id)) data = initData(id, [0, 0, 1]);
  redstoneDirty = true;
  M.blockChanged(x, y, z, old, id);          // redstone machines: wires, pistons, rails and so on (it clears the old block's details, so this comes first)
  if (data) setData(x, y, z, data);
  XF.blockChanged(x, y, z, old, id);         // firework launchers and zip line ropes (extrasfx.js)
  MP.sendBlock(x, y, z, id, dimension(), data);
  K8.blockChanged(x, y, z, id);              // Teleport Circles (k8.js)
  if (old === B.OBSIDIAN && id !== B.OBSIDIAN) unlightPortal(x, y, z);   // breaking the frame puts the portal out
  if (FRAME_DIMS.has(old) && id !== old) unlightPortal(x, y, z, DIM_KITS[FRAME_DIMS.get(old)].portal);   // Moon, Upside-down, Dream and Crystal frames
}

// Blast power: clear a ball of blocks, shared with other players.
function blastBlocks(cx, cy, cz, R) {
  for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy + dz * dz > R * R) continue;
    const x = Math.round(cx + dx), y = Math.round(cy + dy), z = Math.round(cz + dz);
    if (y > 0 && inBounds(x, y, z) && getBlock(x, y, z) !== 0 && !UNBREAKABLE.has(getBlock(x, y, z)) && !EX.hasBlockEnch(getData(x, y, z), 'sturdy')) changeBlock(x, y, z, 0);
  }
}
// What buildlogic.js needs from the game (shared with other players through setDecor and changeBlock).
const buildCtx = {
  getBlock: (x, y, z) => getBlock(x, y, z),
  setBlock: (x, y, z, id) => { changeBlock(x, y, z, id); rebuildMesh(); },
  getData: (x, y, z) => getData(x, y, z),
  setData: (x, y, z, d) => setDecor(x, y, z, d),
  spawnItem: (id, x, y, z) => M.spawnItem(id, 1, x, y, z),
  consume: () => { if (gamemode !== 'creative') consumeSelected(); },
  toast: (t, x) => toast(t, x),
  smoke: (x, y, z) => M.smoke(x, y, z),
  editedBlocksOf: ids => editedBlocksOf(ids),
  playerPos: () => player.body.pos,
};
function placeBlock() {
  const id = inv[slot] && inv[slot].id;
  if (!id || id >= ITEM_BASE) return;          // only blocks can be placed
  const hit = reachHit(eyePos(), lookDir(), REACH);
  if (!hit) return;
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  if (!inBounds(x, y, z)) return;
  const cur = getBlock(x, y, z);
  if (cur !== 0 && cur !== B.WATER && cur !== B.LAVA) return;
  if ((overlapsPlayer(x, y, z) && !(BLOCKS[id].solid === false)) || !Modes.canEdit(x, y, z) || PlatG.noEdit(gamemode)) return;
  if (!decorSpot(id, hit) || !M.canPlace(x, y, z, id) || !Build.canPlace(buildCtx, x, y, z, id)) return;
  changeBlock(x, y, z, id, EX.placedData(inv[slot], hasData(id) ? initData(id, [hit.nx, hit.ny, hit.nz], player.yaw) : undefined));      // an enchanted block keeps its enchantments
  M.placed(x, y, z, id);                 // facing, rail shape, pad pairing, door password
  JR.placed(x, y, z, id);                // a Trapper tells the team where a trap is
  KT.placed(x, y, z, id, lookDir());     // gate facing, lock owners, keypad code (trapgame.js)
  Tg.placed(x, y, z, id);                // an Ender Chest asks for its code (toolgame.js)
  const look = lookDir(), aimY = eyePos().y + look.y * hit.t;
  K1.placed(x, y, z, id, look);          // belts, platforms, bridge starters, statues and fans remember which way they face
  K10.placed(x, y, z, id);               // shop owners, the Town Hall spot, lantern festival coins (k10game.js)
  Build.placed(buildCtx, x, y, z, id, { look, top: hit.ny === -1 || (hit.ny === 0 && aimY - Math.floor(aimY) >= 0.5) });   // stairs, slabs and doors face the right way
  if (id === B.SHULKER_BOX) End.boxRestore(x, y, z, inv[slot]);       // put back what the box held
  SX.placed(x, y, z, id);                // a carved pumpkin on snow or iron makes a golem
  record('place');
  if (gamemode !== 'creative') consumeSelected();
  rebuildMesh();
  if (id === B.SIGN) editSign(x, y, z);
}

// Decorations need the right place: frames, paintings and ladders on a wall, banners and signs on a wall or the
// ground, a cake on the ground. Scaffolding goes anywhere.
const WALL_ONLY = new Set([B.ITEM_FRAME, B.PAINTING, B.LADDER]);
function decorSpot(id, hit) {
  if (id === B.SCAFFOLDING || !(hasData(id))) return true;
  const base = getBlock(hit.x, hit.y, hit.z);
  const ok = !BLOCKS[base].pick && isSolidId(base);
  let right = ok && (hit.ny === 0 || (hit.ny === 1 && !WALL_ONLY.has(id)));
  if (id === B.BIRTHDAY_CAKE || isFurniture(id)) right = ok && hit.ny === 1;
  if (!right) toast('🎀 Not there', id === B.BIRTHDAY_CAKE ? 'Put the cake on the ground.' : isFurniture(id) ? 'Put furniture on the ground.' : WALL_ONLY.has(id) ? 'Put it on a wall.' : 'Put it on a wall or the ground.');
  return right;
}

// Right click: open a table, flip a lever, or place a block.
// Returns true when it did something other than place a block (so holding right click doesn't also start eating).
function useBlock() {
  if (sleep) return true;
  if (Modes.frozen()) return false;
  const held = inv[slot] ? inv[slot].id : 0;
  if (held === I.DOCTOR_POTION) return JR.useHeldPotion();         // Doctor Potion: only a Doctor can use it (jobsrun.js)
  if (held >= ITEM_BASE && K9.use(held, null, lookDir(), !!(keys.ShiftLeft || keys.ShiftRight))) return true;     // Sports Kit, balls, golf club, sled, skis, kite, paper plane
  if (held === I.WIRELESS_REMOTE) return WL.useRemote(!!(keys.ShiftLeft || keys.ShiftRight));      // toggle its channel (sneak: pick the channel)
  if (held === I.CARRY_BUILD && !Carry.selecting()) return Carry.useHeld(inv[slot], reachHit(eyePos(), lookDir(), REACH), !!(keys.ShiftLeft || keys.ShiftRight));      // a carried build: ghost, then put down
  if (K6.use(reachHit(eyePos(), lookDir(), REACH), held, !!(keys.ShiftLeft || keys.ShiftRight))) return true;      // appliances, fridge, shop counter, picnic blanket, recipe cards
  if (held === I.GRAPPLING_HOOK) { useGrapple(); return; }
  if (HUNTER_BOWS[held]) { fireHunterBow(HUNTER_BOWS[held]); return; }
  if (held === I.LAVA_SURFBOARD) { useBoard(); return; }
  if (held === I.WEATHER_WAND) { useWand(); return; }
  if (K3.use(held)) return true;                    // boomerang, slingshot, water gun, snowball cannon, ninja stars, lightning spear
  if (K8.isK8Item(held) && K8.useHeld(held)) return true;                    // spell scrolls, magic potions, the Book of Gravity, the Broomstick (k8.js)
  if (!(world && world.cl) && Gadgets.use(held)) return true;               // paintbrush, rays, clock, whistle, mirror, portal gun, wands, goggles, pot, camera...
  if ((held === I.CHORUS_FRUIT || held === I.FIREWORK_ROCKET) && End.useItem(held)) return true;     // teleport / rocket boost
  const hit = reachHit(eyePos(), lookDir(), REACH);
  if (Overmon.useKeeper({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity }, ovCtx)) return true;       // talk to an Overmon Keeper
  if (WL.useBlock(hit, !!(keys.ShiftLeft || keys.ShiftRight))) return true;     // a transmitter or receiver: channel and range
  if (K10.useHeld(held)) return true;              // the Newspaper
  if (Tg.use(hit)) return true;                    // tools and workstations (toolgame.js)
  if (KT.useItem(held, hit, lookDir())) return true;       // Robot Guard, Maze Builder
  if (KT.use(hit)) { rebuildMesh(); return true; }         // keypads, monitors, fingerprint doors, trap chests, guards
  if (held === I.TREEHOUSE_KIT) { useTreehouse(hit); return true; }
  if (XF.useItem(held, hit, lookDir())) return true;                // go-kart, balloon, submarine, coaster cart, zip handle, rocket
  if (held >= ITEM_BASE && Store.useHeld(inv[slot], hit)) return true;      // backpack, store wands, biome seeds
  if (Pets.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, petCtx)) return;   // pets, rides, the Dragon Egg
  if (Comp.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, compCtx)) return;   // wild myths (offerings) and your companions (orders)
  if (Legends.useMob(eyePos(), lookDir(), hit ? hit.t : Infinity)) return;      // the goblin's shop and friendly ghosts
  if (SX.useEntity(eyePos(), lookDir(), hit ? hit.t : Infinity)) return true;      // a villager or the Wandering Trader: trade
  if (Creatures.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, crCtx)) return;   // buckets, hives, seeds, allays, mermaids, the trident
  if (K4.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity }, crCtx)) return;                 // feed a cow, pig, sheep, chicken or panda: a baby
  if (Animals.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, crCtx)) return;         // read a fact about a real animal
  if (Myth.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, crCtx)) return;         // mushroom people, fairies, the mimic chest...
  if (Overmon.use({ eye: eyePos(), dir: lookDir(), blockT: hit ? hit.t : Infinity, hit }, ovCtx)) return;       // catch an Overmon with an orb, Orb Stops
  if (M.use(hit)) { rebuildMesh(); return; }      // chests, note blocks, buttons, doors, dust, minecarts
  if (hit) {
    const id = getBlock(hit.x, hit.y, hit.z);
    if (K9.useBlock(hit, id)) return true;            // karaoke and talent stages
    if (K1.use(hit, id, held, !!(keys.ShiftLeft || keys.ShiftRight))) return true;     // statues, wallpaper, switches, secret doors, lifts, bridges, platforms
    if (K10.use(hit, id, held, !!(keys.ShiftLeft || keys.ShiftRight))) return true;    // Mailbox, Shop Counter, Bank, Town Hall, Land Claim, Guild Hall, Museum Plinth
    if (Build.use(buildCtx, hit.x, hit.y, hit.z, id, held)) return true;     // doors, trapdoors, gates, candles, campfires
    if (Store.useBlock(hit, id)) return true;       // chairs, TVs, teleport stones (storegame.js)
    if (useDecor(hit, id, held)) return;
    if (XF.useBlock(hit, id)) return true;         // arcade machines and firework launchers
    if (Modes.useBlock(hit)) return;               // a treasure chest
    if (K8.useBlock(hit, id)) return true;         // Spell Table, Potion Cauldron, Wishing Well, Fairy Ring, Crystal Ball, Summoning Circle (k8.js)
    if (Legends.useBlock(hit, id)) return;         // chests of the Ice Dragon, pirate ships, haunted houses, slime arenas, moon bases
    if (id === B.ENCHANTING_TABLE) { openEnchant(); return true; }
    if (id === FORGE_B.MATERIAL_FORGE) { openForge(); return true; }
    if (SX.useBlock(hit)) return true;             // loot chests of the structures, vaults, the village bell
    if (TABLE_SCREEN[id]) { openScreen(TABLE_SCREEN[id]); return; }
    if (TL.isAnyFurnace(id) || id === B.ELECTRIC_FURNACE) {
      openFurnace = [hit.x, hit.y, hit.z];
      S.furnaceFor(dimension(), hit.x, hit.y, hit.z, TL.FURNACE_KIND[id]);
      openScreen('furnace');
      return true;
    }
    if (id === B.BED) { useBed(hit.x, hit.y, hit.z); return true; }
    if (id === B.ANCIENT_CHEST) { openAncientChest(hit.x, hit.y, hit.z); return; }
    if (id === B.RUINED_CHEST) { openRuinedChest(hit.x, hit.y, hit.z); return; }
    if (id === B.MYTHIC_CHEST) { openMythicChest(hit.x, hit.y, hit.z); return; }
    if (id === B.WIZARD_CHEST) { openWizardChest(hit.x, hit.y, hit.z); return; }
    if (id === B.LAIR_CHEST) { openLairChest(hit.x, hit.y, hit.z); return; }
    if (End.useBlock(hit, id)) return;               // End City and End Ship chests
    if (id === B.HYDRA_ALTAR) { useHydraAltar(hit.x, hit.y, hit.z); return; }
    if (id === B.OBSIDIAN && inv[slot] && inv[slot].id === I.FLINT_STEEL) { lightPortal(hit.x, hit.y, hit.z); return; }
    if (FRAME_DIMS.has(id) && inv[slot] && inv[slot].id === I.FLINT_STEEL) { lightPortal(hit.x, hit.y, hit.z, DIM_KITS[FRAME_DIMS.get(id)]); return; }
    if (id === B.TRIAL_SPAWNER) { startTrial(hit.x, hit.y, hit.z); return; }
    if (id === B.END_ALTAR) { summonBoss('ender_dragon'); return; }
    if (id === B.WITHER_ALTAR) { summonBoss('wither'); return; }
    if (id === B.END_PORTAL_FRAME || id === B.END_PORTAL_FRAME_EYE) { fillFrame(hit.x, hit.y, hit.z, id); return; }
    if (id === B.LEVER_OFF || id === B.LEVER_ON) {
      changeBlock(hit.x, hit.y, hit.z, id === B.LEVER_OFF ? B.LEVER_ON : B.LEVER_OFF);
      rebuildMesh();
      redTimer = 0;                      // check the wireless network now
      return;
    }
  }
  if (useHeld(hit)) return true;
  if (inv[slot] && !Modes.trust() && throwOrb()) return true;       // a Catch Orb or an Overmon Orb: throw it (the Place / Use button on a tablet too)
  if (inv[slot] && Modes.useItem(inv[slot].id)) return true;      // snowball, apple, clue scroll
  if (inv[slot] && inv[slot].id === I.EYE_OF_ENDER) { useEye(); return; }
  if (useMagicItem()) return;
  placeBlock();
  return false;
}

// ---------- decorations and gadgets ----------
for (const [id, c] of [[I.REDSTONE, 0], [I.DIAMOND, 1], [I.BLAZE_POWDER, 7], [I.QUARTZ, 4], [I.COAL, 5]]) DYES[id] = c;

// Change a decoration's details and share them with other players.
function setDecor(x, y, z, data) {
  setData(x, y, z, data);
  MP.sendBlock(x, y, z, getBlock(x, y, z), dimension(), data);
}

// Right-click on a decoration, or glow paint on an ordinary block. Returns true if it did something.
function useDecor(hit, id, held) {
  const { x, y, z } = hit;
  const d = getData(x, y, z);
  if (held === I.GLOW_PAINT && !BLOCKS[id].pick && isSolidId(id)) {
    if (d && d.g) { toast('✨ Already glowing', 'This block already has glow paint.'); return true; }
    setDecor(x, y, z, { ...(d || {}), g: 1 });
    if (gamemode !== 'creative') consumeSelected();
    rebuildMesh();
    return true;
  }
  if (!BLOCKS[id].deco) return false;
  const cur = d ? { ...d } : initData(id, [0, 0, 1]);
  if (id === B.BANNER) {
    cycleBanner(cur, held);
    toast('🚩 Banner', `${COLOR_NAMES[cur.c]} ${PATTERNS[cur.p]}`);
    setDecor(x, y, z, cur);
  } else if (id === B.SIGN) editSign(x, y, z);
  else if (id === B.ITEM_FRAME) { cur.i = held; setDecor(x, y, z, cur); }
  else if (id === B.PAINTING) { setDecor(x, y, z, cyclePainting(cur)); toast('🖼️ Painting', PAINTINGS[cur.k]); }
  else if (id === B.BIRTHDAY_CAKE) eatCake(x, y, z, cur);
  return true;
}

// Eat a slice: a little health and a firework. The last slice is the end of the cake.
function eatCake(x, y, z, d) {
  d.s -= 1;
  heal(2);
  burst(x + 0.5, y + 1.2, z + 0.5);
  toast('🎂 Yum!', d.s > 0 ? `${d.s} slice${d.s === 1 ? '' : 's'} left. Happy birthday!` : 'That was the last slice. Happy birthday!');
  if (d.s <= 0) changeBlock(x, y, z, 0); else setDecor(x, y, z, d);
}

// Sign editor: a box with four lines. The game pauses like the chat while it is open.
function editSign(x, y, z) {
  const d = getData(x, y, z);
  if (!d || getBlock(x, y, z) !== B.SIGN) return;
  chatOpen = true;
  for (const k of Object.keys(keys)) keys[k] = false;
  mouseLeft = false;
  document.exitPointerLock();
  $('clickHint').style.display = 'none';
  openSignEditor(d.t || [], lines => {
    chatOpen = false;
    if (getBlock(x, y, z) === B.SIGN) setDecor(x, y, z, { ...getData(x, y, z), t: lines });
    resume();
  });
}

// Grappling hook: a hook flies to the block you aim at (up to 24 blocks) and pulls you there in about half a second.
let hook = null;                                    // { target, t, speed, rope }
const HOOK_RANGE = 24, HOOK_COOLDOWN = 2;
// The hunter bows (hunteritems.js HUNTER_BOWS): the Light-Speed Bow, Triple-shot Bow, Explosive Crossbow and Ice Bow. The
// arrow hits at once along the aim line and leaves a bright streak. No hit does more than 9 damage.
// Ice Bow slows what it hits; the Explosive Crossbow's blast hurts enemy players near the hit and never breaks blocks.
function fireHunterBow(def) {
  if ((player.cd.lbow || 0) > 0) return;
  const eye = eyePos(), look = lookDir();
  for (let i = 0; i < def.rays; i++) {
    const a = (i - (def.rays - 1) / 2) * def.spread, c = Math.cos(a), s = Math.sin(a);      // fan the rays out sideways
    shootRay(def, eye, { x: look.x * c - look.z * s, y: look.y, z: look.x * s + look.z * c });
  }
  player.cd.lbow = def.cooldown;
  record('shoot');
}
function shootRay(def, eye, dir) {
  const R = def.range;
  const bh = raycast(eye, dir, R), mh = raycastMobs(eye, dir, R), ph = MP.active() ? MP.raycastPlayers(eye, dir, R) : null;
  let t = bh ? bh.t : R;
  const dmg = Math.min(HIT_CAP, def.damage * strengthMul());
  if (ph && ph.t < t && (!mh || ph.t <= mh.t)) {
    t = ph.t;
    if (!Modes.shootPlayer(ph.peer, dmg) && manhunt && isEnemyOf(ph)) hitPlayer(ph.peer, dmg);
    if (def.slow) Modes.slowPeer(ph.peer, def.slow);
  } else if (mh && mh.t < t) {
    t = mh.t;
    hitMob(mh.mob, dmg, eye);
  }
  for (let d = 0.6; d <= t; d += 0.9) fxSpawn(eye.x + dir.x * d, eye.y - 0.1 + dir.y * d, eye.z + dir.z * d, 0, 0, 0, def.color, 0.45, 0);
  if (def.blast) blast(def, eye.x + dir.x * t, eye.y + dir.y * t, eye.z + dir.z * t, ph && ph.t <= t ? ph.peer : null);
}
// A blast of sparks that hurts enemy players within `def.blast` blocks (not the one already hit); no block is changed.
function blast(def, x, y, z, skip) {
  for (let i = 0; i < 14; i++) fxSpawn(x, y, z, (Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6, 0xffa030, 0.5, 0);
  if (!manhunt || !MP.active()) return;
  const dmg = Math.min(HIT_CAP, def.blastDamage * strengthMul());
  for (const o of enemyPlayers()) {
    if (o.peer === skip || Math.hypot(o.x - x, o.y + 0.9 - y, o.z - z) > def.blast) continue;
    if (!Modes.shootPlayer(o.peer, dmg)) hitPlayer(o.peer, dmg);
  }
}

function useGrapple() {
  if (hook || board) return;
  if (player.cd.hook > 0) { toast('🪝 Grappling hook', `Wait ${Math.ceil(player.cd.hook)} second${player.cd.hook > 1 ? 's' : ''}.`); return; }
  const eye = eyePos(), dir = lookDir();
  const hit = raycast(eye, dir, HOOK_RANGE);
  if (!hit) { toast('🪝 Nothing to grab', 'Aim at a block up to 24 blocks away.'); return; }
  const target = eye.clone().addScaledVector(dir, hit.t);
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([eye, target]), new THREE.LineBasicMaterial({ color: 0x8a6a3a }));
  rope.frustumCulled = false;
  scene.add(rope);
  player.cd.hook = HOOK_COOLDOWN;
  hook = { target, t: 0, speed: Math.max(14, Math.min(60, hit.t / 0.5)), rope };
}
function endHook() {
  if (!hook) return;
  scene.remove(hook.rope);
  hook.rope.geometry.dispose(); hook.rope.material.dispose();
  hook = null;
}
// While pulling: fly towards the target, stopping when close or when something is in the way.
function pullHook(dt) {
  const body = player.body, mid = new THREE.Vector3(body.pos.x, body.pos.y + 0.9, body.pos.z);
  const to = hook.target.clone().sub(mid), dist = to.length();
  hook.t += dt;
  if (dist < 1.3 || hook.t > 1.2 || (hook.t > 0.1 && (body.bumpX || body.bumpZ))) {
    body.vel.multiplyScalar(0.3);
    player.fallPeak = body.pos.y;
    endHook();
    return;
  }
  body.vel.copy(to.normalize().multiplyScalar(hook.speed));
  const eye = eyePos(), r = rightFlat();
  hook.rope.geometry.setFromPoints([eye.addScaledVector(r, 0.3).add(new THREE.Vector3(0, -0.3, 0)), hook.target]);
}

// Lava Surfboard: put it on lava or water, glide with WASD at boat speed, immune to lava. Sneak to get off.
let board = null;                                   // { mesh, y }
const BOARD_SPEED = 8;
function useBoard() {
  if (board || hook) return;
  const eye = eyePos(), dir = lookDir();
  for (let t = 0.3; t <= 6; t += 0.1) {
    const x = Math.floor(eye.x + dir.x * t), y = Math.floor(eye.y + dir.y * t), z = Math.floor(eye.z + dir.z * t);
    const id = getBlock(x, y, z);
    if (id === B.LAVA || id === B.WATER) {
      if (getBlock(x, y + 1, z) !== 0) break;
      mountBoard(x, y + 1, z);
      return;
    }
    if (id !== 0 && isSolidId(id)) break;
  }
  toast('🏄 Lava Surfboard', 'Aim at lava or water, then right-click.');
}
function mountBoard(x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 1.7), new THREE.MeshLambertMaterial({ color: 0x2a1840 }));
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 1.5), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
  stripe.position.y = 0.07;
  mesh.add(stripe);
  scene.add(mesh);
  board = { mesh, y };
  player.body.pos.set(x + 0.5, y, z + 0.5);
  player.body.vel.set(0, 0, 0);
  player.burnT = 0;
  if (gamemode !== 'creative') consumeSelected();
  toast('🏄 Surfing!', 'WASD glides. Sneak (Shift) to get off.');
}
// Get off: step to the nearest shore if there is one (and keep the board).
function endBoard(giveBack) {
  if (!board) return;
  scene.remove(board.mesh);
  board.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  board = null;
  if (giveBack && gamemode !== 'creative') addItem(I.LAVA_SURFBOARD);
  const p = player.body.pos, px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);
  for (let r = 1; r <= 4; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    for (const dy of [0, 1, -1]) {
      const x = px + dx, y = py + dy, z = pz + dz;
      if (getBlock(x, y, z) === 0 && getBlock(x, y + 1, z) === 0 && isSolidId(getBlock(x, y - 1, z))) {
        p.set(x + 0.5, y, z + 0.5);
        return;
      }
    }
  }
}
// Glide: the board only moves over lava or water, so it stops at the shore.
function liquidAt(x, y, z) {
  const id = getBlock(Math.floor(x), y - 1, Math.floor(z));
  return (id === B.LAVA || id === B.WATER) && !isSolidId(getBlock(Math.floor(x), y, Math.floor(z)));
}
// Push the player out of an enemy base zone (to a spot just outside) or gently away from a close enemy.
function applyPeaceMove(pm) {
  const b = player.body;
  const tx = pm.to ? pm.to.x : b.pos.x + pm.x, tz = pm.to ? pm.to.z : b.pos.z + pm.z;
  const y0 = Math.floor(b.pos.y);
  for (let dy = 0; dy <= (pm.to ? 6 : 0); dy++) {
    if (isSolidId(getBlock(Math.floor(tx), y0 + dy, Math.floor(tz))) || isSolidId(getBlock(Math.floor(tx), y0 + dy + 1, Math.floor(tz)))) continue;
    b.pos.x = tx; b.pos.z = tz; b.pos.y += dy;
    if (pm.to) { b.vel.x = 0; b.vel.z = 0; }
    return;
  }
}
function keepOnLiquid(prevX, prevZ) {
  const p = player.body.pos;
  p.y = board.y;
  player.body.vel.y = 0;
  if (!liquidAt(p.x, board.y, p.z)) {
    if (liquidAt(p.x, board.y, prevZ)) p.z = prevZ;
    else if (liquidAt(prevX, board.y, p.z)) p.x = prevX;
    else { p.x = prevX; p.z = prevZ; }
  }
  board.mesh.position.set(p.x, board.y + 0.06, p.z);
  board.mesh.rotation.y = player.yaw;
}

// Weather Wand: clear, rain, snow, thunder, round and round.
function useWand() {
  const k = nextWeather();
  toast('🪄 Weather Wand', { clear: 'The sky clears up.', rain: 'It starts to rain.', snow: 'It starts to snow.', thunder: 'A thunderstorm rolls in!' }[k]);
}

// Climbing: the block the player stands in is a ladder, scaffolding or a beanstalk vine (0 if none).
function climbing() {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  for (const dy of [0.1, 0.9]) {
    const id = getBlock(x, Math.floor(p.y + dy), z);
    if (id === B.LADDER || id === B.SCAFFOLDING || id === B.BEAN_VINE) return id;
  }
  return 0;
}

function overlapsPlayer(x, y, z) {
  const p = player.body.pos;
  return p.x + HALF > x && p.x - HALF < x + 1 &&
         p.y + PLAYER_H > y && p.y < y + 1 &&
         p.z + HALF > z && p.z - HALF < z + 1;
}

// ---------- Manhunt ----------
function newDay() {
  if (manhunt.team) return;                 // Team Battle has its own days (modes.js)
  manhunt.days++;
  if (manhunt.role === 'player' && !player.dead) addXp(20);
  if (manhunt.role !== 'player' || manhunt.won) return;
  if (manhunt.days >= manhunt.goalDays) {
    manhunt.won = true;
    toast('🏆 Players win!', `You survived ${manhunt.goalDays} day${manhunt.goalDays === 1 ? '' : 's'}!`);
    if (MP.active()) MP.sendChat(`${char.name} survived ${manhunt.goalDays} days! Players win!`);
  } else {
    toast(`☀️ Day ${manhunt.days + 1}`, `${manhunt.goalDays - manhunt.days} to go. Keep surviving!`);
  }
}

// The AI Hunter: chases players when nobody is a hunter, like another player would. It comes back 30 seconds after being beaten.
// A Super Hunter gets no powers; instead they get the best gear once, when they first become one.
function superHunterKit() {
  if (!superHunter() || manhunt.kit) return;
  manhunt.kit = true;
  // netherite if this build has it, else diamond: tools and a full set of armour, a shield, a bow and arrows
  const tier = I.NETHERITE_HELMET !== undefined ? 'NETHERITE' : 'DIAMOND';
  const gear = [`${tier}_SWORD`, `${tier}_PICKAXE`, `${tier}_AXE`, `${tier}_SHOVEL`, 'PHOENIX_FEATHER', 'BOW', 'TOTEM'];
  const lots = [['COOKED_BEEF', 32], ['GOLDEN_APPLE', 8], ['ENDER_PEARL', 16], ['ARROW', 64]];
  ['HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS'].forEach((piece, i) => { if (I[`${tier}_${piece}`] !== undefined) loadout.armor[i] = { id: I[`${tier}_${piece}`], count: 1, ...(manhunt.team ? { ench: { protection: 4 } } : {}) }; });       // Team Battle: crazy armour
  if (I.BATTLE_SHIELD !== undefined) loadout.off = { id: I.BATTLE_SHIELD, count: 1 };
  for (const k of gear) if (I[k] !== undefined) addItem(I[k]);
  for (const [k, n] of lots) if (I[k] !== undefined) for (let i = 0; i < n; i++) addItem(I[k]);
  toast('⚡ Super Hunter gear', `${manhunt.team ? 'Team Battle: you are an Ultra Hunter.' : 'You face more than 5 players:'} the best armour, tools, a shield, a bow, food and supplies are ready.`);
}

function updateManhunt(dt) {
  superHunterKit();
  const want = manhunt.robot && manhunt.role === 'player' && !MP.humanHunterHere() && !player.dead && !manhunt.won
    && dimension() === 'overworld';            // the AI Hunter stays in the Overworld
  const r = robots(player.body.pos);
  if (!want) { if (r.n) removeRobots(scene); return; }
  if (r.n) return;
  manhunt.robotT -= dt;
  if (manhunt.robotT > 0) return;
  manhunt.robotT = 30;
  const a = Math.random() * Math.PI * 2;
  const x = Math.floor(player.body.pos.x + Math.cos(a) * 28), z = Math.floor(player.body.pos.z + Math.sin(a) * 28);
  spawnMob(scene, 'robot_hunter', { x: x + 0.5, y: surfaceY(x, z) + 1, z: z + 0.5 });
  toast('🤖 An AI Hunter is coming!', 'It runs, digs and builds like a player. Sprint to get away!');
}

// Which way to turn to face a spot, as an arrow, from where the player is looking.
function arrowTo(x, z) {
  const p = player.body.pos;
  const bearing = Math.atan2(-(x - p.x), -(z - p.z));
  let diff = bearing - player.yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return ARROWS[((Math.round(-diff / (Math.PI / 4)) % 8) + 8) % 8];
}

function manhuntLine() {
  if (!manhunt) return '';
  const p = player.body.pos;
  if (manhunt.role === 'hunter') {
    let best = null, bd = Infinity;
    for (const o of MP.players()) {
      if (o.isMe || o.role !== 'player' || !Number.isFinite(o.x)) continue;
      if (o.ot || Modes.peaceHides(o.peer)) continue;      // out of the battle, or hidden in peace time
      if (STEALTH_RANGE[o.su] && Math.hypot(o.x - p.x, o.z - p.z) > STEALTH_RANGE[o.su]) continue;       // Stealth: hidden from the tracker unless close
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < bd) { bd = d; best = o; }
    }
    const sup = superHunter() ? ' · ⚡ Super Hunter' : '';
    return (best ? `🎯 Hunter · ${best.name}: ${Math.round(bd)} blocks ${arrowTo(best.x, best.z)}` : '🎯 Hunter · No players here yet') + sup;
  }
  if (manhunt.team) return '';
  let line = manhunt.won ? '🏆 You won! Keep playing' : `🏃 Player · Day ${manhunt.days + 1} of ${manhunt.goalDays}`;
  const r = robots(p);
  if (r.n) line += ` · 🤖 ${Math.round(r.nearest)} blocks away`;
  return line;
}

// The player list: everyone here, their side and their hearts. Hold Tab, or tap List.
function renderPlayerList() {
  const box = $('playerList');
  box.hidden = !listOpen;
  if (!listOpen) return;
  const rows = MP.active() ? MP.players() : [{ name: char.name, isMe: true, role: manhunt ? manhunt.role : 'player', hp: player.health }];
  rows.sort((a, b) => (b.isMe - a.isMe) || a.name.localeCompare(b.name));
  const list = $('playerRows');
  list.innerHTML = '';
  for (const r of rows) {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = '<span></span><span></span><span class="hp"></span>';
    row.children[0].textContent = r.isMe ? `${r.name} (you)` : r.name;
    row.children[1].textContent = Modes.teamLabel(r) || (manhunt || MP.active() ? (r.role === 'hunter' ? 'Hunter' : 'Player') : '');
    const full = Math.min(10, Math.ceil((r.isMe ? player.health : r.hp) / 2));
    row.children[2].textContent = '♥'.repeat(full) + '♡'.repeat(10 - full);
    list.appendChild(row);
  }
  $('playerCount').textContent = `${rows.length} playing${world ? ` in ${world.name}` : ''}`;
  $('teamScore').textContent = Modes.scoreLines().join('\n');
}

// ---------- trials and bosses ----------
// A Trial: three waves of monsters around the spawner. Beat them all within 4 minutes.
function startTrial(x, y, z) {
  if (trial) { toast('⚔️ Trial already running', `Wave ${trial.wave} of ${TRIAL_WAVES}. Defeat the monsters!`); return; }
  if (settings.difficulty === 'Peaceful') { toast('☮️ Peaceful', 'Trials need monsters. Change the difficulty in Settings.'); return; }
  trial = { pos: { x: x + 0.5, y: y + 1, z: z + 0.5 }, wave: 0, time: 0 };
  toast('⚔️ Trial started!', `Defeat ${TRIAL_WAVES} waves of monsters within ${TRIAL_TIME / 60} minutes.`);
  spawnWave();
}

function spawnWave() {
  trial.wave++;
  const n = 3 + trial.wave * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.floor(trial.pos.x + Math.cos(a) * 5), z = Math.floor(trial.pos.z + Math.sin(a) * 5);
    const key = TRIAL_MOBS[Math.floor(Math.random() * TRIAL_MOBS.length)];
    spawnMob(scene, key, { x: x + 0.5, y: spawnY(x, z, trial.pos.y + 4), z: z + 0.5 }, { trial: true });
  }
  if (trial.wave > 1) toast(`⚔️ Wave ${trial.wave} of ${TRIAL_WAVES}`, `${n} monsters incoming!`);
}

function updateTrial(dt) {
  if (!trial) return;
  trial.time += dt;
  if (trial.time > TRIAL_TIME) {
    clearTrial(scene);
    trial = null;
    toast('⏰ Trial failed', 'Out of time. Try the Trial Spawner again!');
    return;
  }
  if (trialAlive() > 0) return;
  if (trial.wave < TRIAL_WAVES) { spawnWave(); return; }
  trial = null;
  for (let i = 0; i < 2; i++) addItem(I.DIAMOND);
  for (let i = 0; i < 4; i++) addItem(I.IRON_INGOT);
  SX.onTrialWon();                     // a Trial Key for a Vault
  toast('🏆 Trial complete!', 'You beat all 3 waves. Reward: 2 diamonds and 4 iron ingots.');
  record('trial');
  addXp(50);
}

// Ancient city chests: right click to get the loot (decided by the chest's spot), then it is an ordinary chest.
// A random number from 0 to 1 that depends on the chest's spot, so a chest always holds the same loot.
const chestRoll = (x, y, z, n) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y + n, 668265263) ^ Math.imul(z, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const pickaxeOrSword = r => (r < 0.34 ? I.DIAMOND_PICKAXE : r < 0.67 ? I.DIAMOND_SWORD : I.DIAMOND_AXE);

// Give the loot, and turn the chest into an ordinary (empty) chest.
function takeLoot(x, y, z, loot, title) {
  for (const [id, n, extra] of loot) for (let i = 0; i < n * Math.round(mods.lootMul); i++) addItem(id, extra ? { ...extra, ...(extra.ench ? { ench: { ...extra.ench } } : {}) } : undefined);   // Treasure Luck (an Enchanted Book carries its enchantment)
  changeBlock(x, y, z, B.CHEST);
  rebuildMesh();
  toast(title, 'Found ' + loot.map(([id, n]) => `${n} ${itemName(id)}`).join(', ') + '.');
}

function openAncientChest(x, y, z) {
  const r = n => chestRoll(x, y, z, n);
  const loot = [[I.DIAMOND, 2 + Math.floor(r(1) * 4)], [I.IRON_INGOT, 3 + Math.floor(r(2) * 6)], [pickaxeOrSword(r(3)), 1]];
  if (r(4) < 0.5) loot.push([B.DEEPSLATE_BRICKS, 8]);
  if (r(5) < 0.3) loot.push([I.PHOENIX_FEATHER, 1]);
  if (r(6) < F.TOTEM_LOOT_CHANCE) loot.push([I.TOTEM, 1]);          // a Totem of Undying now and then
  if (r(6) < 0.2) loot.push([I.SNIFFER_EGG, 1]);                    // a Sniffer Egg, now and then
  if (r(10) < MCU.BOOK_LOOT_CHANCE) loot.push(MCU.lootBook(r));      // an Enchanted Book, sometimes
  takeLoot(x, y, z, loot, '🧰 Ancient chest!');
}

// Mythic chests (in the mythical places) hold treasure that fits the place they are in.
const PLACE_LOOT = {
  labyrinth: [[I.DIAMOND_PICKAXE, 1], [I.IRON_INGOT, 12], [B.STONE_BRICKS, 16]],          // Daedalus' workshop
  olympus: [[I.DIAMOND_SWORD, 1], [B.MARBLE, 16], [B.GOLD_BLOCK, 2]],
  asgard: [[I.DIAMOND_AXE, 1], [B.GOLD_BLOCK, 8], [B.RAINBOW, 16]],
  vanaheim: [[I.DIAMOND_SHOVEL, 1], [B.MOSSY_BRICKS, 16], [B.WOOD, 16]],
  folkvangr: [[B.FLOWER_PINK, 16], [B.FLOWER_YELLOW, 16], [I.QUARTZ, 8]],
  valhalla: [[I.DIAMOND_SWORD, 1], [B.SHIELD, 8], [I.IRON_INGOT, 16]],
  atlantis: [[I.ENDER_PEARL, 2], [B.MARBLE, 16], [B.GOLD_BLOCK, 4]],
  avalon: [[I.DIAMOND_SWORD, 1], [B.MOSSY_BRICKS, 8], [I.DIAMOND, 3]],                    // the sword in the stone
  camelot: [[I.DIAMOND_SWORD, 1], [B.SHIELD, 6], [B.STONE_BRICKS, 16]],
  el_dorado: [[B.GOLD_BLOCK, 20], [I.DIAMOND, 3]],
  xibalba: [[B.JADE, 16], [I.ENDER_PEARL, 2], [B.MOSSY_BRICKS, 8]],
  pyramid_of_ra: [[B.GOLD_BLOCK, 10], [B.SANDSTONE, 16], [I.EYE_OF_ENDER, 1]],
  kunlun: [[B.JADE, 16], [I.DIAMOND_PICKAXE, 1], [B.MARBLE, 8]],
  babylon: [[B.BLUE_BRICK, 16], [B.GOLD_BLOCK, 6], [B.CLAY_BRICK, 16]],
};
function openMythicChest(x, y, z) {
  if (mermaidKingdomWithin(x, z, 18)) {            // the Mermaid Queen's treasure
    const r = n => chestRoll(x, y, z, n);
    const loot = [[I.PEARL, 4 + Math.floor(r(1) * 4)], [I.DIAMOND, 2], [B.SEA_LANTERN, 6], [I.GLASS_BOTTLE, 3]];
    if (r(2) < 0.5) loot.push([I.SNIFFER_EGG, 1]);
    takeLoot(x, y, z, loot, "🧜 The Mermaid Queen's treasure!");
    return;
  }
  const place = placeAround(x, z);
  const loot = [[I.DIAMOND, 3 + Math.floor(chestRoll(x, y, z, 1) * 4)], ...(place ? PLACE_LOOT[place.id] : [[I.IRON_INGOT, 8]])];
  if (chestRoll(x, y, z, 10) < MCU.BOOK_LOOT_CHANCE) loot.push(MCU.lootBook(n => chestRoll(x, y, z, n)));      // an Enchanted Book, sometimes
  if (place && place.id === 'atlantis' && chestRoll(x, y, z, 2) < 0.5) loot.push([I.SNIFFER_EGG, 1]);   // ocean ruins
  takeLoot(x, y, z, loot, `🏛️ ${place ? placeTitle(place.id)[0].toUpperCase() + placeTitle(place.id).slice(1) : 'A mythic'} treasure!`);
}

// ---------- mythical places ----------
// A toast the first time you arrive at each place (saved for each world), and the Minotaur wakes up in the Labyrinth.
let placesSeen = new Set(), placeT = 0;
const minotaurWoken = new Set();
function updatePlaces(dt) {
  placeT -= dt;
  if (placeT > 0 || dimension() !== 'overworld') return;
  placeT = 0.5;
  const p = player.body.pos;
  const here = placeAround(p.x, p.z);
  if (!here || (here.under && p.y > here.y + 14)) return;
  if (!placesSeen.has(here.id)) {
    placesSeen.add(here.id);
    toast(`🌟 You discovered ${placeTitle(here.id)}!`, 'A super-rare mythical place. Look for the Mythic Chest.');
    return;
  }
  const key = `${here.x},${here.z}`;
  if (here.id === 'labyrinth' && !minotaurWoken.has(key) && !mobAlive('minotaur') && Math.hypot(here.x - p.x, here.z - p.z) < 16
    && settings.difficulty !== 'Peaceful') {
    minotaurWoken.add(key);
    spawnMob(scene, 'minotaur', { x: here.x, y: here.y + 1, z: here.z });
    toast('🐂 The Minotaur wakes!', 'It guards the middle of the maze. It is strong. Be brave!');
  }
}

// Ruined portal chests (Overworld) hold what you need to finish the portal. Fortress chests (Nether) hold
// treasure, and a Flint and Steel and some obsidian so you can always build a way home.
function openRuinedChest(x, y, z) {
  const r = n => chestRoll(x, y, z, n);
  if (dimension() === 'nether') {
    const loot = [[I.DIAMOND, 1 + Math.floor(r(1) * 3)], [I.IRON_INGOT, 3 + Math.floor(r(2) * 6)], [B.NETHER_BRICKS, 8],
      [B.OBSIDIAN, 4], [I.FLINT_STEEL, 1]];
    if (r(3) < 0.5) loot.push([pickaxeOrSword(r(4)), 1]);
    takeLoot(x, y, z, loot, '🧰 Fortress chest!');
  } else {
    takeLoot(x, y, z, [[B.OBSIDIAN, 10], [I.FLINT_STEEL, 1]], '🧰 Ruined portal chest!');
  }
}

// Wizard tower chest: crystals, a wand and spell books.
function openWizardChest(x, y, z) {
  takeLoot(x, y, z, towerLoot(n => chestRoll(x, y, z, n)), '🔮 Wizard chest!');
}

// ---------- magic: wands, spell books, joke book, blueprint ----------
const spells = { levitate: 0, night: 0, speed: 0 };    // seconds left on each spell book's effect
let levitateTail = 0;                                  // gentle landing after Levitate, until you touch down
const nextJoke = makeJokeBag();

// Tools and workstations: what toolgame.js needs from the game.
let toolSpawn = null;
const toolCtx = {
  inv: () => inv, slot: () => slot, gamemode: () => gamemode, screen: () => screen, active: () => active(), mouseRight: () => mouseRight,
  toast: (a, b) => toast(a, b), addItem: id => addItem(id), consume: () => { if (gamemode !== 'creative') consumeSelected(); }, openAnvil: () => openAnvil(),
  level: () => levelInfo(player.xp).level, spendLevels: n => spendLevels(n), addXp: n => addXp(n),
  pos: () => player.body.pos, yaw: () => player.yaw, dimension: () => dimension(), dayTime: () => dayTime, day: () => dayCount,
  spawn: () => (toolSpawn = toolSpawn || findSpawn()), sneak: () => !!(keys.ShiftLeft || keys.ShiftRight), joke: () => nextJoke(),
  getBlock: (x, y, z) => getBlock(x, y, z), changeBlock: (x, y, z, id) => changeBlock(x, y, z, id),
  getData: (x, y, z) => getData(x, y, z), setData: (x, y, z, d) => { setData(x, y, z, d); MP.sendBlock(x, y, z, getBlock(x, y, z), dimension(), d); },
  raycast: () => reachHit(eyePos(), lookDir(), REACH), raycastMob: () => raycastMobs(eyePos(), lookDir(), REACH - 1),
  rebuild: () => rebuildMesh(), puff: (x, y, z) => burst(x, y, z), setLook: t => { lookTarget = t; },
  openContainer: (slots, title) => openContainer(slots, title), prompt: (title, hint, initial, done, last) => M.prompt(title, hint, initial, done, last),
  shoot: (speed, dmg) => { const d = lookDir(); shootArrow(scene, eyePos().addScaledVector(d, 0.6), d, { speed, dmg: dmg * strengthMul() }); record('shoot'); },
  petTool: (kind, text) => Pets.useTool({ eye: eyePos(), dir: lookDir(), blockT: Infinity }, kind, text, petCtx),
  tagMob: (m, text) => { const sp = Pets.nameSprite(text); if (sp) { sp.position.y = m.height + 0.6; m.group.add(sp); } },
};
const Tg = createTools(toolCtx);
// Void: the Void Compass line, damage below the world and the armour rescue (voidgame.js).
const VoidG = createVoid({
  held: () => inv[slot], pos: () => player.body.pos, yaw: () => player.yaw, dim: () => dimension(), seed: () => worldSeed(), mined: () => voidBlockMined(),
  gamemode: () => gamemode, flying: () => player.flying, onGround: () => player.body.onGround, vel: () => player.body.vel,
  worn: () => loadout.armor, tierOf: s => { const a = F.armorOfStack(s); return a ? a.tier : ''; },
  hurt: n => damage(n, 'void'), teleport: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  toast: (t, x) => toast(t, x), respawn: () => respawn(),
});
// Platform World: side camera, left/right running, coins, checkpoints, goals (platformgame.js).
const PlatG = createPlatform({
  dim: () => dimension(), seed: () => worldSeed(), body: () => player.body, dead: () => player.dead, flying: () => player.flying, gamemode: () => gamemode,
  getBlock, change: (x, y, z, id) => { changeBlock(x, y, z, id); meshDirty = true; }, toast: (a, b) => toast(a, b),
  teleport: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  addItem: (id, n) => addItem(id, n), burst: (...a) => fxBurst(...a),
});

// Bedrock Dimension: Bedrock Golems break armour and non-Bedrock swords (bedrockgame.js).
const BG = createBedrock({
  canHurt: () => !(player.dead || player.invuln > 0 || gamemode === 'creative' || gamemode === 'spectator' || RSR.koActive()),
  worn: () => loadout.armor,
  describeArmour: s => { const a = F.armorOfStack(s); return a ? { tier: a.tier, unbreakable: a.unbreakable === true } : { tier: '', unbreakable: false }; },
  removeWorn: i => { loadout.armor[i] = null; armorKey = ''; },
  held: () => inv[slot],
  describeTool: s => {
    const t = MF.isMatItem(s.id) ? MF.toolOfStack(s) : toolOf(s.id);
    return t ? { kind: t.kind, tier: t.tier, bedrock: t.bedrock === true, unbreakable: MF.isMatItem(s.id) && s.mat !== undefined && !!MF.matStats(s.mat) && MF.matStats(s.mat).unbreakable === true } : null;
  },
  clearHeld: () => { inv[slot] = null; },
  nameOf: s => MF.stackName(s) || itemName(s.id),
  gamemode: () => gamemode,
  toast: (t, x) => toast(t, x),
  hitBy: text => showHitBy('The Bedrock Golem', '', `⚠️ ${text}`),
  big: (n, from) => { const before = player.health; damage(n, 'legend', from); if (player.health < before) knockPlayer(from, 14); },
  kill: msg => { lastAttacker = 'The Bedrock Golem'; player.health = 0; die(msg); },       // (a Totem of Undying still saves you)
  give: (id, n) => { for (let i = 0; i < n; i++) addItem(id); },
  addXp: n => addXp(n),
  shardId: I.BEDROCK_SHARD, timeShardId: I.TIME_SHARD,
});
const tpHere = (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; updateChunks(x, z, 9999); meshDirty = false; rebuildMesh(); };
const TM = createTimeMachine({
  pos: () => player.body.pos, look: () => ({ yaw: player.yaw, pitch: player.pitch }), setLook: (y, p) => { player.yaw = y; player.pitch = p; },
  watchBlocks: fn => onBlockChange(fn), editBlock: (x, y, z, id) => changeBlock(x, y, z, id), rebuild: () => rebuildMesh(), gameRunning: () => Modes.gameRunning(),
  dim: () => dimension(), health: () => player.health, setHealth: n => { player.health = n; }, food: () => player.hunger.food, setFood: n => { player.hunger.food = n; },
  tpTo: tpHere, toast: (a, b) => toast(a, b), freeze: (r, s) => freezeAllNear(player.body.pos, r, s), skipTime: () => { dayTime = dayTime < 0.5 ? 0.75 : 0.25; },
  travel: d => travel(d), resume: () => resume(),
});
// A swing at a Bedrock Golem: true when it was stopped (a fist bounces off, a non-Bedrock tool shatters), so nothing else happens.
function golemBlocked(m) {
  if (BG.strike(m)) return false;
  attackCd = Modes.swingCd(swingTime()) * K3.swingMul();
  return true;
}

// Spyglass: hold right click to zoom in (the view narrows to a quarter).
let zoomK = 1;
function updateZoom(dt) {
  const want = Tg.zooming() ? 0.25 : 1;
  if (Math.abs(zoomK - want) < 0.002 && camera.fov === settings.fov * want) return;
  zoomK += (want - zoomK) * Math.min(1, dt * 12);
  if (Math.abs(zoomK - want) < 0.01) zoomK = want;
  camera.fov = settings.fov * zoomK;
  camera.updateProjectionMatrix();
}
let Carry = null;                                      // Select / Choose / carried builds
const carryCtx = {
  dimension: () => dimension(), gamemode: () => gamemode, getBlock: (x, y, z) => getBlock(x, y, z), getData: (x, y, z) => getData(x, y, z),
  changeBlock: (x, y, z, id, d) => changeBlock(x, y, z, id, d), rebuild: () => rebuildMesh(), toast: (a, b) => toast(a, b),
  prompt: (t, h, i, done) => M.prompt(t, h, i, done), hasRoom: () => inv.some(s => !s), addItem: (id, extra) => addItem(id, extra),
  consume: () => consumeSelected(), inBounds: (x, y, z) => inBounds(x, y, z), canEdit: (x, y, z) => Modes.canEdit(x, y, z),
  blocksPlayer: (x, y, z, id) => overlapsPlayer(x, y, z) && !(BLOCKS[id].solid === false),
};
let ghost = null;                                      // the blueprint ghost (a picture only, never in the world)
let blueprint = null;                                  // { design, door: [x, z], y, face, dim } while a house is shown
const SPELL_HUD = [['levitate', 'Levitate'], ['night', 'Night Vision'], ['speed', 'Speed']];

// Right click with a magic item in hand. Returns true if the click was used.
function useMagicItem() {
  const it = inv[slot];
  if (!it) return false;
  if (WANDS[it.id]) { castWand(it); return true; }
  if (SPELLS[it.id]) { readSpellBook(it.id); return true; }
  if (it.id === I.JOKE_BOOK) { toast('📖 Joke Book', nextJoke()); return true; }
  if (it.id === I.BLUEPRINT) { useBlueprint(); return true; }
  return false;
}

function castWand(it) {
  const w = WANDS[it.id], key = `wand:${it.id}`;
  const wait = player.cd[key] || 0;
  if (wait > 0) { toast(`⏳ ${w.name} is recharging`, `Ready in ${Math.ceil(wait)} second${Math.ceil(wait) === 1 ? '' : 's'}.`); return; }
  const eye = eyePos(), dir = lookDir();
  if (w.kind === 'fire') shootPlayerFireball(scene, eye, dir, FIRE_DAMAGE, FIRE_SPEED);
  else if (w.kind === 'ice') castIce(eye, dir);
  else { heal(HEAL_AMOUNT); flashSphere(scene, new THREE.Vector3(eye.x, eye.y - 0.8, eye.z), 1.6, 0x7dff9a); toast('💚 Healing Wand', 'You feel better.'); }
  player.cd[key] = w.cd * K3.spellCdMul();       // the Wizard Hat and Robe
  if (gamemode === 'creative') return;
  it.left = (it.left ?? WAND_USES) - 1;
  if (it.left <= 0) { inv[slot] = null; toast('✨ Your wand crumbles', `It had ${WAND_USES} spells in it. Find more Magic Crystals!`); }
}

// Ice: freeze the monsters round the spot you aim at (a monster, a block, or a bit ahead of you).
function castIce(eye, dir) {
  const m = raycastMobs(eye, dir, ICE_RANGE), b = raycast(eye, dir, ICE_RANGE);
  const t = m && (!b || m.t <= b.t) ? m.t : b ? Math.max(0, b.t - 0.5) : 6;
  const at = eye.clone().addScaledVector(dir, t);
  const n = iceMobs(at, ICE_RADIUS, ICE_SECONDS);
  flashSphere(scene, at, ICE_RADIUS, 0x7fd8ff, 0.8);
  toast('❄️ Ice Wand', n ? `${n} monster${n === 1 ? '' : 's'} frozen for ${ICE_SECONDS} seconds.` : 'Nothing there to freeze. Aim at a monster.');
}

// Read a spell book: the effect lasts SPELL_SECONDS and the book is used up.
function readSpellBook(id) {
  const sp = SPELLS[id];
  spells[sp.key] = SPELL_SECONDS;
  levitateTail = 0;
  consumeSelected();
  toast(`📜 ${sp.name}!`, `${sp.text} It lasts ${SPELL_SECONDS} seconds.`);
}

// ---------- bows, potions and the armour on the player model ----------
function fireBow(t) {
  const bow = inv[slot];
  const power = F.drawPower(t);
  if (gamemode !== 'creative') {
    const ai = inv.findIndex(st => st && st.id === I.ARROW);
    if (ai < 0) { toast('🏹 No arrows', 'A Fletching Table makes 4 arrows from a stick and coal.'); return; }
    if (!F.enchLevel(bow, 'infinity') && --inv[ai].count <= 0) inv[ai] = null;        // Infinity: the arrow is not used up
  }
  const dir = lookDir();
  for (const a of F.enchLevel(bow, 'multishot') ? [-0.14, 0, 0.14] : [0]) {          // Multishot: three arrows
    const d = new THREE.Vector3(dir.x * Math.cos(a) - dir.z * Math.sin(a), dir.y, dir.x * Math.sin(a) + dir.z * Math.cos(a));
    shootArrow(scene, eyePos().addScaledVector(d, 0.6), d, { speed: F.arrowSpeed(power), dmg: F.arrowDamage(power, bow) * strengthMul(), fire: F.enchLevel(bow, 'flame') ? 5 : 0 });       // Flame sets monsters on fire
  }
  record('shoot');
  if (gamemode !== 'creative' && F.wear(bow)) { inv[slot] = null; toast('💥 Bow broke!', 'Craft a new one from sticks and string.'); }
}

function drinkPotion(id) {
  const pot = F.POTIONS[id];
  if (!pot) return;
  if (pot.heal) heal(pot.heal);
  else if (pot.timer) spells[pot.timer] = Math.max(spells[pot.timer], pot.secs);       // Swiftness and Night Vision use the spell timers
  else effects[pot.key] = Math.max(effects[pot.key], pot.secs);
  if (gamemode !== 'creative') { consumeSelected(); addItem(I.GLASS_BOTTLE); }
  toast(`🧪 Potion of ${pot.name}`, pot.heal ? `You healed ${pot.heal / 2} hearts.` : `For ${pot.secs} seconds.`);
}

let blastCd = 0;                       // seconds until a TNT sword can blast again
// Extras of what you hit with: Knockback, Lifesteal (a heart a hit at most), Sweeping Edge and the TNT sword's small no-grief blast.
function afterMeleeHit(m, dmg, st) {
  if (!st) return;
  const kb = F.enchLevel(st, 'knockback');
  if (kb) { m.kx *= EX.knockbackMul(kb); m.kz *= EX.knockbackMul(kb); }
  const ls = F.enchLevel(st, 'lifesteal');
  if (ls && gamemode !== 'creative') heal(EX.lifestealHeal(ls, dmg));
  const sw = F.enchLevel(st, 'sweeping_edge');
  if (sw) for (const o of hostilesWithin(m.pos, 2.5)) if (o !== m) hitMob(o, Math.max(1, Math.min(dmg * 0.75, dmg * 0.25 * sw)), player.body.pos);
  const sp = MF.heldSpecial(st);
  if (sp && sp.blast && blastCd <= 0) {                // no blocks break
    blastCd = MF.BLAST_COOLDOWN;
    for (const o of hostilesWithin(m.pos, MF.BLAST_RADIUS)) hitMob(o, MF.BLAST_DAMAGE, m.pos);
    fxBurst(m.pos.x, m.pos.y + 0.8, m.pos.z, 16, 0xff7a1a, 4, 0.6);
  }
}

function updateFighting(dt, eye) {
  blastCd = Math.max(0, blastCd - dt);
  const st = inv[slot];
  // Bow: hold right click to draw, let go to shoot. Power comes from how long you held.
  const bowHeld = !!st && st.id === I.BOW && active() && !screen && !player.dead;
  if (bowHeld && mouseRight) bowT += dt;
  else {
    if (bowT > 0 && bowHeld && bowT >= F.MIN_DRAW) fireBow(bowT);
    bowT = 0;
  }
  // Potions: hold right click for a moment to drink
  const potion = st && F.POTIONS[st.id];
  if (potion && mouseRight && rightEat && active() && !screen) {
    drinkT += dt;
    if (drinkT >= F.DRINK_TIME) { drinkT = 0; drinkPotion(st.id); }
  } else drinkT = 0;
  // the armour you wear shows on the player model (third person)
  const key = loadout.armor.map(a => (a ? `${a.id}:${a.mat ?? ''}` : 0)).join(',');
  if (key !== armorKey && playerModel) {
    armorKey = key;
    playerModel.setArmor(loadout.armor.map(a => { const e = F.armorOfStack(a); return e ? { c: e.color, see: !!(e.special && e.special.see), glow: !!(e.special && e.special.glow) } : null; }));
  }
}

// Lines for the HUD: potion timers, drawing a bow, blocking.
function fightLines() {
  const out = [];
  for (const [k, name] of Object.entries(F.EFFECT_NAMES)) if (effects[k] > 0) out.push(`${name}: ${Math.ceil(effects[k])}s`);
  if (bowT > 0) out.push(`🏹 Draw ${Math.round(F.drawPower(bowT) * 100)}%`);
  if (drinkT > 0) out.push('🧪 Drinking...');
  if (blocking) out.push('🛡️ Blocking');
  return out;
}

function updateSpells(dt) {
  for (const k of Object.keys(spells)) spells[k] = Math.max(0, spells[k] - dt);
  if (spells.levitate > 0) levitateTail = LEVITATE_TAIL;
  else if (levitateTail > 0) levitateTail = player.body.onGround ? 0 : levitateTail - dt;
}

// Levitate: float up (Shift to sink). After it ends, a slow fall until you land.
function levitate(body) {
  if (spells.levitate > 0) body.vel.y = keys.ShiftLeft || keys.ShiftRight ? LEVITATE_SINK : LEVITATE_UP;
  else if (levitateTail > 0) body.vel.y = Math.max(body.vel.y, LEVITATE_FALL);
}

// Night Vision: bright air and far fog, even in the dark.
function nightVision() {
  ambient.intensity = Math.max(ambient.intensity, 1.1);
  sun.intensity = Math.max(sun.intensity, 0.5);
  scene.fog.near = fogFar * 0.7;
  scene.fog.far = fogFar * 1.5;
  if (dimension() === 'overworld') { scene.background = scene.background.clone().lerp(SKY_DAY, 0.7); scene.fog.color.copy(scene.background); }
}

// The HUD lines for spells in effect and the blueprint counter.
function magicLines() {
  const out = SPELL_HUD.filter(([k]) => spells[k] > 0).map(([k, name]) => `${name}: ${Math.ceil(spells[k])}s`);
  out.push(...fightLines(), ...Carry.lines());
  if (blueprint) {
    const st = ghost.status();
    out.push(`Blueprint: ${st.filled} of ${st.total} blocks`);
  }
  const gl = End.hudLine();
  if (gl) out.push(gl);
  return out.join('\n');
}

// ---------- house blueprint ----------
function showBlueprint() {
  ghost.set(houseCells(blueprint.design, blueprint.door, blueprint.y, blueprint.face));
}

function clearBlueprint() {
  blueprint = null;
  if (ghost) ghost.clear();
}

// Right click with the blueprint: put a house in front of you, change the design, or (Shift) put it away.
function useBlueprint() {
  if (keys.ShiftLeft || keys.ShiftRight) {
    if (blueprint) { clearBlueprint(); toast('📐 Blueprint put away', 'The ghost house is gone.'); }
    return;
  }
  if (blueprint) { cycleBlueprint(); return; }
  const hit = raycast(eyePos(), lookDir(), REACH + 4);
  if (!hit || hit.ny !== 1) { toast('📐 House Blueprint', 'Aim at the ground and right click to see a house.'); return; }
  blueprint = { design: 0, door: [hit.x, hit.z], y: hit.y + 1, face: facingFromYaw(player.yaw), dim: dimension() };
  showBlueprint();
  announceBlueprint(true);
}

// Right click with the Treehouse Kit: the same blue ghost as the House Blueprint, but a treehouse on stilts.
function useTreehouse(hit) {
  if (keys.ShiftLeft || keys.ShiftRight) {
    if (blueprint) { clearBlueprint(); toast('🌳 Treehouse put away', 'The ghost treehouse is gone.'); }
    return;
  }
  if (!hit || hit.ny !== 1) { toast('🌳 Treehouse Kit', 'Aim at the ground next to a big tree and right click to see a treehouse.'); return; }
  blueprint = { design: 'treehouse', door: [hit.x, hit.z], y: hit.y + 1, face: facingFromYaw(player.yaw), dim: dimension() };
  showBlueprint();
  toast('🌳 Treehouse', `${ghost.status().total} blocks. Build the ladder, the stilts, the floor, the walls and the roof yourself. Shift + right click puts it away.`);
}
const bpName = () => (blueprint.design === 'treehouse' ? 'Treehouse' : DESIGNS[blueprint.design].name);

function cycleBlueprint() {
  if (!blueprint) return;
  if (blueprint.design === 'treehouse') { toast('🌳 Treehouse', 'The treehouse has only one design. Shift + right click puts it away.'); return; }
  blueprint.design = (blueprint.design + 1) % DESIGN_COUNT;
  showBlueprint();
  announceBlueprint(false);
}

function announceBlueprint(first) {
  const text = first ? 'The blue ghost is only a picture: build it yourself with blocks. Right click again (or press B) for another house. Shift + right click puts it away.'
    : 'Right click again for the next house.';
  toast(`📐 ${bpName()}`, `${ghost.status().total} blocks. ${text}`);
}

// Every frame: hide the ghost blocks that are built, and celebrate when the house is done.
function updateBlueprint() {
  if (!blueprint) return;
  if (blueprint.dim !== dimension()) { clearBlueprint(); return; }
  ghost.update();
  const st = ghost.status();
  if (st.total > 0 && st.filled >= st.total) {
    toast('🏠 House finished!', `You built the whole ${bpName()} yourself. Amazing!`);
    clearBlueprint();
  }
}

// Lair chests: the Kraken's Lair (in the ocean) and the Hydra Lair (on land) each hold treasure.
function openLairChest(x, y, z) {
  const k5 = k5ChestAt(x, y, z);                  // a chest of the zoo, museum, harbour... (k5places.js)
  if (k5) { takeLoot(x, y, z, k5Loot(k5.kind, x, y, z), K5_CHEST_TITLE[k5.kind]); return; }
  const r = n => chestRoll(x, y, z, n);
  const sea = [BIOME.OCEAN, BIOME.ICEBERGS, BIOME.CORAL].includes(biomeAt(x, z));
  const loot = [[I.DIAMOND, 3 + Math.floor(r(1) * 4)], [I.IRON_INGOT, 4 + Math.floor(r(2) * 6)], [pickaxeOrSword(r(3)), 1],
    [sea ? B.PRISMARINE : B.MOSSY_BRICKS, 8]];
  takeLoot(x, y, z, loot, sea ? "🧰 Kraken's Lair chest!" : '🧰 Hydra Lair chest!');
}

// ---------- the Nether ----------
let rocketTrip = false;                      // true while a Rocket Ship takes you to the next planet
let portalT = 0, portalLocked = false;       // seconds standing in a portal; locked after arriving until you step out
const NETHER_NAME = { overworld: 'the Overworld', nether: 'the Nether', end: 'the End', moon: 'the Moon', mars: 'Mars', ...MYTH_DIM_NAMES };

// Right click obsidian with Flint and Steel: if it is part of a valid frame, fill the inside with portal.
// kit says which blocks make the frame and the portal: obsidian for the Nether, Moon Portal Frames for the Moon.
function lightPortal(x, y, z, kit = NETHER_KIT) {
  const frame = findPortalFrame(x, y, z, kit.frame);
  if (!frame) {
    toast('🔥 Nothing happens', `A portal needs a rectangle of ${kit === NETHER_KIT ? 'obsidian' : BLOCKS[kit.frame].name + 's'} with an empty inside, at least 2 wide and 3 high. Corners are not needed.`);
    return;
  }
  for (const [px, py, pz] of frame.cells) changeBlock(px, py, pz, kit.portal);
  rebuildMesh();
  const kd = Object.keys(DIM_KITS).find(d => DIM_KITS[d] === kit);
  toast(kit === MOON_KIT ? '🌙 Moon portal lit!' : kd ? `${MYTH_DIM_ICONS[kd]} ${MYTH_DIM_TITLES[kd]} portal lit!` : '🌀 Portal lit!', `Stand inside it for ${PORTAL_TIME} seconds to travel.`);
}

// A frame block was broken: every portal block joined to it goes out.
function unlightPortal(x, y, z, portalId = B.NETHER_PORTAL) {
  for (const [px, py, pz] of portalBlocksNear(x, y, z, portalId)) {
    setBlock(px, py, pz, 0);
    MP.sendBlock(px, py, pz, 0, dimension());
  }
}

const inPortal = () => {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  return getBlock(x, Math.floor(p.y + 0.1), z) === B.NETHER_PORTAL || getBlock(x, Math.floor(p.y + 1), z) === B.NETHER_PORTAL;
};

// The dimension of the Moon, Upside-down, Dream or Crystal portal the player stands in, or null.
const portalDimHere = () => {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  return PORTAL_DIMS.get(getBlock(x, Math.floor(p.y + 0.1), z)) || PORTAL_DIMS.get(getBlock(x, Math.floor(p.y + 1), z)) || null;
};

const inEndPortal = () => {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  return getBlock(x, Math.floor(p.y + 0.1), z) === B.END_PORTAL || getBlock(x, Math.floor(p.y + 1), z) === B.END_PORTAL;
};

// Standing in a portal for a few seconds (no wait in Creative) takes you to the other dimension.
function updatePortal(dt) {
  if (inEndPortal()) {                                  // End portals take you at once
    if (!portalLocked) travel(dimension() === 'end' ? 'overworld' : 'end');
    return;
  }
  const other = portalDimHere();
  if (!inPortal() && !other) {
    portalLocked = false;
    portalT = Math.max(0, portalT - dt * 2);
  } else if (!portalLocked) {
    portalT += dt;
    if (gamemode === 'creative' || portalT >= PORTAL_TIME) travel(other ? (dimension() === 'overworld' ? other : 'overworld') : dimension() === 'nether' ? 'overworld' : 'nether');
  }
  $('portalFx').style.opacity = String(Math.min(0.85, portalT / PORTAL_TIME));
}

// Where to stand in the new dimension: in a portal that is already there, or in a new small one we build
// (an obsidian frame on an obsidian platform), so there is always a way back.
function arrivalSpot(dim, tx, tz, from = 'overworld') {
  if (dim === 'platform') return { ...PLATFORM_ARRIVAL };            // the start platform of the course, with the return portal
  tx = Math.round(tx); tz = Math.round(tz);
  const kit = DIM_KITS[dim] || DIM_KITS[from] || NETHER_KIT;       // the Moon, Upside-down, Dream and Crystal worlds have their own portal frames
  const found = findPortalNear(tx, tz, 16, kit.portal);
  if (found) return { x: found.x + 0.5, y: found.y, z: found.z + 0.5 };
  let x = tx, z = tz, floor;
  if (dim === 'nether' || dim === 'crystal') {
    const s = findNetherSpot(tx, tz);
    if (s) { x = s.x; z = s.z; floor = s.y - 1; } else floor = 27;           // no cave here: carve out room
  } else if (dim === 'bedrock') {
    floor = bedrockFloor(worldSeed(), tx, tz);                                 // the bedrock hills (bedrockdim.js)
  } else if (dim === 'upside') {
    floor = UPSIDE_FLOOR;                                                      // the cloud sea below the hanging land
  } else if (dim === 'dream') {
    const i = nearestDreamSpot(worldSeed(), tx, tz);                           // an island to arrive on
    x = i.x; z = i.z; floor = i.floor;
  } else if (dim === 'moon') {
    floor = Math.min(Math.max(surfaceY(tx, tz), 6), 38);
  } else {
    floor = Math.min(Math.max(surfaceY(tx, tz), SEA), 38);
  }
  for (const [bx, by, bz, id] of buildPortalAt(x, floor, z, 'x', kit)) MP.sendBlock(bx, by, bz, id, dim);
  return { x: x + 1.5, y: floor + 1, z: z + 0.5 };
}

// Go to another dimension (Nether coordinates are the Overworld's divided by 8).
function travel(dim) {
  const from = dimension();
  const landing = dim === 'mars' || from === 'mars' || rocketTrip;       // rockets and Mars: land on the ground, no portal (extras.js)
  if (dim === from) return;
  stopFishing();
  End.stop();
  const p = player.body.pos;
  const scale = dim === 'nether' ? 1 / 8 : from === 'nether' ? 8 : 1;
  let tx = p.x * scale, tz = p.z * scale;
  if (dim === 'platform') PlatG.noteEntry(p.x, p.z);                   // the Platform World remembers where its portal was, so the way home is short
  if (from === 'platform' && PlatG.entry()) { tx = PlatG.entry().x; tz = PlatG.entry().z; }
  saveWorld();                                         // keep the edits of the dimension we are leaving
  if (!setDimension(dim)) { toast('🚧 Not built yet', `${NETHER_NAME[dim]} does not exist yet.`); return; }
  if (trial) { clearTrial(scene); trial = null; }
  clearMobs(scene);
  Pets.dropRider();
  XF.Rides.dismount(true);
  let spot;
  if (landing && dim !== 'end' && from !== 'end') {
    const lx = Math.floor(p.x), lz = Math.floor(p.z), ly = surfaceY(lx, lz) + 1;
    spot = { x: lx + 0.5, y: dim === 'overworld' ? Math.max(ly, SEA + 1) : ly, z: lz + 0.5 };
  } else spot = dim === 'end' ? endArrival() : from === 'end' ? homeSpot() : arrivalSpot(dim, tx, tz, from);
  p.set(spot.x, spot.y, spot.z);
  player.body.vel.set(0, 0, 0);
  player.fallPeak = spot.y;
  player.burnT = 0;
  portalT = 0;
  portalLocked = true;                                 // no bouncing straight back until you step out
  updateChunks(spot.x, spot.z, 9999);
  meshDirty = false;
  rebuildMesh();
  Legends.resetSession();
  if (dim === 'end') startEndFight();
  else if (dim === 'moon') toast('🌙 The Moon', rocketTrip ? 'Low gravity: jump high! Use your Rocket Ship again to fly on to Mars or home.' : 'Low gravity: jump high! Look up to see the Earth. Step back into the portal to go home.');
  else if (dim === 'mars') toast('🔴 Mars', 'Red dust, mesas and canyons, and low gravity. Use your Rocket Ship to fly on or go home.');
  else if (MYTH_DIMS.includes(dim)) toast(`${MYTH_DIM_ICONS[dim]} ${MYTH_DIM_TITLES[dim]}`, MYTH_DIM_TEXT[dim]);
  else toast(dim === 'nether' ? '🔥 The Nether' : '🌍 The Overworld', dim === 'nether'
    ? 'Dark, hot and full of lava. Step back into the portal to go home.' : 'Welcome back.');
  saveWorld();
}

// The outer End (endmain.js): gateway, End Cities with Shulkers, Elytra, Chorus Fruit, Shulker Boxes.
const End = createEndExtras({
  player, keys, inv,
  gamemode: () => gamemode,
  toast: (a, b) => toast(a, b),
  addItem: (id, extra) => addItem(id, extra),
  consumeSelected: () => consumeSelected(),
  lookDir: () => lookDir(),
  damage: n => damage(n),
  chestRoll: (x, y, z, n) => chestRoll(x, y, z, n),
  takeLoot: (x, y, z, loot, title) => takeLoot(x, y, z, loot, title),
  fxBurst: (...a) => fxBurst(...a),
  tpFar: (x, y, z) => {                                // a long jump inside the End: bring the new chunks in at once
    player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y;
    updateChunks(x, z, 9999); meshDirty = false; rebuildMesh();
  },
  spawnMob: (key, pos, opts) => spawnMob(scene, key, pos, opts),
  mobAt,
  inWater: () => inWater(),
  busy: () => !!(hook || board || M.ridingCart()),
});

// ---------- the End ----------
let endDefeated = false;       // has this world's Ender Dragon been beaten? (Saved with the world; per player in multiplayer.)
let krakenDefeated = false, hydraDefeated = false;   // boss lairs beaten in this world (saved with it)
let krakenSpawned = false;     // the Kraken has already come out of its lair this session
const lairFights = new Set();  // lair bosses alive right now (a cheat-summoned boss does not count as beating a lair)
let inkT = 0;                  // seconds of Kraken ink left on the screen
let endVictory = false;        // the dragon just died: the exit portal is built after this frame's mob update

// You arrive on the obsidian platform at the edge of the island. Home is the Overworld spawn.
const endArrival = () => ({ x: END_PLATFORM.x + 0.5, y: END_PLATFORM.y + 1, z: END_PLATFORM.z + 0.5 });
function homeSpot() {
  const s = findSpawn();
  return { x: s.x + 0.5, y: s.y, z: s.z + 0.5 };
}

// Entering the End wakes the dragon (unless it was beaten) and puts a crystal on every pillar.
function startEndFight() {
  if (endDefeated) {
    for (const [x, y, z, id] of buildEndGateway()) MP.sendBlock(x, y, z, id, 'end');       // worlds from before the gateway get one now
    rebuildMesh();
    toast('🌌 The End', 'The dragon is gone. Step into the exit portal to go home, or the gateway on the west side to reach the outer islands.');
    return;
  }
  spawnMob(scene, 'ender_dragon', { x: 0.5, y: END_TOP + 14, z: 0.5 });
  for (const p of endPillars()) spawnMob(scene, 'end_crystal', { x: p.x + 0.5, y: p.top + 1, z: p.z + 0.5 });
  toast('🐲 The Ender Dragon!', 'Break the pink End Crystals on the pillars first: they heal the dragon. Climb the stairs on the pillars.');
}

// The dragon is beaten: the exit portal and the Dragon Egg appear in the middle of the island.
function finishDragon() {
  endDefeated = true;
  clearHostiles(scene);                                // leftover crystals
  for (const [x, y, z, id] of buildEndExit()) MP.sendBlock(x, y, z, id, 'end');
  for (const [x, y, z, id] of buildEndGateway()) MP.sendBlock(x, y, z, id, 'end');     // the way to the outer islands
  const p = player.body.pos;
  if (collidesBox(p.x, p.y, p.z, HALF, PLAYER_H)) p.set(5.5, END_TOP + 1, 0.5);   // don't leave the player inside the fountain
  rebuildMesh();
  toast('🏆 The Ender Dragon is defeated!', 'An exit portal opened in the middle of the island, and a gateway to the outer islands on the west side. The Dragon Egg is yours if you can reach it.');
  saveWorld();
}

// An End Crystal breaks with a small blast. It hurts a little if you are right next to it.
function crystalBoom(x, y, z) {
  if (explode(x, y, z, 1.5)) rebuildMesh();
  const p = player.body.pos;
  if (Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z) < 2.5) damage(2);
}

// Right click an End Portal Frame with an Eye of Ender: the eye fits. When all 12 frames have one, the middle opens.
function fillFrame(x, y, z, id) {
  if (id === B.END_PORTAL_FRAME_EYE) { toast('👁️ Already has an eye', 'Find a frame that is still empty.'); return; }
  if (!(inv[slot] && inv[slot].id === I.EYE_OF_ENDER)) {
    toast('🟢 Needs an Eye of Ender', 'Craft one from an Ender Pearl and Blaze Powder, hold it and right click the frame.');
    return;
  }
  changeBlock(x, y, z, B.END_PORTAL_FRAME_EYE);
  if (gamemode !== 'creative') consumeSelected();
  const ring = endPortalRing(x, y, z);
  if (ring && ring.filled) {
    for (const [px, py, pz] of ring.cells) changeBlock(px, py, pz, B.END_PORTAL);
    toast('🌌 The End Portal opens!', 'Step into the black middle to go to the End.');
  } else {
    toast('👁️ The eye fits!', ring ? `${ring.eyes} of 12 frames are filled.` : 'Put eyes in a ring of 12 frames.');
  }
  rebuildMesh();
}

// Right click an Eye of Ender in the Overworld: it points at the nearest stronghold. Like a thrown eye, it
// sometimes breaks (1 time in 5).
// Q with an orb in your hand: a Catch Orb is thrown forward in an arc (it catches a wild Overmon it hits); an Overmon's orb sends it out where it lands (or calls it back).
function throwOrb() {
  const s = inv[slot];
  return !!s && Overmon.throwOrb(s, { eye: eyePos(), dir: lookDir() }, ovCtx);
}
function useEye() {
  if (dimension() !== 'overworld') { toast('👁️ The eye is quiet', 'Eyes of Ender only find strongholds in the Overworld.'); return; }
  const p = player.body.pos;
  const s = findStronghold(p.x, p.z);
  if (!s) { toast('👁️ Nothing here', 'No stronghold found nearby. Try somewhere else.'); return; }
  const dist = Math.round(Math.hypot(s.x - p.x, s.z - p.z));
  let text = `The nearest stronghold is ${dist} blocks away, deep underground. Follow the arrow!`;
  if (dist < 45) text += ` The stairs down come out at ${s.entrance.x}, ${s.entrance.z}.`;
  toast(`👁️ The eye points ${arrowTo(s.x, s.z)}`, text);
  chatLines([`👁️ Stronghold: ${dist} blocks ${arrowTo(s.x, s.z)} (x ${s.x}, z ${s.z})`]);
  if (gamemode !== 'creative' && Math.random() < 0.2) {
    consumeSelected();
    toast('💨 The eye crumbles', 'It broke after pointing the way.');
  }
}

// Falling out of the Dream World: you float back onto the nearest island, no harm done.
function checkDreamVoid() {
  const body = player.body;
  if (dimension() !== 'dream' || body.pos.y >= 2 || player.dead) return false;
  const i = nearestDreamSpot(worldSeed(), body.pos.x, body.pos.z);
  body.pos.set(i.x + 0.5, i.y, i.z + 0.5);
  body.vel.set(0, 0, 0);
  player.fallPeak = i.y;
  toast('☁️ Wheee!', 'The clouds carried you back to an island.');
  return false;
}

// Falling out of the End kills you (Creative just puts you back on the platform).
function checkEndVoid() {
  const body = player.body;
  if (dimension() !== 'end' || body.pos.y >= -2 || player.dead) return false;
  if (gamemode !== 'creative' && VoidG.protectedNow()) return false;      // Void and Nightmare armour: voidgame.js floats you back
  if (gamemode === 'creative') {
    const a = endArrival();
    body.pos.set(a.x, a.y, a.z);
    body.vel.set(0, 0, 0);
    player.fallPeak = a.y;
  } else {
    player.health = 0;
    die('You fell out of the world.');
  }
  return true;
}

// Lava burns, and anything that sets you on fire keeps hurting for a few seconds. Water puts you out.
const inLava = () => {
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  return getBlock(x, Math.floor(p.y + 0.9), z) === B.LAVA || getBlock(x, Math.floor(p.y + 0.1), z) === B.LAVA;
};
function updateFire(dt, lava) {
  const p = player;
  if (gamemode === 'creative' || mods.fireImmune || effects.fire > 0 || Modes.fireImmune() || !WR.rule('fireDamage')) { p.burnT = 0; p.lavaT = 0; return; }
  if (lava) {
    p.burnT = 6;
    p.lavaT += dt;
    if (p.lavaT >= 0.5) { p.lavaT = 0; damage(2); showHitBy('', '', '🔥 You are burning! Get out of the lava!'); }
  } else p.lavaT = 0;
  if (p.burnT > 0) {
    if (inWater() && !lava) { p.burnT = 0; return; }
    p.burnT -= dt;
    p.burnTick += dt;
    if (p.burnTick >= 1) { p.burnTick = 0; damage(1); showHitBy('', '', '🔥 You are burning! Find water!'); }
  }
}

// The Warden wakes up when you come near an ancient city's middle, or step on a sculk sensor.
const wardenWoken = new Set();
let sensorCd = 0;
function updateWarden(dt) {
  sensorCd = Math.max(0, sensorCd - dt);
  const p = player.body.pos;
  if (p.y > 16 || mobAlive('warden')) return;
  const city = ancientCityWithin(p.x, p.z, 12);
  if (!city) return;
  const key = `${city.x},${city.z}`;
  const onSensor = getBlock(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)) === B.SCULK_SENSOR;
  const near = Math.hypot(city.x - p.x, city.z - p.z) <= 12;
  if ((near && !wardenWoken.has(key)) || (onSensor && sensorCd <= 0)) {
    wardenWoken.add(key);
    sensorCd = 60;
    spawnMob(scene, 'warden', { x: city.x + 0.5, y: 4, z: city.z + 5.5 });
    toast('👁️ The Warden wakes!', 'It is slow, but it hits very hard. Run for the stairs!');
  }
}

// Summon a boss at its altar. Only one boss at a time.
function summonBoss(key) {
  if (bossStatus()) { toast('🐲 A boss is already here', 'Defeat it first!'); return; }
  const d = forwardFlat();
  const p = player.body.pos;
  spawnMob(scene, key, { x: p.x + d.x * 14, y: p.y + 8, z: p.z + d.z * 14 });
  const intro = key === 'ender_dragon'
    ? ['🐲 The Ender Dragon awakens!', 'It has 400 health and hits hard. Good luck!']
    : ['💀 The Wither rises!', 'It breaks blocks as it flies. Hit it fast!'];
  toast(intro[0], intro[1]);
}

// The Kraken's Lair wakes the Kraken when you come within 16 blocks, once each session, until it is beaten.
let lairCheckT = 0;
function updateBossLairs(dt) {
  lairCheckT -= dt;
  if (lairCheckT > 0) return;
  lairCheckT = 1;
  if (krakenDefeated || krakenSpawned || dimension() !== 'overworld' || settings.difficulty === 'Peaceful' || bossStatus()) return;
  const p = player.body.pos;
  const lair = krakenLairWithin(p.x, p.z, 16);
  if (!lair) return;
  krakenSpawned = true;
  lairFights.add('kraken_boss');
  spawnMob(scene, 'kraken_boss', { x: lair.x + 0.5, y: lair.y + 2, z: lair.z + 0.5 });
  toast("🐙 The Kraken's Lair!", 'The Kraken has 350 health. Watch for its tentacles and ink!');
}

// Right click the Hydra Altar to wake the hydra, once, until it is beaten.
function useHydraAltar(x, y, z) {
  if (hydraDefeated) { toast('🐍 The altar is quiet', 'You already beat the hydra of this lair.'); return; }
  if (bossStatus()) { toast('🐲 A boss is already here', 'Defeat it first!'); return; }
  lairFights.add('hydra_boss');
  spawnMob(scene, 'hydra_boss', { x: x + 0.5, y: y + 1, z: z - 1.5 });
  toast('🐍 The Hydra awakens!', 'Cut off its heads. If you stop hitting for 5 seconds, two grow back!');
}

// Boss loot goes straight into your inventory. A lair boss that dies stays beaten for this world.
const BOSS_LOOT = {
  kraken_boss: [[I.DIAMOND, 6], [I.KRAKEN_TOOTH, 1]],
  hydra_boss: [[I.DIAMOND, 5], [I.IRON_INGOT, 6], [I.HYDRA_SCALE, 1]],
};
const BOSS_COUNTS_AS = { kraken_boss: 'kraken', hydra_boss: 'hydra' };       // also counts for the normal monster's challenge
function bossDefeated(key) {
  K10.event('boss', key);                  // the newspaper
  fire('kill', BOSS_COUNTS_AS[key]);
  for (const [id, n] of BOSS_LOOT[key]) for (let i = 0; i < n; i++) addItem(id);
  if (lairFights.delete(key)) { if (key === 'kraken_boss') krakenDefeated = true; else hydraDefeated = true; saveWorld(); }
  inkT = 0;
  toast(key === 'kraken_boss' ? '🏆 The Kraken is defeated!' : '🏆 The Hydra is defeated!',
    'Loot: ' + BOSS_LOOT[key].map(([id, n]) => `${n} ${itemName(id)}`).join(', ') + '.');
}

// Wireless network (wireless.js): a transmitter next to a lit lever (or button, or Redstone Block) powers the receivers on its
// channel inside its range; a Wireless Remote switches a whole channel. A receiver that lights up powers what touches it.
WLm.register(RS);
const WL = WLm.makeWireless({
  getBlock: (x, y, z) => getBlock(x, y, z), getData: (x, y, z) => getData(x, y, z), setData: (x, y, z, d) => setData(x, y, z, d),
  findBlocks: ids => findBlocks(ids),
  flip: (x, y, z, id) => { const old = getBlock(x, y, z); setBlock(x, y, z, id); M.blockChanged(x, y, z, old, id); },   // every player works this out alone
  share: (x, y, z, id) => MP.sendBlock(x, y, z, id, dimension(), getData(x, y, z)),
  toast: (t, s) => toast(t, s), prompt: (t, h, i, done) => M.prompt(t, h, i, done),
  sendGame: o => MP.sendGame(o), dimension: () => dimension(), dirty: () => { redstoneDirty = true; redTimer = 0; },
});
const PT = initPlaytime({
  toast: (t, s) => toast(t, s), saveWorld: () => saveWorld(), quitToTitle: () => quitToTitle(),
  sendGame: o => MP.sendGame(o), setting: id => settings[id],
});
function updateRedstone(dt) {
  redTimer -= dt;
  if (redTimer > 0 || !redstoneDirty) return;
  redTimer = 0.5;
  redstoneDirty = false;
  if (WL.update()) rebuildMesh();
}

// ---------- update ----------
let fogFar = 110;                    // how far the fog reaches in the Overworld (set from Render Distance)
let stars = null;                    // the End's starry sky (made in initThree, shown only in the End)

// The Nether has dark red fog and no sun, so no day and night there.
function updateNetherLight() {
  scene.background = NETHER_SKY;
  scene.fog.color.copy(NETHER_SKY);
  scene.fog.near = fogFar * 0.08;
  scene.fog.far = fogFar * 0.6;
  ambient.color.copy(NETHER_LIGHT);
  ambient.intensity = 0.55 + (settings.brightness - 50) / 250;
  sun.intensity = 0;
  return 0.6;
}

// The End: dark purple-black sky with stars, no sun, so no day and night there.
function updateEndLight() {
  scene.background = END_SKY;
  scene.fog.color.copy(END_SKY);
  scene.fog.near = fogFar * 0.3;
  scene.fog.far = fogFar * 0.95;
  ambient.color.copy(END_LIGHT);
  ambient.intensity = 0.5 + (settings.brightness - 50) / 250;
  sun.intensity = 0;
  return 0.6;
}

// Weather darkens and greys the sky; a lightning flash lights it up for a moment.
const STORM_SKY = new THREE.Color(0x5b6472);
const PALE_SKY = new THREE.Color(0x9aa39e);
const FLASH_SKY = new THREE.Color(0xf0f0ff);
let paleFog = 0;                      // 0 to 1: how much the Pale Garden's dim grey fog has crept in
function weatherLight(L) {
  const wl = weatherLook();
  const inPale = dimension() === 'overworld' && biomeAt(Math.floor(player.body.pos.x), Math.floor(player.body.pos.z)) === BIOME.PALE_GARDEN;
  paleFog += ((inPale ? 1 : 0) - paleFog) * 0.03;
  if (paleFog > 0.01) {
    scene.background.lerp(PALE_SKY.clone().multiplyScalar(0.35 + 0.65 * L), paleFog * 0.75);
    scene.fog.near *= 1 - 0.7 * paleFog;
    scene.fog.far *= 1 - 0.55 * paleFog;
    ambient.intensity *= 1 - 0.25 * paleFog;
  }
  if (wl.dim > 0) {
    scene.background.lerp(STORM_SKY.clone().multiplyScalar(0.2 + 0.8 * L), wl.dim * 0.8);
    scene.fog.near *= 1 - 0.4 * wl.dim;
    scene.fog.far *= 1 - 0.3 * wl.dim;
    sun.intensity *= 1 - 0.7 * wl.dim;
    ambient.intensity *= 1 - 0.2 * wl.dim;
  }
  if (wl.flash > 0) {
    scene.background.lerp(FLASH_SKY, wl.flash * 0.6);
    ambient.intensity += wl.flash;
  }
  scene.fog.color.copy(scene.background);
}

// The Moon: a black starry sky with the Earth in it. The sun still rises and sets (it is "night" for the aliens when it is down).
function updateMoonLight() {
  const sunH = Math.sin(dayTime * Math.PI * 2);
  const L = Math.max(0, Math.min(1, (sunH + 0.15) / 0.4));
  scene.background = MOON_SKY;
  scene.fog.color.copy(MOON_SKY);
  scene.fog.near = fogFar * 0.6;
  scene.fog.far = fogFar * 1.1;
  ambient.color.setHex(0xe4eaff);
  ambient.intensity = 0.3 + 0.4 * L + (settings.brightness - 50) / 250;
  sun.intensity = 0.1 + 0.6 * L;
  const a = dayTime * Math.PI * 2;
  sun.position.set(Math.cos(a) * 100, Math.sin(a) * 100, 30);
  return L;
}

// The Upside-down, Dream and Crystal worlds: one fixed sky colour and soft light all day (see MYTH_LOOK in mythdims.js).
const mythSky = new THREE.Color();
function updateMythLight(look) {
  mythSky.setHex(look.sky);
  scene.background = mythSky;
  scene.fog.color.copy(mythSky);
  scene.fog.near = fogFar * 0.5;
  scene.fog.far = fogFar * 1.1;
  ambient.color.setHex(look.ambient);
  ambient.intensity = look.light + (settings.brightness - 50) / 250;
  sun.intensity = 0.35;
  sun.position.set(30, 100, 30);
  return 1;
}

// Mars: a dusty orange sky by day, black and starry at night. Same sun as the Moon.
const MARS_DAY = new THREE.Color(0xc98a62), MARS_NIGHT = new THREE.Color(0x120a0c);
function updateMarsLight() {
  const sunH = Math.sin(dayTime * Math.PI * 2);
  const L = Math.max(0, Math.min(1, (sunH + 0.15) / 0.4));
  scene.background = MARS_NIGHT.clone().lerp(MARS_DAY, L);
  scene.fog.color.copy(scene.background);
  scene.fog.near = fogFar * 0.5;
  scene.fog.far = fogFar * 1.1;
  ambient.color.setHex(0xffe0cc);
  ambient.intensity = 0.3 + 0.4 * L + (settings.brightness - 50) / 250;
  sun.intensity = 0.1 + 0.6 * L;
  const a = dayTime * Math.PI * 2;
  sun.position.set(Math.cos(a) * 100, Math.sin(a) * 100, 30);
  return L;
}

function updateLight() {
  stars.visible = dimension() === 'end' || dimension() === 'moon' || dimension() === 'mars' || (MYTH_LOOK[dimension()] || {}).stars === true;
  if (stars.visible) { stars.position.copy(camera.position); stars.scale.setScalar(camera.far * 0.9); }
  if (dimension() === 'end') return updateEndLight();
  if (dimension() === 'moon') return updateMoonLight();
  if (dimension() === 'mars') return updateMarsLight();
  if (dimension() === 'nether') return updateNetherLight();
  if (MYTH_LOOK[dimension()]) return updateMythLight(MYTH_LOOK[dimension()]);
  ambient.color.setHex(0xffffff);
  scene.fog.near = fogFar * 0.45;
  scene.fog.far = fogFar;
  const sunH = Math.sin(dayTime * Math.PI * 2);
  let L = Math.max(0, Math.min(1, (sunH + 0.15) / 0.4));
  L = Math.max(L, mods.nightLight);
  scene.background = SKY_DAY.clone().lerp(NIGHT_SKY, 1 - L);
  scene.fog.color.copy(scene.background);
  ambient.intensity = Math.max(0.05, 0.25 + 0.5 * L + (settings.brightness - 50) / 250);
  sun.intensity = 0.05 + 0.6 * L;
  weatherLight(L);                      // weather: a darker, greyer sky, and lightning flashes
  const a = dayTime * Math.PI * 2;
  sun.position.set(Math.cos(a) * 100, Math.sin(a) * 100, 30);
  return L;
}

// Day length: Always Day and Always Night freeze the clock, Fast Day speeds it up.
function nextDayTime(t, dt) {
  if (mods.alwaysDay) return 0.25;
  if (mods.alwaysNight) return 0.75;
  return (t + dt * mods.dayMul / dayLen()) % 1;
}

// Rainbow World: tint all blocks with a slowly turning colour.
let rainbowT = 0;
function updateRainbow(dt) {
  if (!solidMat) return;
  rainbowT += dt;
  if (mods.rainbow) solidMat.color.setHSL((rainbowT / 20) % 1, 0.55, 0.78);
  else if (solidMat.color.getHex() !== 0xffffff) solidMat.color.setHex(0xffffff);
}

// Item Rain: a free common item every 30 seconds.
const RAIN_ITEMS = [B.DIRT, B.COBBLE, B.PLANKS, B.SAND, B.WOOD, I.STICK, I.COAL, I.RAW_IRON];
let rainT = 0;
function updateItemRain(dt) {
  if (!mods.itemRain || gamemode === 'creative') { rainT = 0; return; }
  rainT += dt;
  if (rainT < 30) return;
  rainT = 0;
  const id = RAIN_ITEMS[Math.floor(Math.random() * RAIN_ITEMS.length)];
  addItem(id);
  toast('🎁 Item Rain', 'A ' + itemName(id) + ' dropped into your bag.');
}

// Water Walker: stand on the water's top. Returns true while you are on top of the water.
function walkOnWater(body) {
  if (!mods.waterWalker || keys.ShiftLeft || keys.ShiftRight || body.vel.y > 1) return false;
  const x = Math.floor(body.pos.x), z = Math.floor(body.pos.z), y = Math.floor(body.pos.y - 0.01);
  if (getBlock(x, y, z) !== B.WATER || getBlock(x, y + 1, z) === B.WATER) return false;
  body.pos.y = y + 1;
  body.vel.y = 0;
  body.onGround = true;
  return true;
}

// ---------- weather, volcanoes, copper and other slow things ----------
let weatherQuiet = 2;                // seconds after loading when a weather change is not announced
let roofed = false, roofT = 0;       // is there a roof over the player's head (then less rain is drawn)
const WEATHER_TEXT = { rain: ['🌧️ Rain', 'It started to rain.'], thunder: ['⛈️ Thunderstorm', 'Thunder and lightning!'],
  snow: ['❄️ Snow', 'It started to snow.'], clear: ['☀️ Clear', 'The weather cleared up.'] };

function checkRoof(dt) {
  roofT -= dt;
  if (roofT > 0) return;
  roofT = 0.3;
  const p = player.body.pos, x = Math.floor(p.x), z = Math.floor(p.z);
  roofed = false;
  for (let y = Math.floor(p.y + 2); y < H && !roofed; y++) roofed = getBlock(x, y, z) !== 0;
}

// Lightning only starts a fire if the game has a fire block.
function lightningStrike(x, y, z) {
  ZC.onStrike(player.body.pos, x, z);      // Zombie Curse: a bolt that hits you
  if (B.FIRE && getBlock(x, y, z) === B.GRASS && getBlock(x, y + 1, z) === 0) { changeBlock(x, y + 1, z, B.FIRE); meshDirty = true; }
}

// Zombie Curse wiring: what the module needs from the game (it does the rest).
ZC.init({
  toast: (t, s) => toast(t, s), burnMsg: t => showHitBy('', '', t), damage: n => damage(n, 'fire'),
  rebuild: () => { if (char) rebuildPlayerModel(); }, enabled: () => !(world && world.cl),      // off in Classic rules
  solid: (x, y, z) => isSolid(x, y, z),
  state: () => ({ dim: dimension(), day: dimension() === 'overworld' && lastLight >= 0.4, wet: inWater(), rain: getWeather().precip === 'rain',
    helmet: !!loadout.armor[0], gm: gamemode, x: player.body.pos.x, y: player.body.pos.y, z: player.body.pos.z }),
});

// The day the weather plan reads: it stands still while the Weather cycle rule is off.
let frozenWeatherDay = 0;
function weatherDay() { if (WR.rule('doWeatherCycle')) frozenWeatherDay = dayCount + dayTime; return frozenWeatherDay; }
function tickWeather(dt) {
  checkRoof(dt);
  const p = player.body.pos, biome = biomeAt(Math.floor(p.x), Math.floor(p.z));
  const changed = updateWeather(dt, {
    seed: builtSeed || 1, day: weatherDay(), active: dimension() === 'overworld', pos: p,
    cold: biome === BIOME.SNOW || biome === BIOME.ICE_SPIKES || p.y >= 36, covered: roofed,
    groundY: (x, z) => surfaceY(x, z), onStrike: lightningStrike,
  });
  weatherQuiet = Math.max(0, weatherQuiet - dt);
  if (changed && !weatherQuiet) toast(...WEATHER_TEXT[changed]);
}

// Pink petals drift down in a Cherry Grove.
function tickPetals(dt) {
  if (dimension() !== 'overworld' || biomeAt(Math.floor(player.body.pos.x), Math.floor(player.body.pos.z)) !== BIOME.CHERRY) return;
  if (Math.random() > dt * 8) return;
  const p = player.body.pos;
  fxSpawn(p.x + (Math.random() - 0.5) * 18, p.y + 5 + Math.random() * 4, p.z + (Math.random() - 0.5) * 18, 0.6, -0.4, 0.3, 0xffb7d5, 9, 0.1);
}

// Volcanoes erupt every few minutes while you are near one: sparks, lava bombs that fall back down, and a shake.
let eruption = null, eruptT = 45 + Math.random() * 45, shake = 0;
function updateVolcano(dt) {
  shake = 0;
  if (dimension() !== 'overworld') { eruption = null; return; }
  const p = player.body.pos;
  if (!eruption) {
    eruptT -= dt;
    if (eruptT > 0) return;
    const v = volcanoWithin(p.x, p.z, 80);
    eruptT = v ? 150 + Math.random() * 150 : 20;
    if (v) { eruption = { x: v.x + 0.5, y: v.y, z: v.z + 0.5, t: 10, bomb: 0 }; toast('🌋 The volcano erupts!', 'Lava bombs! Stay away from the crater.'); }
    return;
  }
  const e = eruption;
  e.t -= dt;
  e.bomb -= dt;
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * Math.PI * 2;
    fxSpawn(e.x + Math.cos(a) * 2, e.y, e.z + Math.sin(a) * 2, Math.cos(a) * 3, 10 + Math.random() * 10, Math.sin(a) * 3, Math.random() < 0.5 ? 0xff6a10 : 0xffc040, 2.2, 14);
  }
  if (e.bomb <= 0) {
    e.bomb = 0.8;
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 7;
    launchFireball(scene, new THREE.Vector3(e.x, e.y + 1, e.z), new THREE.Vector3(Math.cos(a) * v, 20 + Math.random() * 8, Math.sin(a) * v), { volcano: true, dmg: 5 });
  }
  shake = Math.max(0, 1 - Math.hypot(p.x - e.x, p.z - e.z) / 70) * 0.14;
  if (e.t <= 0) eruption = null;
}

// Copper turns green over time: each Copper Block you placed has a small chance, every half minute, to go one step further.
let copperT = 30;
function tickCopper(dt) {
  copperT -= dt;
  if (copperT > 0) return;
  copperT = 30;
  if (dimension() !== 'overworld') return;
  const p = player.body.pos;
  for (const [x, y, z, id] of editedBlocksOf(COPPER_STAGES.slice(0, -1))) {
    if (Math.hypot(x - p.x, z - p.z) > 90 || Math.random() > 0.1) continue;
    changeBlock(x, y, z, COPPER_STAGES[COPPER_STAGES.indexOf(id) + 1]);
    meshDirty = true;
  }
}

// The block at the top of a column, for the Map.
function topBlockAt(x, z) {
  for (let y = H - 1; y >= 0; y--) { const id = getBlock(x, y, z); if (id) return id; }
  return 0;
}

// Holding a Map shows the picture in the corner of the screen.
function tickMap() {
  const it = inv[slot];
  if (!(it && it.id === I.MAP) || dimension() !== 'overworld') { hideMap(); return; }
  if (!it.mid) it.mid = newMapId();           // an old Map from before they had pictures
  const p = player.body.pos;
  setGroupMarks(MP.active() ? Friends.mapMarks() : []);
  showMap(it.mid, { x: p.x, z: p.z, yaw: player.yaw }, topBlockAt);
}

// Turn the camera: smooth in the mouse turn that is waiting, then arrow keys and the screen edge (Free Mouse).
function applyLook(dt) {
  if (pendYaw || pendPitch) {
    const ty = settings.smoothing ? Ctl.smoothTake(pendYaw, dt) : pendYaw, tp = settings.smoothing ? Ctl.smoothTake(pendPitch, dt) : pendPitch;
    pendYaw = Math.abs(pendYaw - ty) < 1e-5 ? 0 : pendYaw - ty;
    pendPitch = Math.abs(pendPitch - tp) < 1e-5 ? 0 : pendPitch - tp;
    turnBy(ty, tp);
  }
  if (freeMode() && active()) {
    const dragging = rightDown && rightDown.state === 'drag';
    const r = Ctl.freeTurnRates(arrowKeys, cursor.inside && !dragging && settings.edgeTurn ? cursor : null, settings.sensitivity);
    turnBy(r.yaw * dt, r.pitch * dt);
  }
}
// Add to the camera angles (pitch is kept from flipping over).
function turnBy(dyaw, dpitch) {
  player.yaw += dyaw;
  player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch + dpitch));
}
// A mouse turn in pixels: smoothed in over a few frames, or applied at once.
function mouseTurn(dx, dy) {
  const sens = 0.002 * settings.sensitivity / 100;
  const dyaw = -dx * sens, dpitch = -dy * sens * (settings.invertMouse ? -1 : 1);
  if (settings.smoothing) { pendYaw += dyaw; pendPitch += dpitch; } else turnBy(dyaw, dpitch);
}

function update(dt) {
  { const tt = $('tThrow'), s = inv[slot]; const on = !!s && (s.id === I.CATCH_ORB || !!s.om) && !Modes.trust(); if (tt && tt.hidden === on) tt.hidden = !on; }     // the Throw button shows only with an orb in your hand
  const p = player;
  const body = p.body;
  if (sleep) { updateSleep(dt); updateHud(); return; }
  if (XF.photoActive()) { XF.photoUpdate(dt); return; }        // photo mode: the game is paused, the camera flies
  applyLook(dt);
  const prevTime = dayTime;
  if (WR.rule('doDaylightCycle')) dayTime = nextDayTime(dayTime, dt);       // Game Rules: daylight cycle
  if (dayTime < prevTime) { dayCount++; M2.endNight(insomnia, false); Modes.onNewDay(); if (manhunt) newDay(); }
  if (manhunt) updateManhunt(dt);
  const light = updateLight();
  lastLight = light;
  tickWeather(dt);
  tickPetals(dt);
  updateVolcano(dt);
  tickCopper(dt);
  fxUpdate(dt);
  updateLimbFx(scene, dt);            // lost limb cubes and Wounded hearts (limbfx.js)
  RSR.tick(dt);                       // Wounded, Downed and Knocked out timers (rsrun.js)
  JR.tick(dt);                        // Doctor Potions grow back, the Spy's burst, Call Doctor marker (jobsrun.js)
  updateSpells(dt);
  Gadgets.update(dt);
  K3.update(dt);
  K8.update(dt);
  if (spells.night > 0 || (char && char.bonus && char.bonus.night)) nightVision();
  updateFx(scene, dt);
  updateBlueprint();
  Carry.update(inv[slot], Carry.previewing() ? reachHit(eyePos(), lookDir(), REACH) : null);
  updateRainbow(dt);
  updateItemRain(dt);
  if (fx.nightOn()) ambient.intensity = Math.max(ambient.intensity, 0.9);   // Night Vision
  fpsT += dt; fpsN++;
  if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }

  // "Survive a whole night": alive from the start of a night until morning
  if (dimension() === 'overworld') {
    const night = light < 0.4;
    if (wasNight === null) wasNight = night;
    if (night && !wasNight) nightAlive = true;
    if (!night && wasNight && nightAlive) { nightAlive = false; record('survive_night'); }
    wasNight = night;
  }

  for (const k of Object.keys(p.cd)) p.cd[k] = Math.max(0, p.cd[k] - dt);
  attackCd = Math.max(0, attackCd - dt);
  if (!RSR.canAct()) { attackQueued = false; mouseLeft = false; }              // Real Sword Fighting: Downed / Knocked out
  JR.builderRepeat(dt, mouseRight && rightEat);                                 // a Builder who holds right click keeps placing blocks
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.rushT = Math.max(0, p.rushT - dt);
  p.invisT = Math.max(0, p.invisT - dt);
  fx.update(dt);
  for (const k of Object.keys(effects)) effects[k] = Math.max(0, effects[k] - dt);
  if (effects.regen > 0 && p.health > 0 && !RSR.healBlocked()) p.health = Math.min(20, p.health + dt);       // Totem: heal 1 a second
  // a shield held up (right click) blocks hits from the front, and slows you down; a bow in hand draws instead
  blocking = mouseRight && !screen && RSR.canShield() && !!shieldStack() && !(inv[slot] && inv[slot].id === I.BOW) && !p.dead;
  p.sinceHurt += dt;
  // you heal on your own, but not while you are starving
  if (!mods.noRegen && !RSR.healBlocked() && WR.rule('naturalRegeneration') && p.sinceHurt > 5 && p.health > 0 && p.health < Math.max(20, (Modes.maxHealth() + extraHp())) && (gamemode === 'creative' || p.hunger.food >= 7)) p.health = Math.min(Math.max(20, (Modes.maxHealth() + extraHp())), p.health + dt * ((Modes.maxHealth() + extraHp()) > 20 ? 2 : 0.5));
  let jumped = false;

  // movement input
  // sprinting stops when you stop moving forward, like Minecraft
  if (keys.ControlLeft || keys.ControlRight) sprinting = true;
  if (!keys.KeyW && !keys.ArrowUp && !(touchMove.y < -0.3)) sprinting = false;
  if (inWater() && mobsWithin(body.pos, 10).some(m => m.key === 'dolphin')) spells.speed = Math.max(spells.speed, 1);   // a dolphin nearby: swim faster
  if (!Modes.canSprint() || !RSR.canSprint()) sprinting = false;              // Team Battle Babies can't sprint
  const walkMul = Modes.speedMul() * (superHunter() ? 1.3 : 1) * (sprinting ? 1.3 * mods.sprintMul : 1) * (hasPower('speed') ? 1.5 : 1) * (spells.speed > 0 ? SPELL_MUL.speed : 1) * Gadgets.walkMul() * K3.walkMul(inWater()) * K8.walkMul() * K9.walkMul() * (p.rushT > 0 ? 1.8 : 1) * fx.speedMul() * mods.walkMul * Legends.slowMul() * (blocking ? F.SHIELD_WALK : 1) * M.moveMul() * KT.moveMul() * (1 + ((char && char.bonus && char.bonus.speed) || 0)) * RSR.speedMul();      // Real Sword Fighting: lost legs, Downed, Knocked out
  const lava = inLava();
  const onTop = walkOnWater(body);
  const water = (inWater() && !onTop) || lava;                 // lava slows you down like water, and you can swim up out of it

  // Breath: runs out while your head is underwater, then you lose a heart every second.
  const headUnder = getBlock(Math.floor(body.pos.x), Math.floor(body.pos.y + EYE), Math.floor(body.pos.z)) === B.WATER;
  if (headUnder && Creatures.breathing() && !p.kingToast) { p.kingToast = true; toast('🫧 Air bubbles!', 'You can breathe in the Mermaid Kingdom.'); }
  if (headUnder && gamemode !== 'creative' && !fx.waterOn() && effects.water <= 0 && !(char && char.bonus && char.bonus.water) && !Creatures.breathing() && !K3.waterBreathing() && !XF.Rides.inSub()) {
    p.air = Math.max(0, p.air - dt / (1 + 0.5 * F.enchLevel(loadout.armor[0], 'respiration')));       // Respiration: longer breath
    if (p.air === 0) {
      p.drownT += dt;
      if (p.drownT >= 1) { p.drownT = 0; damage(2, 'drown'); showHitBy('', '', '🌊 You are drowning! Swim up for air!'); }
    }
  } else {
    p.air = Math.min(AIR_MAX, p.air + dt * 5);
    p.drownT = 0;
  }
  const f = forwardFlat(), r = rightFlat();
  let wx = 0, wz = 0;
  if (keys.KeyW || keys.ArrowUp) { wx += f.x; wz += f.z; }
  if (keys.KeyS || keys.ArrowDown) { wx -= f.x; wz -= f.z; }
  if (keys.KeyA || keys.ArrowLeft) { wx -= r.x; wz -= r.z; }
  if (keys.KeyD || keys.ArrowRight) { wx += r.x; wz += r.z; }
  if (touchMove.x || touchMove.y) {
    wx += f.x * -touchMove.y + r.x * touchMove.x;
    wz += f.z * -touchMove.y + r.z * touchMove.x;
  }
  if (PlatG.side()) { const sd = PlatG.steer(keys, touchMove); wx = sd.wx; wz = sd.wz; player.yaw = PlatG.facingYaw(); player.pitch = 0; }       // Platform World side view: left/right along the course
  { const mh = (Modes.maxHealth() + extraHp()); if (player.health > mh) player.health = mh; if (Modes.regen() > 0 && !player.dead && !RSR.healBlocked() && player.health < mh) player.health = Math.min(mh, player.health + dt * Modes.regen()); }   // Team Battle hearts and Regeneration
  { const g = playerModel.group; if (g.userData.base === undefined) g.userData.base = g.scale.x; g.scale.setScalar(g.userData.base * Modes.bodySize()); }     // Babies are small
  if (spectating()) { player.flying = true; player.invuln = 1; attackQueued = false; mouseLeft = false; mouseRight = false; }   // out of a Team Battle: watch only
  { const tf = Modes.trustFlies(); if (tf) { player.flying = true; player.invuln = 1; trustFlew = true; } else if (trustFlew) { trustFlew = false; player.flying = false; } }     // Who Can You Trust?: ghosts and half-dead robots fly
  const frz = Modes.frozen() || KT.viewing();                  // race countdown, the seeker's 30 seconds, viewing builds
  if (frz) { wx = 0; wz = 0; attackQueued = false; }
  const wl = Math.hypot(wx, wz);
  if (wl > 0) { wx /= wl; wz /= wl; }
  const waterMul = water ? 0.6 : 1;
  const gravity = (modGravity ? 1 : 0) * GRAVITY * mods.gravityMul * planetGravity(dimension()) * gravityMulOf(dimension()) * K8.gravityMul();        // the Moon pulls 0.3 times as hard
  const sneak = !!(keys.ShiftLeft || keys.ShiftRight);
  const climb = p.flying || p.dashT > 0 || hook || board ? 0 : climbing();
  const prevX = body.pos.x, prevZ = body.pos.z;

  End.update(dt);                              // gateway, End City Shulkers, starting and stopping a glide (endmain.js)
  // riding: the mount moves (and carries the player); see pets.js
  const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - touchMove.y;
  const steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touchMove.x;
  const compRide = Comp.update(dt, { wx, wz, jump: !!keys.Space, sneak, sprint: sprinting }, compCtx);       // companions follow, fight and carry you (companions.js)
  const riding = Pets.update(dt, { wx, wz, jump: !!keys.Space, sneak, sprint: sprinting }, petCtx) || compRide
    || XF.Rides.update(dt, { thr: Math.max(-1, Math.min(1, thr)), steer: Math.max(-1, Math.min(1, steer)), wx, wz, sneak })   // karts, balloons, coasters... (extrasrides.js)
    || K9.rideUpdate(dt, { thr: Math.max(-1, Math.min(1, thr)), steer: Math.max(-1, Math.min(1, steer)), sneak });     // the sled (k9game.js)
  K3.noteRiding(riding);                                  // the Lance charges while you ride
  const seated = !riding && Store.sitStep(body, { wx, wz, jump: !!keys.Space, sneak });      // sitting on a chair (storegame.js)
  Store.update(dt, { x: body.pos.x, y: body.pos.y, z: body.pos.z, yaw: p.yaw, dim: dimension() });
  Creatures.update(dt, crCtx);
  Myth.update(dt, crCtx);                      // Mythcraft creatures (mythcreatures.js)
  Animals.update(dt, crCtx);                   // real animals (animals.js)
  K4.update(dt, crCtx);                        // baby farm animals and pandas, goldfish in Fish Bowls (k4.js)
  k5Tick(dt, scene, dimension(), player.body.pos, k5PensNear);   // zoo and aquarium animals (k5crit.js)
  Overmon.update(dt, ovCtx);                   // wild Overmon, your squad, arenas (overmon.js)
  KT.update(dt);                               // traps, lasers, motion sensors, guards, turrets, the camera view (trapgame.js)
  if (riding || seated) {
    body.vel.set(0, 0, 0);
  } else if (hook) {
    pullHook(dt);
  } else if (board) {
    if (sneak) endBoard(true);
    else { body.vel.x = wx * BOARD_SPEED; body.vel.z = wz * BOARD_SPEED; body.vel.y = 0; }
  } else if (End.gliding()) {
    End.glideMove(dt);                        // Elytra: gliding steers the velocity (endextras.js)
  } else if (p.dashT > 0) {
    p.dashT -= dt;
    body.vel.x = p.dashDir.x * 22;
    body.vel.z = p.dashDir.z * 22;
    if (!p.flying) body.vel.y = Math.max(body.vel.y - gravity * dt, -30);
    // hit monsters you run through, once each
    for (const m of hostilesWithin(body.pos, 1.5)) {
      if (!p.dashHit.has(m)) { hitMob(m, 6, body.pos); p.dashHit.add(m); }
    }
  } else if (p.flying) {
    const speed = WALK * 1.6;
    body.vel.x = wx * speed;
    body.vel.z = wz * speed;
    body.vel.y = (keys.Space && !frz ? 8 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 8 : 0);
    if (frz) body.vel.y = 0;
  } else {
    if (p.knockT > 0) {                       // knocked back: the push wins over walking for a moment
      p.knockT -= dt;
      body.vel.x = p.kx; body.vel.z = p.kz;
    } else {
      const gm = groundEffects();       // Speedy blocks, honey armour, ice armour
      slideTo(body, wx * WALK * walkMul * gm.speed * waterMul + (p.pullX || 0), wz * WALK * walkMul * gm.speed * waterMul + (p.pullZ || 0), dt, gm.slip);
    }
    p.pullX = p.pullZ = 0;
    if (climb) {
      // ladder: forward or jump climbs, sneak holds, otherwise you slide down slowly; scaffolding: jump up, sneak down, else hold
      const fwd = keys.KeyW || keys.ArrowUp || touchMove.y < -0.3;
      if (climb === B.LADDER || climb === B.BEAN_VINE) body.vel.y = sneak ? 0 : fwd || keys.Space ? 4 : -2.5;
      else body.vel.y = keys.Space ? 5 : sneak ? -4 : 0;
    } else if (water) {
      body.vel.y = Math.max(body.vel.y - 8 * dt, -2);
      if (keys.Space && !frz) body.vel.y = 3;
      const bub = M.bubbleAt(Math.floor(body.pos.x), Math.floor(body.pos.y + 0.5), Math.floor(body.pos.z));   // bubble column: soul sand lifts, magma drags
      if (bub > 0) body.vel.y = Math.max(body.vel.y, 6); else if (bub < 0) body.vel.y = Math.min(body.vel.y, -4);
    } else {
      body.vel.y -= gravity * dt;
      if (dimension() === 'dream') body.vel.y = Math.max(body.vel.y, -DREAM_FALL_SPEED);       // slow falling in the Dream World
      const glideKey = SLOT_KEYS[char.powers.indexOf('glide')];
      if ((hasPower('glide') && keys[glideKey] || fx.floating()) && body.vel.y < -3) body.vel.y = -3;
      if (keys.Space && body.onGround && !frz && RSR.canJump()) { body.vel.y = JUMP * mods.jumpMul * Gadgets.jumpMul() * Modes.jumpMul() * K3.jumpMul() * K8.jumpMul(); jumped = true; }
      levitate(body);
    }
  }

  if (!riding) XF.Rides.slide(dt, body);       // water slides push you along
  M.jetpackThrust(dt);
  Gadgets.move(dt, gravity, !!keys.Space && !frz);       // Gravity and Rocket Boots, the Umbrella
  K3.move(dt, !!keys.Space && !frz, sneak);               // Superhero Cape (slow fall), Jetpack Armour, Space Suit
  K8.move(dt, !!keys.Space && !frz, !!(keys.ShiftLeft || keys.ShiftRight));       // flying on a Broomstick
  const vyBefore = body.vel.y;
  const leap = fx.lungeVel();
  if (leap) { body.vel.x = leap.x; body.vel.z = leap.z; }   // a leap keeps its speed
  if (PlatG.side()) PlatG.lane(body);                // side view: stay in the lane
  if (Modes.noclip() || gamemode === 'spectator') { body.pos.x += body.vel.x * dt; body.pos.y += body.vel.y * dt; body.pos.z += body.vel.z * dt; } else moveBody(body, dt);       // ghosts go through walls
  if (PlatG.side()) PlatG.lane(body);
  End.afterMove();                           // too fast into the ground or a wall hurts; a slow landing ends the glide
  // a Bouncy Mushroom launches you about 7 blocks up and you take no fall damage landing on it
  const under = body.onGround ? getBlock(Math.floor(body.pos.x), Math.floor(body.pos.y - 0.1), Math.floor(body.pos.z)) : 0;
  if (under === B.MUSH_RED && vyBefore < -4 && !p.flying) {
    body.vel.y = BOUNCE;
    body.onGround = false;
    p.fallPeak = body.pos.y;
    fxBurst(body.pos.x, body.pos.y + 0.2, body.pos.z, 8, 0xf4f0e6, 2, 0.5);
  }
  const bounceV = XF.Rides.bounce(under, vyBefore, !!keys.Space && !frz);     // trampolines
  if (bounceV) {
    body.vel.y = bounceV; body.onGround = false; p.fallPeak = body.pos.y;
    fxBurst(body.pos.x, body.pos.y + 0.2, body.pos.z, 10, 0x3a6ad0, 3, 0.5);
  }
  const underEnch = under ? EX.blockEnchants(getData(Math.floor(body.pos.x), Math.floor(body.pos.y - 0.1), Math.floor(body.pos.z))) : null;       // enchanted block under your feet
  if (underEnch && underEnch.bouncy && vyBefore < -4 && !p.flying && !(keys.ShiftLeft || keys.ShiftRight)) {      // Bouncy: like a Slime Block
    body.vel.y = EX.BOUNCE_SPEED; body.onGround = false; p.fallPeak = body.pos.y;
    fxBurst(body.pos.x, body.pos.y + 0.2, body.pos.z, 8, 0x8fe06a, 2, 0.5);
  }
  if (underEnch && underEnch.healing && gamemode !== 'creative' && player.health < EX.HEAL_MAX_HEALTH && !player.dead) {      // Healing: slow regeneration, up to 7 hearts
    healBlockT += dt;
    if (healBlockT >= EX.HEAL_EVERY) { healBlockT = 0; heal(EX.HEAL_AMOUNT); }
  } else healBlockT = 0;
  M.update(dt);                              // redstone machines, TNT, minecarts, pads (the rider's position too)
  K9.update(dt);                             // balls, goals, sled, skis, kite, planes, dance floors, karaoke (k9game.js)
  K10.update(dt, { dim: dimension() });       // clock and town line, festivals, mail delivery, quests (k10game.js)
  K1.update(dt, { gamemode });               // lifts, belts, fireplaces, fountains, statues, fans, bridges, platforms (k1game.js)
  if (board) keepOnLiquid(prevX, prevZ);
  { const pm = Modes.peaceMove({ x: prevX, z: prevZ }, { x: body.pos.x, z: body.pos.z }, dimension()); if (pm) applyPeaceMove(pm); }       // Team Battle peace time: base zones, no following
  checkDreamVoid();
  TM.update(dt);                             // Time Machine cooldowns and rewind snapshots (timegame.js)
  PlatG.update(dt);                          // coins, checkpoints, goals, Oops Blocks, springs and falling back to the checkpoint (platformgame.js)
  VoidG.update(dt);                          // void damage below the world; Void and Nightmare armour float you back (voidgame.js)
  if (checkEndVoid()) return;
  if (body.pos.y < VoidG.respawnY()) respawn();
  // Auto-Jump: hop up a block when walking into it
  if (settings.autoJump && !p.flying && body.onGround && wl > 0 && (body.bumpX || body.bumpZ)) { body.vel.y = JUMP * mods.jumpMul * Modes.jumpMul(); jumped = true; }

  // how far we walked this frame (for achievements and the walk animation)
  p.frameWalk = 0;
  if (p.lastX !== null && !riding) p.frameWalk = Math.hypot(body.pos.x - p.lastX, body.pos.z - p.lastZ);
  p.walked += p.frameWalk;
  p.lastX = body.pos.x; p.lastZ = body.pos.z;
  if (p.frameWalk > 0 && p.frameWalk < 5) record('walk', p.frameWalk);   // < 5 skips teleports
  if (dimension() === 'overworld') {               // the Nether's height doesn't count for the climbing challenges
    recordBest('height', Math.floor(body.pos.y), false);
    recordBest('depth', Math.floor(body.pos.y), true);
  }
  // hunger: it drains slowly with walking, sprinting and jumping, and a full bar heals you
  if (gamemode !== 'creative') {
    const hg = S.stepHunger(p.hunger, { dt, health: p.health, walked: p.frameWalk < 5 ? p.frameWalk : 0, sprinting, jumps: jumped ? 1 : 0, noDrain: mods.noHunger, drainMul: mods.hungerMul,
      peaceful: settings.difficulty === 'Peaceful' });
    if (hg.heal) heal(hg.heal);
    if (hg.hurt) { p.health -= hg.hurt; p.sinceHurt = 0; p.hurtFlash = 0.35; }
  }
  runTime += dt;
  saveT += dt;
  if (saveT > 60) { saveT = 0; saveWorld(); }
  statsSaveT += dt;
  if (statsDirty && statsSaveT > 3) { saveStats(stats); statsDirty = false; statsSaveT = 0; }

  // fall damage (not when flying, not into water, not with Feather Feet)
  if (p.flying || water || climb || hook || board || riding || End.gliding() || spells.levitate > 0 || levitateTail > 0 || Gadgets.noFall() || K8.noFall()) p.fallPeak = body.pos.y;
  if (!body.onGround && body.vel.y < 0) p.fallPeak = Math.max(p.fallPeak, body.pos.y);
  if (body.onGround && !p.wasOnGround) {
    const fall = (p.fallPeak - body.pos.y) * (dimension() === 'dream' || dimension() === 'platform' ? 0 : planetGravity(dimension()));
    if (mods.bouncy && fall > 1.5 && !keys.ShiftLeft && !keys.ShiftRight) body.vel.y = Math.min(16, Math.sqrt(2 * gravity * fall) * 0.8);   // bounce
    else if (under === B.STALAGMITE && fall > 1.5 && !mods.noFall) { damage(Math.floor(fall * 2), 'fall'); toast('🪨 Ouch!', 'Pointed dripstone is sharp. Do not land on it.'); }
    else if (fall > 3.5 && !mods.noFall && !fx.noFall() && !(underEnch && underEnch.featherweight) && !MF.wornSpecials(loadout.armor).noFall && !F.enchLevel(loadout.armor[3], 'featherweight')) damage(Math.floor(fall - 3), 'fall');       // (Featherweight blocks and boots, slime armour: no fall damage)   // same as Minecraft: a heart for every 2 blocks past 3
    p.fallPeak = body.pos.y;
  }
  if (body.onGround) p.fallPeak = body.pos.y;
  p.wasOnGround = body.onGround;

  // camera: first person from the eyes, third person from behind
  const eye = eyePos();
  if (PlatG.side()) {
    const cp = PlatG.cameraPose(body.pos, dt);
    camera.position.set(cp.x, cp.y, cp.z);
    camera.lookAt(cp.lx, cp.ly, cp.lz);
  } else if (view3) {
    const back = 3.5;
    camera.position.set(eye.x + Math.sin(p.yaw) * back, eye.y + 0.4, eye.z + Math.cos(p.yaw) * back);
    camera.lookAt(eye.x, eye.y - 0.2, eye.z);
  } else {
    camera.position.copy(eye);
    // View Bobbing: a small up-and-down sway while walking
    if (settings.viewBobbing && body.onGround && !p.flying) {
      bobT += p.frameWalk * 2.2;
      camera.position.y += Math.abs(Math.sin(bobT)) * 0.06 * Math.min(1, p.frameWalk * 20);
    }
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  }
  Store.cameraFx(camera, bobT + performance.now() / 1000);       // Upside-Down Camera, Dizzy World
  KT.cameraView(camera);                                          // looking through a security camera
  if (shake > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake));
  playerModel.group.visible = view3 || PlatG.side();
  playerModel.group.position.set(body.pos.x, body.pos.y, body.pos.z);
  playerModel.group.rotation.y = p.yaw + Math.PI;
  if (emote) { emote.t -= dt; if (emote.t <= 0 || p.frameWalk > 0.05) emote = null; }
  playerModel.setEmote(emote ? emote.kind : null);
  playerModel.update(p.frameWalk);

  // attack or mine
  const dir = lookDir();
  if (attackQueued && (Pets.fire(eye, dir) || Pets.leftClick({ eye, dir, blockT: Infinity }, petCtx))) attackQueued = false;   // dragon fireball, or pick up a boat
  if (attackQueued && Comp.leftClick({ eye, dir, blockT: (raycast(eye, dir, REACH) || { t: Infinity }).t }, compCtx)) attackQueued = false;   // scare a wild myth, or use a ridden companion's power
  if (attackQueued && Creatures.leftClick({ eye, dir, blockT: (raycast(eye, dir, REACH) || { t: Infinity }).t }, crCtx)) attackQueued = false;   // hit a fish or a frog
  if (attackQueued && Animals.leftClick({ eye, dir, blockT: (raycast(eye, dir, REACH) || { t: Infinity }).t }, crCtx)) attackQueued = false;       // hit a lion, a deer...
  if (attackQueued && Myth.leftClick({ eye, dir, blockT: (raycast(eye, dir, REACH) || { t: Infinity }).t }, crCtx)) attackQueued = false;         // hit a goblin, a mimic, a worm...
  if (attackQueued && attackCd <= 0 && Modes.scytheSweep()) { attackCd = Modes.swingCd(swingTime()) * K3.swingMul(); attackQueued = false; }      // Scythe: hits everyone in front
  const blockHit = reachHit(eye, dir, REACH);
  const mobHit = raycastMobs(eye, dir, REACH - 1 + K3.reachBonus());
  const playerHit = MP.active() ? MP.raycastPlayers(eye, dir, REACH - 1 + Modes.reachBonus()) : null;      // Spear: a block more
  if (aimBox) aimBox.show(active() && !hudHidden && !XF.photoActive() && blockHit && !(mobHit && mobHit.t < blockHit.t) ? blockHit : null);   // outline on the targeted block
  lookTarget = '';
  if (attackQueued && M.punch(blockHit)) attackQueued = false;     // hit a minecart, or tap a note block
  if (playerHit && (!blockHit || playerHit.t <= blockHit.t) && (!mobHit || playerHit.t <= mobHit.t)) {
    const hearts = Math.min(10, Math.ceil(playerHit.hp / 2));
    lookTarget = `${playerHit.name} (${playerHit.role === 'hunter' ? 'Hunter' : 'Player'}) ${'♥'.repeat(hearts)}${'♡'.repeat(10 - hearts)}${playerHit.hp > 20 ? ` ${Math.ceil(playerHit.hp / 2)}` : ''}`;
    if (attackQueued && attackCd <= 0) {
      // hunters and players can hit each other; players on the same side can't
      if (Modes.attackPlayer(playerHit)) { /* a game mode handled the hit */ }
      else if (manhunt && isEnemyOf(playerHit)) hitPlayer(playerHit.peer, superHunter() ? 8 : Math.min(HIT_CAP, JR.attack(meleeBase() * fx.strMul() * strengthMul() * RSR.meleeMul(), HIT_CAP)), '', playerHit);
      attackCd = Modes.swingCd(swingTime()) * K3.swingMul();
    }
    mineProgress = 0;
    p.lastMineKey = null;
  } else if (mobHit && (!blockHit || mobHit.t <= blockHit.t)) {
    lookTarget = mobHit.mob.def.name;
    if (attackQueued && attackCd <= 0 && !(mobHit.mob.def.bedrock && golemBlocked(mobHit.mob))) {
      Pets.playerAttacked(mobHit.mob);       // tamed wolves join in
      Overmon.assist({ mob: mobHit.mob }, ovCtx);   // your Overmon squad joins in
      const sword = heldTool();
      const smash = inv[slot] && inv[slot].id === TI.MACE && !p.body.onGround ? TL.maceBonus(p.fallPeak - p.body.pos.y) : 0;      // Mace: smash after a fall
      const swing = (meleeBase(!smash) + smash + K3.meleeAdd()) * K3.meleeMul() * fx.strMul() * strengthMul();
      hitMob(mobHit.mob, JR.attack(swing * RSR.meleeMul(), 10), eye, hitPointOf(mobHit.t));   // Minecraft numbers; falling = critical x1.5 (Real Sword Fighting: right arm, Attacker job, the hit point picks the body part)
      afterMeleeHit(mobHit.mob, swing, inv[slot]);       // Knockback, Lifesteal, Sweeping Edge, TNT swords
      K3.afterMelee(mobHit.mob, inv[slot] ? inv[slot].id : 0, eye);      // Whip pull, Ice Sword slow, Shockwave Hammer
      if (smash) { p.fallPeak = p.body.pos.y; toast('💥 Smash!', `+${smash} damage from the fall.`); }
      if (inv[slot] && inv[slot].id === TI.MACE && gamemode !== 'creative' && F.wear(inv[slot])) { inv[slot] = null; toast('💥 Mace broke!', 'Craft a new one.'); }
      if (sword && sword.kind === 'sword' && F.fireAspectSeconds(inv[slot]) > 0) igniteMob(mobHit.mob, F.fireAspectSeconds(inv[slot]));   // Fire Aspect
      attackCd = Modes.swingCd(swingTime()) * K3.swingMul();
    }
    mineProgress = 0;
    p.lastMineKey = null;
  } else if (Carry.selecting() && blockHit && active() && !frz) {        // Select is on: taps pick blocks instead of mining
    Carry.frame(dt, blockHit, mouseLeft, attackQueued, carryLong);
    carryLong = false; mineProgress = 0; p.lastMineKey = null;
  } else if (mouseLeft && blockHit && active() && !frz) {
    const id = getBlock(blockHit.x, blockHit.y, blockHit.z);
    const mi = mineInfo(id);
    lookTarget = BLOCKS[id].name + (mi.drops || gamemode === 'creative' ? '' : ` (needs a ${PICKAXE_NAMES[mi.need]})`);
    if (PlatG.noEdit(gamemode)) {
      lookTarget = BLOCKS[id].name;
      mineProgress = 0;
      p.lastMineKey = null;
    } else if (!Modes.canEdit(blockHit.x, blockHit.y, blockHit.z)) {
      lookTarget = 'You can only build on your own plot';
      mineProgress = 0;
      p.lastMineKey = null;
    } else if (UNBREAKABLE.has(id) && gamemode !== 'creative' && !F.canBreakUnbreakable(id, heldTool())) {
      lookTarget = `${BLOCKS[id].name} can't be broken${id === B.BEDROCK ? ' (only a Netherite Pickaxe can)' : ''}`;
      if (id === B.VOID_BLOCK) { lookTarget = BLOCKS[B.NETHERRACK].name; VoidG.wontBreak(); }      // it looks like Netherrack: only the toast gives it away
      mineProgress = 0;
      p.lastMineKey = null;
    } else {
    const key = `${blockHit.x},${blockHit.y},${blockHit.z}`;
    const sturdy = EX.hasBlockEnch(getData(blockHit.x, blockHit.y, blockHit.z), 'sturdy') ? EX.STURDY_MINE_MUL : 1;       // Sturdy: 3 times longer to mine
    const time = gamemode === 'creative' ? 0.05
      : mi.time * sturdy * (hasPower('fastMine') ? 0.25 : 1) * SX.mineMul() / mods.mineMul;
    if (key !== p.lastMineKey) mineProgress = 0;
    p.lastMineKey = key;
    mineProgress += dt / time;
    if (mineProgress >= 1) {
      const box = id === B.SHULKER_BOX ? End.boxContents(blockHit.x, blockHit.y, blockHit.z) : null;   // a Shulker Box keeps its contents
      const enchBack = EX.brokenStack(id, getData(blockHit.x, blockHit.y, blockHit.z));        // an enchanted block drops itself again
      const silk = F.enchLevel(inv[slot], 'silk_touch') > 0 && mi.drops && !UNBREAKABLE.has(id);       // Silk Touch: the block itself
      changeBlock(blockHit.x, blockHit.y, blockHit.z, 0);
      Build.broken(buildCtx, id, blockHit.x, blockHit.y, blockHit.z);          // the other half of a door
      Creatures.blockBroken(blockHit.x, blockHit.y, blockHit.z, id, crCtx);      // a hive full of bees
      fire('mine', id);
      Modes.onMined(id);
      if (mi.drops) addXp({ [B.COAL]: 1, [B.COPPER_ORE]: 1, [B.CRYSTAL_ORE]: 5, [B.IRON]: 2, [B.GOLD_ORE]: 3, [B.REDSTONE_ORE]: 2, [B.DIAMOND]: 7, [B.NETHER_QUARTZ_ORE]: 3, [B.ANCIENT_DEBRIS]: 10 }[id] || SX.xpFor(id));
      const fortune = mi.drops && isOre(id) ? F.fortuneCopies(F.enchLevel(inv[slot], 'fortune'), Math.random()) : 1;      // Fortune
      const shear = inv[slot] && inv[slot].id === TI.SHEARS && TL.SHEARABLE.has(id);      // Shears keep leaves, cobwebs and wool
      if (shear && gamemode !== 'creative' && F.wear(inv[slot])) { inv[slot] = null; toast('💥 Shears broke!', 'Craft new ones.'); }
      const copies = (isOre(id) ? Math.max(1, Math.round(mods.oreMul)) : 1) * fortune + Comp.mineBonus(compCtx);       // Double Ores
      for (let n = 0; n < (enchBack || silk ? 1 : copies); n++) for (const drop of enchBack || silk || shear ? [id] : blockDrops(id, blockHit.x, blockHit.y, blockHit.z, mi.drops || gamemode === 'creative')) addItem(drop, box && drop === B.SHULKER_BOX ? { box } : enchBack ? { ench: enchBack.ench } : undefined);
      for (const [bx, by, bz] of Store.extraBreaks(inv[slot] ? inv[slot].id : 0, blockHit)) {       // Mega Tools: a 3 x 3 square
        const oid = getBlock(bx, by, bz);
        if (!Modes.canEdit(bx, by, bz) || UNBREAKABLE.has(oid)) continue;
        changeBlock(bx, by, bz, 0);
        for (const drop of blockDrops(oid, bx, by, bz, mi.drops || gamemode === 'creative')) addItem(drop);
      }
      rebuildMesh();
      mineProgress = 0;
      p.lastMineKey = null;
    }
    }
  } else {
    mineProgress = 0;
    p.lastMineKey = null;
  }
  if (!lookTarget && blockHit && WLm.isWirelessBlock(getBlock(blockHit.x, blockHit.y, blockHit.z))) lookTarget = WL.lookText(blockHit.x, blockHit.y, blockHit.z);   // channel (and range)
  if (!lookTarget && blockHit) lookTarget = KT.lookText(blockHit);                 // counters, gates, locks, monitors
  if (!lookTarget && inv[slot]) lookTarget = Modes.radarHint(inv[slot].id);      // Radar Compass
  if (!lookTarget) lookTarget = SX.heldHint(inv[slot], player.body.pos);      // a Treasure Map shows where the X is
  attackQueued = false;

  // eating: hold right click with food in hand
  const foodItem = inv[slot] && S.FOODS[inv[slot].id] ? inv[slot] : null;
  if (mouseRight && rightEat && foodItem && gamemode !== 'creative' && (p.hunger.food < S.MAX_FOOD || (ZC.isCursed() && foodItem.id === I.GOLDEN_APPLE)) && active()) {      // (a Golden Apple can cure the Zombie Curse even when full)
    eatT += dt;
    lookTarget = `😋 Eating ${Math.round(100 * Math.min(1, eatT / S.EAT_TIME))}%`;
    if (eatT >= S.EAT_TIME) {
      eatT = 0;
      S.eat(p.hunger, foodItem.id);
      ZC.onEat(foodItem.id, I.GOLDEN_APPLE);         // Zombie Curse: a Golden Apple cures it (the game has no Weakness effect)
      K6.onEat();                                  // a bonus heart on a picnic blanket
      consumeSelected();
    }
  } else {
    eatT = 0;
  }
  updateFishing(dt);
  updateFighting(dt, eye);
  Tg.update(dt);
  K6.update(dt, active());
  updateZoom(dt);
  if (bedRest > 0) {                       // multiplayer: waiting for everyone else to get into bed
    bedRest -= dt;
    if (S.allSleeping(sleepers())) startSleep();
  }

  // monsters
  updateChunks(body.pos.x, body.pos.z, 2);
  updateRedstone(dt);
  PT.tick(dt);                                  // break reminders, party countdown, daily limit (playtimeui.js)
  Build.tick(buildCtx, dt);
  if (meshDirty) { meshDirty = false; rebuildMesh(); }
  MP.update(dt, { name: char.name, charId: world ? world.charId : 'player', custom: { ...presenceFields(characterById(world ? world.charId : 'player')), ...MX.presenceFields(characterById(world ? world.charId : 'player')) }, role: manhunt ? manhunt.role : 'player',
    sleeping: bedRest > 0, hp: player.health, x: body.pos.x, y: body.pos.y, z: body.pos.z, yaw: p.yaw, dim: dimension(), extra: XF.presenceExtra({ ...Modes.presenceExtra(), ...Overmon.presenceExtra(), ...Comp.presenceExtra(), ...(emote ? { em: emote.kind } : {}), ...Friends.presenceExtra(), ...ZC.presenceExtra(), ...(RSR.active() ? { lp: RSR.lostString() } : {}), ...JR.presence() }, world ? world.charId : 'player') });
  friendsT -= dt;
  if (friendsT <= 0 && MP.active()) { friendsT = 5; Social.rememberPlayers(MP.players().filter(o => !o.isMe).map(o => o.name), Date.now(), char.name); Friends.setName(char.name); Friends.tick(); }       // the Friends list
  Modes.update(dt);
  updateTrial(dt);
  updateWarden(dt);
  updatePlaces(dt);
  updateBossLairs(dt);
  inkT = Math.max(0, inkT - dt);
  updateFire(dt, lava && !board);
  ZC.tick(dt);                                   // Zombie Curse: the sun burns zombies
  updateDecor(dt, body.pos.x, body.pos.z, dimension());
  updateBursts(dt);
  updatePortal(dt);
  const peaceful = settings.difficulty === 'Peaceful';
  const dim = dimension();
  const spawning = WR.rule('doMobSpawning');               // Game Rules: Mob spawning
  if (spawning) animalTick(scene, dt, body.pos, { day: light >= 0.4, dim });
  if (spawning) spawnTick(scene, dt, body.pos, light < 0.4,
    { capMul: mods.capMul * (settings.difficulty === 'Hard' ? 1.5 : 1), scale: mods.mobScale, peaceful, dim: dim === 'mars' ? 'moon' : dim,
      fortress: dim === 'nether' && !!netherFortressWithin(body.pos.x, body.pos.z, 48),
      bastion: dim === 'nether' && !!netherBastionWithin(body.pos.x, body.pos.z, 40),
      biome: dim === 'overworld' ? biomeAt(Math.floor(body.pos.x), Math.floor(body.pos.z)) : -1, sleepless: WR.rule('doInsomnia') ? insomnia.nights : 0 });
  SX.tick(dt, { day: dayCount, dayTime, light });
  updateMobs(scene, dt, body, {
    onHurt: mobHurt,
    onBedrockHit: BG.golemHit,               // a Bedrock Golem's hand came down (bedrockgame.js)
    onShoot: (from, aim, bow) => shootArrow(scene, from, aim, { speed: bow.speed, dmg: bow.dmg, mob: true }),
    onBoom: (x, y, z) => {
      if (WR.rule('mobGriefing')) { explode(x, y, z, 2); rebuildMesh(); }       // Game Rules: Mob griefing off = no holes
      const d = Math.hypot(body.pos.x - (x + 0.5), body.pos.y - y, body.pos.z - (z + 0.5));
      if (d < 4) { damage(Math.round(12 * (1 - d / 4) * MONSTER_HIT * DIFFICULTY_DMG[settings.difficulty])); knockPlayer({ x: x + 0.5, z: z + 0.5 }, 12); }
    },
    onBreak: (x, y, z) => { if (WR.rule('mobGriefing') && explode(x, y, z, 1.5)) rebuildMesh(); },
    onCrystal: crystalBoom,
    onSiteDead: End.siteDead,                // a Shulker was beaten: it stays beaten
    onLevitate: sec => { spells.levitate = Math.max(spells.levitate, sec); toast('🟣 Floating!', 'A Shulker bullet lifts you up for 3 seconds.'); },
    onEat: (x, y, z) => { if (getBlock(x, y, z) === B.BAMBOO) { changeBlock(x, y, z, 0); meshDirty = true; } },     // a panda ate it
    onLavaLand: pos => fxBurst(pos.x, pos.y, pos.z, 16, 0xff6a10, 5, 1),
    onPull: (x, z, speed, dt) => {           // the Kraken drags you towards it a little
      const q = player.body.pos, dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1;
      player.pullX = dx / l * speed; player.pullZ = dz / l * speed;
    },
    onInk: () => { inkT = 3; toast('🦑 Ink!', 'The Kraken squirts ink. You cannot see for 3 seconds!'); },
    onNote: toast,
    onFrost: Legends.onFrost,                // the Ice Dragon's breath
    onBallLand: Legends.onBallLand,          // a cannonball landed
    onAnimalDeath: (k, pos, m) => { if (!SX.onAnimalDeath(k, pos, m)) animalDrops(k); },
    onIgnite: () => { if (gamemode !== 'creative' && !mods.fireImmune && effects.fire <= 0 && player.burnT <= 0) { player.burnT = 4; toast('🔥 You are on fire!', 'Jump in water to put it out.'); } },
    // the AI Hunter digs and builds like a player (shared with other players in multiplayer)
    aiBreak: (x, y, z) => {
      const id = getBlock(x, y, z);
      if (y > 0 && id !== 0 && id !== B.WATER && id !== B.TRIAL_SPAWNER && !UNBREAKABLE.has(id)) { changeBlock(x, y, z, 0); meshDirty = true; }
    },
    aiPlace: (x, y, z) => { if (getBlock(x, y, z) === 0) { changeBlock(x, y, z, B.COBBLE); meshDirty = true; } },
  }, { look: (() => { const d = camDir(); return { x: d.x, z: d.z }; })(), invisible: p.invisT > 0 || K3.invisible() || gamemode === 'spectator', invisRange: p.invisT > 0 ? 3 : K3.invisRange(), friendly: mods.friendlyMobs, camo: ZC.active(), peaceful, dmgMul: mods.dmgMul * DIFFICULTY_DMG[settings.difficulty] * MONSTER_HIT, day: dim === 'overworld' && light >= 0.4, mobSpeed: mods.mobSpeed });
  if (endVictory) { endVictory = false; finishDragon(); }
  Legends.update(dt);
  XF.update(dt, { dim, night: dayTime > 0.5, day: dayCount, seed: builtSeed || 1 });    // seasons, party, eggs, fireworks, music (extrasfx.js)
  Legends.updateSky(camera, dt);
  updateArrows(scene, dt, {
    player: { x: body.pos.x, y: body.pos.y, z: body.pos.z },
    hurtPlayer: (d, from, at) => mobHurt(d * mobDmgMul(), from, 'An arrow', 1.8, at),
    enemies: () => enemyPlayers().map(o => ({ peer: o.peer, x: o.x, y: o.y, z: o.z, yw: o.yw })),
    hitPeer: (peer, d, at, e) => hitPlayer(peer, Math.min(F.ARROW_PVP_CAP, d), RSR.active() && at && e ? RW.pickPart((at.y - e.y) / 1.85, RW.sideOf(at.x, at.z, e.x, e.z, (e.yw || 0) + Math.PI, 0.35)) : ''),
    canPickUp: () => gamemode !== 'creative' && inv.some(st => !st || (st.id === I.ARROW && st.count < STACK)),
    pickUp: () => addItem(I.ARROW),
    stuckAt: (x, y, z) => M.arrowHit(x, y, z),            // an arrow hit a target block
  });

  // the block in hand (first person only)
  const it = inv[slot];
  held.visible = !view3 && !PlatG.side() && !!(it && isBlock(it.id));
  if (it && isBlock(it.id)) held.material.color.set(blockColor(it.id));

  tickMap();
  updateHud();
}

// ---------- HUD ----------
function powerLine(i) {
  const k = char.powers[i];
  if (!k) return '';
  const p = POWERS[k];
  const key = slotName(i);
  let state;
  if (!unlocked.has(k)) state = '🔒 locked';
  else if (!roleAllows(k)) state = 'hunters only';
  else if (superHunter()) state = 'off for Super Hunters';
  else if (p.type === 'passive') state = 'always on';
  else if ((player.cd[k] || 0) > 0) state = `${player.cd[k].toFixed(1)}s`;
  else state = 'ready';
  if (k === 'flight' && player.flying) state += ' [flying]';
  return `${key}: ${p.name} (${state})`;
}

// The name shown in the corner: the dimension, or the biome in the Overworld.
function placeName() {
  const d = dimension();
  if (d === 'nether') return 'The Nether';
  if (d === 'end') return 'The End';
  if (d === 'moon') return 'The Moon';
  if (MYTH_DIM_TITLES[d]) return MYTH_DIM_TITLES[d];
  if (d === 'mars') return 'Mars';
  return BIOME_NAMES[biomeAt(Math.floor(player.body.pos.x), Math.floor(player.body.pos.z))];
}

// One small bar per hydra head under the boss bar.
let bossHeadsKey = '';
function renderBossHeads(heads) {
  const box = $('bossHeads');
  const key = heads ? heads.hp.map(h => Math.ceil(h)).join(',') : '';
  if (key === bossHeadsKey) return;
  bossHeadsKey = key;
  box.replaceChildren();
  if (!heads) return;
  for (const hp of heads.hp) {
    const seg = document.createElement('i'), fill = document.createElement('b');
    fill.style.width = `${Math.max(0, 100 * hp / heads.max)}%`;
    seg.appendChild(fill);
    box.appendChild(seg);
  }
}

function updateHud() {
  $('hudName').textContent = char.name;
  const wx = getWeather();
  $('hudWorld').textContent = placeName() + (wx.precip ? (wx.kind === 'thunder' ? ' ⛈️' : wx.precip === 'snow' ? ' ❄️' : ' 🌧️') : '')
    + (MP.active() ? `  ·  ${MP.playerCount()} player${MP.playerCount() === 1 ? '' : 's'} here` : '');
  const lines = char.powers.map((k, i) => powerLine(i)).filter(Boolean);
  const radar = fx.radarLines();
  if (radar) lines.push(radar);
  $('hudPower').textContent = lines.length ? lines.join('\n')
    : `${char.name} has no powers. ${unlocked.size} of ${CHALLENGES.length} powers unlocked: see Power Challenges on the pause screen.`;
  const mh = Math.max(20, (Modes.maxHealth() + extraHp()));
  const full = mh > 20 ? Math.min(10, Math.ceil(player.health / mh * 10)) : Math.ceil(player.health / 2);       // a Legend (50 hearts): ten hearts show the share left, plus a number
  $('hearts').textContent = gamemode === 'creative' ? 'Creative Mode' : '♥'.repeat(full) + '♡'.repeat(10 - full) + (mh > 20 ? ` ${Math.ceil(player.health / 2)}/${mh / 2}` : '') + (player.burnT > 0 ? ' 🔥' : '') + (RSR.hudInfo() ? ` ${RSR.hudInfo()}` : '');
  // 10 bubbles, shown only while some breath is used up
  const bubbles = Math.ceil(player.air / AIR_MAX * 10);
  $('bubbles').hidden = player.air >= AIR_MAX || gamemode === 'creative';
  $('bubbles').textContent = '●'.repeat(bubbles) + '○'.repeat(10 - bubbles);
  // hunger: 10 drumsticks (full, half or empty)
  const hg = $('hunger');
  hg.hidden = gamemode === 'creative';
  if (!hg.hidden) {
    const d = S.drumsticks(player.hunger.food);
    const key = `${d.full},${d.half}`;
    if (hg.dataset.k !== key) {
      hg.dataset.k = key;
      hg.innerHTML = '<i class="d">🍗</i>'.repeat(d.full) + '<i class="d h">🍗</i>'.repeat(d.half) + '<i class="d e">🍗</i>'.repeat(d.empty);
    }
  }
  // armour points: up to 10 shields above the hearts (a full half is 1 point)
  const ar = $('armor'), pts = Math.min(20, F.armorPoints(loadout.armor));
  ar.hidden = gamemode === 'creative' || pts <= 0;
  if (!ar.hidden && ar.dataset.k !== String(pts)) {
    ar.dataset.k = String(pts);
    const full = Math.floor(pts / 2), half = pts % 2;
    ar.innerHTML = '<i class="a">🛡️</i>'.repeat(full) + '<i class="a h">🛡️</i>'.repeat(half) + '<i class="a e">🛡️</i>'.repeat(10 - full - half);
  }
  const boss = bossStatus();
  $('bossbar').hidden = !boss;
  if (boss) {
    $('bossName').textContent = boss.name + (boss.heads ? ` - ${boss.heads.hp.length} head${boss.heads.hp.length === 1 ? '' : 's'}${boss.heads.regrow ? ' (growing back...)' : ''}` : '');
    $('bossFill').style.width = `${(100 * boss.hp / boss.max).toFixed(1)}%`;
    renderBossHeads(boss.heads);
  }
  const info = [];
  const bp = player.body.pos;
  if (settings.debug) {
    info.push(`Mythcraft  ${fps} fps`, `Dimension: ${dimension()}`, `Biome: ${placeName()}`,
      `Mode: ${gamemode}  Difficulty: ${settings.difficulty}`, `Seed: ${builtSeed}`,
      `Time: ${dayTime.toFixed(2)}  Food: ${player.hunger.food.toFixed(1)}  Bed: ${player.spawn ? player.spawn.join(',') : 'none'}`);
  }
  if (settings.debug || settings.showCoords || WR.rule('showCoordinates')) info.push(`XYZ: ${bp.x.toFixed(1)} / ${bp.y.toFixed(1)} / ${bp.z.toFixed(1)}`);
  if (trial) info.push(`Trial: wave ${trial.wave}/${TRIAL_WAVES}, ${Math.ceil(TRIAL_TIME - trial.time)}s left, ${trialAlive()} monsters`);
  $('debugInfo').textContent = info.join('\n');
  $('hudGoal').textContent = manhuntLine();
  $('hudParty').textContent = PT.hudText();
  renderControlsBox();
  $('controlsBox').hidden = !settings.showControls;
  renderQuests();
  const lv = levelInfo(player.xp);
  $('xpbar').hidden = gamemode === 'creative';
  $('xpFill').style.width = `${(lv.frac * 100).toFixed(1)}%`;
  $('xpLevel').textContent = lv.level > 0 ? String(lv.level) : '';
  renderPlayerList();
  $('hudMagic').textContent = magicLines();
  $('hudTools').textContent = Tg.hud() || VoidG.hud(I.VOID_COMPASS);
  $('hudMine').textContent = lookTarget ? `${lookTarget}${mineProgress > 0 ? ` ${Math.round(mineProgress * 100)}%` : ''}` : '';
  $('hurt').style.opacity = String(Math.min(0.45, player.hurtFlash));
  $('ink').style.opacity = String(Math.min(1, inkT) * 0.95);
  renderHotbar();
  if (screen) renderScreen();
  $('touch').hidden = !(TOUCH && touchPlaying && !screen && !chatOpen && !player.dead);
}

// ---------- input ----------
function paintPauseButtons() {
  $('pauseRound').hidden = !Modes.needsStart();
  $('pauseUp').hidden = !Modes.upgradesOn();
  $('pausePick').hidden = !Modes.canRepick() || !!(world && world.cl);
  $('pauseLoad').hidden = !Modes.canLoadout();
  $('pauseSend').hidden = !(ModRun.isTempWorld(world) && window.parent !== window);      // Block Lab test: send the code to Claude
}

function setupInput() {
  const canvas = $('game');
  const lock = () => {
    if (document.pointerLockElement || player.dead || screen || chatOpen) return;
    resume();
  };
  canvas.addEventListener('click', lock);
  // The "Click to start" box sits on top of the game, so clicks on it must start the game too.
  $('clickHint').addEventListener('click', e => { if (!e.target.closest('button')) lock(); });
  document.addEventListener('pointerlockchange', () => { syncHint(); paintPauseButtons(); });
  document.addEventListener('pointerdown', e => {
    if (!screen) return;
    $('cursor').style.left = e.clientX + 'px';
    $('cursor').style.top = e.clientY + 'px';
  });
  document.addEventListener('mousemove', e => {
    if (screen) {
      const c = $('cursor');
      c.style.left = e.clientX + 'px';
      c.style.top = e.clientY + 'px';
      return;
    }
    if (freeMode()) {
      const n = Ctl.cursorNdc(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
      cursor.x = n.x; cursor.y = n.y; cursor.inside = true;
      if (rightDown && active()) {
        rightDown.moved += Math.hypot(e.movementX, e.movementY);
        if (rightDown.state === 'drag') mouseTurn(e.movementX, e.movementY);
      }
      return;
    }
    if (!document.pointerLockElement) return;
    mouseTurn(e.movementX, e.movementY);
  });
  document.documentElement.addEventListener('mouseleave', () => { cursor.inside = false; });
  document.addEventListener('mousedown', e => {
    if (freeMode()) {
      // clicks on menus and panels are not for the game: only the canvas (and the HUD over it) counts
      if (screen || !active() || e.target.closest('button, input, #chat, #menu, #controlsBox, [id$="Panel"]')) return;
      if (e.button === 0) { mouseLeft = true; attackQueued = true; }
      if (e.button === 2) { rightDown = { t: performance.now(), moved: 0, state: 'wait' }; setTimeout(decideRight, Ctl.DRAG_MS + 5); }
      return;
    }
    if (screen || !document.pointerLockElement) return;
    if (e.button === 0) { mouseLeft = true; attackQueued = true; }
    if (e.button === 2) startRightClick();
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 0) mouseLeft = false;
    if (e.button === 2) {
      if (rightDown && rightDown.state === 'wait' && active()) startRightClick();      // a quick right click: place / use
      rightDown = null;
      mouseRight = false;
    }
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  // Tab always opens the Inventory, then Crafting, then the Recipe Book, then the Inventory again. It runs first (capture phase on the
  // window) so nothing later can swallow it, and the browser's own Tab (moving the focus, out of an iframe too) never happens in the game.
  window.addEventListener('keydown', e => {                       // the Team Battle Captain vote: nothing else works until you have voted
    if (!Modes.voteBlocking()) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.addEventListener('keydown', e => {
    if (e.code !== 'Tab' || !char) return;
    e.preventDefault();
    if (chatOpen || e.repeat || player.dead || spectating()) return;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    const CYCLE = ['hand', 'crafting', 'book'], i = CYCLE.indexOf(screen);
    openScreen(i >= 0 ? CYCLE[(i + 1) % CYCLE.length] : 'hand');                 // from any other screen (a chest, a table...) it goes to the Inventory
    e.stopImmediatePropagation();
  }, true);
  window.addEventListener('pointerdown', () => { try { window.focus(); } catch (err) { /* iframe without focus rights */ } }, true);     // the published game lives in an iframe: keys only arrive when it has the focus
  document.addEventListener('keydown', e => {
    if (!char || chatOpen) return;
    if (/^F([13-9])$/.test(e.code)) e.preventDefault();               // F1, F3-F9 are the game's (F5 is the camera view in the Minecraft keys)
    if (screen === 'book' && e.code === 'Enter' && !e.repeat) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); openScreen('hand'); return; }   // Enter in the Recipe Book: back to the Inventory
    if (MUI.typing()) { if (e.code === 'Escape') document.activeElement.blur(); return; }       // typing in the Recipe Book search or the Anvil name
    if (e.target && (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.target.type === 'text'))) return;      // typing in a box
    if (screen && (e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) {                 // Enter: the next menu (Inventory -> Crafting -> Recipe Book)
      const CYCLE = ['hand', 'crafting', 'book'], i = CYCLE.indexOf(screen);
      if (i >= 0 && !player.dead && !spectating()) { e.preventDefault(); openScreen(CYCLE[(i + 1) % CYCLE.length]); return; }
    }
    const code = KM.canon(kmap(), e.code);                             // the key's action, as the code the game knows
    if (!code) return;
    if (screen === 'book') { RB.onKey(bookCtx, e); return; }      // the Recipe Book handles its own keys (typing, Y, F, Esc)
    if (code === 'PlayerList') { e.preventDefault(); listOpen = true; return; }       // hold F6: the player list (Tab is always the Inventory)
    if (code === 'KeyK' && !e.repeat && MP.active()) { e.preventDefault(); Friends.toggle(); return; }       // the Friends screen
    if (XF.keyDown(e)) return;                       // F2 photo mode, P saves a photo
    if (code === 'F1') { e.preventDefault(); hudHidden = !hudHidden; document.body.classList.toggle('hud-hidden', hudHidden); return; }
    if (code === 'F3') { e.preventDefault(); changeSetting('debug', !settings.debug); return; }
    if (!e.repeat && code === 'KeyI' && !player.dead) { if (screen && screen !== 'hand' && isMcPreset()) closeScreen(); else openScreen('hand'); return; }      // E also closes a table, like Minecraft
    if (screen && code === 'Escape') { closeScreen(); return; }
    if (code === 'Escape' && freeMode() && freePlaying && !player.dead) { document.exitPointerLock(); return; }   // Esc pauses in Free Mouse mode
    if (screen || !active()) return;
    if (!e.repeat && (code === 'KeyQ' || code === 'Drop') && !player.dead && !spectating() && !Modes.trust() && !Modes.needsStart() && throwOrb()) { e.preventDefault(); return; }     // Q with an orb in your hand throws it (before Drop, power 2 and starting a round)
    if (!e.repeat && code === 'Drop') { e.preventDefault(); dropHeld(e.ctrlKey); return; }               // Q in the Minecraft keys
    if (!e.repeat && code === 'OffHand') { e.preventDefault(); swapOffhand(); return; }
    if (!e.repeat && code === 'RsCallDoctor' && !player.dead && !spectating()) { JR.callDoctor(); return; }       // Call Doctor (Real Sword Fighting, Team Battle)
    if (!e.repeat && code === 'RsSpy' && !player.dead && !spectating()) { JR.spyBurst(); return; }              // the Spy's invisibility burst                 // F in the Minecraft keys
    if (!e.repeat && Modes.trustKey(code)) return;                  // Who Can You Trust?: Q kill, R report, E use, T Z V H Death Stalker (the mode owns these keys)
    if (!e.repeat && (code === 'BracketLeft' || code === 'BracketRight')) {                                       // [ and ] change sensitivity
      changeSetting('sensitivity', Ctl.stepSensitivity(settings.sensitivity, code === 'BracketLeft' ? -1 : 1));
      toast('🖱️ Mouse Sensitivity', `${settings.sensitivity}%  ([ slower, ] faster)`);
      return;
    }
    if (freeMode() && code.startsWith('Arrow')) { arrowKeys[code] = true; e.preventDefault(); return; }   // arrows turn the camera
    if (!e.repeat && (code === 'KeyR' || code === 'KeyQ' || code === 'KeyB' || code === 'KeyU' || code === 'KeyL') && Modes.key(code)) return;     // start a round / the shop
    if (!e.repeat && code === 'KeyY' && !player.dead && !spectating()) { openAnimalBook(); return; }     // the Animal Book (J is the Companion Book)
    if (!e.repeat && code === 'Period' && !MUI.typing() && !player.dead && !spectating()) { Overmon.giveOrder('auto', { eye: eyePos(), dir: lookDir() }, ovCtx); return; }     // Period: Overmon Battle! / Mine! at what you point at (at nothing it toggles Follow/Stay)
    if (!e.repeat && code === 'KeyO' && !player.dead && !spectating()) { Overmon.openScreen(ovCtx); return; }     // the Overmon screen
    if (!e.repeat && code === 'OvCall' && !player.dead && !spectating()) { Overmon.callSquad(ovCtx); return; }     // L: the squad comes to you
    if (!e.repeat && code === 'KeyJ' && !player.dead && !spectating()) { Comp.toggleBook(compCtx); return; }       // the Companion Book
    if (!e.repeat && code === 'KeyM' && !player.dead && !spectating()) { Comp.cycleOrder(compCtx); return; }       // orders for your companions
    if (!e.repeat && code === 'K9Cycle' && !MUI.typing() && !player.dead && !spectating() && K9.cycle(inv[slot] ? inv[slot].id : 0)) return;               // next arena / ball (Sports Kit, Sports Ball)
    if (!e.repeat && code === 'K10Calendar' && !MUI.typing() && !player.dead && !spectating()) { K10.chatCommand('/calendar'); return; }     // the Calendar (K10)
    if (!e.repeat && code === 'K10Clock' && !MUI.typing() && !player.dead && !spectating()) { K10.chatCommand('/clock'); toast('🕒 Clock', 'Press again to change it.'); return; }
    if (!e.repeat && code === 'KeyV') { view3 = PlatG.cycleView(view3); return; }
    if (!e.repeat && Social.emoteByKey(code) && !player.dead && !spectating()) { const em = Social.emoteByKey(code); emote = { kind: em.id, t: em.seconds }; view3 = true; return; }    // G wave, X dance
    if (!e.repeat && code === 'Semicolon' && !player.dead && !spectating()) { Carry.toggleSelect(); return; }      // Select (carry a build)
    if (!e.repeat && code === 'Quote' && !player.dead && !spectating()) { document.exitPointerLock(); Carry.choose(); return; }          // Choose: name it and carry it
    if (!e.repeat && code === 'Comma' && !player.dead && !spectating()) { Carry.turn(); return; }          // turn the carried build's ghost
    if (!e.repeat && code === 'KeyB' && blueprint) { cycleBlueprint(); return; }
    if (!e.repeat && code === 'KeyC') { changeSetting('showControls', !settings.showControls); return; }
    if (!e.repeat && code === 'KeyH') { $('helpPanel').hidden = false; document.exitPointerLock(); return; }
    if (!e.repeat && code === 'KeyE') activatePower(0);
    if (!e.repeat && code === 'KeyQ') activatePower(1);
    if (!e.repeat && code === 'KeyR') activatePower(2);
    if (!e.repeat && code === 'KeyZ') activatePower(3);
    if (!e.repeat && code === 'KeyN') activatePower(4);
    if (!e.repeat && code === 'KeyF' && !player.dead && !spectating()) { e.preventDefault(); openScreen('book'); return; }     // the Recipe Book
    if (!e.repeat && (code === 'KeyW' || code === 'ArrowUp')) {
      const now = performance.now();
      if (now - lastForward < 300) sprinting = true;
      lastForward = now;
    }
    if (!e.repeat && (code === 'KeyT' || code === 'Slash')) { e.preventDefault(); openChat(code === 'Slash' ? '/' : ''); return; }
    if (!e.repeat && code === 'Space' && gamemode === 'creative') {
      const now = performance.now();
      if (now - lastSpace < 300) { player.flying = !player.flying; player.body.vel.set(0, 0, 0); }
      lastSpace = now;
    }
    const m = /^Digit([1-9])$/.exec(code);
    if (m && !Modes.digit(Number(m[1]))) slot = Number(m[1]) - 1;     // 1-5 vote while viewing builds
    keys[code] = true;
    if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();   // don't scroll the page
  });
  document.addEventListener('keyup', e => {
    const code = KM.canon(kmap(), e.code);
    Modes.trustKeyUp(code || e.code); keys[e.code] = false; if (code) keys[code] = false; arrowKeys[e.code] = false;
    if (code === 'PlayerList') listOpen = false;
  });
  // The mouse wheel scrolls the hotbar in the Minecraft controls.
  document.addEventListener('wheel', e => {
    if (!char || chatOpen || screen || !active() || !isMcPreset() || !e.deltaY) return;
    if (e.target.closest && e.target.closest('input, #chat, [id$="Panel"]')) return;
    slot = (slot + (e.deltaY > 0 ? 1 : 8)) % 9;
  }, { passive: true });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in arrowKeys) arrowKeys[k] = false; rightDown = null; mouseLeft = false; mouseRight = false; });
  $('respawn').addEventListener('click', revive);
  $('startGame').addEventListener('click', e => { e.stopPropagation(); if (Modes.needsStart()) Modes.key('KeyR'); });   // the Start Game pop-up (no keyboard needed)
  $('invClose').addEventListener('click', () => closeScreen());
  $('chatInput').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      // "command powers" works the same as "/powers"
      let text = e.target.value.trim().replace(/^command\s+/i, '/');
      if (!text.startsWith('/')) text = text.slice(0, 120);      // chat lines stay short; only commands (like /mod <code>) may be long
      if (text && !text.startsWith('/') && Modes.chatMuted()) { chatLines(['💡 Chat is off in Who Can You Trust? Use the buttons in meetings.']); e.target.value = ''; return; }
      if (text && !text.startsWith('/') && !Friends.canSendChat()) { chatLines(['💡 Chat is turned off in Options (Safety).']); e.target.value = ''; return; }
      if (text && !text.startsWith('/')) { MP.sendChat(text, false, Friends.chatFlag()); M.hear(text, player.body.pos); }   // (team chat is /t <message>)
      if (!text) { closeChat(); return; }      // Enter on an empty box closes the chat
      chatLines(text.startsWith('/') ? (Friends.chatCommand(text) || K10.chatCommand(text) || Modes.chatCommand(text) || runCommand(text, commandCtx)) : [`<${char.name}> ${text}`]);
      e.target.value = '';                      // stay open so you can read the answer
    } else if (e.key === 'Escape') {
      closeChat();
    }
  });
}

// Right click (or the Place / Use button): use what is in front of you. If that did nothing and you hold food,
// keep holding to eat it.
// Free Mouse: the right button was held for 150 ms. Moved = turn the camera; still = keep using (eat, shield, bow).
function decideRight() {
  if (!rightDown || rightDown.state !== 'wait') return;
  rightDown.state = Ctl.rightAction(performance.now() - rightDown.t, rightDown.moved, false) === 'wait' ? 'wait' : (rightDown.moved >= Ctl.DRAG_PX ? 'drag' : 'hold');
  if (rightDown.state === 'wait') { setTimeout(decideRight, 20); return; }
  if (rightDown.state === 'hold' && active()) startRightClick();
}

function startRightClick() {
  if (!RSR.canAct()) return;                                                    // Real Sword Fighting: Downed and Knocked out players can't use things
  if (Modes.trustRight()) { mouseRight = true; rightEat = false; return; }        // Who Can You Trust?: use a job station or the meeting table
  if (spectating()) return;
  mouseRight = true;
  rightEat = !useBlock();
  const it = inv[slot];
  if (rightEat && it && S.FOODS[it.id] && gamemode !== 'creative' && player.hunger.food >= S.MAX_FOOD) {
    toast('😋 Not hungry', 'Your hunger bar is full. Eat when the drumsticks start to go.');
  }
}

// ---------- touch controls (phones and tablets) ----------
function setupTouch() {
  // Keep getting a finger's moves even when it slides off the control.
  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* finger already gone */ } };
  document.body.classList.add('is-touch');
  const sens = () => 0.005 * settings.sensitivity / 100;

  // left stick: walk
  const stick = $('stick'), knob = $('stickKnob');
  let stickId = null, cx = 0, cy = 0;
  const R = 50;
  stick.addEventListener('pointerdown', e => {
    stickId = e.pointerId;
    capture(stick, e);
    const r = stick.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
  });
  stick.addEventListener('pointermove', e => {
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    touchMove.x = Math.abs(dx) > 8 ? dx / R : 0;
    touchMove.y = Math.abs(dy) > 8 ? dy / R : 0;
  });
  const stickUp = e => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    touchMove.x = 0; touchMove.y = 0;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerup', stickUp);
  stick.addEventListener('pointercancel', stickUp);

  // right side: drag to look, tap to hit
  const pad = $('lookPad');
  const looks = new Map();
  pad.addEventListener('pointerdown', e => {
    capture(pad, e);
    const rec = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now(), long: false };
    looks.set(e.pointerId, rec);
    setTimeout(() => { if (looks.get(e.pointerId) === rec && rec.moved < 10 && Carry.selecting()) { rec.long = true; carryLong = true; } }, 520);      // long press: pick a whole box
  });
  pad.addEventListener('pointermove', e => {
    const l = looks.get(e.pointerId);
    if (!l) return;
    const dx = e.clientX - l.x, dy = e.clientY - l.y;
    l.x = e.clientX; l.y = e.clientY; l.moved += Math.abs(dx) + Math.abs(dy);
    const invert = settings.invertMouse ? -1 : 1;
    player.yaw -= dx * sens();
    player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - dy * sens() * invert));
  });
  const padUp = e => {
    const l = looks.get(e.pointerId);
    looks.delete(e.pointerId);
    if (l && !l.long && l.moved < 10 && performance.now() - l.t < 300) attackQueued = true;   // a quick tap hits
  };
  pad.addEventListener('pointerup', padUp);
  pad.addEventListener('pointercancel', padUp);

  // buttons: hold ones act while pressed, tap ones act once
  const hold = (id, down, up) => {
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); capture(el, e); down(); });
    const end = () => up();
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };
  const tap = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
  hold('tJump', () => {
    keys.Space = true;
    if (gamemode === 'creative') {
      const now = performance.now();
      if (now - lastSpace < 300) { player.flying = !player.flying; player.body.vel.set(0, 0, 0); }
      lastSpace = now;
    }
  }, () => { keys.Space = false; });
  hold('tDown', () => { keys.ShiftLeft = true; }, () => { keys.ShiftLeft = false; });
  tap('tDoctor', () => { if (!screen && !player.dead && !spectating()) JR.callDoctor(); });
  tap('tSpy', () => { if (!screen && !player.dead && !spectating()) JR.spyBurst(); });
  hold('tMine', () => { mouseLeft = true; attackQueued = true; }, () => { mouseLeft = false; });
  // Who Can You Trust? owns E Q R Z while a round is on: the touch buttons must go to the mode first, not to the character's powers
  const tPower = (code, i) => () => { if (Modes.trustKey(code)) return; keys[code] = true; activatePower(i); };
  const tPowerUp = code => () => { Modes.trustKeyUp(code); keys[code] = false; };
  hold('tE', tPower('KeyE', 0), tPowerUp('KeyE'));
  hold('tQ', () => { if (!player.dead && !spectating() && !screen && !Modes.trust() && !Modes.needsStart() && throwOrb()) return; if (Modes.trustKey('KeyQ')) return; if (Modes.key('KeyQ')) return; keys.KeyQ = true; activatePower(1); }, tPowerUp('KeyQ'));      // an orb in hand: throw it; Q also starts a mode's round
  hold('tPlace', startRightClick, () => { mouseRight = false; });
  hold('tR', tPower('KeyR', 2), tPowerUp('KeyR'));
  hold('tF', tPower('KeyZ', 3), tPowerUp('KeyZ'));
  tap('tInv', () => openScreen('hand'));
  tap('tView', () => { view3 = PlatG.cycleView(view3); });
  tap('tBook', () => { if (!screen && !player.dead) openScreen('book'); });
  tap('tCraft', () => { if (screen === 'crafting') closeScreen(); else if (!player.dead && !spectating()) openScreen('crafting'); });   // a 3x3 crafting grid anywhere
  tap('tCp', () => { if (!screen && !player.dead && !spectating()) Comp.toggleBook(compCtx); });
  tap('tAnimals', () => { if (!screen && !player.dead && !spectating()) openAnimalBook(); });
  tap('tOv', () => { if (!screen && !player.dead && !spectating()) Overmon.openScreen(ovCtx); });
  tap('tSel', () => { if (!screen && !player.dead && !spectating()) { Carry.toggleSelect(); $('tSel').classList.toggle('on', Carry.selecting()); } });
  tap('tChoose', () => { if (!screen && !player.dead && !spectating()) Carry.choose(); });
  tap('tTurn', () => { if (!screen && !player.dead && !spectating()) Carry.turn(); });
  tap('tRun', () => { sprinting = !sprinting; });
  tap('tList', () => { listOpen = !listOpen; });
  tap('tThrow', () => { if (!screen && !player.dead && !spectating()) throwOrb(); });     // the Throw button (only shown with an orb in your hand)
  tap('tCall', () => { if (!screen && !player.dead && !spectating()) Overmon.callSquad(ovCtx); });
  tap('tHelp', () => { $('helpPanel').hidden = false; touchPlaying = false; $('clickHint').style.display = 'flex'; });
  tap('tChat', () => openChat('/'));
  tap('tPause', () => {
    touchPlaying = false;
    for (const k of Object.keys(keys)) keys[k] = false;
    touchMove.x = 0; touchMove.y = 0;
    mouseLeft = false;
    mouseRight = false;
    $('clickHint').querySelector('p').textContent = 'Paused. Tap to carry on.';
    $('clickHint').style.display = 'flex';
  });
}

// ---------- chat and cheats ----------
function openChat(prefix) {
  chatOpen = true;
  for (const k of Object.keys(keys)) keys[k] = false;
  mouseLeft = false;
  document.exitPointerLock();
  $('chat').hidden = false;
  document.body.classList.add('chatting');
  $('chatLog').scrollTop = 1e9;
  $('clickHint').style.display = 'none';
  const input = $('chatInput');
  input.value = prefix;
  input.focus();
}

function closeChat() {
  chatOpen = false;
  $('chat').hidden = true;
  document.body.classList.remove('chatting');
  $('chatInput').blur();
  resume();
}

function chatLines(lines) {
  const log = $('chatLog');
  for (const text of lines) {
    const line = document.createElement('div');
    line.textContent = text;
    Gadgets.bigLine(text);               // megaphone words show big
    log.appendChild(line);
    setTimeout(() => line.classList.add('old'), 10000);   // old lines show only while the chat is open
  }
  while (log.children.length > 50) log.firstChild.remove();
  log.scrollTop = 1e9;
}

// What the chat commands are allowed to change.
const commandCtx = {
  cheats: () => !!world && world.cheats,
  seed: () => builtSeed,
  powers: (all = false) => {        // your own powers last, so they are what you see at the bottom of the chat
    const locked = CHALLENGES.filter(ch => !unlocked.has(ch.power));
    const lines = [];
    if (all) for (const ch of locked) lines.push(`🔒 ${POWERS[ch.power].name}: ${ch.text}`);
    else if (locked.length) lines.push(`🔒 ${locked.length} powers still locked (type /powers all to see how to unlock them)`);
    else lines.push('You unlocked every power! 🎉');
    lines.push(`⚡ ${char.name}'s powers (unlocked ${unlocked.size} of ${CHALLENGES.length}):`);
    if (char.powers.length === 0) lines.push(`${char.name} has no powers of its own.`);
    char.powers.forEach((k, i) => {
      const ch = CHALLENGES.find(c => c.power === k);
      lines.push(`${slotName(i)}: ${POWERS[k].name} ${unlocked.has(k) ? '✅ ready' : `🔒 locked${ch ? ' (' + ch.text + ')' : ''}`}`);
    });
    return lines;
  },
  setMode: m => { gamemode = m; if (m === 'survival') player.flying = false; if (m === 'spectator') { player.flying = true; blocking = false; } if (screen) renderScreen(); },
  give: (id, n, extra) => {
    let g = 0;
    const pp = player.body.pos;
    for (let i = 0; i < n; i++) if (addItem(id, id === I.TREASURE_MAP ? SX.mapExtra(pp.x, pp.z) || undefined : extra ? { ...extra } : undefined)) g++;   // a Treasure Map leads to the nearest buried treasure
    return g;
  },
  locateStructure: kind => {
    const p = player.body.pos, k = dimension() === 'nether' ? 8 : 1;
    const f = dimension() === 'end' ? null : findStructure(kind, p.x * k, p.z * k);
    return f && { x: f.x, y: f.y, z: f.z };
  },
  startRaid: () => SX.giveOmen(),
  summonTrader: () => SX.spawnTrader(player.body.pos.x, player.body.pos.z),
  setTime: t => { dayTime = t; },
  mod: code => modCommand(code),
  setHunger: n => { player.hunger.food = n; },
  skipTime: sec => { dayTime = (dayTime + sec / dayLen()) % 1; stepSurvival(sec, true); },
  playerPos: () => player.body.pos,
  tp: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  summon: (key, word) => {
    const d = forwardFlat(), p = player.body.pos;
    if (Creatures.KEYS.includes(key)) {              // fish, axolotls, frogs, allays, sniffers, bees, mermaids
      const cx = Math.floor(p.x + d.x * 4), cz = Math.floor(p.z + d.z * 4), ground = spawnY(cx, cz, p.y + 3);
      const swim = getBlock(cx, Math.floor(p.y), cz) === B.WATER ? p.y + 0.5 : getBlock(cx, SEA - 1, cz) === B.WATER ? SEA - 2 : ground;
      const fly = key === 'allay' || key === 'bee';
      Creatures.summon(scene, key, { x: cx + 0.5, y: ['cod', 'salmon', 'tropical', 'axolotl', 'tadpole', 'mermaid', 'mermaid_queen'].includes(key) ? swim : fly ? p.y + 2 : ground, z: cz + 0.5 }, word);
      return;
    }
    if (Overmon.KEYS.includes(key)) {                 // Overmon (overmon.js)
      const ox = Math.floor(p.x + d.x * 4), oz = Math.floor(p.z + d.z * 4);
      Overmon.summon(scene, key, { x: ox + 0.5, y: spawnY(ox, oz, p.y + 3), z: oz + 0.5 });
      return;
    }
    if (Animals.KEYS.includes(key)) {                 // real animals (animals.js)
      const ax = Math.floor(p.x + d.x * 5), az = Math.floor(p.z + d.z * 5);
      Animals.summon(scene, key, { x: ax + 0.5, y: Animals.summonSpot(key, ax, az, spawnY(ax, az, p.y + 3), p.y), z: az + 0.5 });
      return;
    }
    if (Myth.KEYS.includes(key)) {                    // Mythcraft creatures (mythcreatures.js)
      const mx = Math.floor(p.x + d.x * 4), mz = Math.floor(p.z + d.z * 4);
      Myth.summon(scene, key, { x: mx + 0.5, y: Myth.summonSpot(key, mx, mz, spawnY(mx, mz, p.y + 3), p.y), z: mz + 0.5 }, word, dimension());
      return;
    }
    const x = Math.floor(p.x + d.x * 6), z = Math.floor(p.z + d.z * 6);
    const seaSpot = MOBS[key] && MOBS[key].water && getBlock(x, SEA - 1, z) === B.WATER;          // water monsters go in the sea
    const y = seaSpot ? SEA - 2 : MOBS[key] && MOBS[key].fly ? p.y + 5 : spawnY(x, z, p.y + 3);
    if (PET_KEYS.includes(key)) Pets.summon(scene, key, { x: x + 0.5, y: Math.max(y, spawnY(x, z, p.y + 3)) + (['royal_griffin', 'pet_dragon', 'magic_carpet', 'cloud_whale', 'mini_dragon'].includes(key) ? 2 : 0), z: z + 0.5 });
    else spawnMob(scene, key, { x: x + 0.5, y, z: z + 0.5 });
  },
  pet: sub => Pets.petCommand(sub, petCtx),
  creature: sub => Creatures.command(sub, crCtx),
  myth: sub => Myth.command(sub, crCtx),
  companion: (sub, rest) => Comp.command(sub, compCtx, rest[0]),
  animals: sub => {
    const m = /^baby\s+(\w+)/.exec(sub || '');           // /animals baby <animal>: a baby next to you (cheats)
    if (!m) return Animals.command(sub, crCtx);
    const bp = player.body.pos, k = m[1], at = { x: bp.x + 2, y: bp.y + 1, z: bp.z + 2 };
    if (K4.babyCommand(scene, k, bp) || Animals.summonBaby(scene, k, at)) return [`A baby ${k} (grows up in 10 minutes)`];
    return ['Babies: cow, pig, sheep, chicken, panda and any land animal (not water or tiny ones)'];
  },
  overmon: (sub, rest) => Overmon.command(sub, ovCtx, rest),
  locateOvermon: kind => { const p = player.body.pos; return Overmon.locate(kind, p.x, p.z); },
  locateKingdom: () => { const p = player.body.pos; return findMermaidKingdom(p.x, p.z); },
  killSelf: () => { player.health = 0; die(undefined, true); },
  killAll: () => clearHostiles(scene),
  heal: () => { player.health = 20; },
  clear: () => { inv.fill(null); loadout.armor.fill(null); loadout.off = null; },
  // /enchant <name> [level]: put an enchantment on what you hold. Returns a message.
  enchant: (key, level) => {
    const st = inv[slot];
    if (!st) return 'Hold something first (anything can be enchanted).';
    if (!F.enchantsFor(st.id).includes(key)) return `${MF.stackName(st) || itemName(st.id)} cannot have ${F.ENCHANTS[key].name}. It fits: ${F.enchantsFor(st.id).map(k => F.ENCHANTS[k].name).join(', ') || 'nothing'}.`;
    F.applyEnchant(st, key, level);
    return `Enchanted ${MF.stackName(st) || itemName(st.id)} with ${F.enchantName(key, st.ench[key])}`;
  },
  locateTrial: () => {
    const p = player.body.pos;
    let best = null, bd = Infinity;
    for (const [x, y, z] of findBlocks([B.TRIAL_SPAWNER])) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) { bd = d; best = [x, y, z]; }
    }
    return best;
  },
  locateEndCity: () => End.locateCity(),
  locateLegend: kind => { const p = player.body.pos; return Legends.locate(kind, p.x, p.z); },
  locateK5: kind => { const p = player.body.pos, s = findK5(kind, p.x, p.z); return s && { x: s.loc.x, y: s.loc.y, z: s.loc.z }; },
  locateMyth: kind => { const p = player.body.pos, s = findMyth(kind, p.x, p.z); return s && { x: s.loc.x, y: s.loc.y, z: s.loc.z }; },
  locateKraken: () => { const p = player.body.pos; return findKrakenLair(p.x, p.z); },
  locateHydra: () => { const p = player.body.pos; return findHydraLair(p.x, p.z); },
  locateCity: () => {
    const p = player.body.pos;
    const c = findAncientCity(p.x, p.z);
    return c && { x: c.x, y: c.y, z: c.z };
  },
  dimension: () => dimension(),
  setWeather: k => setWeather(k),
  zombie: on => ZC.command(on),
  extras: (sub, arg) => XF.command(sub, arg, { seed: builtSeed || 1 }),
  locateSky: () => {
    const p = player.body.pos;
    return dimension() === 'overworld' ? locateSkyKingdom(p.x, p.z) : null;
  },
  locateVolcano: () => {
    const p = player.body.pos;
    return dimension() === 'overworld' ? locateVolcano(p.x, p.z) : null;
  },
  locateBiome: idx => {
    const p = player.body.pos;
    if (idx >= BIOME.NETHER_WASTES) {                  // Nether biomes: looked up in Nether coordinates (the Overworld's divided by 8)
      const k = dimension() === 'nether' ? 1 : 1 / 8;
      return findNetherBiome(Math.floor(p.x * k), Math.floor(p.z * k), idx);
    }
    const f = dimension() === 'overworld' ? findBiome(Math.floor(p.x), Math.floor(p.z), idx) : null;
    return f && { x: f.x, y: f.y ?? surfaceY(f.x, f.z) + 1, z: f.z };       // the Deep Dark comes with a spot inside its cave
  },
  locateBastion: () => {
    const p = player.body.pos, k = dimension() === 'nether' ? 1 : 1 / 8;
    return findNetherBastion(p.x * k, p.z * k);
  },
  setDimension: d => travel(d),
  platform: n => { if (dimension() !== 'platform') travel('platform'); if (n) PlatG.toLevel(n); },       // /platform [level]
  setBlock: (x, y, z, id) => {
    if (!inBounds(x, y, z) || y < 1) return false;
    changeBlock(x, y, z, id);
    rebuildMesh();
    return true;
  },
  // Fortresses are in the Nether (coordinates there are the Overworld's divided by 8), ruined portals in the Overworld.
  locateFortress: () => {
    const p = player.body.pos, k = dimension() === 'nether' ? 1 : 1 / 8;
    return findNetherFortress(p.x * k, p.z * k);
  },
  locateWizardTower: () => {
    const p = player.body.pos, k = dimension() === 'nether' ? 8 : 1;
    return findWizardTower(p.x * k, p.z * k);
  },
  locateRuinedPortal: () => {
    const p = player.body.pos, k = dimension() === 'nether' ? 8 : 1;
    return findRuinedPortal(p.x * k, p.z * k);
  },
  locatePlace: id => {
    const p = player.body.pos, k = dimension() === 'nether' ? 8 : 1;
    const f = findPlace(id, p.x * k, p.z * k);
    return f && { x: f.x, y: f.y, z: f.z };
  },
  locateStronghold: () => {
    const p = player.body.pos, k = dimension() === 'nether' ? 8 : 1;
    return findStronghold(p.x * k, p.z * k);
  },
  setDifficulty: d => changeSetting('difficulty', d),
  unlock: k => unlockPower(k, 'Power unlocked', 'Unlocked with a command.'),
  // /character <id>: try another character (same rules as the picker: hunters play hunter characters)
  setCharacter: id => {
    const c = CHARACTERS.find(x => x.id === id);
    if (!c || !canPick(c, manhunt ? manhunt.role : 'player')) return null;
    world.charId = c.id;
    applyCharacter(c, '');
    return c.name;
  },
  addXp: (n, levels) => {
    if (!levels) { addXp(n); return; }
    let pts = 0;
    const L = levelInfo(player.xp).level;
    for (let i = 0; i < n; i++) pts += xpToNext(L + i);
    addXp(pts);
  },
  unlockAll: () => { for (const k of Object.keys(POWERS)) unlocked.add(k); saveUnlocked(unlocked); refreshMenuAchievements(); },
};

// ---------- settings ----------
function changeSetting(id, value) {
  if (id === 'difficulty' && world && world.mode === 'hardcore' && value !== 'Hard') {
    toast('🔒 Hardcore', 'Hardcore worlds stay on Hard.');
    const btn = $('set-difficulty');
    if (btn) btn.textContent = 'Hard';
    return;
  }
  if (id === 'difficulty' && world) world.difficulty = value;
  if (id === 'changeKeys') { openKeys(); return; }
  settings[id] = value;
  if (id === 'controlPreset') Object.assign(settings, KM.presetSettings(value));        // Minecraft: locked mouse, 100%; Mythcraft: Free Mouse, 60%
  saveSettings(settings);
  applySettings();
  if (id === 'controlPreset') buildSettingsUI($('settingsList'), settings, changeSetting);
  const btn = $(`set-${id}`);
  if (btn && btn.tagName === 'BUTTON') btn.textContent = typeof value === 'boolean' ? (value ? 'ON' : 'OFF') : value;
}

// Options > Controls > Change keys: click an action, press a key.
function openKeys() {
  openKeysScreen({
    preset: () => settings.controlPreset, binds: () => settings.keyBinds,
    setBinds: b => { settings.keyBinds = KM.cleanBinds(b); saveSettings(settings); renderControlsBox(); },
  });
}
// The first time someone presses Play: "Do you play Minecraft?" Yes picks the Minecraft keys (changeable in Options).
function askControlsOnce(then) {
  if (settings.mcAsked || TOUCH) { then(); return; }
  askMinecraftControls(yes => {
    settings.mcAsked = true;
    if (yes) { settings.controlPreset = 'Minecraft'; Object.assign(settings, KM.presetSettings('Minecraft')); }
    saveSettings(settings);
    applySettings();
    then();
  });
}
// The controls box (bottom right) shows the keys in use.
let cbMap = null;
function renderControlsBox() {
  const map = kmap();
  if (map === cbMap) return;
  cbMap = map;
  $('controlsBox').innerHTML = KM.controlsHtml(map, settings.controlPreset, Modes.controlLines());
  const hk = $('helpKeys');
  if (hk) hk.innerHTML = KM.helpKeysHtml(settings.controlPreset, settings.keyBinds);
}
if ($('helpKeys')) $('helpKeys').innerHTML = KM.helpKeysHtml(settings.controlPreset, settings.keyBinds);
function applySettings() {
  if (!camera) return;
  cbMap = null;
  renderControlsBox();
  setViewRadius(settings.renderDistance);
  const far = CHUNK * settings.renderDistance;
  fogFar = far;
  scene.fog.near = far * 0.45;
  scene.fog.far = far;
  camera.fov = settings.fov * mods.fovMul;
  camera.far = far + 30;
  camera.updateProjectionMatrix();
  const gui = { Small: 0.8, Normal: 1, Large: 1.25 }[settings.guiScale];
  for (const id of ['hud', 'hotbar', 'hearts', 'bossbar', 'debugInfo', 'chat']) $(id).style.zoom = gui;
  if (settings.difficulty === 'Peaceful') clearHostiles(scene);
  XF.applySettings(settings);
  setFlorenceVolume(settings.music, settings.musicVolume);
  document.body.classList.toggle('free-mouse', freeMode());
  document.body.classList.toggle('big-crosshair', !!settings.bigCrosshair);
  if (freeMode() !== wasFree) { wasFree = freeMode(); freePlaying = false; syncHint(); }      // switching the mouse mode pauses (Options is only open while paused)
}
let wasFree = !TOUCH && !!settings.freeMouse;

function openSettings() {
  buildSettingsUI($('settingsList'), settings, changeSetting);
  $('settingsPanel').hidden = false;
}

// ---------- start ----------
// Any text makes a seed. Empty text gives a random world.
function seedFrom(text) {
  const t = text.trim();
  if (!t) return Math.floor(Math.random() * 2147483647);
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (Math.imul(31, h) + t.charCodeAt(i)) | 0;
  return h;
}

let lookId = 'player';
let forcedLook = null;               // Who Can You Trust?: everybody is a lightbulb robot (a parsed look from trustsim.js)
let trustFlew = false;
// Make the player model again (a new character, or a new skin from the skin editor).
function rebuildPlayerModel() {
  scene.remove(playerModel.group);
  playerModel = buildPlayer(ZC.look() || forcedLook || XF.lookWithSkin(lookId, lookFor(lookId)));      // Zombie Curse: the zombie look
  armorKey = '';                                        // show the armour on the new model
  if (RSR.active()) playerModel.setLost(RSR.bodyState().lost);      // Real Sword Fighting: lost limbs stay hidden
  playerModel.group.visible = false;
  scene.add(playerModel.group);
}

// A mix keeps at most 3 characters, or 5 while you are a Team Battle Captain. Extra ones are dropped (and you are told).
function fitMix(c) {
  if (!c || !c.mix) return c;
  const { def, dropped } = MX.fitToLimit(MX.mixDefOf(c), MX.memberLimit(Modes.isCaptain()));
  const t = dropped && def ? MX.registerMix(def) : null;
  if (!t) return c;
  if (world) world.mix = MX.mixDefOf(t);
  toast('🧬 Mix trimmed', `Only a Team Battle Captain can mix 5 characters. Your mix is now ${t.name}.`);
  return t;
}
// Become a character: its powers, its look, and the touch buttons for its R and Z powers.
function applyCharacter(c, playerName) {
  c = fitMix(c);
  char = { name: c.mix ? c.name : playerName || c.name, powers: c.powers, bonus: c.bonus || null };       // a hybrid shows as its creature name
  lookId = c.id;
  rebuildPlayerModel();
  fx.reset();
  $('tR').hidden = char.powers.length < 3;
  $('tF').hidden = char.powers.length < 4;
}

// Start playing a world. `save` is its saved state, or null for a brand new world.
function startWorld(meta, save) {
  if (!settings.mcAsked && !TOUCH && !ModRun.isTempWorld(meta)) { askControlsOnce(() => startWorld(meta, save)); return; }
  world = meta;
  RSR.start(meta.rs === true, save && save.rs, false);       // Real Sword Fighting (world option): body parts, saved with the player
  setRealSword(meta.rs === true);
  clearLimbFx(scene);
  JR.start(meta);                                           // Team Battle job and its numbers
  migrateSave(save);
  refreshMods();
  wardenWoken.clear();
  minotaurWoken.clear();
  placesSeen = new Set((save && save.places) || []);
  // a custom character comes back from the world itself if the browser storage no longer has it
  if (!CHARACTERS.some(x => x.id === meta.charId)) { registerCustom(meta.custom || (save && save.custom)); MX.registerMix(MX.autofillMix(meta.mix || (save && save.mix))); }
  let c = characterById(meta.charId);
  // hunters play hunter characters, players play myths: fix an old save or a mismatch
  if (!canPick(c, meta.role || 'player') || meta.cl) c = characterById(meta.role === 'hunter' && !meta.cl ? 'wolf' : 'player');      // Classic Minecraft rules: everyone is the plain Player (no powers)
  meta.charId = c.id;
  meta.custom = defOf(c) || undefined;                   // the world keeps its custom character
  meta.mix = MX.mixDefOf(c) || undefined;                // ... or its mix
  applyCharacter(c, meta.playerName);
  $('menu').style.display = 'none';
  $('hud').style.display = 'block';
  $('hotbar').style.display = 'flex';
  $('hearts').style.display = 'block';
  $('crosshair').style.display = 'block';
  $('clickHint').querySelector('p').textContent = TOUCH
    ? `${meta.name}: playing as ${char.name}. Tap to start. Left stick walks, drag on the right to look.`
    : `${meta.name}: playing as ${char.name}. Click to start. ${keyLabel('inventory')} = inventory, ${keyLabel('view')} = camera view.`;
  touchPlaying = false;
  freePlaying = false;
  syncHint();

  endDefeated = !!(save && save.endDefeated);
  krakenDefeated = !!(save && save.krakenDefeated);
  hydraDefeated = !!(save && save.hydraDefeated);
  krakenSpawned = false; lairFights.clear(); inkT = 0;
  Legends.importState(save && save.legends);
  endVictory = false;
  stopFishing();
  sleep = null; bedRest = 0; eatT = 0; mouseRight = false; openFurnace = null;
  $('sleepFade').style.opacity = '0';
  S.resetSurvival();
  if (save) { S.setClock(save.clock); S.importCrops(save.crops); S.importFurnaces(save.furnaces); }
  player.hunger = S.newHunger();
  if (save && Number.isFinite(save.food)) player.hunger.food = Math.max(0, Math.min(S.MAX_FOOD, save.food));
  player.spawn = save && Array.isArray(save.bed) && save.bed.length === 3 && save.bed.every(Number.isInteger) ? save.bed : null;
  generateWorld(meta.seed, { type: meta.type, structures: meta.structures, biome: meta.biome });
  // old saves only have `blocks`, which are Overworld changes; other dimensions are saved separately
  if (save && save.blocks) importBlocks(save.blocks);
  if (save && save.dimBlocks) for (const [d, list] of Object.entries(save.dimBlocks)) importBlocks(list, d);
  M.reset();                                       // redstone machines: timers and pending pad pairing
  if (save && save.blockData) importBlockData(save.blockData);
  WL.importState(save && save.wlOn);               // the channels a Wireless Remote switched on
  M.afterLoad();                                   // pairs teleporter pads and restarts timed doors and buttons
  KT.reset(); KT.importState(save && save.traps);  // K2: collapsed floors and trap water come back, robot guards return to their posts
  clearDecor();
  redstoneDirty = true;
  builtSeed = meta.seed;
  settings.difficulty = meta.difficulty;
  WR.setRules(meta.rules);                         // Game Rules (an old world has none and plays as before)
  applySettings();

  player.xp = 0;
  inv.fill(null);
  if (save && Array.isArray(save.inv)) save.inv.forEach((it, i) => { inv[i] = F.unpackStack(it, isValidId); });
  loadout.armor = [0, 1, 2, 3].map(i => {                        // armour, off-hand and potion effects
    const a = F.unpackStack(save && Array.isArray(save.armor) ? save.armor[i] : null, isValidId);
    return a && F.armorOfStack(a) && F.armorOfStack(a).slot === i ? a : null;
  });
  loadout.off = F.unpackStack(save && save.off, isValidId);
  effects = F.cleanEffects(save && save.fxe);
  ZC.load(save && save.zc); if (ZC.isCursed() && char) rebuildPlayerModel();      // Zombie Curse (one boolean)
  enchSeed = save && Number.isInteger(save.eseed) ? save.eseed : 1;
  bowT = 0; drinkT = 0; blocking = false; armorKey = '';
  clearArrows(scene);
  for (const it of inv) if (it && it.box && !Array.isArray(it.box)) delete it.box;      // a Shulker Box's contents must be a list
  craft = [];
  screen = null;
  cursorItem = null;
  slot = 0;
  player.cd = {};
  player.rushT = 0;
  player.invisT = 0;
  player.health = RSR.startHp();
  player.dead = false;
  player.air = AIR_MAX;
  player.drownT = 0;
  player.burnT = 0;
  portalT = 0;
  portalLocked = true;
  $('portalFx').style.opacity = '0';
  player.walked = 0;
  player.lastX = null;
  runTime = 0;
  runBest = {};
  trial = null;
  wasNight = null;
  nightAlive = false;
  gamemode = (save && save.gamemode) || (meta.mode === 'creative' ? 'creative' : meta.mode === 'spectator' ? 'spectator' : 'survival');
  if (!save || !save.pos) { dayCount = 0; insomnia = M2.newInsomnia(); }
  importMaps(save && save.maps);
  Tg.importState(save && save.tools, isValidId);
  K6.importState(save && save.k6);                // fridges, shop counters, dishes cooked
  toolSpawn = null;
  resetWeather();
  weatherQuiet = 2;
  eruption = null;
  fxClear();
  player.flying = false;
  clearMobs(scene);
  Pets.clearPets(scene);
  Creatures.clear(scene);
  Myth.clear(scene);
  Animals.clear(scene);
  K4.clear(scene);
  Overmon.clear(scene);
  respawn(false);
  if (save && save.pos) {
    player.body.pos.set(save.pos[0], save.pos[1], save.pos[2]);
    player.yaw = save.yaw || 0;
    player.pitch = save.pitch || 0;
    player.health = save.health || RSR.startHp();
    player.xp = save.xp || 0;
    player.fallPeak = save.pos[1];
    if (save.dim) setDimension(save.dim);          // missing (an old save) means the Overworld
    if (save.carts) M.importCarts(save.carts);
    dayTime = save.dayTime ?? dayTime;
    dayCount = save.dayCount || 0;
    insomnia = M2.newInsomnia(); insomnia.nights = save.insomnia || 0;
    if (dimension() === 'end') startEndFight();    // mobs are not saved: the dragon and crystals come back
  } else if (meta.bonus) {
    giveBonusChest();
  }
  SX.importState(save && save.struct);                                    // villages: Bad Omen, Hero of the Village, opened vaults
  if (save && save.myth) Myth.importState(scene, save.myth);                     // summoned Mythcraft creatures
  Comp.importState(scene, save && save.companions);                              // tamed companions: names, levels, orders
  K9.importState(save && save.k9);                                                // arenas built with the Sports Kit and the bests
  K10.load(world, save && save.k10);                                             // town, bank, claims, news, museum (k10game.js)
  Animals.importState(scene, save && save.animals);                              // summoned real animals and the Animal Book's seen list
  Overmon.importState(scene, save && save.overmon);                              // your Overmon box, squad, powers and Orb Stops
  PlatG.importState(save && save.plat);                                        // Platform World: coins collected, levels completed
  K8.importState(save && save.k8);                                             // magic schools, cauldrons, circles, daily gifts
  Gadgets.importState(save && save.gadgets);                                         // painted blocks
  XF.importState(save && save.extras);                                    // eggs found, presents, party, firework launchers
  if (save && save.creatures) Creatures.importState(scene, save.creatures);        // kept fish, frogs, allays, sniffers, hives and the Queen
  if (save && save.pets) Pets.importPets(scene, save.pets, petCtx);      // tamed animals, pets, boats and what you were riding
  // draw everything around the player before play starts; later chunks load a few per frame
  updateChunks(player.body.pos.x, player.body.pos.z, 9999);
  manhunt = meta.multiplayer && meta.play === 'team'
    ? { role: 'player', goalDays: 0, days: 0, robot: false, won: false, robotT: 0, team: true, kit: true }      // Team Battle: the team picks the role each round
    : meta.multiplayer || meta.robot
    ? { role: meta.role || 'player', goalDays: meta.goalDays || 100, days: (save && save.days) || 0, robot: !!meta.robot, won: false, robotT: 10 }
    : null;
  lastAttacker = '';
  saveT = 0;
  Modes.start(meta, !!meta.multiplayer);
  PT.startWorld(meta);
  PT.recheckStart();                            // over the daily limit already? then it stays locked
  paintPauseButtons();
  renderScreen();
  saveWorld();
}

// Bonus Chest: a chest next to you, and its starting items in your inventory.
function giveBonusChest() {
  const p = player.body.pos;
  const x = Math.floor(p.x) + 2, z = Math.floor(p.z);
  const y = surfaceY(x, z) + 1;
  if (inBounds(x, y, z) && getBlock(x, y, z) === 0) { setBlock(x, y, z, B.CHEST); rebuildMesh(); }
  for (const [id, n] of [[I.WOOD_PICKAXE, 1], [I.WOOD_AXE, 1], [B.WOOD, 8], [B.PLANKS, 16], [I.STICK, 8], [I.COAL, 4]]) for (let k = 0; k < n; k++) addItem(id);
  toast('🎁 Bonus Chest', 'You start with a wooden pickaxe and axe, wood, planks, sticks and coal.');
}

// Save the world being played (blocks, inventory, where you are). Hardcore worlds that ended are not saved.
function saveWorld() {
  if (!world || world.gameOver || world.multiplayer || ModRun.isTempWorld(world)) return;   // the Block Lab test world is never saved   // multiplayer worlds live with their players
  world.lastPlayed = Date.now();
  world.rules = WR.changedRules(WR.rules());        // Game Rules that differ from the defaults (/gamerule changes them)
  const p = player.body.pos;
  const ok = saveWorldMeta(world) && saveWorldData(world.id, {
    v: SAVE_VERSION,
    blocks: exportBlocks(), blockData: exportBlockData(), wlOn: WL.exportState(), traps: KT.exportState(), carts: M.exportCarts(),
    dimBlocks: exportOtherBlocks(), dim: dimension(),
    inv: inv.map(F.packStack),
    armor: loadout.armor.map(F.packStack), off: F.packStack(loadout.off), fxe: effects, zc: ZC.save() || undefined, eseed: enchSeed,        // fighting gear
    dayCount, insomnia: insomnia.nights, maps: exportMaps(),
    pos: [p.x, p.y, p.z], yaw: player.yaw, pitch: player.pitch,
    health: player.health, dayTime, gamemode, days: manhunt ? manhunt.days : 0, xp: player.xp,
    custom: defOf(characterById(world.charId)) || undefined, mix: MX.mixDefOf(characterById(world.charId)) || undefined,
    endDefeated, krakenDefeated, hydraDefeated, places: [...placesSeen], legends: Legends.exportState(),
    pets: Pets.exportPets(), struct: SX.exportState(), creatures: Creatures.exportState(), myth: Myth.exportState(), companions: Comp.exportState(), animals: Animals.exportState(), k9: K9.exportState(), overmon: Overmon.exportState(), gadgets: Gadgets.exportState(), k8: K8.exportState(), plat: PlatG.exportState(), extras: XF.exportState(),
    clock: S.clock(), crops: S.exportCrops(), furnaces: S.exportFurnaces(),      // farming and smelting
    tools: Tg.exportState(),                                                      // ender chest and last death
    k6: K6.exportState(),                                                         // fridges, shop counters, dishes cooked
    food: Math.round(player.hunger.food * 100) / 100, bed: player.spawn, rs: RSR.save(),
  });
  if (!ok) toast('💾 Could not save', 'The browser is out of room. Delete an old world on the Select World screen.');
}

// Save and Quit to Title, like Minecraft's pause menu.
function quitToTitle() {
  PlatG.hide();
  PT.stopWorld();
  Modes.stop();
  Store.reset();
  MP.leave();
  clearBlueprint();
  if (screen) closeScreen();
  if (chatOpen) closeChat();
  saveWorld();
  M.reset();
  KT.reset();
  hideMap();
  hideWeather();
  world = null;
  char = null;
  trial = null;
  stopFishing();
  sleep = null; bedRest = 0;
  $('sleepFade').style.opacity = '0';
  $('hunger').hidden = true;
  touchPlaying = false; freePlaying = false;
  for (const k of Object.keys(keys)) keys[k] = false;
  mouseLeft = false;
  clearMobs(scene);
  clearArrows(scene);
  Pets.clearPets(scene);
  Creatures.clear(scene);
  Tg.stopAll();
  K6.stop();
  Myth.clear(scene);
  Comp.clear(scene);
  Animals.clear(scene);
  K4.clear(scene);
  Overmon.clear(scene);
  Gadgets.clear();
  K3.clear();
  K8.clear();
  XF.reset();
  K1.reset();
  K9.reset();
  K10.reset();
  document.exitPointerLock();
  for (const id of ['hud', 'hotbar', 'hearts', 'crosshair']) $(id).style.display = 'none';
  $('touch').hidden = true;
  $('bossbar').hidden = true;
  $('bubbles').hidden = true;
  $('debugInfo').textContent = '';
  $('clickHint').style.display = 'none';
  $('dead').style.display = 'none';
  $('menu').style.display = 'block';
  manhunt = null;
  listOpen = false;
  $('playerList').hidden = true;
  $('questList').hidden = true;
  $('controlsBox').hidden = true;
  $('hudGoal').textContent = '';
  $('questList').hidden = true;
  showMenu('titleScreen');
}

function initThree() {
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  rendererRef = renderer;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x87bfff, 50, 110);
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 220);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  aimBox = createAimBox(scene);

  ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);
  sun = new THREE.DirectionalLight(0xffffff, 0.6);
  scene.add(sun);

  // the End's stars: points on a sphere round the camera, scaled to the view distance each frame
  const starPos = [];
  for (let i = 0; i < 500; i++) {
    const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    starPos.push(r * Math.cos(a), z, r * Math.sin(a));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xd8c8ff, size: 2, sizeAttenuation: false, fog: false }));
  stars.visible = false;
  stars.frustumCulled = false;
  scene.add(stars);
  Legends.initSky(scene);

  ghost = createGhost(scene);
  Carry = createCarry(scene, carryCtx);
  const atlas = makeAtlas();
  solidMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  waterMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false });
  // lava and glowstone glow (no shading), and the portal is see-through
  const glowMat = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, alphaTest: 0.5 });
  const portalMat = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  initRender(scene, solidMat, waterMat, glowMat, portalMat);
  initDecor(scene);
  Gadgets.init(scene, gadgetCtx);
  K3.init(scene, k3Ctx);
  Pets.setBoatMul(() => K3.boatMul());
  initFx(scene);
  initWeather(scene);

  KT.init(trapCtx);
  JR.init({                                 // Team Battle jobs, Doctor Potions, Call Doctor (jobsrun.js)
    player, toast: (t, x) => toast(t, x), addItem: id => addItem(id), consumeSelected: () => consumeSelected(),
    countItem: id => inv.reduce((n, st) => n + (st && st.id === id ? st.count : 0), 0),
    itemId: name => I[name] ?? B[name], isTrap: id => KT.isTrapBlock(id),
    placeBlock: () => placeBlock(), heldIsBlock: () => !!(inv[slot] && inv[slot].id && inv[slot].id < ITEM_BASE),
    setInvis: secs => { player.invisT = Math.max(player.invisT, secs); },
    players: () => MP.players(), myPeer: () => MP.myPeer(), send: msg => MP.sendGame(msg), name: () => char.name, yaw: () => player.yaw, dim: () => dimension(),
  });
  RSR.init({                                // Real Sword Fighting: the player's body parts (rsrun.js)
    player, get scene() { return scene; }, toast: (t, x) => toast(t, x),
    setLost: list => { if (playerModel && playerModel.setLost) playerModel.setLost(list); },
    limbColor: part => (playerModel && playerModel.limbColors ? playerModel.limbColors[part] : 0xd9a477),
    directHurt: n => { player.health = Math.max(0, player.health - n); player.hurtFlash = 0.2; if (player.health <= 0) die(); },
    die: why => { toast('💫 Out', why); player.health = 0; die(undefined, true); },
  });
  M.init({
    scene, player, keys, inv,
    set: changeBlock, rebuild: rebuildMesh, toast, addItem: (id, ex) => (gamemode === 'spectator' ? false : addItem(id, ex)), consumeSelected, changed: renderHotbar,
    sturdy: (x, y, z) => EX.hasBlockEnch(getData(x, y, z), 'sturdy'),        // Sturdy enchanted blocks survive TNT
    grief: () => WR.rule('mobGriefing'),                                      // TNT leaves blocks alone when Mob griefing is off
    heldId: () => (inv[slot] ? inv[slot].id : 0),
    hurt: (n, x, z) => { damage(Math.round(n * DIFFICULTY_DMG[settings.difficulty])); if (n > 0) knockPlayer({ x, z }, 12); },
    look: lookDir, eye: eyePos, gamemode: () => gamemode,
    remotePlayers: () => R2.playerPresence(MP.players(), dimension()),
    daylight: () => (dimension() === 'overworld' ? Math.max(0, Math.sin(dayTime * Math.PI * 2)) : 0),
    openContainer,
    pause: on => {
      if (on) {
        chatOpen = true;
        for (const k of Object.keys(keys)) keys[k] = false;
        mouseLeft = false;
        document.exitPointerLock();
        $('clickHint').style.display = 'none';
      } else { chatOpen = false; resume(); }
    },
    teleport: (x, y, z) => { player.body.pos.set(x, y, z); player.body.vel.set(0, 0, 0); player.fallPeak = y; },
  });

  playerModel = buildPlayer();
  playerModel.group.visible = false;
  scene.add(playerModel.group);

  held = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  held.position.set(0.35, -0.3, -0.5);
  held.visible = false;
  camera.add(held);

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (char && !player.dead) tickSurvival(dt);       // furnaces and crops keep going while a screen is open
    if (char && !player.dead && !screen && !chatOpen && !PT.locked()) { update(dt); modTick(dt); }
    if (char) { renderer.render(scene, camera); Gadgets.afterRender(canvas); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  applySettings();
}

// ---------- menu ----------
function setupSlots() {
  $('fIn').addEventListener('click', () => clickFurnace(0));
  $('fFuel').addEventListener('click', () => clickFurnace(1));
  $('fIn').addEventListener('contextmenu', e => { e.preventDefault(); const f = currentFurnace(); if (f) rightClickIn(f.slots, 0, id => !!S.SMELTS[id]); });
  $('fFuel').addEventListener('contextmenu', e => { e.preventDefault(); const f = currentFurnace(); if (f) rightClickIn(f.slots, 1, id => !!S.FUELS[id]); });
  $('fOut').addEventListener('click', () => clickFurnace(2));
  const bar = $('hotbar');
  for (let i = 0; i < 9; i++) bar.appendChild(makeSlot(() => { slot = i; renderHotbar(); }));
  const labels = [['🪖', 'Helmet'], ['👕', 'Chestplate'], ['👖', 'Leggings'], ['🥾', 'Boots'], ['🛡️', 'Off-hand (shield or totem)']];
  labels.forEach(([icon, label], i) => {
    const el = makeSlot(() => clickGear(i), () => {});
    el.classList.add('gear');
    el.dataset.icon = icon; el.dataset.label = label;
    $('gearCol').appendChild(el);
  });
  $('eSlot').addEventListener('click', clickEnchantSlot);
  MUI.initPanel(panelCtx);
  MUI.buildAnvil($('invPanel'), { slot: clickAnvilSlot, take: takeAnvilOutput, changed: () => renderScreen() });
  $('fSlot').addEventListener('click', () => clickIn(craft, 0));
  ForgeUI.buildForgeButtons($('fOpts'), doForge);
  for (let i = 0; i < 3; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'eopt';
    b.addEventListener('click', () => doEnchant(i));
    $('eOpts').appendChild(b);
  }
  const grid = $('invGrid');
  // main inventory rows first (9-35), then the hotbar row (0-8), like Minecraft
  for (let i = 9; i < 36; i++) {
    const el = makeSlot(() => clickIn(inv, i), () => rightClickIn(inv, i));
    el.dataset.i = String(i);
    grid.appendChild(el);
  }
  for (let i = 0; i < 9; i++) {
    const el = makeSlot(() => clickIn(inv, i), () => rightClickIn(inv, i));
    el.dataset.i = String(i);
    grid.appendChild(el);
  }
}

function refreshMenuAchievements() {
  const list = $('achList');
  if (!list) return;
  list.innerHTML = '';
  for (const ch of CHALLENGES) {
    const li = document.createElement('li');
    const done = unlocked.has(ch.power);
    const pin = tracked.has(ch.power) ? '📌 ' : '';
    const tag = POWERS[ch.power].hunter ? '🎯 Hunter: ' : '';
    li.textContent = `${pin}${done ? '✅' : '⬜'} ${tag}${ch.title}: ${ch.text} ${done ? '' : progressText(ch, stats)} → ${POWERS[ch.power].name}`;
    if (done) li.classList.add('done');
    li.classList.add('pinnable');
    li.tabIndex = 0;
    li.title = 'Click to pin this quest to your screen';
    li.addEventListener('click', () => toggleTracked(ch.power));
    li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTracked(ch.power); } });
    list.appendChild(li);
  }
  $('unlockCount').textContent = `${unlocked.size} of ${CHALLENGES.length} powers unlocked · click a quest to pin it to your screen (${tracked.size}/${MAX_TRACKED})`;
}

// Show a character's civilisation, story and powers. `p` is the id prefix: 'char' (Create World) or 'mpChar' (Multiplayer).
function showCharacter(c, p = 'char') {
  $(`${p}Meta`).textContent = `${KIND_ICONS[c.kind] || ''} ${kindName(c.kind)} · ${civName(c.civ)}`;
  $(`${p}Blurb`).textContent = c.blurb;
  $(`${p}Lore`).textContent = c.lore || '';
  const list = $(`${p}Powers`);
  list.innerHTML = '';
  if (c.powers.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No powers. Just you, a pickaxe, and a lot of determination.';
    list.appendChild(li);
  }
  c.powers.forEach((k, i) => {
    const li = document.createElement('li');
    const only = POWERS[k].hunter ? ' (hunters only)' : '';
    li.textContent = `${slotName(i)}: ${POWERS[k].name}${only}. ${POWERS[k].desc} ${unlocked.has(k) ? '✅ unlocked' : '🔒 locked'}`;
    list.appendChild(li);
  });
}

// Show one menu screen (title, worlds, create, info, mods, challenges).
function showMenu(id) {
  for (const el of $('menu').querySelectorAll(':scope > .box')) el.hidden = el.id !== id;
  if (id === 'worldsScreen') renderWorldList();
  if (id === 'modsScreen') renderMods();
  if (id === 'challengesScreen') refreshMenuAchievements();
  $('menu').scrollTop = 0;
}

let selectedWorld = null;
let challengesInGame = false;
let deleteArmed = false;

function renderWorldList() {
  const list = $('worldList');
  list.innerHTML = '';
  const worlds = listWorlds();
  if (!worlds.length) {
    const empty = document.createElement('div');
    empty.className = 'note';
    empty.textContent = 'No worlds yet. Press Create New World to make one.';
    list.appendChild(empty);
  }
  if (!worlds.some(w => w.id === selectedWorld)) selectedWorld = worlds[0] ? worlds[0].id : null;
  for (const w of worlds) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'world-row' + (w.id === selectedWorld ? ' sel' : '');
    const mode = { survival: 'Survival', hardcore: 'Hardcore', creative: 'Creative' }[w.mode];
    const when = new Date(w.lastPlayed || w.created).toLocaleString();
    row.innerHTML = '<b></b><small></small><small></small>';
    row.children[0].textContent = w.name;
    row.children[1].textContent = `${when}`;
    row.children[2].textContent = w.gameOver ? 'Hardcore: game over' : `${mode} Mode${w.cheats ? ', Cheats' : ''}, ${TYPE_NAMES[w.type]}${w.play && w.play !== 'normal' ? ', ' + Modes.PLAYS.find(x => x.id === w.play).name : ''}`;
    row.addEventListener('click', () => { selectedWorld = w.id; deleteArmed = false; $('deleteWorld').textContent = 'Delete'; renderWorldList(); });
    row.addEventListener('dblclick', playSelectedWorld);
    list.appendChild(row);
  }
  $('playWorld').disabled = !selectedWorld;
  $('deleteWorld').disabled = !selectedWorld;
}

function playSelectedWorld() {
  const meta = listWorlds().find(w => w.id === selectedWorld);
  if (!meta) return;
  if (meta.gameOver) { toast('💀 Game over', 'This Hardcore world is over. You can delete it.'); return; }
  startWorld(meta, loadWorldData(meta.id));
}

// Mods screen: category tabs, a list on the left, the chosen mod's details on the right.
let selectedMod = MODS[0].id;
let modTab = 'All';
const allMods = () => [...MODS, ...customMods];

// Is this mod yours to use? (free, bought, or Creative / cheats)
const isUnlockedMod = id => usableMods(new Set([id]), unlockedMods, freeAllMods()).has(id);

function setModActive(id, on) {
  if (on) activeMods.add(id); else activeMods.delete(id);
  saveMods(activeMods);
  refreshMods(true);
  renderMods();
}

function renderModTabs() {
  const box = $('modTabs');
  box.innerHTML = '';
  for (const t of ['All', ...CATEGORIES, 'My Mods']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mod-tab' + (t === modTab ? ' sel' : '');
    b.textContent = t;
    b.addEventListener('click', () => { modTab = t; renderMods(); });
    box.appendChild(b);
  }
}

function modRow(m) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'mod-row' + (m.id === selectedMod ? ' sel' : '');
  const locked = !m.custom && !isUnlockedMod(m.id);
  const on = activeMods.has(m.id) && !locked;
  row.innerHTML = '<span><i class="swatch"></i></span><span class="state"></span>';
  const sw = row.children[0].firstChild;
  if (m.color) sw.style.background = m.color; else sw.hidden = true;
  row.children[0].append(m.name);
  row.children[1].textContent = locked ? `🔒 ${m.price}` : on ? 'ON' : 'OFF';
  row.children[1].classList.toggle('off', !on);
  row.addEventListener('click', () => { selectedMod = m.id; renderMods(); });
  return row;
}

function renderModInfo(m) {
  const info = $('modInfo');
  info.innerHTML = '<h3></h3><div></div><div></div><div></div><p></p><div class="modbtns"></div>';
  info.children[0].textContent = m.name;
  info.children[1].textContent = `Category: ${m.cat}`;
  info.children[2].textContent = `Version: ${m.custom ? '1.0' : MOD_VERSION}`;
  info.children[3].textContent = `Made by: ${m.custom ? 'You' : MOD_AUTHOR}`;
  info.children[4].textContent = m.custom ? describeMod(m) : m.desc;
  const add = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.addEventListener('click', fn);
    info.children[5].appendChild(b);
  };
  if (!m.custom && !isUnlockedMod(m.id)) {          // a store mod you have not bought yet
    info.children[4].textContent += ` In the coin shop for ${m.price} coins: press B in a game. Creative and cheats worlds get every mod free.`;
    add('🔒 Buy it in the Shop', () => toast('🔒 Coin Store', 'Start a world and press B (the Shop) to buy this mod with coins.'));
  } else add(activeMods.has(m.id) ? 'Disable' : 'Enable', () => setModActive(m.id, !activeMods.has(m.id)));
  if (m.custom) {
    add('Edit', () => openModMaker(m));
    add('Delete', () => deleteCustomMod(m.id));
  }
}

// A short sentence about what a custom mod changes.
function describeMod(m) {
  const parts = MOD_CONTROLS.filter(c => c.key in m.mods).map(c => c.min === undefined ? c.label : `${c.label} x${m.mods[c.key]}`);
  return parts.length ? parts.join(', ') + '.' : 'This mod does not change anything yet.';
}

function renderMods() {
  renderModTabs();
  const list = $('modList');
  list.innerHTML = '';
  const shown = allMods().filter(m => modTab === 'All' || m.cat === modTab);
  for (const m of shown) list.appendChild(modRow(m));
  if (!shown.length) {
    const note = document.createElement('p');
    note.textContent = 'No mods here yet. Press Make a Mod!';
    list.appendChild(note);
  }
  const m = allMods().find(x => x.id === selectedMod) || shown[0];
  if (m) { selectedMod = m.id; renderModInfo(m); } else $('modInfo').textContent = '';
}

// Mod Maker: a form with a name, a colour, a slider for each number and a switch for each boolean.
let editingModId = null;

function buildModMakerControls() {
  const box = $('mmControls');
  box.innerHTML = '';
  for (const c of MOD_CONTROLS) {
    const row = document.createElement('label');
    row.className = 'mm-row';
    const name = document.createElement('span');
    name.textContent = c.label;
    const input = document.createElement('input');
    input.id = 'mm_' + c.key;
    row.append(name, input);
    if (c.min === undefined) input.type = 'checkbox';
    else {
      input.type = 'range';
      input.min = c.min; input.max = c.max; input.step = c.step;
      const val = document.createElement('b');
      input.addEventListener('input', () => { val.textContent = 'x' + input.value; });
      row.appendChild(val);
    }
    box.appendChild(row);
  }
}

// Fill the form from a mod (or with the off values for a new mod).
function fillModMaker(m) {
  $('mmName').value = m ? m.name : '';
  $('mmColor').value = m ? m.color : '#55aaff';
  for (const c of MOD_CONTROLS) {
    const input = $('mm_' + c.key);
    const v = m && c.key in m.mods ? m.mods[c.key] : DEFAULTS[c.key];
    if (c.min === undefined) input.checked = !!v;
    else { input.value = v; input.dispatchEvent(new Event('input')); }
  }
}

function openModMaker(m) {
  editingModId = m ? m.id : null;
  if (!$('mmControls').children.length) buildModMakerControls();
  fillModMaker(m);
  $('mmTitle').textContent = m ? 'Edit Mod' : 'Make a Mod';
  showMenu('modMakerScreen');
}

// Read the form into a clean custom mod (only values that differ from "off" are kept).
function readModMaker() {
  const mm = {};
  for (const c of MOD_CONTROLS) {
    const input = $('mm_' + c.key);
    mm[c.key] = c.min === undefined ? input.checked : parseFloat(input.value);
  }
  return cleanCustomMod({ id: editingModId || newCustomId(), name: $('mmName').value, color: $('mmColor').value, mods: mm });
}

function saveModMaker() {
  const m = readModMaker();
  if (!m) { toast('Name your mod', 'Type a name (up to 24 letters).'); return; }
  const at = customMods.findIndex(x => x.id === m.id);
  if (at >= 0) customMods[at] = m;
  else if (customMods.length >= MAX_CUSTOM) { toast('Too many mods', `You can keep ${MAX_CUSTOM} of your own mods. Delete one first.`); return; }
  else customMods.push(m);
  saveCustomMods(customMods);
  selectedMod = m.id;
  modTab = 'My Mods';
  refreshMods(true);
  showMenu('modsScreen');
}

function deleteCustomMod(id) {
  customMods = customMods.filter(m => m.id !== id);
  activeMods.delete(id);
  saveCustomMods(customMods);
  saveMods(activeMods);
  selectedMod = MODS[0].id;
  refreshMods(true);
  renderMods();
}

const MODE_DESC = {
  Survival: 'Mine, craft, build, fight monsters and unlock powers.',
  Hardcore: 'Like Survival, but stuck on Hard and you only get one life.',
  Creative: 'Every block and item, no damage, fly with a double jump. Power challenges do not count.',
  Spectator: 'Fly through blocks and watch. You cannot touch anything and nothing can touch you.',
};
const TYPE_NAMES = WR.TYPE_LABELS;
// The Team Battle job picker (teamjobs.js): '' means no job.
const JOBS_UI = { label: j => (j ? TJ.jobLabel(j) : 'None'), next: j => { const L = ['', ...TJ.JOB_IDS]; return L[(L.indexOf(j) + 1) % L.length]; } };
const TYPE_DESC = WR.TYPE_INFO;

// The Game Rules screen: edits the full rules object it is given, then goes back to `back`.
let rulesBack = 'createScreen';
function openRules(rules, back) {
  rulesBack = back;
  MUI.paintRules($('rulesList'), rules, () => {});
  showMenu('rulesScreen');
}

function setupMenu() {
  // character picker (Create New World, Character tab)
  const showBoth = () => {
    showCharacter(characterById($('character').value), 'char');
    showCharacter(characterById($('mpCharacter').value), 'mpChar');
  };
  registerAllCustom();
  MX.registerAllMixes();
  // The Character Maker may use the powers you have unlocked, or all of them in Creative or with cheats.
  const powerPool = every => () => Object.keys(POWERS).filter(k => every() || unlocked.has(k));
  makePicker($('characterPicker'), $('character'), 'player', { powerPool: powerPool(() => cw.mode === 'Creative' || cw.cheats), mixLimit: () => MX.memberLimit(false), mixBox: $('charMix') });
  const mpPicker = makePicker($('mpCharacterPicker'), $('mpCharacter'), 'player', { powerPool: powerPool(() => mpW.mode === 'Creative' || mpW.cheats), mixLimit: () => MX.memberLimit(false), mixBox: $('mpCharMix') });
  $('character').addEventListener('change', showBoth);
  $('mpCharacter').addEventListener('change', showBoth);
  showBoth();

  // title screen
  $('toSingleplayer').addEventListener('click', () => showMenu('worldsScreen'));
  const info = (title, text) => { $('infoTitle').textContent = title; $('infoText').textContent = text; showMenu('infoScreen'); };
  $('toMultiplayer').addEventListener('click', () => {
    $('mpStatus').textContent = MP.available() ? '' : 'Multiplayer needs the game open on claude.ai while signed in.';
    $('mpFriends').textContent = (f => (f.length ? `Recent players (friends): ${f.map(x => x.name).join(', ')}` : 'Recent players you meet will show up here.'))(Social.loadFriends());
    showMenu('mpScreen');
  });
  $('mpBack').addEventListener('click', () => showMenu('titleScreen'));
  // Manhunt choices on the Multiplayer screen
  const GOALS = [1, 3, 5, 7, 10, 15, 20, 100];
  const BT = TG.BATTLE_TYPES;
  const mpOpts = { job: '', tl: 0, role: 'player', robot: false, goal: 100, team: 'auto', peace: 2, hf: 'r', bt: 'survive' };   // AI Hunter only if you pick it
  const paintMp = () => {
    $('mpRole').textContent = mpOpts.role === 'hunter' ? 'Hunter' : 'Player';
    $('mpRoleDesc').textContent = mpOpts.role === 'hunter'
      ? 'Hunt down the players. A tracker shows which way the nearest one is.'
      : 'Survive, and fight the hunters if they find you.';
    $('mpRobot').textContent = mpOpts.robot ? 'ON' : 'OFF';
    $('mpLimit').textContent = PTm.limitName(mpOpts.tl);
    $('mpGoal').textContent = `${mpW.play === 'team' ? 'Battle lasts' : 'Survive'} ${mpOpts.goal} day${mpOpts.goal === 1 ? '' : 's'}`;
    $('mpTeam').textContent = mpOpts.team === 'r' ? 'Red' : mpOpts.team === 'b' ? 'Blue' : 'Auto (smaller team)';
    $('mpPeace').textContent = mpOpts.peace ? `${mpOpts.peace} day${mpOpts.peace === 1 ? '' : 's'}` : 'None';
    $('mpHf').textContent = mpOpts.hf === 'r' ? 'Red' : 'Blue';
    $('mpTeamRows').hidden = mpW.play !== 'team';
    paintTrust();
    const bt = mpW.play === 'team' ? mpOpts.bt : 'survive';              // what the Team Battle rows show
    $('mpBt').textContent = BT.find(b => b.id === mpOpts.bt).name;
    $('mpBtDesc').textContent = BT.find(b => b.id === mpOpts.bt).desc;
    $('mpGoalRow').hidden = bt !== 'survive';
    $('mpPeaceRow').hidden = bt !== 'survive';
    $('mpSurviveNote').hidden = bt !== 'survive';
    $('mpHfRow').hidden = bt === 'ctf';
    $('mpHfLabel').textContent = bt === 'hs' ? 'Seekers in round 1' : 'Hunters in round 1';
    $('mpMinsRow').hidden = !(mpW.play === 'contest' || (mpW.play === 'team' && bt !== 'survive'));
    $('mpMinsLabel').textContent = mpW.play === 'contest' ? 'Contest time' : bt === 'ctf' ? 'Time limit' : 'Seek time (each round)';
  };
  $('mpRole').addEventListener('click', () => { mpOpts.role = mpOpts.role === 'player' ? 'hunter' : 'player'; paintMp(); mpPicker.setRole(mpOpts.role); });
  $('mpRobot').addEventListener('click', () => { mpOpts.robot = !mpOpts.robot; paintMp(); });
  $('mpLimit').addEventListener('click', () => { mpOpts.tl = PTm.nextLimit(mpOpts.tl); paintMp(); });
  $('mpGoal').addEventListener('click', () => { mpOpts.goal = GOALS[(GOALS.indexOf(mpOpts.goal) + 1) % GOALS.length]; paintMp(); });
  $('mpTeam').addEventListener('click', () => { mpOpts.team = { auto: 'r', r: 'b', b: 'auto' }[mpOpts.team]; paintMp(); });
  $('mpBt').addEventListener('click', () => { mpOpts.bt = BT[(BT.findIndex(b => b.id === mpOpts.bt) + 1) % BT.length].id; paintMp(); });
  $('mpHf').addEventListener('click', () => { mpOpts.hf = mpOpts.hf === 'r' ? 'b' : 'r'; paintMp(); });
  $('mpPeace').addEventListener('click', () => { mpOpts.peace = [0, 1, 2, 3][(mpOpts.peace + 1) % 4]; paintMp(); });
  // Who Can You Trust? choices: players 4-15, Foes, and which special roles are in
  const mpT = { n: 8, foes: 1, d: true, e: true };
  const trustSetup = () => cleanSetup({ n: mpT.n, foes: mpT.foes, roles: (mpT.d ? 'd' : '') + (mpT.e ? 'e' : '') });
  const paintTrust = () => {
    $('mpTrustRows').hidden = mpW.play !== 'trust';
    const s = trustSetup();
    mpT.n = s.n; mpT.foes = s.foes;
    $('mpTn').textContent = String(s.n); $('mpTf').textContent = String(s.foes);
    $('mpTrD').textContent = mpT.d ? 'ON' : 'OFF'; $('mpTrE').textContent = mpT.e ? (s.foes >= 2 ? 'ON' : 'ON (needs 2 Foes)') : 'OFF';
  };
  $('mpTn').addEventListener('click', () => { mpT.n = mpT.n >= 15 ? 4 : mpT.n + 1; paintMpWorld(); });
  $('mpTf').addEventListener('click', () => { const max = cleanSetup({ n: mpT.n, foes: 99 }).foes; mpT.foes = mpT.foes >= max ? 1 : mpT.foes + 1; paintMpWorld(); });
  $('mpTrD').addEventListener('click', () => { mpT.d = !mpT.d; paintMpWorld(); });
  $('mpTrE').addEventListener('click', () => { mpT.e = !mpT.e; paintMpWorld(); });
  // the same world settings as Create New World
  const mpW = { mode: 'Survival', difficulty: 'Normal', cheats: false, type: 'default', structures: true, bonus: false, play: 'normal', cm: 10, classic: false, rs: false, biome: 'Plains', rules: WR.defaultRules() };
  const paintMpWorld = () => {
    const hardcore = mpW.mode === 'Hardcore';
    $('mpMode').textContent = mpW.mode;
    $('mpModeDesc').textContent = MODE_DESC[mpW.mode];
    $('mpDifficulty').textContent = hardcore ? 'Hard' : mpW.difficulty;
    $('mpDifficulty').disabled = hardcore;
    $('mpCheats').textContent = !hardcore && mpW.cheats ? 'ON' : 'OFF';
    $('mpCheats').disabled = hardcore;
    $('mpType').textContent = TYPE_NAMES[mpW.type];
    $('mpBiomeRow').hidden = mpW.type !== 'single';
    $('mpBiome').textContent = mpW.biome;
    $('mpStructures').textContent = mpW.structures ? 'ON' : 'OFF';
    $('mpBonus').textContent = mpW.bonus ? 'ON' : 'OFF';
    $('mpClassic').textContent = mpW.classic ? 'ON' : 'OFF';
    $('mpRealSword').textContent = mpW.rs ? 'ON' : 'OFF';
    $('mpJob').textContent = JOBS_UI.label(mpOpts.job);
    const pl = Modes.PLAYS.find(x => x.id === mpW.play);
    $('mpPlay').textContent = pl.name;
    $('mpPlayDesc').textContent = pl.desc;
    $('mpMins').textContent = `${mpW.cm} minutes`;
    paintMp();
  };
  const cyc = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  $('mpMode').addEventListener('click', () => { mpW.mode = cyc(['Survival', 'Hardcore', 'Creative', 'Spectator'], mpW.mode); mpW.cheats = mpW.mode === 'Creative'; paintMpWorld(); });
  $('mpDifficulty').addEventListener('click', () => { mpW.difficulty = cyc(['Peaceful', 'Easy', 'Normal', 'Hard'], mpW.difficulty); paintMpWorld(); });
  $('mpCheats').addEventListener('click', () => { mpW.cheats = !mpW.cheats; paintMpWorld(); });
  $('mpType').addEventListener('click', () => { mpW.type = cyc(WR.WORLD_TYPES, mpW.type); paintMpWorld(); });
  $('mpBiome').addEventListener('click', () => { mpW.biome = cyc(WR.SINGLE_BIOMES, mpW.biome); paintMpWorld(); });
  $('mpRules').addEventListener('click', () => openRules(mpW.rules, 'mpScreen'));
  $('mpStructures').addEventListener('click', () => { mpW.structures = !mpW.structures; paintMpWorld(); });
  $('mpBonus').addEventListener('click', () => { mpW.bonus = !mpW.bonus; paintMpWorld(); });
  $('mpClassic').addEventListener('click', () => { mpW.classic = !mpW.classic; paintMpWorld(); });
  $('mpRealSword').addEventListener('click', () => { mpW.rs = !mpW.rs; paintMpWorld(); });
  $('mpJob').addEventListener('click', () => { mpOpts.job = JOBS_UI.next(mpOpts.job); paintMpWorld(); });
  $('mpPlay').addEventListener('click', () => {
    mpW.play = cyc(Modes.PLAY_IDS, mpW.play);
    if (mpW.play === 'trust') mpW.difficulty = 'Peaceful';           // no monsters on the spaceship
    if (mpW.play === 'team' && mpOpts.goal === 100) mpOpts.goal = 7;      // Team Battle: 7 days a round (about 28 minutes) is a good length
    paintMpWorld();
  });
  $('mpMins').addEventListener('click', () => { mpW.cm = cyc(Modes.CONTEST_MINUTES, mpW.cm); paintMpWorld(); });
  paintMpWorld();

  const mpJoin = async () => {
    if (!MP.available()) { $('mpStatus').textContent = 'Multiplayer needs the game open on claude.ai while signed in.'; return; }
    if (!PT.mpAllowed()) { $('mpStatus').textContent = 'Multiplayer is switched off in the grown-up settings.'; return; }
    const typedWorld = $('mpWorld').value.trim();
    const worldName = Friends.worldFor(typedWorld);          // the group code as the world name = the group's world
    if (!worldName) { $('mpStatus').textContent = 'Type a world name first.'; return; }
    $('mpStatus').textContent = 'Joining...';
    const c = characterById($('mpCharacter').value);
    const hardcore = mpW.mode === 'Hardcore';
    const seedText = $('mpSeed').value.trim();
    const mine = {
      mode: mpW.mode.toLowerCase(), difficulty: hardcore ? 'Hard' : mpW.difficulty, cheats: !hardcore && mpW.cheats,
      type: mpW.type, structures: mpW.structures, play: mpW.play, cm: mpW.cm, gd: mpOpts.goal, pd: mpOpts.peace, hf: mpOpts.hf, bt: mpOpts.bt, tl: mpOpts.tl, cl: mpW.classic, rs: mpW.rs, biome: mpW.type === 'single' ? mpW.biome : undefined, rules: WR.changedRules(mpW.rules),
      tn: trustSetup().n, tf: trustSetup().foes, tr: trustSetup().roles,
      seed: seedFrom(seedText || MP.roomName(worldName)),     // no seed typed: the world name is the seed
    };
    const hooks = {
      scene,
      // a change from another dimension is only remembered, until this player goes there
      applyBlock: (x, y, z, id, dim, data) => {
        if (!inBounds(x, y, z)) return;
        setBlockIn(dim, x, y, z, id);
        const det = data && typeof data === 'object' ? cleanData(id, data) : null;
        if (WLm.isWirelessBlock(id) && data && typeof data === 'object') setData(x, y, z, WLm.cleanWl(data), dim);      // channel and range
        else if (data && typeof data === 'object' && K1.cleanData(id, data)) setData(x, y, z, K1.cleanData(id, data), dim);      // statues, fans, wallpaper
        else if (KT.isTrapBlock(id) && data && typeof data === 'object') setData(x, y, z, KT.cleanData(id, data), dim);      // K2: lock owners, codes, facing
        else if (data && typeof data === 'object' && K10.cleanData(id, data)) setData(x, y, z, K10.cleanData(id, data), dim);    // shop shelves, guild halls
        else if (id === B.ENDER_CHEST && data && typeof data.code === 'string') setData(x, y, z, { code: TL.cleanCode(data.code) }, dim);
        else if (data && typeof data === 'object' && BLOCKS[id].shape && BLOCKS[id].shape !== 'box') setData(x, y, z, cleanShape(data), dim);
        else if (det && (hasData(id) || det.g || det.ench)) setData(x, y, z, det, dim);
        else if (hasData(id)) setData(x, y, z, initData(id, [0, 0, 1]), dim);
        if (dim === dimension()) { meshDirty = true; redstoneDirty = true; }
      },
      chat: text => {
        if (Modes.chatMuted() && /^<.+?> /.test(text)) return;           // Who Can You Trust?: no free-text chat during the round
        chatLines([text]);
        const m = /^<(.+?)> (.*)$/.exec(text);           // a password door close to the speaker may open
        const who = m && MP.players().find(o => o.name === m[1]);
        if (who) M.hear(m[2], { x: who.x, y: who.y, z: who.z });
      },
      notice: text => chatLines([text]),
      game: (d, peer) => { if (Overmon.onGame(d, peer, ovCtx) || JR.onGame(d, peer) || PT.onGame(d) || WL.onGame(d) || K10.onGame(d, peer)) return; if (!Friends.onGame(d, peer)) Modes.onGame(d, peer); },      // party time and remote presses first
      allowChat: Friends.allowChat,
      // a player we hit was defeated: that is a catch (counts for hunter challenges)
      onDied: (by, peer) => { if (by && manhunt && manhunt.role === 'hunter' && by === char.name) record('hunt:catch'); Modes.onDied(by, peer); },
      tagPrefix: peer => Friends.tagPrefix(peer) + Modes.tagPrefix(peer),
      peaceHides: peer => Modes.peaceHides(peer),
      onEmp: secs => { if (manhunt && manhunt.role === 'player') fx.empFor(secs); },
      spySees: () => JR.spySees(),
      onHit: (dmg, from, name, peer, weapon, part) => {
        if (Modes.onPvpHit(dmg, from, name, peer)) return;     // Hide and Seek, Snowball Fight
        lastAttacker = name;
        const before = player.health;
        lastHitPart = '';
        const blocked = damage(dmg, dmg > HIT_CAP ? 'legend' : 'pvp', from, part);       // a Legend's fist (over 9 damage) cuts through armour (Real Sword Fighting: the part comes with the hit)
        if (player.health < before) showHitBy(name || 'A player', weapon, '', lastHitPart);
        if (player.health < before || blocked) knockPlayer(from, 8);
      },
      maxBlockId: BLOCKS.length - 1,
    };
    let joined = null;
    try { joined = await MP.join(worldName, hooks, mine); } catch (e) { joined = null; }
    if (joined && !(await Friends.joinOk(joined.host))) { await MP.leave(); $('mpStatus').textContent = 'Safety: this world has no friends of yours in it, so you did not join. (Change it in Options.)'; return; }
    const o = joined ? joined.opts : mine;
    const meta = {
      id: `mp-${MP.roomName(worldName)}`, name: worldName.slice(0, 32), multiplayer: true,
      mode: o.mode, difficulty: o.difficulty, cheats: o.cheats, type: o.type, structures: o.structures,
      bonus: mpW.bonus, tl: o.tl || 0, ptHost: joined ? joined.host : true, seed: o.seed, play: o.play || 'normal', cm: o.cm || 10, team: mpOpts.team, tgd: o.gd, tpd: o.pd, thf: o.hf, tbt: o.bt, tn: o.tn, tf: o.tf, tr: o.tr, cl: o.cl === true, rs: o.rs === true, job: mpW.play === 'team' ? mpOpts.job : '', biome: o.biome, rules: o.rules || {},
      charId: c.id, playerName: o.play === 'trust' ? cleanName($('mpName').value.trim() || c.name) : ($('mpName').value.trim() || c.name).slice(0, 16),     // Who Can You Trust?: 10 letters and numbers
      role: o.play === 'trust' ? 'player' : mpOpts.role, robot: o.play === 'trust' ? false : mpOpts.robot, goalDays: mpOpts.goal,
      created: Date.now(), lastPlayed: Date.now(),
    };
    $('mpStatus').textContent = '';
    startWorld(meta, null);
    if (joined) {
      MP.markReady();
      const how = `${o.mode[0].toUpperCase() + o.mode.slice(1)}, ${o.difficulty}, ${TYPE_NAMES[o.type]}${o.cheats ? ', cheats on' : ''}`;
      chatLines([joined.host
        ? `You started the multiplayer world "${meta.name}" (${how}). Friends who type the same world name join you.`
        : `Joined "${meta.name}". Its settings: ${how}.`]);
    } else {
      chatLines(['Could not join the multiplayer world, so you are playing on your own.']);
    }
  };
  $('mpJoin').addEventListener('click', mpJoin);
  $('mpWorld').addEventListener('keydown', e => { if (e.key === 'Enter') mpJoin(); });
  $('toRealms').addEventListener('click', () => info('Realms',
    'Mythcraft has no Realms servers. To play with friends, use Multiplayer: everyone types the same world name. A multiplayer world lasts while people are in it.'));
  $('infoBack').addEventListener('click', () => showMenu('titleScreen'));
  $('toMods').addEventListener('click', () => showMenu('modsScreen'));
  $('modsDone').addEventListener('click', () => showMenu('titleScreen'));
  $('makeMod').addEventListener('click', () => openModMaker(null));
  $('mmSave').addEventListener('click', saveModMaker);
  $('mmCancel').addEventListener('click', () => showMenu('modsScreen'));
  $('toChallenges').addEventListener('click', () => showMenu('challengesScreen'));
  $('challengesDone').addEventListener('click', () => {
    if (challengesInGame) {
      challengesInGame = false;
      $('menu').style.display = 'none';
      $('resetProgress').hidden = false;
      $('clickHint').style.display = 'flex';
      showMenu('titleScreen');
    } else showMenu('titleScreen');
  });
  $('pauseChallenges').addEventListener('click', e => {
    e.stopPropagation();
    challengesInGame = true;
    $('resetProgress').hidden = true;
    $('menu').style.display = 'block';
    $('clickHint').style.display = 'none';
    showMenu('challengesScreen');
  });
  // Trophies (from Power Challenges or the pause screen) and the Shop
  let trophiesInGame = false;
  const showTrophies = () => { Modes.renderTrophies($('trophyList'), $('trophyBest')); showMenu('trophiesScreen'); };
  $('toTrophies').addEventListener('click', showTrophies);
  $('trophiesDone').addEventListener('click', () => {
    if (!trophiesInGame) { showMenu('challengesScreen'); return; }
    trophiesInGame = false;
    $('menu').style.display = 'none';
    $('clickHint').style.display = 'flex';
    showMenu('titleScreen');
  });
  $('pauseTrophies').addEventListener('click', e => {
    e.stopPropagation();
    trophiesInGame = true;
    $('menu').style.display = 'block';
    $('clickHint').style.display = 'none';
    showTrophies();
  });
  // the Achievement Book
  let bookInGame = false;
  const showBook = () => {
    const rows = Social.achievementRows(stats);
    $('bookCount').textContent = `${rows.filter(r => r.done).length} of ${rows.length} achievements`;
    const list = $('bookList');
    list.innerHTML = '';
    for (const r of rows) {
      const d = document.createElement('div');
      d.className = 'trophy' + (r.done ? ' got' : '');
      d.innerHTML = '<b></b><span></span>';
      d.children[0].textContent = `${r.done ? r.icon : '🔒'} ${r.name}`;
      d.children[1].textContent = r.done ? 'Done!' : `${r.desc}: ${Math.floor(r.n)}/${r.goal}`;
      list.appendChild(d);
    }
    showMenu('bookScreen');
  };
  $('toBook').addEventListener('click', showBook);
  $('bookDone').addEventListener('click', () => {
    if (!bookInGame) { showMenu('challengesScreen'); return; }
    bookInGame = false;
    $('menu').style.display = 'none';
    $('clickHint').style.display = 'flex';
    showMenu('titleScreen');
  });
  $('pauseBook').addEventListener('click', e => { e.stopPropagation(); bookInGame = true; $('menu').style.display = 'block'; $('clickHint').style.display = 'none'; showBook(); });
  $('pauseShop').addEventListener('click', e => { e.stopPropagation(); Modes.openShop(); });
  $('shopDone').addEventListener('click', () => Modes.closeShop());
  $('pauseUp').addEventListener('click', e => { e.stopPropagation(); Modes.openUpgrades(); });
  $('upDone').addEventListener('click', () => Modes.closeUpgrades());
  $('pauseLoad').addEventListener('click', e => { e.stopPropagation(); Modes.openLoadout(); });
  $('loadDone').addEventListener('click', () => Modes.closeLoadout());
  // Team Battle: pick another character during peace time
  let pickPicker = null;
  $('pausePick').addEventListener('click', e => {
    e.stopPropagation();
    const role = manhunt ? manhunt.role : 'player';
    if (!pickPicker) {
      pickPicker = makePicker($('pickBox'), $('pickId'), role, { powerPool: () => Object.keys(POWERS).filter(k => unlocked.has(k) || gamemode === 'creative' || (world && world.cheats)), mixLimit: () => MX.memberLimit(Modes.isCaptain()), mixBox: $('pickMix') });
      $('pickId').addEventListener('change', () => {
        if (!Modes.canRepick()) { toast('🎭 Too late', 'You can only change character in peace time.'); return; }
        const name = commandCtx.setCharacter($('pickId').value);
        if (name) toast('🎭 New character', `You are ${name} now.`);
      });
    }
    $('pickId').value = world.charId;
    pickPicker.setRole(role);
    pickPicker.refresh();
    $('pickPanel').hidden = false;
  });
  $('pickDone').addEventListener('click', () => { $('pickPanel').hidden = true; });
  $('pauseRound').addEventListener('click', e => { e.stopPropagation(); Modes.startRound(); resume(); });
  $('openSettings').addEventListener('click', openSettings);
  $('pauseSettings').addEventListener('click', e => { e.stopPropagation(); openSettings(); });
  $('pauseSend').addEventListener('click', e => {
    e.stopPropagation();
    try { window.parent.postMessage({ type: 'blocklab-send' }, location.origin); } catch (err) { /* no parent to tell */ }
    toast('📨 Sending your code to Claude…', '');
  });
  $('pauseQuit').addEventListener('click', e => { e.stopPropagation(); quitToTitle(); });
  $('deadQuit').addEventListener('click', quitToTitle);
  $('settingsDone').addEventListener('click', () => { $('settingsPanel').hidden = true; });
  $('grownUps').addEventListener('click', () => PT.openGrownUps());
  $('toHelp').addEventListener('click', () => { $('helpPanel').hidden = false; });
  $('pauseHelp').addEventListener('click', e => { e.stopPropagation(); $('helpPanel').hidden = false; });
  $('helpDone').addEventListener('click', () => { $('helpPanel').hidden = true; });

  // Select World
  $('playWorld').addEventListener('click', playSelectedWorld);
  $('toCreate').addEventListener('click', () => { resetCreate(); showMenu('createScreen'); });
  $('worldsBack').addEventListener('click', () => showMenu('titleScreen'));
  $('deleteWorld').addEventListener('click', () => {
    if (!selectedWorld) return;
    if (!deleteArmed) { deleteArmed = true; $('deleteWorld').textContent = 'Click again to delete'; return; }
    deleteWorld(selectedWorld);
    deleteArmed = false;
    $('deleteWorld').textContent = 'Delete';
    selectedWorld = null;
    renderWorldList();
  });

  // Create New World
  const cw = {};
  const paint = () => {
    $('cwMode').textContent = cw.mode;
    $('cwModeDesc').textContent = MODE_DESC[cw.mode];
    $('cwDifficulty').textContent = cw.mode === 'Hardcore' ? 'Hard' : cw.difficulty;
    $('cwDifficulty').disabled = cw.mode === 'Hardcore';
    $('cwCheats').textContent = cw.mode === 'Hardcore' ? 'OFF' : (cw.cheats ? 'ON' : 'OFF');
    $('cwCheats').disabled = cw.mode === 'Hardcore';
    $('cwType').textContent = TYPE_NAMES[cw.type];
    $('cwTypeDesc').textContent = TYPE_DESC[cw.type];
    $('cwBiomeRow').hidden = cw.type !== 'single';
    $('cwBiome').textContent = cw.biome;
    $('cwStructures').textContent = cw.structures ? 'ON' : 'OFF';
    $('cwBonus').textContent = cw.bonus ? 'ON' : 'OFF';
    $('cwRealSword').textContent = cw.rs ? 'ON' : 'OFF';
    $('cwRobot').textContent = cw.robot ? 'ON' : 'OFF';
    $('cwGoal').textContent = `Survive ${cw.goal} day${cw.goal === 1 ? '' : 's'}`;
    $('cwGoal').disabled = !cw.robot;
    const pl = Modes.PLAYS.find(x => x.id === cw.play);
    $('cwPlay').textContent = pl.name;
    $('cwPlayDesc').textContent = pl.desc;
    $('cwMinsRow').hidden = cw.play !== 'contest';
    $('cwMins').textContent = `${cw.cm} minutes`;
  };
  const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  function resetCreate() {
    Object.assign(cw, { mode: 'Survival', difficulty: 'Normal', cheats: false, type: 'default', biome: 'Plains', rules: WR.defaultRules(), structures: true, bonus: false, rs: false, robot: false, goal: 100, play: 'normal', cm: 10 });
    const n = listWorlds().length;
    $('worldName').value = n ? `New World (${n})` : 'New World';
    $('seed').value = '';
    showTab('game');
    paint();
  }
  const showTab = name => {
    for (const b of document.querySelectorAll('.tab-btn')) b.classList.toggle('on', b.dataset.tab === name);
    for (const t of document.querySelectorAll('.tab')) t.hidden = t.dataset.tab !== name;
  };
  for (const b of document.querySelectorAll('.tab-btn')) b.addEventListener('click', () => showTab(b.dataset.tab));
  // the Multiplayer screen's tabs (Me, Game, World), like Minecraft's world settings
  const showMpTab = name => {
    for (const b of document.querySelectorAll('.mptab-btn')) b.classList.toggle('on', b.dataset.mptab === name);
    for (const t of document.querySelectorAll('.mptab')) t.hidden = t.dataset.mptab !== name;
  };
  for (const b of document.querySelectorAll('.mptab-btn')) b.addEventListener('click', () => showMpTab(b.dataset.mptab));
  $('cwMode').addEventListener('click', () => {
    cw.mode = cycle(['Survival', 'Hardcore', 'Creative', 'Spectator'], cw.mode);
    if (cw.mode === 'Creative') cw.cheats = true;      // Minecraft turns cheats on for Creative worlds
    if (cw.mode === 'Survival') cw.cheats = false;
    paint();
  });
  $('cwDifficulty').addEventListener('click', () => { cw.difficulty = cycle(['Peaceful', 'Easy', 'Normal', 'Hard'], cw.difficulty); paint(); });
  $('cwCheats').addEventListener('click', () => { cw.cheats = !cw.cheats; paint(); });
  $('cwType').addEventListener('click', () => { cw.type = cycle(WR.WORLD_TYPES, cw.type); paint(); });
  $('cwBiome').addEventListener('click', () => { cw.biome = cycle(WR.SINGLE_BIOMES, cw.biome); paint(); });
  $('cwRules').addEventListener('click', () => openRules(cw.rules, 'createScreen'));
  $('rulesDone').addEventListener('click', () => showMenu(rulesBack));
  $('cwStructures').addEventListener('click', () => { cw.structures = !cw.structures; paint(); });
  $('cwBonus').addEventListener('click', () => { cw.bonus = !cw.bonus; paint(); });
  $('cwRealSword').addEventListener('click', () => { cw.rs = !cw.rs; paint(); });
  $('cwRobot').addEventListener('click', () => { cw.robot = !cw.robot; paint(); });
  $('cwPlay').addEventListener('click', () => { cw.play = cycle(Modes.playsFor(false).map(x => x.id), cw.play); paint(); });
  $('cwMins').addEventListener('click', () => { cw.cm = cycle(Modes.CONTEST_MINUTES, cw.cm); paint(); });
  $('cwGoal').addEventListener('click', () => { const G = [1, 3, 5, 7, 10, 15, 20, 100]; cw.goal = G[(G.indexOf(cw.goal) + 1) % G.length]; paint(); });
  $('cwCancel').addEventListener('click', () => showMenu('worldsScreen'));

  const create = () => {
    const c = characterById($('character').value);
    const hardcore = cw.mode === 'Hardcore';
    const seedText = $('seed').value.trim();
    const meta = {
      id: `w${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`,
      name: ($('worldName').value.trim() || 'New World').slice(0, 32),
      mode: cw.mode.toLowerCase(),
      difficulty: hardcore ? 'Hard' : cw.difficulty,
      cheats: hardcore ? false : cw.cheats,
      type: cw.type,
      biome: cw.type === 'single' ? cw.biome : undefined,
      rules: WR.changedRules(cw.rules),
      structures: cw.structures,
      bonus: cw.bonus, rs: cw.rs,
      robot: cw.robot, goalDays: cw.goal, role: 'player', play: cw.play, cm: cw.cm,
      seed: seedFrom(seedText),
      charId: c.id,
      playerName: $('name').value.trim().slice(0, 16),
      created: Date.now(),
      lastPlayed: Date.now(),
    };
    startWorld(meta, null);
  };
  $('play').addEventListener('click', create);
  $('worldName').addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
  $('seed').addEventListener('keydown', e => { if (e.key === 'Enter') create(); });

  $('resetProgress').addEventListener('click', () => {
    unlocked = new Set();
    stats = {};
    saveUnlocked(unlocked);
    saveStats(stats);
    refreshMenuAchievements();
    showBoth();
    toast('🧹 Progress wiped', 'Back to zero. Like a fresh Minecraft world, but with more snacks.');
  });

  // save when the page is hidden or closed
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveWorld(); });
  showMenu('titleScreen');
}

// What a defeated monster drops (straight into your inventory): Ender Pearls from endermen, Blaze Rods from blazes.
const MOB_DROPS = { enderman: I.ENDER_PEARL, blaze: I.BLAZE_ROD };

// mobs2.js drops are item names: look them up in the item lists. [[id, count]]
const m2Id = name => I[name] ?? CRI[name] ?? PET_I[name];
function m2Drops(key) { return M2.rollDrops2(key).map(([n, c]) => [m2Id(n), c]).filter(([id]) => id !== undefined); }
// A farm animal you defeated drops food (and wool, leather or feathers) straight into your inventory.
function animalDrops(key) {
  addXp(1);
  const got = [];
  for (const [id, n] of [...S.rollDrops(key), ...(MOBS[key] && MOBS[key].m2 ? m2Drops(key) : [])]) {
    let given = 0;
    for (let i = 0; i < n; i++) if (addItem(id)) given++;
    if (given) got.push(`${given} ${itemName(id)}`);
  }
  if (got.length) toast(`🍖 ${MOBS[key].name} dropped`, got.join(', '));
}
setKillListener((key, mob) => {
  SX.onKill(key, mob);
  fire('kill', key); fire('kill', '*'); addXp(XP_FOR[key] || 5);
  Modes.onKill(key);
  for (const id of Pets.dropsFor(key)) if (addItem(id)) toast(`✨ ${itemName(id)}`, 'The monster dropped something.');
  if (MOBS[key] && MOBS[key].m2 && !MOBS[key].animal) for (const [id, n] of m2Drops(key)) for (let i = 0; i < n; i++) addItem(id);
  if (MOB_DROPS[key] && addItem(MOB_DROPS[key])) toast(`✨ ${itemName(MOB_DROPS[key])}`, 'The monster dropped something.');
  if (MOB_DROPS[key]) for (let i = EX.lootingCopies(F.enchLevel(inv[slot], 'looting'), Math.random()); i > 0; i--) addItem(MOB_DROPS[key]);       // Looting
  if (BOSS_LOOT[key]) bossDefeated(key);
  if (key === 'shulker') { addItem(I.SHULKER_SHELL); if (Math.random() < 0.5) addItem(I.SHULKER_SHELL); toast('🟣 Shulker Shell', '2 Shulker Shells and a chest make a Shulker Box.'); }
  Legends.onKill(key);
  BG.onKill(key);                            // Bedrock Golem: Bedrock Shards
  if (key === 'spider') for (let i = Math.floor(Math.random() * 3); i > 0; i--) addItem(I.STRING);   // spiders drop 0 to 2 string
  if (key === 'ender_dragon' && dimension() === 'end') endVictory = true;
});
setupMenu();
MP.connect();
Friends.init({
  players: MP.players, send: MP.sendGame, active: MP.active, dimension, toast, chat: t => chatLines([t]), name: () => (char ? char.name : 'Player'),
  safety: () => PT.safety(),               // behind the grown-up PIN (playtimeui.js)
  lookedAt: () => { const h = MP.raycastPlayers(eyePos(), lookDir(), 12); return h ? h.peer : null; },
});
initThree();
Modes.init({
  get scene() { return scene; },
  toast, chat: t => chatLines([t]),
  addItem, countItem: id => inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0), consumeHeld: consumeSelected,
  pos: () => player.body.pos, eye: eyePos, look: lookDir, yaw: () => player.yaw,
  tp: (x, y, z) => commandCtx.tp(x, y, z),
  setView: (yaw, pitch) => { player.yaw = yaw; player.pitch = pitch; },
  setFlying: v => { player.flying = !!v && gamemode === 'creative'; },
  keyOf: canon => { const a = KM.ACTIONS.find(x => x.canon === canon); return a ? KM.keyName(kmap()[a.id]) : canon; },     // the key's name for an action (Who Can You Trust? role card)
  lookColor: peer => {                                     // a player's look colour for the Captain vote buttons
    if (peer === MP.myPeer()) { const l = XF.lookWithSkin(lookId, lookFor(lookId)); return l && Number.isFinite(l.shirt) ? `#${l.shirt.toString(16).padStart(6, '0')}` : '#3cb4c8'; }
    return MP.lookColor(peer) || '#3cb4c8';
  },
  rightHeld: () => mouseRight, setSelfLook: look => { forcedLook = look ? parseLook(look) : null; if (char) rebuildPlayerModel(); },
  gamemode: () => gamemode, setMode: m => commandCtx.setMode(m), cheats: () => !!(world && world.cheats),
  softHit: from => {                              // a snowball: one heart and a push, but never the last heart
    if (player.dead || gamemode === 'creative') return;
    player.health = Math.max(2, player.health - 2);
    player.hurtFlash = 0.35; player.sinceHurt = 0;
    knockPlayer(from, 8);
  },
  heal, changeBlock, rebuild: rebuildMesh, active,
  mobRay: (o, d, len) => raycastMobs(o, d, len), hitMob: (m, dmg, from) => hitMob(m, dmg, from),
  sendHit: MP.sendHit, send: MP.sendGame, players: MP.players, myPeer: MP.myPeer,
  pvpDamage: () => (superHunter() ? 8 : Math.min(HIT_CAP, meleeBase() * fx.strMul() * strengthMul())),
  roleSetup: () => { if (manhunt) manhunt.kit = true; },      // Team Battle hunters pick their gear in the Hunter Loadout instead
  heldId: () => (inv[slot] ? inv[slot].id : 0),
  pvpMul: crit => fx.strMul() * strengthMul() * (crit ? BAL.critMul(player.body.onGround, player.body.vel.y, !player.flying) : 1),
  smashBonus: () => (!player.body.onGround ? TL.maceBonus(player.fallPeak - player.body.pos.y) : 0),
  knock: (peer, f) => { const o = MP.players().find(x => x.peer === peer); if (o && Number.isFinite(o.x)) knockPlayer({ x: o.x, z: o.z }, f); },
  ids: () => ({ ...I, TNT: B.TNT, PLATE: B.PLATE }),
  giveKit: k => {
    k.armor.forEach((st, i) => { loadout.armor[i] = st; });
    for (const [id, n, extra] of k.items) for (let i = 0; i < n; i++) if (!addItem(id, extra)) { toast('🎒 Bag full', 'Some loadout items did not fit.'); break; }
  },
  clearItems: () => { clearAllItems(); toast('🎒 Everything gone', 'You lost everything you carried.'); },
  eliminate: why => spectate(why),
  spawnMob: (key, x, y, z) => spawnMob(scene, key, { x, y, z }), mobCount: key => mobsOfKey(key).length, dead: () => player.dead,
  setRole: role => teamRole(role), resetMe: () => newRound(), teamChat: text => MP.sendChat(text, true),
  name: () => (char ? char.name : 'Player'), spawn: findSpawn,
});
// The Legends update (legendgame.js): Ice Dragon, pirates, goblin shop, ghosts, slime arena, the Moon.
Object.assign(S.FOODS, LEGEND_FOODS);                 // Moon Cheese can be eaten
// Food and cooking (k6game.js): what it needs from the game.
const K6 = createK6({
  inv: () => inv, slot: () => slot, toast, changed: () => renderHotbar(), itemName, getBlock: (x, y, z) => getBlock(x, y, z),
  pos: () => player.body.pos, dimension: () => dimension(), tp: (x, y, z) => commandCtx.tp(x, y, z), puff: (x, y, z) => burst(x, y, z),
  heal: n => heal(n), coins: (n, why) => Modes.giveCoins(n, why), stat: s => Modes.onStat(s, 1), furniture: id => isFurniture(id),
  closeKey: code => code === 'Escape' || KM.canon(kmap(), code) === 'KeyI',      // Esc or the Inventory key (it follows the key preset)
  openContainer, pause: on => {
    if (on) { chatOpen = true; for (const k of Object.keys(keys)) keys[k] = false; mouseLeft = false; document.exitPointerLock(); $('clickHint').style.display = 'none'; }
    else { chatOpen = false; resume(); }
  },
});
Object.assign(S.FOODS, K6.foods());                 // Food and cooking: the 20 new dishes
Object.assign(S.FOODS, storeFoods());                 // Cooking Plus dishes (they can only be crafted while the mod is on)
Legends.init({
  get scene() { return scene; }, player, playerModel: () => playerModel,
  toast, addItem: id => addItem(id), takeItem: petCtx.takeItem,
  countItem: id => inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
  hurt: n => damage(Math.max(1, Math.round(n * DIFFICULTY_DMG[settings.difficulty] * MONSTER_HIT * mods.dmgMul))),
  changeBlock, rebuild: rebuildMesh, lootMul: () => mods.lootMul, peaceful: () => settings.difficulty === 'Peaceful', save: saveWorld,
});
SX.init({
  get scene() { return scene; },
  player: { get pos() { return player.body.pos; } },
  toast, addItem, changeBlock, rebuildMesh,
  count: id => inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
  take: (id, n) => { for (let i = 0; i < inv.length && n > 0; i++) { const s = inv[i]; if (s && s.id === id) { const t = Math.min(n, s.count); s.count -= t; n -= t; if (s.count <= 0) inv[i] = null; } } },
  hasRoom: id => inv.some(s => !s) || inv.some(s => s && s.id === id && s.count < STACK && !s.mid),
  treasureFound: () => Modes.onTreasure(),               // Team Battle: treasure is an upgrade point source
  lootMul: () => mods.lootMul, difficulty: () => settings.difficulty, peaceful: () => settings.difficulty === 'Peaceful',
  dead: () => player.dead, dimension: () => dimension(), addXp: n => addXp(n),
  hurt: n => {                              // trap and arrow damage: scaled by the difficulty, never takes the last heart
    const d = Math.min(Math.round(n * DIFFICULTY_DMG[settings.difficulty]), Math.floor(player.health) - 1);
    if (d > 0 && gamemode !== 'creative') damage(d);
  },
  shake: v => { shake = Math.max(shake, v); },
});
// The fun extras (extrasfx.js, extrasrides.js): seasons, party, eggs, fireworks, photo mode, skins, karts, rockets...
XF.init({
  get scene() { return scene; }, get camera() { return camera; }, player, keys,
  toast, addItem: id => addItem(id), takeItem: petCtx.takeItem, changed: () => renderHotbar(),
  gamemode: () => gamemode, dimension: () => dimension(), look: lookDir, itemName,
  coins: (n, why) => Modes.giveCoins(n, why), trophy: key => awardTrophy('wins', key),
  shake: v => { shake = Math.max(shake, v); },
  playerModel: () => playerModel, refreshModel: () => { if (char) rebuildPlayerModel(); },
  snapshot: () => { rendererRef.render(scene, camera); try { return rendererRef.domElement.toDataURL('image/png'); } catch (e) { return null; } },
  travel: dim => { rocketTrip = true; try { travel(dim); } finally { rocketTrip = false; } },
  pause: on => {                                  // the same as the redstone password prompt: stop the game while a screen is open
    if (on) {
      chatOpen = true;
      for (const k of Object.keys(keys)) keys[k] = false;
      mouseLeft = false;
      document.exitPointerLock();
      $('clickHint').style.display = 'none';
    } else { chatOpen = false; resume(); }
  },
});

K9.init({
  get scene() { return scene; }, player, toast, rebuild: () => rebuildMesh(),
  held: () => (inv[slot] ? inv[slot].id : 0), consume: consumeSelected, addItem: id => addItem(id),
  eye: eyePos, look: lookDir, mouseLeft: () => mouseLeft, day: () => dayCount, dimension: () => dimension(), dead: () => player.dead,
  send: m => Modes.sendGm(m), keyLabel: () => keyLabel('k9cycle'),
});

K10.init({
  toast, chat: t => chatLines([t]), record: (s, n) => record(s, n),
  name: () => (char ? char.name : 'Player'), pos: () => player.body.pos, seed: () => builtSeed || 1,
  day: () => dayCount, dayTime: () => dayTime, bed: () => !!player.spawn, pause: () => gadgetCtx.pauseFor(),
  coins: () => Modes.coins(), giveCoins: (n, why) => Modes.giveCoins(n, why), spendCoins: n => Modes.spendCoins(n),
  battle: () => !!Modes.teamBattle(), pets: () => Pets.allPets(), burst: (x, y, z, n, color, speed, life) => fxBurst(x, y, z, n, color, speed, life),
  players: MP.players, send: MP.sendGame, mpActive: MP.active, safety: () => PT.safety(),
  setData: (x, y, z, d) => setDecor(x, y, z, d),
  held: () => inv[slot] || null,
  takeHeld: n => { const s = inv[slot]; if (!s) return; s.count -= n; if (s.count <= 0) inv[slot] = null; },
  count: id => inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
  take: (id, n) => { for (let i = 0; i < inv.length && n > 0; i++) { const s = inv[i]; if (s && s.id === id) { const t = Math.min(n, s.count); s.count -= t; n -= t; if (s.count <= 0) inv[i] = null; } } },
  giveItem: (id, n, extra) => { for (let k = 0; k < n; k++) if (!addItem(id, extra)) { const p = player.body.pos; M.spawnItem(id, n - k, p.x, p.y + 1, p.z, 0, 2, 0); break; } },
});
K1.init({
  get scene() { return scene; }, player, keys, toast,
  set: (x, y, z, id, data) => changeBlock(x, y, z, id, data),
  setData: (x, y, z, d) => setDecor(x, y, z, d),
  burst: (x, y, z, n, color, speed, life) => fxBurst(x, y, z, n, color, speed, life),
  smoke: (x, y, z) => M.smoke(x, y, z), heal: n => heal(n), rebuild: () => rebuildMesh(),
  look: () => lookDir(), useBed: (x, y, z) => useBed(x, y, z),
});

// The Coin Store update (storegame.js): furniture, content packs and silly mods.
Store.init({
  get scene() { return scene; }, get camera() { return camera; }, canvas: $('game'), player,
  toast, addItem: id => addItem(id), consume: consumeSelected, creative: () => gamemode === 'creative',
  breakHeld: () => { inv[slot] = null; }, heldStack: () => inv[slot], openContainer, changeBlock, rebuild: rebuildMesh,
  setDecor: (x, y, z, d) => setDecor(x, y, z, d), tp: (x, y, z) => commandCtx.tp(x, y, z),
  mobRay: (o, d, len) => raycastMobs(o, d, len), hitMob: (m, dmg, from) => hitMob(m, dmg, from),
  eye: eyePos, look: lookDir, isDay: () => lastLight >= 0.4 && dimension() === 'overworld', dimension: () => dimension(),
});
setupSlots();
setupInput();
if (TOUCH) setupTouch();
// ---------- mods from Block Lab (modrun.js) ----------
// Mod coordinates are relative to where the player stood when the mod started.
let modGravity = true;                  // a mod can switch gravity off (setGravity)
const modHost = {
  whitelist: () => ModRun.makeWhitelist(modNames()),
  origin: () => { const p = player.body.pos; return { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) }; },
  inBounds: (x, y, z) => inBounds(x, y, z),
  setBlock: (name, x, y, z) => { const id = modNames().idOf(name); return id !== undefined && id < ITEM_BASE && commandCtx.setBlock(x, y, z, id); },
  give: (name, n) => commandCtx.give(modNames().idOf(name), n),
  summon: name => commandCtx.summon(name, ''),
  setTime: t => { dayTime = t === 'night' ? 0.55 : 0.1; },
  chat: text => chatLines([`🧩 mod: ${text}`]),
  tp: (x, y, z) => commandCtx.tp(x, y, z),
  setGravity: on => { modGravity = on; player.fallPeak = player.body.pos.y; },
  jump: power => { player.body.vel.y = Math.min(30, power * 1.8); player.fallPeak = player.body.pos.y; },       // power 5 is a normal jump
  facing: () => { const f = forwardFlat(); return { fx: f.x, fz: f.z }; },
  spriteStart: (defs, o) => { blSprites().start(defs, o); },
  spriteStop: () => { if (blSpriteStage) blSpriteStage.stop(); },
  sprite: (i, a) => { if (blSpriteStage) blSpriteStage.act(i, a); },
  move: (n, dir) => {
    const f = forwardFlat(), yaw = player.yaw;
    const v = { forward: [f.x, f.z], back: [-f.x, -f.z], right: [Math.cos(yaw), -Math.sin(yaw)], left: [-Math.cos(yaw), Math.sin(yaw)] }[dir];
    const pos = player.body.pos, sign = Math.sign(n);
    for (let i = 0; i < Math.abs(Math.round(n)) && v; i++) {                   // one block at a time, stop at a wall
      const nx = pos.x + v[0] * sign, nz = pos.z + v[1] * sign, bx = Math.floor(nx), bz = Math.floor(nz), by = Math.floor(pos.y);
      if (isSolid(bx, by, bz) || isSolid(bx, by + 1, bz)) break;
      pos.x = nx; pos.z = nz;
    }
  },
};
const modMgr = ModRun.createModManager(modHost);
let blSpriteStage = null;
function blSprites() {
  if (!blSpriteStage) blSpriteStage = createSpriteStage({ scene, parts: spriteParts, groundY: (x, z) => spawnY(Math.floor(x), Math.floor(z), player.body.pos.y + 3) });
  return blSpriteStage;
}
function modTick(dt) {
  modMgr.tick(dt);
  if (blSpriteStage) blSpriteStage.tick(dt);
  if (!modGravity) player.fallPeak = player.body.pos.y;           // floating is not falling
}
// Run a mod code. Returns chat lines.
function runModCode(code) {
  const r = modMgr.start(code);
  paintModKeys();
  return [r.ok ? `🧩 Mod running (${r.actions} actions). /mod stop stops it.` : `🧩 Mod not started: ${r.error}`];
}
function modCommand(code) {
  if (code === 'stop') { const was = modMgr.stop(); paintModKeys(); return [was ? '🧩 Mod stopped.' : '🧩 No mod is running.']; }
  if (!code) return ['Usage: /mod <MC1:code>   or   /mod stop'];
  return runModCode(code);
}
document.addEventListener('keydown', e => {
  if (!char || e.repeat || chatOpen || screen || MUI.typing() || player.dead || spectating()) return;
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
  modMgr.onKey(e.code);
});
// On-screen buttons for the keys a mod listens for ("when up key pressed"...), so it works on a tablet with no keyboard too.
const MOD_KEY_LABEL = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️', space: 'Space' };
function paintModKeys() {
  const box = $('modKeys');
  const ks = modMgr.running() ? modMgr.keys() : [];
  box.textContent = '';
  box.hidden = !ks.length;
  for (const k of ks) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = MOD_KEY_LABEL[k] || k.toUpperCase();
    b.title = `Your code's "when ${k} key pressed"`;
    b.style.cssText = 'pointer-events:auto;touch-action:none;min-width:56px;height:56px;padding:0 10px;border-radius:12px;border:3px solid #fff;background:rgba(224,80,122,.8);color:#fff;font:700 20px system-ui,sans-serif';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!player.dead) modMgr.press(k); });
    box.appendChild(b);
  }
}
// "when this sprite clicked": a click (or tap) aimed at a Block Lab sprite
document.addEventListener('mousedown', () => {
  if (!blSpriteStage || !blSpriteStage.count || !char || chatOpen || screen || player.dead) return;
  const o = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d);
  const i = blSpriteStage.pick(o, d, 14);
  if (i >= 0) modMgr.onSpriteClick(i);
});
// Block Lab test launch: index.html#blocklab with the code in sessionStorage skips the menus and plays a temporary world.
function blocklabTestLaunch() {
  const code = ModRun.testLaunchCode(location.hash, (() => { try { return sessionStorage; } catch (e) { return null; } })());
  if (!code) return;
  settings.controlPreset = 'Mythcraft';                          // in memory only, nothing is saved
  startWorld(ModRun.testWorldMeta(), null);
  Overmon.skipStarterOffer();
  const bar = document.createElement('div');
  bar.id = 'modBanner';
  bar.textContent = '🧩 Testing your code. Press Esc for the menu';
  bar.style.cssText = 'position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:30;background:rgba(0,0,0,.65);color:#fff;font:600 13px sans-serif;padding:4px 12px;border-radius:12px;pointer-events:none';
  document.body.appendChild(bar);
  paintPauseButtons();
  resume();                                                       // start playing at once (Free Mouse needs no click), so the sprites show
  chatLines(runModCode(code));
  window.addEventListener('message', e => {
    const m = ModRun.parseParentMessage(e, location.origin);
    if (!m || !world || !world.temp) return;
    chatLines(m.type === 'stop' ? modCommand('stop') : runModCode(m.code));
  });
}
setCowTalkListener(t => { chatLines([t]); try { moo(); } catch (e) { /* no sound */ } speakFlorence(window); });      // Florence the cow
blocklabTestLaunch();                  // (needs everything above to be set up, so it runs last)
// Test hook: with ?debug in the address, a script can drive the game (used by the browser checks).
if (location.search.includes('debug')) {
  window.mythcraftDebug = { tm: TM, blSprites: () => blSpriteStage, modMgr, rs: { hitMob: (m, d, f, at) => hitMob(m, d, f, at), mobs: () => mobList(), RSR, JR, damage: (n, src, from, part) => damage(n, src, from, part) }, openForge, player, inv, keys, getBlock, getData, changeBlock, useBlock, editSign, setSlot: i => { slot = i; }, rebuildMesh, update, decorCount, scene: () => scene, camera: () => camera };
}
