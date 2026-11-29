// tools.js — the 9 build/spawn tools on the toolbar.
// Each tool knows its key, label, icon glyph, colour and what a click/drag does.
// The world (world.js) calls these; the toolbar (index.html) renders them.

export const TOOLS = [
  {
    id: 'block', key: '1', name: 'Iron Block', icon: '▣', color: '#8d99ae',
    hint: 'Click to drop a heavy steel block. Great for crushing and counterweights.',
    spawn(world, x, y) {
      return world.addBody('box', x, y, 64, 64, { material: 'steel', color: '#8d99ae', density: 0.0016 });
    },
  },
  {
    id: 'ball', key: '2', name: 'Bouncy Ball', icon: '●', color: '#e4572e',
    hint: 'Click to drop a bouncy rubber ball. High restitution, loves ramps.',
    spawn(world, x, y) {
      return world.addBody('circle', x, y, 24, { material: 'rubber', color: '#e4572e', restitution: 0.72 });
    },
  },
  {
    id: 'plank', key: '3', name: 'Wood Plank', icon: '▬', color: '#b07d4f',
    hint: 'Click to place a wooden plank. Rotate with Q / E before placing.',
    spawn(world, x, y, angle = 0) {
      return world.addBody('box', x, y, 150, 12, { material: 'wood', color: '#b07d4f', angle });
    },
  },
  {
    id: 'wheel', key: '4', name: 'Wheel', icon: '◉', color: '#2a9d8f',
    hint: 'Click to drop a rolling wheel. Build carts and rolling bridges with it.',
    spawn(world, x, y) {
      return world.addBody('circle', x, y, 30, { material: 'iron', color: '#2a9d8f', restitution: 0.25, friction: 0.9 });
    },
  },
  {
    id: 'rope', key: '5', name: 'Rope', icon: '〰', color: '#f4d35e',
    hint: 'Drag from one body (or the sky hook) to another to tie a rope between them.',
    spawn() { return null; }, // drag tool: handled by input.js via world.tieRope
  },
  {
    id: 'spring', key: '6', name: 'Spring', icon: '∿', color: '#ee964b',
    hint: 'Drag between two bodies to link them with a spring. Launches things!',
    spawn() { return null; }, // drag tool: handled by input.js via world.tieSpring
  },
  {
    id: 'blast', key: '7', name: 'Blast', icon: '✹', color: '#f95738',
    hint: 'Click anywhere to detonate a blast. Knocks towers over, launches balls.',
    spawn(world, x, y) {
      world.detonate(x, y);
      return null;
    },
  },
  {
    id: 'magnet', key: '8', name: 'Magnet', icon: '🧲', color: '#7b2cbf',
    hint: 'Click to place a magnet. It pulls iron balls, wheels and steel blocks.',
    spawn(world, x, y) {
      return world.addMagnet(x, y);
    },
  },
  {
    id: 'eraser', key: '9', name: 'Eraser', icon: '✕', color: '#adb5bd',
    hint: 'Click a body to delete it. Clears ropes and springs attached to it too.',
    spawn(world, x, y) {
      return world.eraseAt(x, y);
    },
  },
];

/** Look a tool up by its id or its number key. */
export function toolById(id) {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}

export function toolByKey(key) {
  return TOOLS.find((t) => t.key === key) ?? null;
}
