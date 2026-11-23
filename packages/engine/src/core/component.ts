/** Components are plain objects containing data representing an entity feature */
export type Component<C extends object> = C & {
  /** @internal The name of the component */
  readonly __name: string;
  /** @internal A unique id of the component */
  readonly __id?: string;
  /** @internal List of component name dependencies required on a host entity */
  readonly __deps: string[];
  /** @internal Indicates that only a single instance is allowed on an entity. Default is true */
  readonly __singleton: boolean;
  /** @internal Indicates if the component should be updated during HMR */
  readonly __hmr: boolean;
};

/** The base arguments for a component factory */
export type BaseFactoryArgs = {
  /** A unique id of the component instance */
  readonly id?: string;
  /** Indicates if the component instance is HMR aware */
  readonly hmr?: boolean;
};

/** Represents a component factory function */
export type ComponentFactory<A, C extends object, S extends boolean> = ((args: A) => C) & {
  /** The name of the component factory */
  readonly __name: string;
  /**
   * Indicates that only a single instance is allowed on an entity
   * @default true
   */
  readonly __singleton: S;
};

/** @internal Separator in component archetype strings */
export const ARCHETYPE_SEPARATOR = "|||";

/**
 * Returns a component factory function which is used to create components
 * @param factoryArgs Component factory creation arguments
 * @returns A factory function to create component instances
 */
export function createComponentFactory<
  A extends void | object,
  C extends object,
  S extends boolean = true,
>(factoryArgs: {
  /** Unique name of the component factory */
  readonly name: string;
  /** Component data returning function */
  readonly get: (args: A) => C;
  /** Component factories this one depends on */
  readonly deps?: ComponentFactory<never, object, boolean>[];
  /**
   * Indicates that only a single instance is allowed on an entity
   * @default true
   */
  readonly singleton?: S;
  /** Indicates if the component instance is HMR aware */
  readonly hmr?: boolean;
}): ComponentFactory<A extends void ? void | BaseFactoryArgs : A & BaseFactoryArgs, C, S> {
  const name = factoryArgs.name;
  const singleton = factoryArgs.singleton ?? true;

  return Object.assign(
    (args: A extends void ? void | BaseFactoryArgs : A & BaseFactoryArgs) => {
      const data = factoryArgs.get(args as Any);
      // Component factory HMR config overrides component instance HMR
      const hmr = (args as BaseFactoryArgs)?.hmr ?? factoryArgs?.hmr ?? true;
      const deps = factoryArgs.deps?.map((fac) => fac.__name) ?? [];
      const id = (args as BaseFactoryArgs)?.id;

      return {
        ...data,
        __id: id,
        __name: name,
        __deps: deps,
        __hmr: hmr,
        __singleton: singleton,
      } as C;
    },
    {
      __name: name,
      __singleton: singleton,
    },
  ) as Any;
}

/**
 * @internal Computes the archetype string from the ordered list of components or component factories
 * @param {Component<Any>[] | ComponentFactory<Any, never>[]} [items] Optional list of component or factories
 * @returns {string} The computed archetype string
 */
export function computeComponentArchetype(
  items?: Component<object>[] | ComponentFactory<never, object, boolean>[],
): string {
  return (
    items
      ?.reduce((uniqueComponentNames, item) => {
        return !uniqueComponentNames.includes(item.__name)
          ? [...uniqueComponentNames, item.__name]
          : uniqueComponentNames;
      }, [] as string[])
      .toSorted((n1, n2) => n1.localeCompare(n2))
      .join(ARCHETYPE_SEPARATOR) ?? ""
  );
}

/**
 * Returns an internal attribute of a component
 * @param {Component} comp The component object
 * @param {"id" | "name"} attrName The internal attribute name
 * @returns {string} The specified internal attribute
 */
export function getComponentAttr<T extends "id" | "name">(
  comp: Component<Any>,
  attrName: T,
): T extends "id" ? string | undefined : string {
  switch (attrName) {
    case "id":
      return comp.__id;
    case "name":
      return comp.__name;
  }
}
