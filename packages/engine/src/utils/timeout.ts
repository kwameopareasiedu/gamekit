import { getTimeDelta } from "@/utils/helpers";
import { isPracticallyZero } from "@/utils/math";

/**
 * Timeout is a wrapper for a task function which executes after its timeout has elapsed.
 *
 * Timeout is preferred over the global {@link setTimeout} because it respects the engine lifecycle
 * phases and executes predictably.
 */
export interface Timeout {
  /** @internal Task function to execute after timeout elapses */
  readonly task: () => void | Promise<void>;
  /** @internal Remaining time before task is executed */
  timeoutSeconds: number;
  /** @internal Indicates whether the timeout has completed */
  completed: boolean;
}

/**
 * Cancels the timeout and prevents the {@link task} from being executed
 * @param {Timeout} timeout The timeout to cancel
 */
export function cancelTimeout(timeout: Timeout) {
  timeout.completed = true;
}

/**
 * @internal Creates a new timeout object
 * @param {number} timeoutMs The delay of the timeout
 * @param {() => void} task The function to execute after the delay
 */
export function createTimeout(timeoutMs: number, task: () => void) {
  const timeoutSeconds = timeoutMs / 1000;
  return { task, timeoutSeconds, completed: false } as Timeout;
}

/**
 * @internal Decrements the timeout's timeoutMs till it reaches 0, then invokes its task
 * @param {Timeout} timeout The timeout to update
 */
export async function updateTimeout(timeout: Timeout) {
  if (timeout.completed) return;

  timeout.timeoutSeconds = Math.max(0, timeout.timeoutSeconds - getTimeDelta());

  if (isPracticallyZero(timeout.timeoutSeconds)) {
    timeout.completed = true;
    await timeout.task();
  }
}
