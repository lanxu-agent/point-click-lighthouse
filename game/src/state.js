// Lamplight's state and rules: three scenes, an inventory, and one chain of
// puzzles — key, oil, matches, then the three prisms. Everything the renderer
// draws for a hotspot comes from the same rectangles defined here, so a click
// always lands where the picture says it does.
import { OBJECTIVES, LINES, PRISMS, PRISM_STEP, catLine } from './config.js';
import { createRandom } from './rng.js';

export const STEP = 1 / 60;

/** Hotspot rectangles, in the 1280x720 field. The renderer draws each scene's
 *  art around these same boxes. */
export const LAYOUT = {
  porch: {
    cottageDoor: { x: 150, y: 420, w: 92, h: 180 },
    noticeBoard: { x: 352, y: 380, w: 92, h: 140 },
    cat: { x: 560, y: 556, w: 120, h: 84 },
    boat: { x: 700, y: 470, w: 260, h: 70 },
    lighthouseDoor: { x: 1030, y: 470, w: 100, h: 150 },
  },
  cottage: {
    drawer: { x: 178, y: 428, w: 146, h: 74 },
    shelf: { x: 906, y: 272, w: 232, h: 88 },
    mantel: { x: 588, y: 316, w: 176, h: 40 },
    portrait: { x: 806, y: 196, w: 76, h: 124 },
    fireplace: { x: 580, y: 420, w: 192, h: 140 },
    doorOut: { x: 1130, y: 320, w: 82, h: 240 },
  },
  lamp: {
    prismLeft: { x: 420, y: 180, w: 100, h: 100 },
    prismMid: { x: 590, y: 180, w: 100, h: 100 },
    prismRight: { x: 760, y: 180, w: 100, h: 100 },
    reservoir: { x: 596, y: 452, w: 88, h: 68 },
    lamp: { x: 556, y: 300, w: 168, h: 160 },
    window: { x: 440, y: 120, w: 400, h: 300 },
    stairs: { x: 140, y: 420, w: 120, h: 180 },
  },
};

export const ITEMS = {
  key: { name: 'Brass key' },
  oil: { name: 'Oil can' },
  matches: { name: 'Matches' },
};

const RAIN_COUNT = 90;

function freshRain(rng) {
  const drops = [];
  for (let i = 0; i < RAIN_COUNT; i += 1) {
    drops.push({
      x: rng.next() * 1280,
      y: rng.next() * 560,
      len: 10 + rng.next() * 14,
      speed: 420 + rng.next() * 260,
    });
  }
  return drops;
}

/** A new night. `seed` fixes the rain and the prisms' starting angles. */
export function createGame(seed) {
  const rng = createRandom(seed);
  const prisms = PRISMS.map((p) => {
    let angle = rng.pick([0, 90, 180, 270]);
    if (angle === p.target) angle = (angle + 90) % 360;
    return { id: p.id, label: p.label, target: p.target, angle };
  });
  return {
    seed,
    screen: 'title',
    scene: 'porch',
    flags: {
      hasKey: false,
      hasOil: false,
      hasMatches: false,
      doorUnlocked: false,
      oilPoured: false,
      lampLit: false,
      won: false,
    },
    prisms,
    inventory: [],
    selected: null,
    dialogue: '',
    dialogueUntil: 0,
    clicks: 0,
    elapsed: 0,
    startedAt: 0,
    rain: freshRain(rng),
    hover: null,
    gullX: -80,
  };
}

/** The objective line for the night so far. */
export function objectiveFor(game) {
  const f = game.flags;
  if (f.won) return OBJECTIVES.won;
  if (f.lampLit) return OBJECTIVES.lit;
  if (f.oilPoured) return OBJECTIVES.oil;
  if (f.doorUnlocked) return OBJECTIVES.inside;
  if (f.hasKey) return OBJECTIVES.key;
  return OBJECTIVES.start;
}

function say(game, text) {
  game.dialogue = text;
  game.dialogueUntil = game.elapsed + 6;
}

function take(game, item, line) {
  game.inventory.push(item);
  game.flags[
    item === 'key' ? 'hasKey' : item === 'oil' ? 'hasOil' : 'hasMatches'
  ] = true;
  say(game, line);
}

/** Advance the ambient world one fixed step: rain falls, the gull crosses. */
export function stepGame(game, dt) {
  game.elapsed += dt;
  if (game.dialogue && game.elapsed > game.dialogueUntil) game.dialogue = '';
  for (const drop of game.rain) {
    drop.y += drop.speed * dt;
    drop.x += 46 * dt;
    if (drop.y > 560) {
      drop.y = -20;
      drop.x = (drop.x + 197) % 1280;
    }
  }
  game.gullX += 42 * dt;
  if (game.gullX > 1360) game.gullX = -120;
}

/** The hotspot at field point (x, y) in the current scene, or null. */
export function hotspotAt(game, x, y) {
  if (game.screen !== 'play') return null;
  const spots = hotspotsFor(game);
  for (let i = spots.length - 1; i >= 0; i -= 1) {
    const s = spots[i];
    if (x >= s.rect.x && x <= s.rect.x + s.rect.w && y >= s.rect.y && y <= s.rect.y + s.rect.h) {
      return s;
    }
  }
  return null;
}

/** Every clickable thing in the current scene, with its label and what it does. */
export function hotspotsFor(game) {
  const f = game.flags;
  const L = LAYOUT;
  if (game.scene === 'porch') {
    return [
      { id: 'cottageDoor', rect: L.porch.cottageDoor, label: 'Cottage door', run: () => { game.scene = 'cottage'; say(game, LINES.cottageDoor); } },
      { id: 'noticeBoard', rect: L.porch.noticeBoard, label: 'Notice board', run: () => say(game, LINES.board) },
      { id: 'cat', rect: L.porch.cat, label: 'Mackerel the cat', run: () => say(game, catLine(f)) },
      { id: 'boat', rect: L.porch.boat, label: 'The sea', run: () => say(game, LINES.boat) },
      {
        id: 'lighthouseDoor', rect: L.porch.lighthouseDoor,
        label: f.doorUnlocked ? 'Tower door (open)' : 'Tower door (locked)',
        run: () => {
          if (f.doorUnlocked) { game.scene = 'lamp'; say(game, LINES.doorOpen); }
          else if (game.selected === 'key') { f.doorUnlocked = true; game.selected = null; say(game, LINES.doorUnlocked); }
          else say(game, f.hasKey ? LINES.doorLocked : LINES.needKey);
        },
      },
    ];
  }
  if (game.scene === 'cottage') {
    return [
      {
        id: 'drawer', rect: L.cottage.drawer, label: 'Desk drawer',
        run: () => { if (!f.hasKey) take(game, 'key', LINES.drawerTake); else say(game, LINES.drawerEmpty); },
      },
      {
        id: 'shelf', rect: L.cottage.shelf, label: 'Shelf',
        run: () => { if (!f.hasOil) take(game, 'oil', LINES.shelfTake); else say(game, LINES.shelfEmpty); },
      },
      {
        id: 'mantel', rect: L.cottage.mantel, label: 'Mantel',
        run: () => { if (!f.hasMatches) take(game, 'matches', LINES.mantelTake); else say(game, LINES.mantelEmpty); },
      },
      { id: 'portrait', rect: L.cottage.portrait, label: 'Portrait', run: () => say(game, LINES.portrait) },
      { id: 'fireplace', rect: L.cottage.fireplace, label: 'Fireplace', run: () => say(game, LINES.fireplace) },
      { id: 'doorOut', rect: L.cottage.doorOut, label: 'Back to the porch', run: () => { game.scene = 'porch'; say(game, 'Rain, and the tower standing dark.'); } },
    ];
  }
  // lamp room — window first: it sits behind the lamp and the prisms, so it
  // must be tested last (hotspotAt checks this list in reverse).
  return [
    { id: 'window', rect: L.lamp.window, label: 'Window', run: () => say(game, f.lampLit ? LINES.windowLit : LINES.windowDark) },
    { id: 'stairs', rect: L.lamp.stairs, label: 'Stairs down', run: () => { game.scene = 'porch'; say(game, LINES.stairsDown); } },
    {
      id: 'prismLeft', rect: L.lamp.prismLeft, label: 'Left prism',
      run: () => turnPrism(game, 0),
    },
    {
      id: 'prismMid', rect: L.lamp.prismMid, label: 'Middle prism',
      run: () => turnPrism(game, 1),
    },
    {
      id: 'prismRight', rect: L.lamp.prismRight, label: 'Right prism',
      run: () => turnPrism(game, 2),
    },
    {
      id: 'reservoir', rect: L.lamp.reservoir, label: 'Oil reservoir',
      run: () => {
        if (f.lampLit) say(game, LINES.reservoirLit);
        else if (f.oilPoured) say(game, LINES.reservoirFull);
        else if (game.selected === 'oil') { f.oilPoured = true; game.selected = null; say(game, 'Oil glugs into the reservoir. It smells of whales and winter.'); }
        else say(game, LINES.reservoirDry);
      },
    },
    {
      id: 'lamp', rect: L.lamp.lamp, label: 'The great lamp',
      run: () => {
        if (f.lampLit) say(game, LINES.lampBurning);
        else if (!f.oilPoured) say(game, LINES.lampNoOil);
        else if (game.selected === 'matches') { f.lampLit = true; game.selected = null; say(game, LINES.lampLit); }
        else say(game, LINES.lampNeedsFlame);
      },
    },
  ];
}

function turnPrism(game, index) {
  const prism = game.prisms[index];
  if (!game.flags.lampLit) { say(game, LINES.prismDark); return; }
  prism.angle = (prism.angle + PRISM_STEP) % 360;
  if (game.prisms.every((p) => p.angle === p.target)) {
    game.flags.won = true;
    game.screen = 'ending';
    say(game, LINES.prismDone);
    try {
      const best = Number.parseInt(window.localStorage.getItem('lamplight.best-clicks') ?? '0', 10) || 0;
      if (best === 0 || game.clicks < best) window.localStorage.setItem('lamplight.best-clicks', String(game.clicks));
    } catch { /* storage can be off; the night still counts */ }
    return;
  }
  say(game, prism.angle === prism.target ? LINES.prismAligned : LINES.prismTurn);
}

/** A click at field point (x, y). Returns what happened, for the announcer. */
export function clickAt(game, x, y) {
  game.clicks += 1;
  if (game.screen === 'title') {
    game.screen = 'play';
    game.startedAt = game.elapsed;
    say(game, 'Rain on the shingles. The lamp is dark, and a ship is coming.');
    return 'start';
  }
  if (game.screen === 'ending') {
    return 'restart';
  }
  const spot = hotspotAt(game, x, y);
  if (spot) {
    if (game.selected && spot.id !== 'lamp' && spot.id !== 'reservoir' && spot.id !== 'lighthouseDoor') {
      game.selected = null;
      say(game, LINES.wrongItem);
      return 'wrong-item';
    }
    spot.run();
    return spot.id;
  }
  game.selected = null;
  return 'empty';
}

/** Click an inventory item to pick it up or put it back. */
export function clickItem(game, item) {
  game.clicks += 1;
  game.selected = game.selected === item ? null : item;
  return game.selected;
}
