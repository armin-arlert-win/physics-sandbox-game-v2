// physics.js — Gravity Forge's hand-written 2D rigid-body engine.
// Gravity, impulse collisions (circle/circle, circle/box, box/box via SAT),
// friction, restitution, and distance constraints (ropes) + springs.
// No library: every number below is tuned by hand for a heavy, readable feel.

export const GRAVITY = 980; // px / s^2, Earth-like at this scale
export const WORLD_WIDTH = 1024;
export const WORLD_HEIGHT = 768;

let nextBodyId = 1;

/** Small deterministic RNG so scripted scenes play the same every load. */
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Create a dynamic circle body. */
export function makeBall(x, y, r, opts = {}) {
  const density = opts.density ?? 0.0012;
  const mass = Math.PI * r * r * density;
  return {
    id: nextBodyId++,
    kind: 'circle',
    x, y, vx: 0, vy: 0,
    angle: 0, angVel: 0,
    r,
    mass,
    invMass: mass > 0 ? 1 / mass : 0,
    inertia: 0.5 * mass * r * r,
    restitution: opts.restitution ?? 0.35,
    friction: opts.friction ?? 0.4,
    material: opts.material ?? 'rubber',
    color: opts.color ?? '#e4572e',
    fixed: false,
    asleep: false,
    label: opts.label ?? '',
  };
}

/** Create a dynamic box body. `w`,`h` are full width/height in px. */
export function makeBox(x, y, w, h, opts = {}) {
  const density = opts.density ?? 0.0009;
  const mass = w * h * density;
  return {
    id: nextBodyId++,
    kind: 'box',
    x, y, vx: 0, vy: 0,
    angle: opts.angle ?? 0, angVel: 0,
    w, h,
    mass,
    invMass: mass > 0 ? 1 / mass : 0,
    inertia: (mass * (w * w + h * h)) / 12,
    restitution: opts.restitution ?? 0.05,
    friction: opts.friction ?? 0.7,
    material: opts.material ?? 'wood',
    color: opts.color ?? '#b07d4f',
    fixed: false,
    asleep: false,
    label: opts.label ?? '',
  };
}

/** Create an immovable body (ground, walls, anchors). */
export function makeStatic(body) {
  body.fixed = true;
  body.invMass = 0;
  body.inertia = 0;
  return body;
}

/** Corners of a box body in world space. */
export function boxCorners(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const hw = b.w / 2;
  const hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

/** Project a set of points onto an axis; returns [min, max]. */
function projectPoints(points, ax, ay) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of points) {
    const d = p.x * ax + p.y * ay;
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  return [lo, hi];
}

/** SAT overlap of two boxes. Returns {depth, nx, ny} or null. */
function boxBoxOverlap(a, b) {
  const axes = [];
  for (const ang of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    axes.push({ x: Math.cos(ang), y: Math.sin(ang) });
  }
  const ca = boxCorners(a);
  const cb = boxCorners(b);
  let bestDepth = Infinity;
  let bestAxis = null;
  for (const ax of axes) {
    const [loA, hiA] = projectPoints(ca, ax.x, ax.y);
    const [loB, hiB] = projectPoints(cb, ax.x, ax.y);
    const overlap = Math.min(hiA, hiB) - Math.max(loA, loB);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) {
      bestDepth = overlap;
      bestAxis = ax;
    }
  }
  // Face the axis from A toward B.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (bestAxis.x * dx + bestAxis.y * dy < 0) {
    bestAxis = { x: -bestAxis.x, y: -bestAxis.y };
  }
  return { depth: bestDepth, nx: bestAxis.x, ny: bestAxis.y };
}

/** Closest point on a box to a circle centre; returns overlap info or null. */
function circleBoxOverlap(circle, box) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const qx = clamp(lx, -box.w / 2, box.w / 2);
  const qy = clamp(ly, -box.h / 2, box.h / 2);
  let ox = lx - qx;
  let oy = ly - qy;
  let distSq = ox * ox + oy * oy;
  if (distSq > circle.r * circle.r) return null;
  let nx;
  let ny;
  let depth;
  if (distSq > 1e-9) {
    const d = Math.sqrt(distSq);
    depth = circle.r - d;
    const wc = Math.cos(box.angle);
    const ws = Math.sin(box.angle);
    nx = (ox * wc - oy * ws) / d;
    ny = (ox * ws + oy * wc) / d;
  } else {
    // Centre inside the box: push out along the smallest penetration axis.
    const px = box.w / 2 - Math.abs(lx);
    const py = box.h / 2 - Math.abs(ly);
    const wc = Math.cos(box.angle);
    const ws = Math.sin(box.angle);
    if (px < py) {
      depth = px + circle.r;
      const sign = lx >= 0 ? 1 : -1;
      nx = sign * wc;
      ny = sign * ws;
    } else {
      depth = py + circle.r;
      const sign = ly >= 0 ? 1 : -1;
      nx = -sign * ws;
      ny = sign * wc;
    }
  }
  return { depth, nx, ny };
}

/** Positional + impulse resolution for one contact. `nx,ny` points A -> B. */
function resolveContact(a, b, depth, nx, ny) {
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  // Positional correction (split by inverse mass, small slop).
  const slop = 0.5;
  const corr = Math.max(depth - slop, 0) / totalInv;
  const percent = 0.8;
  a.x -= nx * corr * percent * a.invMass;
  a.y -= ny * corr * percent * a.invMass;
  b.x += nx * corr * percent * b.invMass;
  b.y += ny * corr * percent * b.invMass;

  // Relative velocity along the normal.
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlong = rvx * nx + rvy * ny;
  if (velAlong > 0) return; // separating already
  const restitution = Math.min(a.restitution, b.restitution);
  const j = (-(1 + restitution) * velAlong) / totalInv;
  const ix = j * nx;
  const iy = j * ny;
  a.vx -= ix * a.invMass;
  a.vy -= iy * a.invMass;
  b.vx += ix * b.invMass;
  b.vy += iy * b.invMass;

  // Coulomb friction along the tangent. A rolling circle's contact point
  // barely slides, so circles get a small rolling-resistance factor
  // instead of full sliding friction — otherwise a wheel stops dead.
  const tx = -ny;
  const ty = nx;
  const rvTx = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
  const mu = Math.sqrt(a.friction * b.friction) * (a.kind === 'circle' || b.kind === 'circle' ? 0.08 : 1);
  const jt = clamp(-rvTx / totalInv, -j * mu, j * mu);
  a.vx -= jt * tx * a.invMass;
  a.vy -= jt * ty * a.invMass;
  b.vx += jt * tx * b.invMass;
  b.vy += jt * ty * b.invMass;

  // A little spin from hard off-centre hits so boxes tumble believably.
  // Gated on impact speed: resting contacts must not spin bodies, or a
  // wheel leaning on a plank would wind it up like a clock.
  if (-velAlong > 120) {
    const spin = clamp(rvTx * 0.0006, -1.2, 1.2);
    a.angVel -= spin * (a.fixed ? 0 : 1);
    b.angVel += spin * (b.fixed ? 0 : 1);
  }
}

/** One narrow-phase pass over every body pair. */
export function collidePair(a, b) {
  if (a.fixed && b.fixed) return;
  if (a.kind === 'circle' && b.kind === 'circle') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distSq = dx * dx + dy * dy;
    const rSum = a.r + b.r;
    if (distSq >= rSum * rSum || distSq === 0) return;
    const d = Math.sqrt(distSq);
    resolveContact(a, b, rSum - d, dx / d, dy / d);
  } else if (a.kind === 'circle' && b.kind === 'box') {
    // circleBoxOverlap returns the normal pointing box -> circle (B -> A);
    // resolveContact wants A -> B, so negate it.
    const hit = circleBoxOverlap(a, b);
    if (hit) resolveContact(a, b, hit.depth, -hit.nx, -hit.ny);
  } else if (a.kind === 'box' && b.kind === 'circle') {
    // Here A is the box, so A -> B is box -> circle: the hit normal as-is.
    const hit = circleBoxOverlap(b, a);
    if (hit) resolveContact(a, b, hit.depth, hit.nx, hit.ny);
  } else {
    const hit = boxBoxOverlap(a, b);
    if (hit) resolveContact(a, b, hit.depth, hit.nx, hit.ny);
  }
}

/**
 * Advance the world one fixed step (dt seconds).
 * `links` are rope/spring constraints; `magnets` pull iron bodies.
 */
export function stepPhysics(bodies, links, magnets, dt) {
  for (const b of bodies) {
    if (b.fixed) continue;
    b.vy += GRAVITY * dt;
    // Magnet pull: iron balls and steel boxes feel it, wood does not.
    for (const m of magnets) {
      if (b.material !== 'iron' && b.material !== 'steel') continue;
      const dx = m.x - b.x;
      const dy = m.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 40 * 40 || d2 > m.range * m.range) continue;
      // Inverse-distance pull: strong nearby, gentle at range, so a ball
      // on the ground still slides toward the magnet instead of stalling.
      const d = Math.sqrt(d2);
      const pull = m.strength / Math.max(d, 60);
      b.vx += (dx / d) * pull * dt;
      b.vy += (dy / d) * pull * dt;
    }
    // Air drag + angular damping keep chaos fair instead of endless.
    b.vx *= 1 - 0.08 * dt;
    b.vy *= 1 - 0.02 * dt;
    b.angVel *= 1 - 0.6 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    // World bounds: soft walls left/right, floor handled by ground body.
    if (b.x < 12) { b.x = 12; b.vx = Math.abs(b.vx) * 0.4; }
    if (b.x > WORLD_WIDTH - 12) { b.x = WORLD_WIDTH - 12; b.vx = -Math.abs(b.vx) * 0.4; }
    if (b.y > WORLD_HEIGHT + 120) {
      // Fell out of the world: respawn-safe flag for the world to clean up.
      b.fallen = true;
    }
  }

  // Constraints: ropes hold distance, springs pull toward rest length.
  for (const link of links) {
    const a = link.a;
    const b = link.b;
    if (!a || !b || (a.fixed && b.fixed)) continue;
    const ax = a.x + (link.ax ?? 0);
    const ay = a.y + (link.ay ?? 0);
    const bx = b.x + (link.bx ?? 0);
    const by = b.y + (link.by ?? 0);
    const dx = bx - ax;
    const dy = by - ay;
    const d = Math.hypot(dx, dy) || 0.001;
    const diff = d - link.rest;
    if (link.type === 'rope') {
      if (diff <= 0) continue; // ropes only pull, never push
      const corr = diff / d;
      const totalInv = a.invMass + b.invMass;
      if (totalInv === 0) continue;
      a.x += dx * corr * 0.5 * (a.invMass / totalInv);
      a.y += dy * corr * 0.5 * (a.invMass / totalInv);
      b.x -= dx * corr * 0.5 * (b.invMass / totalInv);
      b.y -= dy * corr * 0.5 * (b.invMass / totalInv);
    } else {
      // Spring: Hooke force toward rest length.
      const force = -link.stiffness * diff;
      const fx = (dx / d) * force;
      const fy = (dy / d) * force;
      a.vx -= fx * a.invMass * dt * 60;
      a.vy -= fy * a.invMass * dt * 60;
      b.vx += fx * b.invMass * dt * 60;
      b.vy += fy * b.invMass * dt * 60;
    }
  }

  // Two collision iterations per step for stable stacks.
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        collidePair(bodies[i], bodies[j]);
      }
    }
  }
}

/** Radial explosion: shove every dynamic body away from (x, y). */
export function applyBlast(bodies, x, y, power, radius) {
  for (const b of bodies) {
    if (b.fixed) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius) continue;
    const falloff = 1 - d / radius;
    const impulse = power * falloff;
    b.vx += (dx / d) * impulse / Math.max(b.mass, 1);
    b.vy += (dy / d) * impulse / Math.max(b.mass, 1) - impulse * 0.15 / Math.max(b.mass, 1);
    b.angVel += (dx > 0 ? 1 : -1) * falloff * 2.5;
  }
}
