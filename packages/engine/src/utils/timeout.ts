import { getTimeDelta } from "@/utils/helpers";
import { isPracticallyZero } from "@/utils/math";

/** Timeout is a wrapper for a task function which executes after its timeout has elapsed. */
export interface Timeout {
  readonly task: () => void | Promise<void>;
  timeoutSeconds: number;
  completed: boolean;
}

/** Cancels the timeout and prevents the {@link task} from being executed */
export function cancelTimeout(timeout: Timeout) {
  timeout.completed = true;
}

/** @internal Creates a new timeout object */
export function createTimeout(timeoutMs: number, task: () => void) {
  const timeoutSeconds = timeoutMs * 1000;
  return { task, timeoutSeconds, completed: false } as Timeout;
}

/** @internal Decrements the timeout's timeoutMs till it reaches 0, then invokes its task */
export async function updateTimeout(timeout: Timeout) {
  if (timeout.completed) return;

  timeout.timeoutSeconds = Math.max(0, timeout.timeoutSeconds - getTimeDelta());

  if (isPracticallyZero(timeout.timeoutSeconds)) {
    timeout.completed = true;
    await timeout.task();
  }
}
