// world.js — the forge itself: bodies, ropes, springs, magnets, particles,
// the ground and the sky hooks, plus the blast effect and the demo scenes
// that the screenshot modes build. One clear job: hold the simulation state.

import {
  GRAVITY,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  makeBall,
  makeBox,
  makeStatic,
  makeRng,
  stepPhysics,
  applyBlast,
  clamp,
} from './physics.js';

export const GROUND_Y = 700;

export class ForgeWorld {
  constructor() {
    this.bodies = [];
    this.links = []; // { type:'rope'|'spring', a, b, rest, stiffness, ax, ay, bx, by }
    this.magnets = []; // { x, y, range, strength }
    this.particles = []; // { x, y, vx, vy, life, maxLife, color, size }
    this.blasts = []; // expanding shockwave rings for rendering
    this.placedCount = 0;
    this.blastCount = 0;
    this.rng = makeRng(20261129);
    this.buildGround();
  }

  buildGround() {
    // Floor, left wall, right wall and a raised ledge on each side of the gap.
    const floor = makeStatic(makeBox(WORLD_WIDTH / 2, GROUND_Y + 34, WORLD_WIDTH, 68, {
      material: 'stone', color: '#5c6650', friction: 0.9, restitution: 0,
    }));
    floor.label = 'ground';
    this.bodies.push(floor);
    const leftLedge = makeStatic(makeBox(150, GROUND_Y - 60, 300, 24, {
      material: 'stone', color: '#6b7a5e', friction: 0.9, restitution: 0,
    }));
    leftLedge.label = 'ledge-left';
    this.bodies.push(leftLedge);
    const rightLedge = makeStatic(makeBox(WORLD_WIDTH - 150, GROUND_Y - 60, 300, 24, {
      material: 'stone', color: '#6b7a5e', friction: 0.9, restitution: 0,
    }));
    rightLedge.label = 'ledge-right';
    this.bodies.push(rightLedge);
    // A stone pillar rising from the pit floor: the mid-support that makes
    // a two-plank bridge possible. Its top (628) is level with the ledges,
    // so planks rest on it instead of floating over the gap.
    const pillar = makeStatic(makeBox(512, 664, 164, 72, {
      material: 'stone', color: '#6b7a5e', friction: 0.9, restitution: 0,
    }));
    pillar.label = 'pillar';
    this.bodies.push(pillar);
    // Two sky hooks to hang ropes from.
    this.hooks = [
      { x: 300, y: 90, id: 'hook-a' },
      { x: 724, y: 90, id: 'hook-b' },
    ];
  }

  /** Add a body of a spawnable kind; returns the body. */
  addBody(kind, x, y, a, opts = {}) {
    let body;
    if (kind === 'circle') body = makeBall(x, y, a, opts);
    else body = makeBox(x, y, a, opts.h ?? 18, opts);
    this.bodies.push(body);
    this.placedCount++;
    this.spawnDust(x, y, opts.color ?? '#cccccc', 6);
    return body;
  }

  addMagnet(x, y) {
    const magnet = { x, y, range: 260, strength: 60000, id: `mag-${Date.now()}` };
    this.magnets.push(magnet);
    this.spawnDust(x, y, '#7b2cbf', 10);
    return magnet;
  }

  /** Explode at (x, y): physics impulse + particles + shockwave ring. */
  detonate(x, y) {
    applyBlast(this.bodies, x, y, 1600, 240);
    this.blastCount++;
    this.blasts.push({ x, y, r: 12, maxR: 240, life: 1 });
    const rng = this.rng;
    for (let i = 0; i < 34; i++) {
      const ang = rng() * Math.PI * 2;
      const speed = 120 + rng() * 420;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 120,
        life: 0.5 + rng() * 0.5, maxLife: 1,
        color: ['#f95738', '#f4a259', '#ffd166', '#8d99ae'][Math.floor(rng() * 4)],
        size: 3 + rng() * 5,
      });
    }
  }

  spawnDust(x, y, color, count) {
    const rng = this.rng;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (rng() - 0.5) * 30, y: y + (rng() - 0.5) * 20,
        vx: (rng() - 0.5) * 90, vy: -40 - rng() * 80,
        life: 0.4 + rng() * 0.4, maxLife: 0.8,
        color, size: 2 + rng() * 3,
      });
    }
  }

  /** Body (dynamic only) whose shape contains point (x, y), or null. */
  bodyAt(x, y) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.fixed) continue;
      if (b.kind === 'circle') {
        if (Math.hypot(b.x - x, b.y - y) <= b.r + 6) return b;
      } else {
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        const dx = x - b.x;
        const dy = y - b.y;
        const lx = dx * c - dy * s;
        const ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.w / 2 + 6 && Math.abs(ly) <= b.h / 2 + 6) return b;
      }
    }
    return null;
  }

  /** Delete the body under (x, y) and any link touching it. */
  eraseAt(x, y) {
    const body = this.bodyAt(x, y);
    if (!body) return null;
    this.bodies = this.bodies.filter((b) => b !== body);
    this.links = this.links.filter((l) => l.a !== body && l.b !== body);
    this.spawnDust(body.x, body.y, '#adb5bd', 8);
    return body;
  }

  /** Tie a rope between two bodies (or a sky hook body). */
  tieRope(a, b) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const link = { type: 'rope', a, b, rest, stiffness: 0, ax: 0, ay: 0, bx: 0, by: 0 };
    this.links.push(link);
    return link;
  }

  /** Link two bodies with a spring. */
  tieSpring(a, b) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y) * 0.6;
    const link = { type: 'spring', a, b, rest, stiffness: 900, ax: 0, ay: 0, bx: 0, by: 0 };
    this.links.push(link);
    return link;
  }

  /** A fixed anchor body at a sky hook, for ropes to hang from. */
  hookBody(hook) {
    const anchor = makeStatic(makeBall(hook.x, hook.y, 6, { material: 'stone', color: '#f4d35e' }));
    anchor.label = 'hook';
    this.bodies.push(anchor);
    return anchor;
  }

  /** Remove every player-placed body, link, magnet and particle. */
  clearPlayerStuff() {
    this.bodies = this.bodies.filter((b) => b.fixed);
    this.links = [];
    this.magnets = [];
    this.particles = [];
    this.blasts = [];
  }

  /** Reset to the opening scene: tower + target + a few starter parts. */
  resetToOpening() {
    this.clearPlayerStuff();
    this.placedCount = 0;
    this.blastCount = 0;
    this.buildTower(790, GROUND_Y);
    this.spawnTargetBall();
  }

  /** Stack a wooden tower on the ground at (baseX, groundY). */
  buildTower(baseX, groundY) {
    const tower = [];
    const rows = 5;
    for (let row = 0; row < rows; row++) {
      const y = groundY - 14 - row * 30;
      const count = row < 2 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const x = baseX + (i - (count - 1) / 2) * 58;
        const block = makeBox(x, y, 54, 28, {
          material: 'wood',
          color: row % 2 ? '#b07d4f' : '#c08a5c',
        });
        this.bodies.push(block);
        tower.push(block);
      }
    }
    // A steel crown block on top, worth knocking off.
    const crown = makeBox(baseX, groundY - 14 - rows * 30, 46, 46, {
      material: 'steel', color: '#8d99ae', density: 0.0016,
    });
    crown.label = 'crown';
    this.bodies.push(crown);
    tower.push(crown);
    return tower;
  }

  /** The launch target: a ball resting on the left ledge. */
  spawnTargetBall() {
    const ball = makeBall(150, GROUND_Y - 110, 24, {
      material: 'rubber', color: '#e4572e', restitution: 0.72,
    });
    ball.label = 'launcher-ball';
    this.bodies.push(ball);
    return ball;
  }

  /** Advance one frame: physics substeps + particles + shockwaves. */
  update(dt) {
    const sub = 2;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      stepPhysics(this.bodies, this.links, this.magnets, h);
    }
    // Drop bodies that fell out of the world.
    this.bodies = this.bodies.filter((b) => !b.fallen || b.fixed);
    // Particles.
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += GRAVITY * 0.35 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const ring of this.blasts) {
      ring.r += 620 * dt;
      ring.life -= dt * 1.8;
    }
    this.blasts = this.blasts.filter((r) => r.life > 0 && r.r < r.maxR);
  }

  /** Snapshot of live counts for the HUD. */
  stats() {
    const dynamic = this.bodies.filter((b) => !b.fixed).length;
    return {
      bodies: dynamic,
      ropes: this.links.filter((l) => l.type === 'rope').length,
      springs: this.links.filter((l) => l.type === 'spring').length,
      magnets: this.magnets.length,
      placed: this.placedCount,
      blasts: this.blastCount,
    };
  }
}
