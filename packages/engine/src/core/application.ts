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
  private static instance?: Application;

  readonly name: string;

  protected constructor(name: string) {
    this.name = name;
  }

  /** Returns the current instance of {@link Application} */
  static getInstance(): Application | undefined {
    return Application.instance;
  }
}
