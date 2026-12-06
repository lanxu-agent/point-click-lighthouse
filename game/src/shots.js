// The screenshot scenes behind ?shot=start|play|end. Each one sets the night
// to a real state a player could reach — never a painted fake — then steps the
// ambient world forward a fixed number of times, so the same seed always
// gives the same frame.
import { STEP, stepGame } from './state.js';

const START_STEPS = 5 * 60;
const PLAY_STEPS = 8 * 60;
const END_STEPS = 10 * 60;

/** Set `game` to the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  if (name === 'play') {
    game.screen = 'play';
    game.scene = 'lamp';
    game.flags.hasKey = true;
    game.flags.hasOil = true;
    game.flags.hasMatches = true;
    game.flags.doorUnlocked = true;
    game.flags.oilPoured = true;
    game.inventory = ['key', 'oil', 'matches'];
    game.dialogue = 'The lamp room smells of oil and old storms.';
    game.dialogueUntil = 1e9;
    // One prism already faces the lamp; the other two still wait to be turned.
    game.prisms[0].angle = game.prisms[0].target;
    for (let i = 0; i < PLAY_STEPS; i += 1) stepGame(game, STEP);
    return { screen: 'play' };
  }
  if (name === 'end') {
    game.screen = 'ending';
    game.scene = 'lamp';
    game.flags.hasKey = true;
    game.flags.hasOil = true;
    game.flags.hasMatches = true;
    game.flags.doorUnlocked = true;
    game.flags.oilPoured = true;
    game.flags.lampLit = true;
    game.flags.won = true;
    game.inventory = ['key', 'oil', 'matches'];
    for (const prism of game.prisms) prism.angle = prism.target;
    game.clicks = 23;
    game.startedAt = 0;
    for (let i = 0; i < END_STEPS; i += 1) stepGame(game, STEP);
    return { screen: 'ending' };
  }
  // Any other name is the title: the porch in the rain, before the night begins.
  game.screen = 'title';
  game.scene = 'porch';
  for (let i = 0; i < START_STEPS; i += 1) stepGame(game, STEP);
  return { screen: 'title' };
}
