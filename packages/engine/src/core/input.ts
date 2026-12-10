import { debug, getResolution } from "@/utils/helpers";
import { clamp, Vector2 } from "@/utils/math";
import { getViewport } from "@/core/renderer";

export const KEY_ENTER = "ENTER";
export const KEY_TAB = "TAB";
export const KEY_SPACE = " ";
export const KEY_ESCAPE = "ESCAPE";
export const KEY_BACK_SPACE = "BACKSPACE";
export const KEY_DELETE = "DELETE";
export const KEY_CAPS_LOCK = "CAPSLOCK";
export const KEY_NUM_LOCK = "NUMLOCK";
export const KEY_SCROLL_LOCK = "SCROLLLOCK";

export const KEY_SHIFT = "SHIFT";
export const KEY_CONTROL = "CONTROL";
export const KEY_ALT = "ALT";
export const KEY_ALT_GR = "ALTGRAPH";
export const KEY_META = "META";

export const KEY_F1 = "F1";
export const KEY_F2 = "F2";
export const KEY_F3 = "F3";
export const KEY_F4 = "F4";
export const KEY_F5 = "F5";
export const KEY_F6 = "F6";
export const KEY_F7 = "F7";
export const KEY_F8 = "F8";
export const KEY_F9 = "F9";
export const KEY_F10 = "F10";
export const KEY_F11 = "F11";
export const KEY_F12 = "F12";

export const KEY_UP = "ARROWUP";
export const KEY_RIGHT = "ARROWRIGHT";
export const KEY_DOWN = "ARROWDOWN";
export const KEY_LEFT = "ARROWLEFT";
export const KEY_HOME = "HOME";
export const KEY_END = "END";
export const KEY_INSERT = "INSERT";
export const KEY_PAGE_UP = "PAGEUP";
export const KEY_PAGE_DOWN = "PAGEDOWN";

export const KEY_A = "A";
export const KEY_B = "B";
export const KEY_C = "C";
export const KEY_D = "D";
export const KEY_E = "E";
export const KEY_F = "F";
export const KEY_G = "G";
export const KEY_H = "H";
export const KEY_I = "I";
export const KEY_J = "J";
export const KEY_K = "K";
export const KEY_L = "L";
export const KEY_M = "M";
export const KEY_N = "N";
export const KEY_O = "O";
export const KEY_P = "P";
export const KEY_Q = "Q";
export const KEY_R = "R";
export const KEY_S = "S";
export const KEY_T = "T";
export const KEY_U = "U";
export const KEY_V = "V";
export const KEY_W = "W";
export const KEY_X = "X";
export const KEY_Y = "Y";
export const KEY_Z = "Z";

export const KEY_0 = "0";
export const KEY_1 = "1";
export const KEY_2 = "2";
export const KEY_3 = "3";
export const KEY_4 = "4";
export const KEY_5 = "5";
export const KEY_6 = "6";
export const KEY_7 = "7";
export const KEY_8 = "8";
export const KEY_9 = "9";

export const KEY_TILDE = "~";
export const KEY_BACK_TICK = "`";
export const KEY_EXCLAMATION = "!";
export const KEY_AT_SIGN = "@";
export const KEY_HASH = "#";
export const KEY_DOLLAR = "$";
export const KEY_PERCENT = "%";
export const KEY_CARET = "^";
export const KEY_AMPERSAND = "&";
export const KEY_ASTERISK = "*";
export const KEY_PAREN_OPEN = "(";
export const KEY_PAREN_CLOSE = ")";
export const KEY_MINUS = "-";
export const KEY_UNDERSCORE = "_";
export const KEY_EQUALS = "=";
export const KEY_PLUS = "+";
export const KEY_BRACKET_OPEN = "[";
export const KEY_BRACE_OPEN = "{";
export const KEY_BRACKET_CLOSE = "]";
export const KEY_BRACE_CLOSE = "}";
export const KEY_BACK_SLASH = "\\";
export const KEY_PIPE = "|";
export const KEY_SEMI_COLON = ";";
export const KEY_COLON = ":";
export const KEY_APOSTROPHE = "'";
export const KEY_QUOTE = '"';
export const KEY_COMMA = ",";
export const KEY_LESS_THAN = "<";
export const KEY_PERIOD = ".";
export const KEY_GREATER_THAN = ">";
export const KEY_SLASH = "/";
export const KEY_QUESTION_MARK = "?";

export const BUTTON_LMB = 0;
export const BUTTON_RMB = 2;
export const BUTTON_MMB = 1;

/** Represent the state of a key or button */
interface InputState {
  /** Indicates if the corresponding input has just been activated */
  down: boolean;
  /** Indicates if the corresponding input is held in its activated state */
  hold: boolean;
  /** Indicates if the corresponding input has just been deactivated */
  up: boolean;
}

const keyStates: Record<string, InputState> = {};
const buttonStates: Record<number, InputState> = {};
const mouseWindowPos: Vector2 = [0, 0];
const mousePos: Vector2 = [0, 0];
let mousePosChanged = false;
let frozen = false;

/**
 * Checks if a keyboard key has just been pressed
 * @param {string} key Target key code
 * @returns {boolean} `true` if a keyboard key has just been pressed, else `false`
 */
export function keyDown(key: string): boolean {
  return keyStates[key]?.down;
}

/**
 * Checks if a keyboard key is being held down
 * @param {string} key Target key code
 * @returns {boolean} `true` if a keyboard key is being held down, else `false`
 */
export function keyHeld(key: string): boolean {
  return keyStates[key]?.hold;
}

/**
 * Checks if a keyboard key has just been released
 * @param {string} key Target key code
 * @returns {boolean} `true` if a keyboard key has just been released, else `false`
 */
export function keyReleased(key: string): boolean {
  return keyStates[key]?.up;
}

/**
 * Checks if a mouse button has just been pressed
 * @param {string} button Target button index
 * @returns {boolean} `true` if a mouse button has just been pressed, else `false`
 */
export function buttonDown(button: number): boolean {
  return buttonStates[button]?.down;
}

/**
 * Checks if a mouse button is being held down
 * @param {string} button Target button index
 * @returns {boolean} `true` if a mouse button is being held down, else `false`
 */
export function buttonHeld(button: number): boolean {
  return buttonStates[button]?.hold;
}

/**
 * Checks if a mouse button has just been released
 * @param {string} button Target button index
 * @returns {boolean} `true` if a mouse button has just been released, else `false`
 */
export function buttonReleased(button: number): boolean {
  return buttonStates[button]?.up;
}

/**
 * Returns the mouse position relative to the viewport
 * @param {"viewport"|"viewport_norm"|"webgl"|"webgl_norm"} mode The coordinate mode (Default is `viewport`)
 * <p>
 * In `viewport` mode, (0, 0) is top-left of the viewport, `+x` is right and `+y` is down.
 * <p>
 * `viewport_norm` is the same as `viewport`, except position is normalized to a 0-1 range.
 * <p>
 * In `webgl` mode, (0, 0) is at the center of the viewport, `+x` is right and `+y` is up.
 * <p>
 * `webgl_norm` is the same as `webgl`, except position is normalized to a 0-1 range.
 * @returns {Vector2} The mouse position tuple
 */
export function getMousePosition(
  mode?: "viewport" | "viewport_norm" | "webgl" | "webgl_norm",
): Vector2 {
  mode ??= "viewport";

  const [vx, vy, vw, vh] = getViewport();
  mousePos[0] = mousePos[1] = 0;

  switch (mode) {
    case "viewport":
    case "viewport_norm": {
      mousePos[0] = clamp(mouseWindowPos[0] - vx, 0, vw);
      mousePos[1] = clamp(mouseWindowPos[1] - vy, 0, vh);

      if (mode === "viewport_norm") {
        mousePos[0] /= vw;
        mousePos[1] /= vh;
      }

      break;
    }
    case "webgl":
    case "webgl_norm": {
      const hvw = 0.5 * vw;
      const hvh = 0.5 * vh;
      mousePos[0] = clamp(mouseWindowPos[0] - vx - hvw, -hvw, hvw);
      mousePos[1] = clamp(-(mouseWindowPos[1] - vy - hvh), -hvh, hvh);

      if (mode === "webgl_norm") {
        mousePos[0] /= hvw;
        mousePos[1] /= hvh;
      }
      break;
    }
  }

  if (mode === "viewport" || mode === "webgl") {
    const [rw, rh] = getResolution();
    const sx = rw / vw;
    const sy = rh / vh;
    mousePos[0] *= sx;
    mousePos[1] *= sy;
  }

  return mousePos;
}

/**
 * Checks if the mouse has just been moved
 * @returns {boolean} `true` if the mouse has just been moved, else `false`
 */
export function mouseMoved(): boolean {
  return mousePosChanged;
}

/** @internal Prevents window input events from affecting the current input state */
export function freezeInputState() {
  frozen = true;
}

/** @internal Resets all input states*/
export function resetInputState() {
  for (const key in keyStates) {
    const state = keyStates[key];
    state.down = state.up = false;
  }

  for (const button in buttonStates) {
    const state = buttonStates[button];
    state.down = state.up = false;
  }

  mousePosChanged = false;
  frozen = false;
}

/** @internal Initializes the input module */
export function initInput() {
  debug("initializing input module");

  window.addEventListener("keydown", handleKeyEvent, true);
  window.addEventListener("keyup", handleKeyEvent, true);
  window.addEventListener("pointerdown", handlePointerEvent, true);
  window.addEventListener("pointerup", handlePointerEvent, true);
  window.addEventListener("pointermove", handlePointerMoved, true);

  debug("initialized input module");
}

/** @internal Disposes the input module */
export function disposeInput() {
  debug("disposing input module");

  window.removeEventListener("keydown", handleKeyEvent, true);
  window.removeEventListener("keyup", handleKeyEvent, true);
  window.removeEventListener("pointerdown", handlePointerEvent, true);
  window.removeEventListener("pointerup", handlePointerEvent, true);
  window.removeEventListener("pointermove", handlePointerMoved, true);

  debug("disposed input module");
}

/**
 * @internal Window listener to handle keydown/keyup events
 * @param {KeyboardEvent} e The keyboard event
 */
function handleKeyEvent(e: KeyboardEvent) {
  if (frozen) return;

  const key = e.key.toUpperCase();

  if (!keyStates[key]) {
    keyStates[key] = { down: false, hold: false, up: false };
  }

  switch (e.type) {
    case "keydown":
      updateInputState(keyStates[key], true);
      break;
    case "keyup":
      updateInputState(keyStates[key], false);
      break;
  }
}

/**
 * @internal Window listener to handle pointerdown/pointerup events
 * @param {MouseEvent} e The mouse event
 */
function handlePointerEvent(e: MouseEvent) {
  if (frozen) return;

  const button = e.button;

  if (!buttonStates[button]) {
    buttonStates[button] = { down: false, hold: false, up: false };
  }

  switch (e.type) {
    case "pointerdown":
      updateInputState(buttonStates[button], true);
      break;
    case "pointerup":
      updateInputState(buttonStates[button], false);
      break;
  }
}

/**
 * @internal Window listener to handle pointermove events
 * @param {MouseEvent} e The mouse event
 */
function handlePointerMoved(e: MouseEvent) {
  if (frozen) return;

  mouseWindowPos[0] = e.pageX;
  mouseWindowPos[1] = e.pageY;
  mousePosChanged = true;
}

/**
 * @internal Updates an input state depending on whether its corresponding key/button is being pressed
 * @param {InputState} state The target input state
 * @param {boolean} inputPressed Indicates whether the corresponding key/button is pressed
 */
function updateInputState(state: InputState, inputPressed: boolean) {
  state.down = !state.hold && inputPressed;
  state.up = state.hold && !inputPressed;
  state.hold = inputPressed;
}
