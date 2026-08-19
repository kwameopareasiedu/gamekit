import { info } from "@/utils";

/**
 * {@link Application} is the heart of a GameKit program. A game or application must extend this
 * class to do anything with the engine.
 * <p>
 * It runs a fixed-step game update loop which protects against lag spikes. It also loads scenes,
 * schedule animations and timeouts and quit the running instance.
 * <p>
 * NB: <i>Use {@link Application#getInstance} to get the current instance from anywhere in your
 * project to access its methods.</i>
 */
export abstract class Application {
  public static frameIntervalMs = (1000 / 240) | 0;

  private static instance?: Application;

  public readonly name: string;

  private isRunning: boolean;
  private lastFrameTime: number;
  private frameTimeAccumulator: number;

  protected constructor(name: string) {
    Application.instance = this;
    info("created application instance");

    this.name = name;
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.frameTimeAccumulator = 0;
  }

  /** Returns the currently running {@link Application} instance */
  public static getInstance(): Application | undefined {
    return Application.instance;
  }

  /** Starts the {@link Application} game loop */
  public run() {
    this.start();

    if (this.isRunning) {
      requestAnimationFrame(this.frame.bind(this));
    }
  }

  /** Quits the current {@link Application} instance */
  public quit() {
    this.isRunning = false;
  }

  private frame() {
    try {
      const currentFrameTime = performance.now();
      const timeDiff = currentFrameTime - this.lastFrameTime;
      this.lastFrameTime = currentFrameTime;
      this.frameTimeAccumulator += timeDiff;

      while (this.frameTimeAccumulator >= Application.frameIntervalMs && this.isRunning) {
        this.frameTimeAccumulator -= Application.frameIntervalMs;
        // TODO: Freeze input
        this.update();
        // TODO: Unfreeze input
      }

      this.endFrame();
    } catch (err) {
      console.error(err);
    } finally {
      if (this.isRunning) {
        requestAnimationFrame(this.frame.bind(this));
      } else this.dispose();
    }
  }

  /** Sets up the {@link Application application} internals before starting the game loop */
  private start() {
    info("starting application");
    info("application started");
  }

  /** Called in each frame to update the current {@link Application} instance */
  private update() {}

  /** Called in each frame to render the current {@link Application} instance */
  private render() {}


  /** Runs cleanup code at the end of a frame */
  private endFrame() {}

  /** Runs cleanup code before exiting the current {@link Application} instance */
  private dispose() {
    info("disposing application");
    info("application disposed");
  }
}
