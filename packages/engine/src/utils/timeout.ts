import { FRAME_INTERVAL_MS } from "@/utils/helpers";
import { isPracticallyZero } from "@/utils/math";

/** Timeout is a wrapper for a task function which executes after its timeout has elapsed. */
export interface Timeout {
  readonly task: () => void | Promise<void>;
  timeoutMs: number;
  completed: boolean;
}

/** Cancels the timeout and prevents the {@link task} from being executed */
export function cancelTimeout(timeout: Timeout) {
  timeout.completed = true;
}

/** @internal Creates a new timeout object */
export function createTimeout(timeoutMs: number, task: () => void) {
  return { task, timeoutMs, completed: false } as Timeout;
}

/** @internal Decrements the timeout's timeoutMs till it reaches 0, then invokes its task */
export async function updateTimeout(timeout: Timeout) {
  if (timeout.completed) return;

  timeout.timeoutMs = Math.max(0, timeout.timeoutMs - FRAME_INTERVAL_MS);

  if (isPracticallyZero(timeout.timeoutMs)) {
    timeout.completed = true;
    await timeout.task();
  }
}
