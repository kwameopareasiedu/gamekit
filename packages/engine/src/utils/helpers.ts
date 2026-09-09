import { GameKitConfig } from "shared/gamekit-config";

export const FRAME_INTERVAL_MS = (1000 / 240) | 0;
export const MAX_FRAME_TIME_MS = 250;

/** Type-helper function for defining the GameKit config object */
export function defineConfig(config: GameKitConfig) {
  return config;
}

/** Logs a debug message to the browser console. Debug messages won't show in production */
export function debug(...data: unknown[]) {
  console.log("gamekit::debug", ...data);
}

/** Logs a message to the browser console */
export function info(...data: unknown[]) {
  console.info("gamekit::debug", ...data);
}

/** Logs a warning message to the browser console */
export function warn(...data: unknown[]) {
  console.warn("gamekit::debug", ...data);
}

/** Logs an error message to the browser console */
export function error(...data: unknown[]) {
  console.error("gamekit::debug", ...data);
}

/**  Returns a promise which waits for at least `ms` milliseconds*/
export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
