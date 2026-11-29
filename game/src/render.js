// render.js — draws the forge on a 2D canvas: sky, ground, ledges, hooks,
// the bullseye target, every body with material texture, ropes, springs,
// magnets, particles, shockwaves and the placement ghost.
// One clear job: turn world state into a picture. No simulation here.

import { WORLD_WIDTH, WORLD_HEIGHT } from './physics.js';
import { TARGET, GAP } from './challenges.js';
import { GROUND_Y } from './world.js';

/** Paint the static backdrop: sky gradient, sun, clouds, hills, ground. */
export function drawBackdrop(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, '#7fb3d5');
  sky.addColorStop(0.55, '#a8c8d8');
  sky.addColorStop(1, '#e8d9b0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Sun with a soft halo.
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(880, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(880, 90, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Drifting clouds (fixed shapes — the scene, not the sim).
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const [cx, cy, s] of [[180, 110, 1], [430, 70, 0.7], [640, 140, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 6 * s, 36 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * s, cy + 7 * s, 32 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = '#8fa98a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(180, GROUND_Y - 120, 380, GROUND_Y);
  ctx.quadraticCurveTo(560, GROUND_Y - 90, 760, GROUND_Y);
  ctx.quadraticCurveTo(920, GROUND_Y - 110, WORLD_WIDTH, GROUND_Y - 40);
  ctx.lineTo(WORLD_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Faint build grid over the play field.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  for (let x = 32; x < WORLD_WIDTH; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  for (let y = 32; y < GROUND_Y; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
  }
}

/** Draw the ground slab, the two ledges and the gap between them. */
export function drawGround(ctx) {
  ctx.fillStyle = '#5c6650';
  ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#6f7f5f';
  ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, 10);
  // Grass tufts along the top edge.
  ctx.strokeStyle = '#7d9b6a';
  ctx.lineWidth = 2;
  for (let x = 14; x < WORLD_WIDTH; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 4, GROUND_Y - 9);
    ctx.moveTo(x + 6, GROUND_Y);
    ctx.lineTo(x + 10, GROUND_Y - 8);
    ctx.stroke();
  }
  // The gap: dark pit between the ledges so the bridge goal reads at a glance.
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(GAP.x0, GAP.y, GAP.x1 - GAP.x0, GROUND_Y - GAP.y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(GAP.x0, GAP.y, GAP.x1 - GAP.x0, 6);
}

/** The golden bullseye ring the launch challenge aims at. */
export function drawTarget(ctx, pulse) {
  const r = TARGET.r + Math.sin(pulse * 2.4) * 2;
  ctx.save();
  ctx.translate(TARGET.x, TARGET.y);
  ctx.fillStyle = 'rgba(244, 211, 94, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4d35e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3d00';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET', 0, r + 30);
  ctx.restore();
}

/** Sky hooks the rope tool can hang things from. */
export function drawHooks(ctx, hooks) {
  for (const hook of hooks) {
    ctx.save();
    ctx.translate(hook.x, hook.y);
    ctx.strokeStyle = '#5c3d00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d1b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawWoodGrain(ctx, w, h) {
  ctx.strokeStyle = 'rgba(90, 55, 20, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 6, -h / 4);
  ctx.lineTo(w / 2 - 6, -h / 4);
  ctx.moveTo(-w / 2 + 6, h / 4);
  ctx.lineTo(w / 2 - 6, h / 4);
  ctx.stroke();
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  if (b.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hub + spoke so rolling reads in motion.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(b.r * 0.85, 0);
    ctx.stroke();
    if (b.material === 'iron') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (const [sx, sy] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
        ctx.beginPath();
        ctx.arc(sx * b.r * 0.7, sy * b.r * 0.7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.beginPath();
    ctx.rect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.fill();
    ctx.stroke();
    if (b.material === 'wood') drawWoodGrain(ctx, b.w, b.h);
    if (b.material === 'steel') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.arc((sx * b.w) / 2 - sx * 7, (sy * b.h) / 2 - sy * 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (b.label === 'crown') {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    }
  }
  ctx.restore();
}

/** Ropes as sagging lines, springs as coils, magnets as horseshoes. */
export function drawLinks(ctx, links) {
  for (const link of links) {
    const ax = link.a.x + (link.ax ?? 0);
    const ay = link.a.y + (link.ay ?? 0);
    const bx = link.b.x + (link.bx ?? 0);
    const by = link.b.y + (link.by ?? 0);
    if (link.type === 'rope') {
      const midX = (ax + bx) / 2;
      const midY = Math.max(ay, by) + Math.hypot(bx - ax, by - ay) * 0.06;
      ctx.strokeStyle = '#f4d35e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(midX, midY, bx, by);
      ctx.stroke();
    } else {
      // Coil: zig-zag between the two anchors.
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const coils = 7;
      ctx.strokeStyle = '#ee964b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let i = 1; i < coils; i++) {
        const t = i / coils;
        const off = (i % 2 === 0 ? 1 : -1) * 9;
        ctx.lineTo(ax + dx * t + nx * off, ay + dy * t + ny * off);
      }
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }
}

export function drawMagnets(ctx, magnets, time) {
  for (const m of magnets) {
    ctx.save();
    ctx.translate(m.x, m.y);
    // Field ring, pulsing.
    ctx.strokeStyle = `rgba(123, 44, 191, ${0.25 + 0.15 * Math.sin(time * 3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, m.range * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    // Horseshoe body.
    ctx.fillStyle = '#7b2cbf';
    ctx.beginPath();
    ctx.arc(0, 0, 22, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-22, 0, 12, 20);
    ctx.fillRect(10, 0, 12, 20);
    ctx.fillStyle = '#e0aaff';
    ctx.fillRect(-22, 14, 12, 6);
    ctx.fillRect(10, 14, 12, 6);
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawBlasts(ctx, blasts) {
  for (const ring of blasts) {
    ctx.globalAlpha = Math.max(0, ring.life);
    ctx.strokeStyle = '#f95738';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r * 0.8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Ghost preview of the body about to be placed, following the mouse. */
export function drawGhost(ctx, tool, x, y, angle) {
  if (!tool || tool.id === 'rope' || tool.id === 'spring' || tool.id === 'blast' || tool.id === 'eraser') return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = tool.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  if (tool.id === 'ball' || tool.id === 'wheel') {
    ctx.beginPath();
    ctx.arc(0, 0, tool.id === 'ball' ? 24 : 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'plank') {
    ctx.fillRect(-75, -6, 150, 12);
    ctx.strokeRect(-75, -6, 150, 12);
  } else if (tool.id === 'block') {
    ctx.fillRect(-32, -32, 64, 64);
    ctx.strokeRect(-32, -32, 64, 64);
  } else if (tool.id === 'magnet') {
    ctx.beginPath();
    ctx.arc(0, 0, 22, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.setLineDash([]);
}

/** Full frame: backdrop, target, hooks, links, bodies, effects, ghost. */
export function renderWorld(ctx, world, view) {
  drawBackdrop(ctx);
  drawGround(ctx);
  drawTarget(ctx, view.time);
  drawHooks(ctx, world.hooks);
  drawLinks(ctx, world.links);
  for (const b of world.bodies) {
    if (b.label === 'hook') continue;
    drawBody(ctx, b);
  }
  drawMagnets(ctx, world.magnets, view.time);
  drawParticles(ctx, world.particles);
  drawBlasts(ctx, world.blasts);
  if (view.ghost) drawGhost(ctx, view.ghost.tool, view.ghost.x, view.ghost.y, view.ghost.angle);
  if (view.dragLine) {
    ctx.strokeStyle = view.dragLine.color;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(view.dragLine.x0, view.dragLine.y0);
    ctx.lineTo(view.dragLine.x1, view.dragLine.y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
