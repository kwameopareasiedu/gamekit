import { GameKitConfig } from "@/cli/types";
import { Resolution, resolutions } from "@/core/settings";

let timeDelta = 0;
let resolution: Resolution = resolutions.hd;

/**
 * @internal Called by the app module to update the time delta
 * @param {number} dt Time delta (in seconds)
 */
export function setTimeDelta(dt: number) {
  timeDelta = dt;
}

/**
 * Returns the time since the last frame (in seconds)
 * @returns {number} The time delta in seconds
 */
export function getTimeDelta(): number {
  return timeDelta;
}

/**
 * @internal Called by the app module to update the resolution
 * @param {Resolution} res Screen resolution
 */
export function setResolution(res: Resolution) {
  resolution = res;
}

/**
 * Returns the set screen resolution
 * @returns {Resolution} The set resolution
 */
export function getResolution(): Resolution {
  return resolution;
}

/**
 * Type-helper function for defining the GameKit config object
 * @param {GameKitConfig} config The configuration object
 * @returns {GameKitConfig} The typed configuration object
 */
export function defineConfig(config: GameKitConfig): GameKitConfig {
  return config;
}

/**
 * Logs a debug message to the browser console. Debug messages won't show in production
 * @param {...unknown[]} data Message items to log
 */
export function debug(...data: unknown[]) {
  if (import.meta.env.DEV) console.log("debug:", ...data);
}

/**
 * Logs a message to the browser console
 * @param {...unknown[]} data Message items to log
 */
export function info(...data: unknown[]) {
  console.info("info:", ...data);
}

/**
 * Logs a warning message to the browser console
 * @param {...unknown[]} data Message items to log
 */
export function warn(...data: unknown[]) {
  console.warn("warn:", ...data);
}

/**
 * Logs an error message to the browser console
 * @param {...unknown[]} data Message items to log
 */
export function error(...data: unknown[]) {
  console.error("error:", ...data);
}

/**
 * Returns a promise which waits for at least `ms` milliseconds
 * @param {number} ms The number of milliseconds to wait
 * @returns {Promise} A promise which resolves after the set milliseconds
 */
export function delay(ms: number): Promise<unknown> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Checks if the `val` is not `null` and is not `undefined`
 * @param val The value to check
 * @returns {boolean} `true` if the value is not `null` or `undefined`
 */
export function defined<T>(val: T | null | undefined): val is NonNullable<T> {
  return val !== null && val !== undefined;
}

/**
 * Combines multiple CSS class names
 * @param {...unknown[]} classNames A list of class names to resolve and join
 * @returns {string} Combined CSS class name
 */
export function cn(...classNames: unknown[]): string {
  return classNames.filter((name) => !!name).join(" ");
}
