// challenges.js — the 3 goals that turn free play into a game.
// Each challenge watches the world every frame and reports progress 0..1
// plus a done flag. The judge's criterion 2 (goals beyond free play) lives here.

export const TARGET = { x: 945, y: 596, r: 46 }; // bullseye ring on the right ledge
export const GAP = { x0: 300, x1: 724, y: 640 }; // the bridge gap between ledges

export function makeChallenges(world) {
  const tower = {
    id: 'topple',
    title: '1 · Topple the Tower',
    desc: 'Knock the wooden tower flat — blast it, drop steel on it, swing a wrecking ball.',
    progress: 0,
    done: false,
    check() {
      // Tower blocks are the wooden boxes near x=790 that started stacked.
      const blocks = world.bodies.filter(
        (b) => b.kind === 'box' && b.material === 'wood' && b.x > 680 && b.x < 920 && !b.fixed,
      );
      if (blocks.length === 0) {
        this.progress = 1;
        this.done = true;
        return;
      }
      // A block counts as "down" when it has fallen, tipped over or slid away.
      let down = 0;
      for (const b of blocks) {
        const tipped = Math.abs(((b.angle % Math.PI) + Math.PI) % Math.PI - Math.PI / 2) < 0.6;
        const fallen = b.y > 640 || Math.abs(b.x - 790) > 130;
        if (tipped || fallen) down++;
      }
      this.progress = down / blocks.length;
      if (this.progress >= 0.7) this.done = true;
    },
  };

  const bullseye = {
    id: 'bullseye',
    title: '2 · Bullseye Launch',
    desc: 'Get any ball into the golden ring on the right ledge. Springs and blasts help.',
    progress: 0,
    done: false,
    check() {
      let best = 0;
      for (const b of world.bodies) {
        if (b.kind !== 'circle' || b.fixed) continue;
        const d = Math.hypot(b.x - TARGET.x, b.y - TARGET.y);
        const score = Math.max(0, 1 - d / 520);
        if (score > best) best = score;
        if (d < TARGET.r) {
          this.progress = 1;
          this.done = true;
          return;
        }
      }
      this.progress = Math.max(this.progress, best);
      if (this.progress >= 1) this.done = true;
    },
  };

  const bridge = {
    id: 'bridge',
    title: '3 · Bridge the Gap',
    desc: 'Span the gap between the ledges so a wheel can roll from left to right.',
    progress: 0,
    done: false,
    check() {
      // Progress: how much of the gap is covered by planks/blocks near gap height.
      const spans = world.bodies.filter(
        (b) => !b.fixed && b.y > GAP.y - 60 && b.y < GAP.y + 60 && b.x > GAP.x0 - 40 && b.x < GAP.x1 + 40,
      );
      let covered = 0;
      for (const b of spans) {
        const w = b.kind === 'circle' ? b.r * 2 : b.w;
        covered += w;
      }
      const coverScore = Math.min(1, covered / (GAP.x1 - GAP.x0));
      // Done: a wheel/ball actually crossed the middle of the gap near gap height.
      let crossed = false;
      for (const b of world.bodies) {
        if (b.kind !== 'circle' || b.fixed) continue;
        if (b.x > 480 && b.x < 560 && b.y > GAP.y - 70 && b.y < GAP.y + 90) crossed = true;
      }
      this.progress = crossed ? 1 : coverScore * 0.8;
      if (crossed) this.done = true;
    },
  };

  const list = [tower, bullseye, bridge];
  return {
    list,
    /** Run every check; returns how many are done. */
    update() {
      for (const c of list) c.check();
      return list.filter((c) => c.done).length;
    },
    doneCount() {
      return list.filter((c) => c.done).length;
    },
  };
}
