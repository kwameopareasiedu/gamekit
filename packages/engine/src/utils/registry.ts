/** A generic store for a value map which provides functions to register and retrieve items */
export class Registry<T> {
  private readonly values: Record<string, T>;

  public constructor() {
    this.values = {};
  }

  /** Registers a component factory method */
  public register(id: string, factory: T) {
    this.values[id] = factory as never;
  }

  /** Returns a component factory method matching the given component id */
  public get(id: string) {
    return this.values[id] as T;
  }
}
