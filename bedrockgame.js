// The game side of the Bedrock Dimension: what a Bedrock Golem's hand does to you (armour breaks, then an instant defeat, or a big hit in
// full Bedrock Armour), what your sword does to a golem (non-Bedrock tools shatter), and the shards it drops. The rules are in bedrockdim.js.
import * as R from './bedrockdim.js';

// ctx: { canHurt(): bool, worn(): [stack|null x4], describeArmour(stack): { tier, unbreakable }, removeWorn(i), held(): stack|null,
//        describeTool(stack): { kind, tier, bedrock, unbreakable } | null, clearHeld(), nameOf(stack): string, gamemode(),
//        toast(a, b), hitBy(text), big(n, from), kill(text), give(id, n), addXp(n), shardId, timeShardId }
export function createBedrock(ctx) {
  let bounceAt = -9;
  const now = () => performance.now() / 1000;
  return {
    // The golem brought its hand down on you.
    golemHit(mob) {
      if (!ctx.canHurt()) return;                                         // Creative, Spectator, just hurt, already down: nothing happens
      const r = R.golemStrike(ctx.worn().map(s => (s ? ctx.describeArmour(s) : null)));
      const worn = ctx.worn();
      for (const i of r.broken) {
        const name = ctx.nameOf(worn[i]).toLowerCase();
        ctx.removeWorn(i);
        ctx.toast(`💥 Your ${name} broke!`, 'Only Bedrock Armour (or better) survives a Bedrock Golem.');
      }
      const from = { x: mob.pos.x, z: mob.pos.z };
      if (r.outcome === 'big') {
        ctx.toast('🛡️ Your Bedrock Armour held!', 'The golem still hit you hard.');
        ctx.big(R.BIG_HIT, from);
      } else {
        ctx.hitBy(R.hitMessage());
        ctx.kill(R.hitMessage());
      }
    },
    // You swung at a golem. Returns true when the blow may hurt it (a Bedrock weapon, or any hit in Creative).
    strike(mob) {
      if (ctx.gamemode() === 'creative') { mob.bgOpen = true; return true; }
      const stack = ctx.held(), tool = stack ? ctx.describeTool(stack) : null;
      if (!tool) {
        if (now() - bounceAt > 3) { bounceAt = now(); ctx.toast('🪨 It bounces off!', 'Only a Bedrock Blade (or a bedrock tool) can hurt a Bedrock Golem.'); }
        return false;
      }
      if (R.weaponShatters(tool)) {
        const name = ctx.nameOf(stack).toLowerCase();
        ctx.clearHeld();
        ctx.toast(`💥 Your ${name} shattered on the Bedrock Golem!`, 'Make a Bedrock Blade from Bedrock Shards.');
        return false;
      }
      mob.bgOpen = R.golemTakesHit(tool);
      return mob.bgOpen;
    },
    // A golem was beaten.
    onKill(key) {
      if (key !== 'bedrock_golem') return;
      const n = 8 + Math.floor(Math.random() * 5);
      ctx.give(ctx.shardId, n);
      ctx.give(ctx.timeShardId, 1);                                    // exactly one Time Shard
      ctx.addXp(100);
      ctx.toast('🪨 You beat a Bedrock Golem!', `It dropped ${n} Bedrock Shards and a Time Shard.`);
    },
  };
}
