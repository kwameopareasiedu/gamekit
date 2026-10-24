import { HmrAware } from "@/types/shared";

/** Components are plain objects that hold data for a system to implement an engine feature */
export type Component<C extends object> = C & { __hmr: boolean } & HmrAware;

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

    //    if (!serializable(data)) throw new Error(`"${type}" component data must be serializable`);

    return {
      ...data,
      __id: type,
      __version: Date.now(),
      __requires: opts?.requires?.map((fac) => fac.__id),
      __hmr: instanceHmr ?? opts?.hmr ?? true,
    } satisfies Component<C>;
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

///** @internal Determines whether an item is serializable */
//function serializable(item: unknown): boolean {
//  const type = Object.prototype.toString.call(item);
//
//  switch (type) {
//    case "[object Number]":
//    case "[object Boolean]":
//    case "[object String]":
//    case "[object Null]":
//    case "[object Undefined]":
//      return true;
//    case "[object Object]": {
//      const obj = item as Record<string, unknown>;
//      return Object.keys(obj!).every((key) => serializable(obj[key]));
//    }
//    case "[object Array]": {
//      const arr = item as unknown[];
//      return arr.every((arrItem) => serializable(arrItem));
//    }
//    default:
//      return false;
//  }
//}
