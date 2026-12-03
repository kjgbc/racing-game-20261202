// Keyboard + mouse input: arrows/WASD to drive, Enter/Space to confirm,
// R to restart, M to toggle sound, 1/2 to pick a track on the menu.
export function createInput() {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by the game each frame
  const onKey = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  };
  const onUp = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.delete(k);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', () => keys.clear());
  return {
    get up() { return keys.has('ArrowUp') || keys.has('w'); },
    get down() { return keys.has('ArrowDown') || keys.has('s'); },
    get left() { return keys.has('ArrowLeft') || keys.has('a'); },
    get right() { return keys.has('ArrowRight') || keys.has('d'); },
    wasPressed(name) { return pressed.has(name); },
    consume(name) { return pressed.delete(name); },
    endFrame() { pressed.clear(); },
  };
}
