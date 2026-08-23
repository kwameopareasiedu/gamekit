import { FRAME_INTERVAL_MS, isPracticallyZero } from "@/utils/helpers";

/** Timeout is a wrapper for a task function which executes after its timeout has elapsed. */
export interface Timeout {
  readonly task: () => void;
  timeoutMs: number;
  completed: boolean;
}

/** Creates a new timeout object */
export function __internal__createTimeout(timeoutMs: number, task: () => void) {
  return { task, timeoutMs, completed: false } as Timeout;
}

/** Decrements the timeout's timeoutMs till it reaches 0, then invokes its task */
export function __internal__updateTimeout(timeout: Timeout) {
  if (timeout.completed) return;

  timeout.timeoutMs = Math.max(0, timeout.timeoutMs - FRAME_INTERVAL_MS);

  if (isPracticallyZero(timeout.timeoutMs)) {
    timeout.completed = true;
    timeout.task();
  }
}

/** Cancels the timeout and prevents the {@link task} from being executed */
export function cancelTimeout(timeout: Timeout) {
  timeout.completed = true;
}
