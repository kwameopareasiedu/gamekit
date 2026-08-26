import { info } from "@/utils/helpers";

export const KEY_ENTER = "Enter";
export const KEY_TAB = "Tab";
export const KEY_SPACE = " ";
export const KEY_ESCAPE = "Escape";
export const KEY_BACK_SPACE = "Backspace";
export const KEY_DELETE = "Delete";
export const KEY_CAPS_LOCK = "CapsLock";
export const KEY_NUM_LOCK = "NumLock";
export const KEY_SCROLL_LOCK = "ScrollLock";

export const KEY_SHIFT = "Shift";
export const KEY_CONTROL = "Control";
export const KEY_ALT = "Alt";
export const KEY_ALT_GR = "AltGraph";
export const KEY_META = "Meta";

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

export const KEY_UP = "ArrowUp";
export const KEY_RIGHT = "ArrowRight";
export const KEY_DOWN = "ArrowDown";
export const KEY_LEFT = "ArrowLeft";
export const KEY_HOME = "Home";
export const KEY_END = "End";
export const KEY_INSERT = "Insert";
export const KEY_PAGE_UP = "PageUp";
export const KEY_PAGE_DOWN = "PageDown";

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

//export const BUTTON_NONE = MouseEvent.NOBUTTON;
export const BUTTON_LMB = 0;
export const BUTTON_RMB = 2;
export const BUTTON_MMB = 1;

/** Represent the state of a key or button */
interface InputState {
  down: boolean;
  hold: boolean;
  up: boolean;
}

const keyStates: Record<string, InputState> = {};
const buttonStates: Record<number, InputState> = {};
let frozen = false;

/** Returns `true` if a keyboard key has just been pressed, else `false` */
export function keyDown(key: string) {
  return keyStates[key]?.down;
}

/** Returns `true` if a keyboard key is being held down, else `false` */
export function keyHeld(key: string) {
  return keyStates[key]?.hold;
}

/** Returns `true` if a keyboard key has just been released, else `false` */
export function keyReleased(key: string) {
  return keyStates[key]?.up;
}

/** Returns `true` if a mouse button has just been pressed, else `false` */
export function buttonDown(button: number) {
  return buttonStates[button]?.down;
}

/** Returns `true` if a mouse button is being held down, else `false` */
export function buttonHeld(button: number) {
  return buttonStates[button]?.hold;
}

/** Returns `true` if a mouse button has just been released, else `false` */
export function buttonReleased(button: number) {
  return buttonStates[button]?.up;
}

/** Prevents window input events from affecting the current input state*/
export function __internal__freezeInputState() {
  frozen = true;
}

/** Resets all input states*/
export function __internal__resetInputState() {
  for (const key in keyStates) {
    const state = keyStates[key];
    state.down = state.up = false;
  }

  for (const button in buttonStates) {
    const state = buttonStates[button];
    state.down = state.up = false;
  }

  frozen = false;
}

/** Initializes the input module */
export function __internal__initInput() {
  window.removeEventListener("keydown", __internal__handleKeyEvent, true);
  window.removeEventListener("keyup", __internal__handleKeyEvent, true);
  window.removeEventListener("mousedown", __internal__handleMouseEvent, true);
  window.removeEventListener("mouseup", __internal__handleMouseEvent, true);

  window.addEventListener("keydown", __internal__handleKeyEvent, true);
  window.addEventListener("keyup", __internal__handleKeyEvent, true);
  window.addEventListener("mousedown", __internal__handleMouseEvent, true);
  window.addEventListener("mouseup", __internal__handleMouseEvent, true);

  info("initialized input module");
}

/** Window listener to handle keydown/keyup events */
function __internal__handleKeyEvent(e: KeyboardEvent) {
  if (frozen) return;

  const key = e.key.toUpperCase();

  if (!keyStates[key]) {
    keyStates[key] = { down: false, hold: false, up: false };
  }

  switch (e.type) {
    case "keydown":
      __internal__updateInputState(keyStates[key], true);
      break;
    case "keyup":
      __internal__updateInputState(keyStates[key], false);
      break;
  }
}

/** Window listener to handle mousedown/mouseup events */
function __internal__handleMouseEvent(e: MouseEvent) {
  if (frozen) return;

  const button = e.button;

  if (!buttonStates[button]) {
    buttonStates[button] = { down: false, hold: false, up: false };
  }

  switch (e.type) {
    case "mousedown":
      __internal__updateInputState(buttonStates[button], true);
      break;
    case "mouseup":
      __internal__updateInputState(buttonStates[button], false);
      break;
  }
}

/** Updates an input state depending on whether its corresponding key/button is being pressed */
function __internal__updateInputState(state: InputState, inputPressed: boolean) {
  state.down = !state.hold && inputPressed;
  state.up = state.hold && !inputPressed;
  state.hold = inputPressed;
}
