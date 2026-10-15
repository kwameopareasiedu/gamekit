import { GameKitConfig } from "shared/gamekit-config";

let timeDelta = 0;

/** @internal Called by the app module to update the time delta */
export function setTimeDelta(dt: number) {
  timeDelta = dt;
}

/** Returns the time (in seconds) since the last frame */
export function getTimeDelta() {
  return timeDelta;
}

/** Type-helper function for defining the GameKit config object */
export function defineConfig(config: GameKitConfig) {
  return config;
}

/** Logs a debug message to the browser console. Debug messages won't show in production */
export function debug(...data: unknown[]) {
  console.log("debug:", ...data);
}

/** Logs a message to the browser console */
export function info(...data: unknown[]) {
  console.info("info:", ...data);
}

/** Logs a warning message to the browser console */
export function warn(...data: unknown[]) {
  console.warn("warn:", ...data);
}

/** Logs an error message to the browser console */
export function error(...data: unknown[]) {
  console.error("error:", ...data);
}

/** Returns a promise which waits for at least `ms` milliseconds */
export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Returns true if the `val` is not `null` and is not `undefined` */
export function defined<T>(val: T | null | undefined): val is NonNullable<T> {
  return val !== null && val !== undefined;
}

/** Combines multiple CSS class names */
export function cn(...classNames: unknown[]) {
  return classNames.filter((name) => !!name).join(" ");
}
