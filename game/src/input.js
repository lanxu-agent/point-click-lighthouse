// Pointer input only: mouse and touch, mapped from the page into the 1280x720
// field. Hovering a hotspot lights its label; clicking the inventory bar picks
// an item up or puts it back; clicking anywhere else asks the state what is
// there. Keyboard is not needed — the whole game is one finger, or one mouse.
import { INVENTORY_BAR } from './config.js';
import { clickAt, clickItem, createGame, hotspotAt } from './state.js';

/** The inventory slots, laid out the way the renderer draws them. */
export function itemSlotAt(game, x, y) {
  const bar = INVENTORY_BAR;
  if (y < bar.y + 10 || y > bar.y + 54) return null;
  let slotX = 96;
  for (const item of game.inventory) {
    if (x >= slotX && x <= slotX + 150) return item;
    slotX += 162;
  }
  return null;
}

/** Wire a canvas to a game. `onEvent` hears what happened, for the announcer. */
export function createInput(canvas, renderer, getGame, setGame, onEvent) {
  function fieldOf(event) {
    return renderer.toField(event.clientX, event.clientY);
  }

  function updateHover(event) {
    const game = getGame();
    if (game.screen !== 'play') { game.hover = null; return; }
    const { x, y } = fieldOf(event);
    game.hover = hotspotAt(game, x, y);
    canvas.style.cursor = game.hover ? 'pointer' : 'default';
  }

  canvas.addEventListener('pointermove', updateHover);

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    let game = getGame();
    const { x, y } = fieldOf(event);
    if (game.screen === 'play') {
      const item = itemSlotAt(game, x, y);
      if (item) {
        const selected = clickItem(game, item);
        onEvent(selected ? `Picked up the ${item}.` : 'Put it back.');
        return;
      }
    }
    const result = clickAt(game, x, y);
    if (result === 'restart') {
      game = createGame(game.seed);
      game.screen = 'play';
      setGame(game);
      onEvent('A new night. The lamp is dark, and a ship is coming.');
      return;
    }
    if (result === 'start') onEvent('Playing. The lamp is dark.');
    else if (result === 'wrong-item') onEvent(game.dialogue);
    else if (game.dialogue) onEvent(game.dialogue);
  });

  // Touch devices get no hover; a tap still works through pointerdown.
  canvas.addEventListener('pointerleave', () => {
    getGame().hover = null;
    canvas.style.cursor = 'default';
  });

  return { updateHover };
}
