// input.js — keyboard, mouse and touch, folded into one small state
// the game loop can read. Pressed-this-frame keys are kept separate
// from held keys so E, M and friends fire exactly once per tap.

export const keys = new Set();
export const pressed = new Set();
export const pointer = { x: 0, y: 0, down: false, clicked: false, seen: false };

let canvas = null;

export function initInput(el) {
  canvas = el;
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
  });
  window.addEventListener("blur", () => {
    keys.clear();
    pointer.down = false;
  });

  const toCanvas = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * canvas.width,
      y: ((clientY - r.top) / r.height) * canvas.height,
    };
  };

  canvas.addEventListener("pointermove", (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.seen = true;
  });
  canvas.addEventListener("pointerdown", (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.clicked = true;
    pointer.seen = true;
    canvas.setPointerCapture(e.pointerId);
  });
  const release = () => { pointer.down = false; };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function endFrame() {
  pressed.clear();
  pointer.clicked = false;
}

export function wasPressed(...names) {
  return names.some((n) => pressed.has(n));
}

export function held(...names) {
  return names.some((n) => keys.has(n));
}

// Movement intent from WASD / arrows, normalised.
export function moveVector() {
  let x = 0;
  let y = 0;
  if (held("a", "arrowleft")) x -= 1;
  if (held("d", "arrowright")) x += 1;
  if (held("w", "arrowup")) y -= 1;
  if (held("s", "arrowdown")) y += 1;
  const len = Math.hypot(x, y);
  if (len > 0) { x /= len; y /= len; }
  return { x, y };
}
