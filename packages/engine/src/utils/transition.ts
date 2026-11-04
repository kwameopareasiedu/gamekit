import { getTimeDelta } from "@/utils/helpers";
import { clamp } from "@/utils/math";

/** Represents a transition state  */
export type TransitionState = "idle" | "started" | "paused" | "stopped";

/** Represents how a transition behaves when it reaches its end */
export type TransitionMode = "none" | "restart" | "alternate";

/** Represents a custom curve function for a transition's value */
export type TransitionCurve = (value: number) => number;

/** Transition animates a value from 0 to 1 over a duration following a curve function */
export interface Transition {
  /** @internal Internal value of a transition */
  value: number;
  /** @internal Current transition state */
  state: TransitionState;
  /** @internal Rate of value change, computed from duration */
  rate: number;
  /** @internal Current transition mode */
  readonly mode: TransitionMode;
  /** @internal Custom curve to transform the transition's value */
  readonly curve: TransitionCurve;
  /** @internal Callback for state changes */
  ontransition?: (state: TransitionState | "restarted" | "reversed") => void;
}

const C1 = 1.70158;
const C3 = C1 + 1;
const C2 = C1 * 1.525;
const C4 = (2 * Math.PI) / 3;
const C5 = (2 * Math.PI) / 4.5;
const N1 = 7.5625;
const D1 = 2.75;

/** @internal Creates a new timeout object */
export function createTransition(
  durationMs: number,
  opts?: {
    curve?: TransitionCurve;
    mode?: TransitionMode;
    ontransition?: Transition["ontransition"];
  },
) {
  const durationSeconds = durationMs / 1000;
  const rate = 1.0 / durationSeconds;

  return {
    value: 0,
    state: "started",
    rate: rate,
    mode: opts?.mode ?? "none",
    curve: opts?.curve ?? LINEAR,
    ontransition: opts?.ontransition,
  } satisfies Transition as Transition;
}

/** Returns the value of a transition */
export function getTransitionValue(transition: Transition) {
  return transition.curve ? transition.curve(transition.value) : transition.value;
}

/** Returns the state of a transition */
export function getTransitionState(transition: Transition) {
  return transition.state;
}

/** Starts/Resumes the transition */
export function startTransition(transition: Transition) {
  transition.state = "started";
  transition.ontransition?.("started");
}

/** Pauses the transition */
export function pauseTransition(transition: Transition) {
  transition.state = "paused";
  transition.ontransition?.("paused");
}

/** Stops the transition */
export function stopTransition(transition: Transition) {
  transition.state = "stopped";
  transition.ontransition?.("stopped");
}

/** @internal Updates the transition's value */
export function updateTransition(transition: Transition) {
  if (transition.state !== "started") return;

  const incr = transition.rate * getTimeDelta();
  transition.value = clamp(transition.value + incr, 0, 1);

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
        transition.ontransition?.("restarted");
        break;
      case "alternate":
        transition.rate *= -1;
        transition.ontransition?.("reversed");
        break;
    }
  }
}

export const LINEAR: TransitionCurve = (value) => value;

export const EASE_IN_SINE: TransitionCurve = (value) => {
  return 1 - Math.cos((value * Math.PI) / 2);
};

export const EASE_OUT_SINE: TransitionCurve = (value) => {
  return Math.sin((value * Math.PI) / 2);
};

export const EASE_IN_OUT_SINE: TransitionCurve = (value) => {
  return -(Math.cos(Math.PI * value) - 1) / 2;
};

export const EASE_IN_QUAD: TransitionCurve = (value) => {
  return value * value;
};

export const EASE_OUT_QUAD: TransitionCurve = (value) => {
  return 1 - (1 - value) * (1 - value);
};

export const EASE_IN_OUT_QUAD: TransitionCurve = (value) => {
  return value < 0.5 ? 2 * value * value : 1 - Math.pow(-2 * value + 2, 2) / 2;
};

export const EASE_IN_CUBIC: TransitionCurve = (value) => {
  return value * value * value;
};

export const EASE_OUT_CUBIC: TransitionCurve = (value) => {
  return 1 - Math.pow(1 - value, 3);
};

export const EASE_IN_OUT_CUBIC: TransitionCurve = (value) => {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
};

export const EASE_IN_EXPO: TransitionCurve = (value) => {
  return value == 0 ? 0 : Math.pow(2, 10 * value - 10);
};

export const EASE_OUT_EXPO: TransitionCurve = (value) => {
  return value == 1 ? 1 : 1 - Math.pow(2, -10 * value);
};

export const EASE_IN_OUT_EXPO: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : value < 0.5
        ? Math.pow(2, 20 * value - 10) / 2
        : (2 - Math.pow(2, -20 * value + 10)) / 2;
};

export const EASE_IN_BACK: TransitionCurve = (value) => {
  return C3 * value * value * value - C1 * value * value;
};

export const EASE_OUT_BACK: TransitionCurve = (value) => {
  return 1 + C3 * Math.pow(value - 1, 3) + C1 * Math.pow(value - 1, 2);
};

export const EASE_IN_OUT_BACK: TransitionCurve = (value) => {
  return value < 0.5
    ? (Math.pow(2 * value, 2) * ((C2 + 1) * 2 * value - C2)) / 2
    : (Math.pow(2 * value - 2, 2) * ((C2 + 1) * (value * 2 - 2) + C2) + 2) / 2;
};

export const EASE_IN_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : -Math.pow(2, 10 * value - 10) * Math.sin((value * 10 - 10.75) * C4);
};

export const EASE_OUT_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : Math.pow(2, -10 * value) * Math.sin((value * 10 - 0.75) * C4) + 1;
};

export const EASE_IN_OUT_ELASTIC: TransitionCurve = (value) => {
  return value == 0
    ? 0
    : value == 1
      ? 1
      : value < 0.5
        ? -(Math.pow(2, 20 * value - 10) * Math.sin((20 * value - 11.125) * C5)) / 2
        : (Math.pow(2, -20 * value + 10) * Math.sin((20 * value - 11.125) * C5)) / 2 + 1;
};

export const EASE_OUT_BOUNCE: TransitionCurve = (value) => {
  return value < 1 / D1
    ? N1 * value * value
    : value < 2 / D1
      ? N1 * (value -= 1.5 / D1) * value + 0.75
      : value < 2.5 / D1
        ? N1 * (value -= 2.25 / D1) * value + 0.9375
        : N1 * (value -= 2.625 / D1) * value + 0.984375;
};

export const EASE_IN_BOUNCE: TransitionCurve = (value) => {
  return 1 - EASE_OUT_BOUNCE(1 - value);
};

export const EASE_IN_OUT_BOUNCE: TransitionCurve = (value) => {
  return value < 0.5
    ? (1 - EASE_OUT_BOUNCE(1 - 2 * value)) / 2
    : (1 + EASE_OUT_BOUNCE(2 * value - 1)) / 2;
};
