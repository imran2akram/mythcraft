// Chat commands, like Minecraft's. Press T or / in the game to type one.
// Most of them are cheats and only work when "Allow Cheats" is on in the settings.
import { BLOCKS } from './blocks.js';
import { I, itemName } from './items.js';
import { MOB_IDS, MOBS } from './mobs.js';
import { POWERS } from './powers.js';

// Every block and item by its Minecraft-style id, e.g. crafting_table, iron_ingot.
const ID_OF = {};
const slug = name => name.toLowerCase().replace(/[()]/g, '').trim().replace(/\s+/g, '_');
BLOCKS.forEach((b, id) => { if (id > 0) ID_OF[slug(b.name)] = id; });
for (const id of Object.values(I)) ID_OF[slug(itemName(id))] = id;
ID_OF.redstone = I.REDSTONE;

export const HELP = [
  '/powers  or  command powers   (your powers and the ones still locked; works with cheats off)',
  '/gamemode survival|creative',
  '/give <item> [count]   e.g. /give diamond 64',
  '/time set day|noon|night|midnight',
  '/tp <x> <y> <z>   (~ means where you are)',
  '/setblock <x> <y> <z> <block>   e.g. /setblock ~ ~1 ~ obsidian  (air removes a block)',
  '/summon <monster>   e.g. /summon ender_dragon',
  '/kill   or   /kill @e (all monsters)',
  '/heal   /clear   /seed',
  '/locate [city|fortress|portal]   (nearest Trial Spawner, Ancient City, Nether Fortress or Ruined Portal)',
  '/dimension overworld|nether   (go there; you land at a portal so you can get back)',
  '/difficulty peaceful|easy|normal|hard',
  '/unlock <power>|all',
  '/xp add <points>   (or /xp add <n> levels)',
];

// Run one command. `ctx` gives access to the game. Returns lines to show in the chat.
export function runCommand(text, ctx) {
  const parts = text.trim().replace(/^\//, '').split(/\s+/).filter(p => p && p !== '@s' && p !== '@p');
  const cmd = (parts.shift() || '').toLowerCase();
  if (!cmd) return [];
  if (cmd === 'help') return HELP;
  if (cmd === 'seed') return [`Seed: ${ctx.seed()}`];
  if (cmd === 'powers') return ctx.powers();
  if (!ctx.cheats()) return ['Cheats are off. Turn on "Allow Cheats" in Settings to use commands.'];

  switch (cmd) {
    case 'gamemode': {
      const m = (parts[0] || '').toLowerCase();
      const mode = { survival: 'survival', s: 'survival', 0: 'survival', creative: 'creative', c: 'creative', 1: 'creative' }[m];
      if (!mode) return ['Usage: /gamemode survival|creative'];
      ctx.setMode(mode);
      return [`Set your game mode to ${mode[0].toUpperCase() + mode.slice(1)} Mode`];
    }
    case 'give': {
      const name = slug((parts[0] || '').replace(/^minecraft:/, ''));
      const id = ID_OF[name];
      if (!id) return [`Unknown item: ${parts[0] || '(nothing)'}. Try diamond, crafting_table, obsidian, flint_and_steel.`];
      const n = Math.max(1, Math.min(640, Number(parts[1]) || 1));
      const given = ctx.give(id, n);
      return [`Gave ${given} [${itemName(id)}]`];
    }
    case 'time': {
      if ((parts[0] || '').toLowerCase() !== 'set') return ['Usage: /time set day|noon|night|midnight'];
      const t = { day: 0.1, noon: 0.25, night: 0.55, midnight: 0.75 }[(parts[1] || '').toLowerCase()];
      if (t === undefined) return ['Usage: /time set day|noon|night|midnight'];
      ctx.setTime(t);
      return [`Set the time to ${parts[1]}`];
    }
    case 'tp':
    case 'teleport': {
      const here = ctx.playerPos();
      const axis = (v, base) => (v === undefined ? NaN : v.startsWith('~') ? base + (Number(v.slice(1)) || 0) : Number(v));
      const x = axis(parts[0], here.x), y = axis(parts[1], here.y), z = axis(parts[2], here.z);
      if ([x, y, z].some(Number.isNaN)) return ['Usage: /tp <x> <y> <z>'];
      ctx.tp(x, y, z);
      return [`Teleported to ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`];
    }
    case 'setblock': {
      const here = ctx.playerPos();
      const axis = (v, base) => (v === undefined ? NaN : v.startsWith('~') ? base + (Number(v.slice(1)) || 0) : Number(v));
      const x = Math.floor(axis(parts[0], here.x)), y = Math.floor(axis(parts[1], here.y)), z = Math.floor(axis(parts[2], here.z));
      const name = slug((parts[3] || '').replace(/^minecraft:/, ''));
      const id = name === 'air' ? 0 : ID_OF[name];
      if ([x, y, z].some(Number.isNaN) || id === undefined || id >= 100) return ['Usage: /setblock <x> <y> <z> <block>'];
      return ctx.setBlock(x, y, z, id) ? [`Changed the block at ${x}, ${y}, ${z}`] : ['That spot is out of the world.'];
    }
    case 'summon': {
      const key = slug((parts[0] || '').replace(/^minecraft:/, ''));
      if (!MOB_IDS.includes(key)) return [`Unknown monster. Try: ${MOB_IDS.join(', ')}`];
      ctx.summon(key);
      return [`Summoned new ${MOBS[key].name}`];
    }
    case 'kill':
      if (parts[0] === '@e') { ctx.killAll(); return ['Removed every monster']; }
      ctx.killSelf();
      return ['Ouch. That looked like it hurt.'];
    case 'heal':
      ctx.heal();
      return ['Healed to full health'];
    case 'clear':
      ctx.clear();
      return ['Cleared your inventory'];
    case 'locate': {
      const what = (parts[0] || '').toLowerCase().replace(/^minecraft:/, '');
      if (what.match(/^(ancient_?city|city)$/)) {
        const a = ctx.locateCity();
        return a ? [`The nearest Ancient City is at ${a.x}, ${a.y}, ${a.z}. Use /tp to go there.`] : ['No Ancient City found nearby.'];
      }
      if (what.match(/^(nether_?)?fortress$/)) {
        const f = ctx.locateFortress();
        return f ? [`The nearest Nether Fortress is at ${f.x}, ${f.y}, ${f.z} in the Nether.${ctx.dimension() === 'nether' ? ' Use /tp to go there.' : ' Use /dimension nether first.'}`] : ['No Nether Fortress found nearby.'];
      }
      if (what.match(/^(ruined_?)?portal$/)) {
        const r = ctx.locateRuinedPortal();
        return r ? [`The nearest Ruined Portal is at ${r.x}, ${r.y}, ${r.z} in the Overworld.${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`] : ['No Ruined Portal found nearby.'];
      }
      const p = ctx.locateTrial();
      return p ? [`The nearest Trial Spawner is at ${p.join(', ')}`] : ['No Trial Spawner in this world. Craft one!'];
    }
    case 'dimension': {
      const d = (parts[0] || '').toLowerCase().replace(/^minecraft:/, '').replace(/^the_/, '');
      if (d === 'end') return ['The End is not built yet.'];
      if (d !== 'overworld' && d !== 'nether') return ['Usage: /dimension overworld|nether'];
      if (ctx.dimension() === d) return [`You are already in the ${d === 'nether' ? 'Nether' : 'Overworld'}`];
      ctx.setDimension(d);
      return [`Went to the ${d === 'nether' ? 'Nether' : 'Overworld'}`];
    }
    case 'difficulty': {
      const d = (parts[0] || '').toLowerCase();
      const name = { peaceful: 'Peaceful', easy: 'Easy', normal: 'Normal', hard: 'Hard' }[d];
      if (!name) return ['Usage: /difficulty peaceful|easy|normal|hard'];
      ctx.setDifficulty(name);
      return [`The difficulty is now ${name}`];
    }
    case 'xp':
    case 'experience': {
      const n = Math.floor(Number(parts[1]));
      if ((parts[0] || '').toLowerCase() !== 'add' || !(n > 0)) return ['Usage: /xp add <points>  or  /xp add <n> levels'];
      const levels = (parts[2] || '').toLowerCase().startsWith('level');
      ctx.addXp(Math.min(n, 100000), levels);
      return [levels ? `Gave ${n} levels` : `Gave ${n} experience points`];
    }
    case 'unlock': {
      const p = parts[0] || '';
      if (p === 'all') { ctx.unlockAll(); return ['Unlocked every power. Cheater! 😜']; }
      const key = Object.keys(POWERS).find(k => k.toLowerCase() === p.toLowerCase() || slug(POWERS[k].name) === slug(p));
      if (!key) return [`Unknown power. Try: ${Object.keys(POWERS).join(', ')}`];
      ctx.unlock(key);
      return [`Unlocked ${POWERS[key].name}`];
    }
    default:
      return [`Unknown command: /${cmd}. Type /help for the list.`];
  }
}
