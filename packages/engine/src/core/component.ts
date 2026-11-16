/** @internal Internal component props */
export interface InternalComponentProps {
  /** The name of the component */
  readonly __name: string;
  /** A unique id of the component */
  readonly __id?: string;
  /** Indicates if the component should be updated during HMR */
  readonly __hmr: boolean;
  /** List of component name dependencies required on a host entity */
  readonly __deps: string[];
  /** Indicates that only a single instance is allowed on a host entity */
  readonly __singleton: boolean;
}

/** Components are plain objects containing data representing an entity feature */
export type Component<C extends object> = C & InternalComponentProps;

/** The base arguments for a component factory */
export type BaseFactoryArgs = {
  /** A unique id of the component instance */
  readonly id?: string;
  /** Indicates if the component instance is HMR aware */
  readonly hmr?: boolean;
};

/** Represents a component returning function */
export type ComponentCreator<A, C extends object> = (args: A) => C;

/** Represents a component factory function */
export type ComponentFactory<A, C extends object> = ((args: A) => C) & { __name: string };

/**
 * Returns a component factory function which is used to create components
 * @param fargs Component factory creation arguments
 * @returns A factory function to create component instances
 */
export function createComponentFactory<A extends void | object, C extends object>(fargs: {
  /** Unique name of the component factory */
  readonly name: string;
  /** Component data returning function */
  readonly get: ComponentCreator<A, C>;
  /** Component factories this one depends on */
  readonly deps?: ComponentFactory<never, object>[];
  /** Indicates if the component instance is HMR aware */
  readonly hmr?: boolean;
  /** If true, an entity will throw an error if more than one component instance is present */
  readonly singleton?: boolean;
}) {
  const name = fargs.name;

  return Object.assign(
    (args: A extends void ? void | BaseFactoryArgs : A & BaseFactoryArgs) => {
      const data = fargs.get(args as never);
      // Component factory HMR config overrides component instance HMR
      const hmr = (args as BaseFactoryArgs)?.hmr ?? args?.hmr ?? true;
      const deps = fargs.deps?.map((fac) => fac.__name) ?? [];
      const singleton = fargs.singleton ?? false;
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
    { __name: name },
  );
}

/**
 * @internal Computes the archetype string from the ordered list of components or component factories
 * @param {Component<Any>[] | ComponentFactory<Any, never>[]} [items] Optional list of component or factories
 * @returns {string} The computed archetype string
 */
export function computeComponentArchetype(
  items?: Component<Any>[] | ComponentFactory<Any, never>[],
): string {
  return (
    items
      ?.toSorted((c1, c2) => c2.__name.localeCompare(c1.__name))
      .map((c) => c.__name)
      .join(":::") ?? ""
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
