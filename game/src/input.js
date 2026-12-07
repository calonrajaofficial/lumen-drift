// Lumen Drift — input: keyboard, mouse and touch, all feeding the same
// action flags. Clicking the star map sets an autopilot beacon; the ship
// thrusts toward it until the pilot takes the stick again.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_INTERACT = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointer = { x: 0, y: 0, active: false };
  let autopilot = null;
  let clicked = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'Enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'Escape') actions |= ACTION_PAUSE;
    if (key === 'f') actions |= ACTION_SCAN;
    if (key === 'e') actions |= ACTION_INTERACT;
    if (key === 'm') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  function setPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, active: true };
  }

  canvas.addEventListener('pointerdown', (event) => {
    setPointer(event);
    clicked = true;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons > 0) setPointer(event);
  });
  canvas.addEventListener('pointerup', () => {
    pointer.active = false;
  });

  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0 && autopilot) {
      return { x: autopilot.x, y: autopilot.y, autopilot: true };
    }
    if (x !== 0 || y !== 0) autopilot = null;
    return { x, y, autopilot: false };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const was = clicked;
    clicked = false;
    return was ? { ...pointer } : null;
  }

  function setAutopilot(point) {
    autopilot = point;
  }

  function clearAutopilot() {
    autopilot = null;
  }

  return { direction, takeActions, takeClick, setAutopilot, clearAutopilot, pointer: () => pointer };
}
