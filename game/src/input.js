// Emberfall Hollow: input. Keyboard movement plus mouse clicks; every
// action also has a key, so the game plays fully without a mouse.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0,
    moveY: 0,
    clicked: null,
    // The last mouse position in canvas pixels, for hover hints.
    mouse: { x: 0, y: 0 },
    // One-shot action flags, consumed by the game loop each frame.
    pressed: new Set(),
  };

  const keyName = (e) => e.key.toLowerCase();

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = { x: e.clientX - r.left, y: e.clientY - r.top, button: e.button };
  });

  input.updateMove = () => {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    input.moveX = x / len;
    input.moveY = y / len;
  };

  input.consumePressed = (k) => {
    if (input.pressed.has(k)) {
      input.pressed.delete(k);
      return true;
    }
    return false;
  };

  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };

  input.endFrame = () => {
    input.pressed.clear();
  };

  return input;
}
