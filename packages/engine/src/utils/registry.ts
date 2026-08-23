/** A generic store for a value map which provides functions to register and retrieve items */
export class Registry<T> {
  private readonly values: Record<string, T>;

  public constructor() {
    this.values = {};
  }

  /** Registers a unique value */
  public register(id: string, value: T) {
    this.values[id] = value as never;
  }

  /** Returns a value matching the given id */
  public get(id: string) {
    return this.values[id] as T;
  }
}
