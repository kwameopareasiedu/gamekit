import { HmrAware } from "@/types/shared";

/** Components are plain objects that hold data for a system to implement an engine feature */
export type Component<C extends object> = C & {
  /** @internal Indicates if the component instance is HMR aware */
  __hmr: boolean;
  /** @internal List of component `__id` required on a host entity */
  __requires: string[];
} & HmrAware;

/** The base arguments for a component factory */
export type BaseFactoryArgs = { hmr?: boolean };

/** Represents a component factory function */
export type ComponentFactory<A, R extends object> = ((args: A) => R) & HmrAware;

/** Returns a component factory function which is used to create component instances */
export function createComponentFactory<A extends void | object, C extends object>(
  type: string,
  factory: (args: A) => C,
  opts?: { requires?: ComponentFactory<never, object>[]; hmr?: boolean },
) {
  const hmrProps: HmrAware = { __id: type, __version: Date.now() };

  return Object.assign((args: A extends void ? void | BaseFactoryArgs : A & BaseFactoryArgs) => {
    const data = factory(args as never);
    const instanceHmr = (args as BaseFactoryArgs)?.hmr;

    return {
      ...data,
      __id: type,
      __version: Date.now(),
      __requires: opts?.requires?.map((fac) => fac.__id) ?? [],
      __hmr: instanceHmr ?? opts?.hmr ?? true,
    } satisfies Component<C> as Component<C>;
  }, hmrProps);
}

/** Computes the archetype string from an ordered list of components or component factories */
export function computeComponentArchetype(
  items?: Component<Any>[] | ComponentFactory<Any, never>[],
) {
  return (
    items
      ?.toSorted((c1, c2) => c2.__id.localeCompare(c1.__id))
      .map((c) => c.__id)
      .join(":") ?? ""
  );
}
