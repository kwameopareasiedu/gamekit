/** Logs a message to the browser console */
export function info(...data: unknown[]) {
  console.log("gamekit:", ...data);
}

/** Logs a warning message to the browser console */
export function warn(...data: unknown[]) {
  console.warn("gamekit:", ...data);
}

/** Logs an error message to the browser console */
export function error(...data: unknown[]) {
  console.error("gamekit:", ...data);
}
