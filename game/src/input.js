// input.js — mouse + keyboard for the forge.
// Click places the selected tool; rope/spring drag between two bodies;
// Q/E rotate the plank ghost; 1-9 pick tools; Space pauses; R resets; C clears.
// One clear job: translate browser events into world actions.

import { toolByKey } from './tools.js';

export class ForgeInput {
  constructor(canvas, world, callbacks) {
    this.canvas = canvas;
    this.world = world;
    this.cb = callbacks; // { onTool(tool), onAction(text), onTogglePause(), onReset(), onClear() }
    this.mouse = { x: 512, y: 300, inside: false };
    this.ghostAngle = 0;
    this.dragStart = null; // { body, x, y } while dragging a rope/spring
    this.dragBody = null;
    this.bind();
  }

  bind() {
    const canvas = this.canvas;
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const tool = this.cb.currentTool();
      const { x, y } = this.mouse;
      if (tool.id === 'rope' || tool.id === 'spring') {
        const body = this.pickAnchor(x, y);
        if (body) {
          this.dragStart = { body, x: body.x, y: body.y };
          this.dragBody = body;
        }
        return;
      }
      this.useTool(tool, x, y);
    });
    canvas.addEventListener('mouseup', () => {
      if (!this.dragStart) return;
      const tool = this.cb.currentTool();
      const { x, y } = this.mouse;
      const endBody = this.pickAnchor(x, y);
      if (endBody && endBody !== this.dragStart.body) {
        if (tool.id === 'rope') {
          this.world.tieRope(this.dragStart.body, endBody);
          this.cb.onAction('Rope tied — it holds, never pushes.');
        } else {
          this.world.tieSpring(this.dragStart.body, endBody);
          this.cb.onAction('Spring linked — stretched springs launch things!');
        }
      }
      this.dragStart = null;
      this.dragBody = null;
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const byKey = toolByKey(e.key);
      if (byKey) {
        this.cb.onTool(byKey);
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'q') this.ghostAngle -= Math.PI / 12;
      if (key === 'e') this.ghostAngle += Math.PI / 12;
      if (key === ' ') {
        e.preventDefault();
        this.cb.onTogglePause();
      }
      if (key === 'r') this.cb.onReset();
      if (key === 'c') this.cb.onClear();
    });
    // Touch: same as a mouse click.
    canvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((t.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((t.clientY - rect.top) / rect.height) * canvas.height;
      const tool = this.cb.currentTool();
      this.useTool(tool, this.mouse.x, this.mouse.y);
      e.preventDefault();
    }, { passive: false });
  }

  /** Ropes and springs can start on a body or on a sky hook. */
  pickAnchor(x, y) {
    const body = this.world.bodyAt(x, y);
    if (body) return body;
    for (const hook of this.world.hooks) {
      if (Math.hypot(hook.x - x, hook.y - y) < 34) {
        return this.world.hookBody(hook);
      }
    }
    return null;
  }

  useTool(tool, x, y) {
    if (tool.id === 'plank') {
      tool.spawn(this.world, x, y, this.ghostAngle);
      this.cb.onAction('Plank placed. Q / E rotates the next one.');
    } else if (tool.id === 'blast') {
      tool.spawn(this.world, x, y);
      this.cb.onAction('BOOM! Watch the tower.');
    } else if (tool.id === 'eraser') {
      const gone = tool.spawn(this.world, x, y);
      this.cb.onAction(gone ? 'Deleted.' : 'Nothing there to erase.');
    } else if (tool.id === 'magnet') {
      tool.spawn(this.world, x, y);
      this.cb.onAction('Magnet placed — iron and steel feel the pull.');
    } else {
      tool.spawn(this.world, x, y);
      this.cb.onAction(`${tool.name} placed.`);
    }
  }

  /** Ghost preview state for the renderer, or null when the mouse is away. */
  ghostState(tool) {
    if (!this.mouse.inside) return null;
    return { tool, x: this.mouse.x, y: this.mouse.y, angle: this.ghostAngle };
  }

  /** Dashed preview line while dragging a rope/spring. */
  dragLine(tool) {
    if (!this.dragStart) return null;
    return {
      x0: this.dragStart.x,
      y0: this.dragStart.y,
      x1: this.mouse.x,
      y1: this.mouse.y,
      color: tool.id === 'rope' ? '#f4d35e' : '#ee964b',
    };
  }
}
