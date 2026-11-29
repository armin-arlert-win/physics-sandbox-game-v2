// main.js — Gravity Forge bootstrap: wires the world, the renderer, the input
// and the HUD together, runs the game loop, and stages the three screenshot
// scenes (?shot=cover | collapse | build) as real renders of this same code.

import { ForgeWorld, GROUND_Y } from './world.js';
import { TOOLS, toolById } from './tools.js';
import { makeChallenges, TARGET } from './challenges.js';
import { renderWorld } from './render.js';
import { ForgeInput } from './input.js';
import { makeBall, makeBox } from './physics.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const toolbarEl = document.getElementById('toolbar');
const challengeEl = document.getElementById('challenges');
const statsEl = document.getElementById('stats');
const messageEl = document.getElementById('message');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const clearBtn = document.getElementById('clear-btn');

const world = new ForgeWorld();
const challenges = makeChallenges(world);
let currentTool = TOOLS[2]; // start on the plank: building is the point
let paused = false;
let lastTime = performance.now();
let elapsed = 0;
let toastTimer = 0;

world.resetToOpening();

/* ---------- toolbar ---------- */

function renderToolbar() {
  toolbarEl.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn' + (tool.id === currentTool.id ? ' active' : '');
    btn.dataset.tool = tool.id;
    btn.title = `${tool.name} — ${tool.hint}`;
    btn.innerHTML = `<span class="tool-icon" style="background:${tool.color}">${tool.icon}</span>
      <span class="tool-name">${tool.name}</span>
      <span class="tool-key">${tool.key}</span>`;
    btn.addEventListener('click', () => selectTool(tool));
    toolbarEl.appendChild(btn);
  }
}

function selectTool(tool) {
  currentTool = tool;
  renderToolbar();
  showMessage(`${tool.name} — ${tool.hint}`);
}

/* ---------- HUD ---------- */

function renderChallenges() {
  challengeEl.innerHTML = '';
  for (const c of challenges.list) {
    const row = document.createElement('div');
    row.className = 'challenge' + (c.done ? ' done' : '');
    const pct = Math.round(c.progress * 100);
    row.innerHTML = `<div class="challenge-head">
        <span class="challenge-title">${c.title}</span>
        <span class="challenge-pct">${c.done ? '✓ DONE' : pct + '%'}</span>
      </div>
      <div class="challenge-bar"><div class="challenge-fill" style="width:${pct}%"></div></div>
      <div class="challenge-desc">${c.desc}</div>`;
    challengeEl.appendChild(row);
  }
}

function renderStats() {
  const s = world.stats();
  const done = challenges.doneCount();
  statsEl.textContent =
    `Bodies ${s.bodies} · Ropes ${s.ropes} · Springs ${s.springs} · Magnets ${s.magnets} · ` +
    `Placed ${s.placed} · Blasts ${s.blasts} · Goals ${done}/3`;
}

function showMessage(text) {
  messageEl.textContent = text;
  toastTimer = 4;
}

/* ---------- input wiring ---------- */

const input = new ForgeInput(canvas, world, {
  currentTool: () => currentTool,
  onTool: (tool) => selectTool(tool),
  onAction: (text) => showMessage(text),
  onTogglePause: () => togglePause(),
  onReset: () => resetGame(),
  onClear: () => clearGame(),
});

function togglePause() {
  paused = !paused;
  pauseBtn.textContent = paused ? '▶ Resume' : '⏸ Pause';
  showMessage(paused ? 'Paused. Space to resume.' : 'Running — build something!');
}

function resetGame() {
  world.resetToOpening();
  for (const c of challenges.list) {
    c.progress = 0;
    c.done = false;
  }
  showMessage('Fresh forge: tower rebuilt, ball back on the ledge.');
}

function clearGame() {
  world.clearPlayerStuff();
  showMessage('Cleared — an empty forge. Build from scratch!');
}

pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', resetGame);
clearBtn.addEventListener('click', clearGame);

/* ---------- screenshot scenes ---------- */
// Each scene is built with the same spawn calls a player makes, then the
// physics is stepped forward so the shot catches real motion, not a pose.

function stepFrames(n) {
  for (let i = 0; i < n; i++) world.update(1 / 60);
}

function stageCover() {
  // Bridge built across the gap on the pillar, a wheel rolling on it.
  const plank1 = makeBox(365, 622, 150, 12, { material: 'wood', color: '#b07d4f', angle: 0.02 });
  const plank2 = makeBox(659, 622, 150, 12, { material: 'wood', color: '#c08a5c', angle: -0.02 });
  world.bodies.push(plank1, plank2);
  const wheel = makeBall(340, 560, 30, { material: 'iron', color: '#2a9d8f', friction: 0.9 });
  wheel.vx = 320;
  world.bodies.push(wheel);
  // Rope swing from the left sky hook with a ball on it.
  const hookAnchor = world.hookBody(world.hooks[0]);
  const swingBall = makeBall(360, 260, 24, { material: 'rubber', color: '#e4572e', restitution: 0.72 });
  swingBall.vx = 120;
  world.bodies.push(swingBall);
  world.tieRope(hookAnchor, swingBall);
  // A ball mid-flight toward the target, launched by a spring.
  const flyer = makeBall(620, 480, 24, { material: 'rubber', color: '#e4572e', restitution: 0.72 });
  flyer.vx = 320;
  flyer.vy = -260;
  world.bodies.push(flyer);
  // A magnet pulling an iron ball on the ground.
  world.addMagnet(180, 560);
  const ironBall = makeBall(280, 640, 26, { material: 'iron', color: '#8d99ae', friction: 0.5 });
  world.bodies.push(ironBall);
  // A steel block mid-drop above the tower.
  const dropBlock = makeBox(790, 300, 64, 64, { material: 'steel', color: '#8d99ae', density: 0.0016 });
  world.bodies.push(dropBlock);
  stepFrames(28);
  showMessage('Gravity Forge — build, launch, topple. Three goals on the right!');
}

function stageCollapse() {
  // Blast the tower's base, then freeze mid-collapse: blocks tumbling,
  // dust and the shockwave ring still expanding.
  world.detonate(790, 660);
  world.detonate(700, 620);
  const flyer = makeBall(560, 420, 24, { material: 'rubber', color: '#e4572e', restitution: 0.72 });
  flyer.vx = -260;
  flyer.vy = -320;
  world.bodies.push(flyer);
  stepFrames(24);
  showMessage('BOOM! The tower is coming down.');
}

function stageBuild() {
  // Half a bridge: one plank laid, a ghost plank hovering where the next
  // one goes, a wheel waiting on the left ledge, rope coiled above.
  const plank1 = makeBox(365, 622, 150, 12, { material: 'wood', color: '#b07d4f', angle: 0.02 });
  world.bodies.push(plank1);
  const wheel = makeBall(150, GROUND_Y - 110, 30, { material: 'iron', color: '#2a9d8f', friction: 0.9 });
  world.bodies.push(wheel);
  const hookAnchor = world.hookBody(world.hooks[1]);
  const hangBall = makeBall(700, 240, 24, { material: 'rubber', color: '#e4572e', restitution: 0.72 });
  world.bodies.push(hangBall);
  world.tieRope(hookAnchor, hangBall);
  // Pretend the mouse is hovering over the gap so the ghost plank shows.
  input.mouse.x = 659;
  input.mouse.y = 622;
  input.mouse.inside = true;
  input.ghostAngle = -0.02;
  selectTool(toolById('plank'));
  stepFrames(12);
  showMessage('Bridge the gap — place planks with the Plank tool, then roll the wheel across.');
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'cover' || shot === 'collapse' || shot === 'build') {
  if (shot === 'cover') stageCover();
  if (shot === 'collapse') stageCollapse();
  if (shot === 'build') stageBuild();
  paused = true; // freeze the staged moment for the screenshot
  pauseBtn.textContent = '▶ Resume';
}

/* ---------- game loop ---------- */

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  elapsed += dt;
  if (!paused) {
    world.update(dt);
    challenges.update();
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) messageEl.textContent = 'Pick a tool (1–9), click to build. Q / E rotates planks.';
  }
  renderWorld(ctx, world, {
    time: elapsed,
    ghost: input.ghostState(currentTool),
    dragLine: input.dragLine(currentTool),
  });
  renderChallenges();
  renderStats();
  requestAnimationFrame(frame);
}

renderToolbar();
renderChallenges();
renderStats();
showMessage('Welcome to Gravity Forge! Pick a tool (1–9), click to build. Q / E rotates planks.');
requestAnimationFrame(frame);

// Signal to screenshot tooling that the first frame is staged and drawn.
window.__forgeReady = true;
