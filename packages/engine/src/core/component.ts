import { error, info } from "@/utils/helpers";

/** Components are plain objects of properties for some behaviour with the `__id` field */
export type Component<C extends object> = C & { readonly __id: string };

/** Represents a component factory function */
export type ComponentFactory<A, R extends object> = (init: A) => R;

/** Store for component creation functions for adding components to entities during HMR */
export class ComponentFactoryRegistry {
  public static readonly instance = new ComponentFactoryRegistry();
  private readonly factories: Record<string, ComponentFactory<unknown, object>>;

  private constructor() {
    this.factories = {};
  }

  /** Registers a component factory method */
  register<A, R extends object>(componentId: string, factory: ComponentFactory<A, R>) {
    this.factories[componentId] = factory as never;
  }

  /** Returns a component factory method matching the given component id */
  get<C extends object>(componentId: string) {
    return this.factories[componentId] as ComponentFactory<unknown, C>;
  }
}

/** Registers a component factory function which is used to create component instances */
export function defineComponentFactory<A, C extends object>(
  id: string,
  factory: ComponentFactory<A, C>,
) {
  const wrappedFactory = Object.assign(
    (...[init]: A extends void ? [] : [init: A]) => {
      const data = factory(init as never);

      for (const [key, val] of Object.entries(data)) {
        if (!isSerializable(val)) {
          throw `"${id}" component: invalid value: ${key}`;
        }
      }

      return { ...data, __id: id };
    },
    { __id: id },
  );

  ComponentFactoryRegistry.instance.register(id, wrappedFactory as never);
  info(`registered "${id}" component`);
  return wrappedFactory;
}

/**
 * A component which adds identifying information to an entity. Instantiation requires an `id`
 * string and optional `description`, `tags` and `categories` fields
 */
export const metadata = defineComponentFactory(
  "__gamekit_metadata",
  (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
);

/** A component which adds a (x,y) position data and (r) rotation data to an entity */
export const transform = defineComponentFactory(
  "__gamekit_transform",
  (data?: { x?: number; y?: number; r?: number }) => ({
    x: data?.x ?? 0,
    y: data?.y ?? 0,
    r: data?.r ?? 0,
  }),
);

function isSerializable(value: unknown) {
  if (value === undefined || typeof value === "function" || typeof value === "symbol") {
    return false;
  }

  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return false;

    JSON.parse(serialized);
    return true;
  } catch (err) {
    error(err);
    return false;
  }
}
