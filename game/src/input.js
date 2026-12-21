// Keyboard, mouse and touch input. Held keys become pitch/bank/throttle
// intentions; taps and clicks are reported to the main loop as actions.

export function createInput(canvas, onAction, onTap) {
  const keys = new Set();
  let pointer = null;

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) onAction(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 720,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointer = toGameCoords(event);
    onTap(pointer.x, pointer.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer) pointer = toGameCoords(event);
  });
  const release = () => { pointer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    // Current flight intentions, each -1..1. ArrowUp climbs (casual stick),
    // ArrowDown dives; A/D bank as well; W/S work the throttle.
    intentions() {
      let pitch = 0;
      let bank = 0;
      let throttleDelta = 0;
      if (keys.has('arrowup')) pitch += 1;
      if (keys.has('arrowdown')) pitch -= 1;
      if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
      if (keys.has('arrowright') || keys.has('d')) bank += 1;
      if (keys.has('w')) throttleDelta += 1;
      if (keys.has('s')) throttleDelta -= 1;
      if (pointer) {
        // Touch or mouse held on the sky: steer toward the finger.
        bank = clamp((pointer.x - 640) / 330, -1, 1);
        pitch = clamp((400 - pointer.y) / 260, -1, 1);
      }
      return { pitch, bank, throttleDelta };
    },
  };
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
