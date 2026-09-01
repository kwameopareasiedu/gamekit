import { GameKitConfig } from "shared/gamekit-config";

export const FRAME_INTERVAL_MS = (1000 / 240) | 0;
export const MAX_FRAME_TIME_MS = 250;
export const EPSILON = 1e-6;

/** Type-helper function for defining the GameKit config object */
export function defineConfig(config: GameKitConfig) {
  return config;
}

/** Logs a debug message to the browser console. Debug messages won't show in production */
export function debug(...data: unknown[]) {
  console.log("gamekit:", ...data);
}

/** Logs a message to the browser console */
export function info(...data: unknown[]) {
  console.info("gamekit:", ...data);
}

/** Logs a warning message to the browser console */
export function warn(...data: unknown[]) {
  console.warn("gamekit:", ...data);
}

/** Logs an error message to the browser console */
export function error(...data: unknown[]) {
  console.error("gamekit:", ...data);
}

/** Returns `true` if the given value is less than the engine's epsilon, else `false` */
export function isPracticallyZero(value: number) {
  return Math.abs(value) < EPSILON;
}

/** Clamps the `value` to a range if the `min` and `max */
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
