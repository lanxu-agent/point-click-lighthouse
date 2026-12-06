// Lamplight — a point-and-click lighthouse tale.
// Every tuning number, colour and line of writing in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The bar along the bottom holds the inventory; hotspots stay above it.
export const INVENTORY_BAR = { y: 656, height: 64 };
export const DIALOGUE_BOX = { x: 190, y: 548, width: 900, height: 92 };

export const SEED_DEFAULT = 1897;

/** Colours for the night: deep blues, warm lamp gold, cold rain grey. */
export const PALETTE = {
  backdrop: '#0b1020',
  skyNight: '#131a33',
  skyDawn: '#e8a56b',
  sea: '#16233d',
  seaLine: '#2b3f66',
  ground: '#1c2419',
  cottageWall: '#3a2f26',
  cottageRoof: '#241a12',
  towerStone: '#8d8578',
  towerTrim: '#5d564a',
  lampGlass: '#ffd97a',
  lampGlow: '#ffca55',
  flame: '#ffb52e',
  text: '#f2ead8',
  muted: '#9aa3b5',
  panel: '#10182b',
  panelEdge: '#33415e',
  accent: '#e8b34b',
  danger: '#d96a5f',
  ok: '#7fc98f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest-clicks) win is kept between visits, this browser only. */
export const BEST_KEY = 'lamplight.best-clicks';

/** The three lens prisms: each turns 90 degrees a click; these are the angles
 *  (in degrees, 0 = facet up, toward the lamp) that focus the beam. */
export const PRISMS = [
  { id: 'prism-left', label: 'Left prism', target: 0 },
  { id: 'prism-mid', label: 'Middle prism', target: 90 },
  { id: 'prism-right', label: 'Right prism', target: 180 },
];
export const PRISM_STEP = 90;

/** Story beats, in order, for the objective line at the top of the screen. */
export const OBJECTIVES = {
  start: 'The lamp is dark. Find a way into the lighthouse.',
  key: 'You hold the brass key. The lighthouse door waits.',
  inside: 'The lamp room is open. The reservoir is dry.',
  oil: 'Oil in the reservoir. Now it needs a flame.',
  lit: 'The lamp burns — but the beam scatters. Turn the prisms.',
  won: 'The beam sweeps the sea. The ship is safe.',
};

export const LINES = {
  title: 'LAMPLIGHT',
  subtitle: 'a point-and-click tale · storm night, 1897',
  howTo: 'Click to look, take and use. Click an item, then click where it belongs.',
  startPrompt: 'Click to begin the night',
  doorLocked: 'Locked. The lamp room is up the tower, and the lamp is dark.',
  doorUnlocked: 'The brass key turns with a rusty click. The tower door stands open.',
  doorOpen: 'The tower door is open. The lamp room waits above.',
  cottageDoor: 'Your cottage. Warm once; cold now.',
  board: 'NOTICE — "All ships keep clear of Gull Rock till the light is mended. — Harbourmaster"',
  boat: 'A ship’s lights, far off, drawing closer to the rocks.',
  gull: 'A gull screams over the surf and thinks better of landing.',
  drawerTake: 'In the drawer: the brass lighthouse key, cold as a coin.',
  drawerEmpty: 'The drawer holds only dust and an old tide table.',
  shelfTake: 'The oil can — half full, and half is enough.',
  shelfEmpty: 'The shelf holds jars of nails and a dead spider plant.',
  mantelTake: 'Matches, dry in their tin. Strike one carefully.',
  mantelEmpty: 'The mantel clock stopped at midnight, years ago.',
  portrait: 'The old keeper, your grandfather. "Keep the light," he used to say.',
  fireplace: 'Cold ash. There will be time for a fire after the lamp burns.',
  reservoirDry: 'The reservoir is dry as a bone. Oil first, then flame.',
  reservoirFull: 'The reservoir is full. It needs a flame now.',
  reservoirLit: 'The lamp burns steady and gold.',
  lampNoOil: 'Nothing to burn. The reservoir is empty.',
  lampNeedsFlame: 'Oil, yes — but no flame. Something to strike with.',
  lampLit: 'The wick catches! The lamp burns — but the beam scatters wild.',
  lampBurning: 'The flame is lit. The prisms throw the light everywhere but where it should go.',
  prismDark: 'The prisms sit dark and dull. They need the lamp burning first.',
  prismTurn: 'The prism clicks round a quarter-turn.',
  prismAligned: 'The prism settles — its bright facet faces the lamp.',
  prismDone: 'All three prisms face the lamp. The beam gathers, sharpens —',
  windowDark: 'Rain on the glass. Somewhere out there, a ship.',
  windowLit: 'Through the glass: the beam, sweeping the black water.',
  stairsDown: 'Down the spiral stair, back to the rain.',
  wrongItem: 'That doesn’t belong here.',
  needKey: 'It is locked. The key must be somewhere in the cottage.',
  endingTitle: 'DAWN',
  endingBody: 'The beam sweeps the sea, steady as a heartbeat. The ship turns for the harbour, and the first grey light comes up over Gull Rock. The light is kept.',
  endingAgain: 'Click to keep the light another night',
};

/** What the cat says, by how far the night has gone. */
export function catLine(flags) {
  if (flags.lampLit) return 'Mrrp. The light burns, but the beam is wild. Turn the prisms, keeper.';
  if (flags.hasOil && flags.hasMatches) return 'Oil and fire. The lamp room is up the tower, little keeper.';
  if (flags.hasKey) return 'You have the key. The door waits. I shall supervise from here.';
  return 'Mrrp. The lamp is dark, and the sea is hungry tonight.';
}
