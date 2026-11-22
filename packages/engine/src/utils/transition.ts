import { getTimeDelta } from "@/utils/helpers";
import { clamp } from "@/utils/math";

/** A transition state  */
export type TransitionState = "idle" | "started" | "paused" | "stopped";

/** Represents how a transition behaves when it reaches its end */
export type TransitionMode = "none" | "restart" | "alternate";

/** A custom curve function for a transition's value */
export type TransitionCurve = (value: number) => number;

/** Transition animates a value from 0 to 1 over a duration following a curve function */
export interface Transition {
  /** Internal value of a transition */
  value: number;
  /** Current transition state */
  state: TransitionState;
  /** Rate of value change, computed from duration */
  rate: number;
  /** Current transition mode */
  readonly mode: TransitionMode;
  /** Custom curve to transform the transition's value */
  readonly curve: TransitionCurve;
  /** Callback for state change to start */
  readonly onstart?: () => void;
  /** Callback for state change to pause */
  readonly onpause?: () => void;
  /** Callback for state change to stop */
  readonly onstop?: () => void;
  /** Callback for state change to restart */
  readonly onrestart?: () => void;
  /** Callback for state change to reverse */
  readonly onreverse?: () => void;
  /** Callback for value changes */
  readonly onvalue?: (value: number) => void;
}

const C1 = 1.70158;
const C3 = C1 + 1;
const C2 = C1 * 1.525;
const C4 = (2 * Math.PI) / 3;
const C5 = (2 * Math.PI) / 4.5;
const N1 = 7.5625;
const D1 = 2.75;

/**
 * @internal Creates a new transition object
 * @param {number} durationMs The duration of the transition in milliseconds
 * @param [opts] Additional create transition options
 * @returns {Transition} The newly created transition object
 */
export function createTransition(
  durationMs: number,
  opts?: {
    /** A custom curve function to control the behavior of the transition */
    curve?: TransitionCurve;
    /** Determines how the transition behaves when it reaches its send */
    mode?: TransitionMode;
    /** Callback for state change to start */
    onstart?: () => void;
    /** Callback for state change to pause */
    onpause?: () => void;
    /** Callback for state change to stop */
    onstop?: () => void;
    /** Callback for state change to restart */
    onrestart?: () => void;
    /** Callback for state change to reverse */
    onreverse?: () => void;
    /** Callback for when the transition value changes */
    onvalue?: Transition["onvalue"];
  },
): Transition {
  const durationSeconds = durationMs / 1000;
  const rate = 1.0 / durationSeconds;

  return {
    value: 0,
    state: "started",
    rate: rate,
    mode: opts?.mode ?? "none",
    curve: opts?.curve ?? LINEAR,
    onstart: opts?.onstart,
    onpause: opts?.onpause,
    onstop: opts?.onstop,
    onrestart: opts?.onrestart,
    onreverse: opts?.onreverse,
    onvalue: opts?.onvalue,
  } satisfies Transition as Transition;
}

/**
 * Returns the value of a transition
 * @param {Transition} transition The target transition
 * @returns {number} The current transition value
 */
export function getTransitionValue(transition: Transition): number {
  return transition.curve ? transition.curve(transition.value) : transition.value;
}

/**
 * Returns the state of a transition
 * @param {Transition} transition The target transition
 * @returns {TransitionState} The current transition state
 */
export function getTransitionState(transition: Transition): TransitionState {
  return transition.state;
}

/**
 * Starts/Resumes the transition
 * @param {Transition} transition The target transition
 */
export function startTransition(transition: Transition) {
  transition.state = "started";
  transition.onstart?.();
}

/**
 * Pauses the transition
 * @param {Transition} transition The target transition
 */
export function pauseTransition(transition: Transition) {
  transition.state = "paused";
  transition.onpause?.();
}

/**
 * Stops the transition
 * @param {Transition} transition The target transition
 */
export function stopTransition(transition: Transition) {
  transition.state = "stopped";
  transition.onstop?.();
}

/**
 * @internal Updates the transition's value
 * @param {Transition} transition The target transition
 */
export function updateTransition(transition: Transition) {
  if (transition.state !== "started") return;

  const incr = transition.rate * getTimeDelta();
  transition.value = clamp(transition.value + incr, 0, 1);

  transition.onvalue?.(getTransitionValue(transition));

  if (
    (transition.value === 1 && transition.rate > 0) ||
    (transition.value === 0 && transition.rate < 0)
  ) {
    switch (transition.mode) {
      case "none":
        stopTransition(transition);
        break;
      case "restart":
        transition.value = 0;
        transition.onrestart?.();
        break;
      case "alternate":
        transition.rate *= -1;
        transition.onreverse?.();
        break;
    }
  }
}

/** A linear transition curve function */
export const LINEAR: TransitionCurve = (value) => value;

/** An ease-in-sine transition curve function */
export const EASE_IN_SINE: TransitionCurve = (value) => {
  return 1 - Math.cos((value * Math.PI) / 2);
};

/** An ease-out-sine transition curve function */
export const EASE_OUT_SINE: TransitionCurve = (value) => {
  return Math.sin((value * Math.PI) / 2);
};

/** An ease-in-out_sine transition curve function */
export const EASE_IN_OUT_SINE: TransitionCurve = (value) => {
  return -(Math.cos(Math.PI * value) - 1) / 2;
};

/** An ease-in-quad transition curve function */
export const EASE_IN_QUAD: TransitionCurve = (value) => {
  return value * value;
};

/** An ease-out-quad transition curve function */
export const EASE_OUT_QUAD: TransitionCurve = (value) => {
  return 1 - (1 - value) * (1 - value);
};

/** An ease-in-out-quad transition curve function */
export const EASE_IN_OUT_QUAD: TransitionCurve = (value) => {
  return value < 0.5 ? 2 * value * value : 1 - Math.pow(-2 * value + 2, 2) / 2;
};

/** An ease-in-cubic transition curve function */
export const EASE_IN_CUBIC: TransitionCurve = (value) => {
  return value * value * value;
};

/** An ease-out-cubic transition curve function */
export const EASE_OUT_CUBIC: TransitionCurve = (value) => {
  return 1 - Math.pow(1 - value, 3);
};

/** An ease-in-out-cubic transition curve function */
export const EASE_IN_OUT_CUBIC: TransitionCurve = (value) => {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
};

/** An ease-in-expo transition curve function */
export const EASE_IN_EXPO: TransitionCurve = (value) => {
  return value == 0 ? 0 : Math.pow(2, 10 * value - 10);
};

/** An ease-out-expo transition curve function */
export const EASE_OUT_EXPO: TransitionCurve = (value) => {
  return value == 1 ? 1 : 1 - Math.pow(2, -10 * value);
};

/** An ease-in-out-expo transition curve function */
export const EASE_IN_OUT_EXPO: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : value < 0.5
        ? Math.pow(2, 20 * value - 10) / 2
        : (2 - Math.pow(2, -20 * value + 10)) / 2;
};

/** An ease-in-back transition curve function */
export const EASE_IN_BACK: TransitionCurve = (value) => {
  return C3 * value * value * value - C1 * value * value;
};

/** An ease-out-back transition curve function */
export const EASE_OUT_BACK: TransitionCurve = (value) => {
  return 1 + C3 * Math.pow(value - 1, 3) + C1 * Math.pow(value - 1, 2);
};

/** An ease-in-out-back transition curve function */
export const EASE_IN_OUT_BACK: TransitionCurve = (value) => {
  return value < 0.5
    ? (Math.pow(2 * value, 2) * ((C2 + 1) * 2 * value - C2)) / 2
    : (Math.pow(2 * value - 2, 2) * ((C2 + 1) * (value * 2 - 2) + C2) + 2) / 2;
};

/** An ease-in-elastic transition curve function */
export const EASE_IN_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : -Math.pow(2, 10 * value - 10) * Math.sin((value * 10 - 10.75) * C4);
};

/** An ease-out-elastic transition curve function */
export const EASE_OUT_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : Math.pow(2, -10 * value) * Math.sin((value * 10 - 0.75) * C4) + 1;
};

/** An ease-in-out-elastic transition curve function */
export const EASE_IN_OUT_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : value < 0.5
        ? -(Math.pow(2, 20 * value - 10) * Math.sin((20 * value - 11.125) * C5)) / 2
        : (Math.pow(2, -20 * value + 10) * Math.sin((20 * value - 11.125) * C5)) / 2 + 1;
};

/** An ease-out-bounce transition curve function */
export const EASE_OUT_BOUNCE: TransitionCurve = (value) => {
  return value < 1 / D1
    ? N1 * value * value
    : value < 2 / D1
      ? N1 * (value -= 1.5 / D1) * value + 0.75
      : value < 2.5 / D1
        ? N1 * (value -= 2.25 / D1) * value + 0.9375
        : N1 * (value -= 2.625 / D1) * value + 0.984375;
};

/** An ease-in-bounce transition curve function */
export const EASE_IN_BOUNCE: TransitionCurve = (value) => {
  return 1 - EASE_OUT_BOUNCE(1 - value);
};

/** An ease-in-out-bounce transition curve function */
export const EASE_IN_OUT_BOUNCE: TransitionCurve = (value) => {
  return value < 0.5
    ? (1 - EASE_OUT_BOUNCE(1 - 2 * value)) / 2
    : (1 + EASE_OUT_BOUNCE(2 * value - 1)) / 2;
};
