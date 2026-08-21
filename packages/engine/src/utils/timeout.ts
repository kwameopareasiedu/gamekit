import { FRAME_INTERVAL_MS, isPracticallyZero } from "@/utils/helpers";

/** Timeout executes a specified callback after its timeout has elapsed. */
export class Timeout {
  private readonly task: () => void;
  private timeoutMs: number;

  constructor(timeoutMs: number, action: () => void) {
    this.timeoutMs = timeoutMs;
    this._completed = false;
    this.task = action;
  }

  private _completed: boolean;

  /** Returns the completed status */
  public get completed() {
    return this._completed;
  }

  /** Cancels the timeout and prevents the {@link task} from being executed */
  public cancel() {
    this._completed = true;
  }

  /**
   * **INTERNAL CALL**: Called to update the timeout by decrementing its timeout till it reaches 0,
   * after which, then the {@link task} is invoked.
   */
  public __update() {
    if (this.completed) return;

    this.timeoutMs = Math.max(0, this.timeoutMs - FRAME_INTERVAL_MS);

    if (isPracticallyZero(this.timeoutMs)) {
      this._completed = true;
      this.task();
    }
  }
}
