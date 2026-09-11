import { isEqual } from "lodash";
import { HmrAware } from "@/types/hmr-aware";

/** Components are plain objects that hold data for a system to implement an engine feature */
export type Component<C extends AnyObject> = C & { __hmrFields: (keyof C)[] } & HmrAware;

/** Represents a component factory function */
export type ComponentFactory<A, R extends AnyObject> = ((init: A) => R) & HmrAware;

/** Returns a component factory function which is used to create component instances */
export function createComponentFactory<C extends AnyObject, A = void>(
  type: string,
  factory: (init: A) => C,
  opts?: {
    requires?: ComponentFactory<never, object>[];
    hmrFields?: (keyof C)[];
  },
) {
  const hmrProps: HmrAware = { __id: type, __version: Date.now() };

  return Object.assign((...[init]: A extends void ? [] : [A | undefined]) => {
    const data = factory(init as never);

    if (!isEqual(data, JSON.parse(JSON.stringify(data))))
      throw new Error(`"${type}" component data must be serializable`);

    return {
      ...data,
      __id: type,
      __version: Date.now(),
      __requires: opts?.requires?.map((fac) => fac.__id),
      __hmrFields: opts?.hmrFields ?? ([] as (keyof C)[]),
    } satisfies Component<C>;
  }, hmrProps);
}

/** Computes the archetype string from a list of components or component factories */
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
