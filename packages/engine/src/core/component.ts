import { type HmrAware } from "@/utils/types";
import { isEqual } from "lodash";

/** Components are plain objects that hold data for a system to implement an engine feature */
export type Component<C extends object> = C & HmrAware;

/** Represents a component factory function */
export type ComponentFactory<A, R extends object> = ((init: A) => R) & HmrAware;

/** @internal Registry to track component factory functions. Used during HMR reconciliation */
export const componentFactoryRegistry: Record<string, ComponentFactory<unknown, object>> = {};

/** Registers a component factory function which is used to create component instances */
export function createComponentFactory<A, C extends object>(
  type: string,
  factory: (init: A) => C,
  opts?: { requires?: ComponentFactory<never, object>[] },
) {
  const hmrProps: HmrAware = { __id: type, __version: Date.now() };

  const wrappedFactory = Object.assign((...[init]: A extends void ? [] : [A]) => {
    const data = factory(init as never);

    if (!isEqual(data, JSON.parse(JSON.stringify(data))))
      throw `"${type}" component data must be serializable`;

    return { ...data, ...hmrProps, __requires: opts?.requires?.map((fac) => fac.__id) };
  }, hmrProps);

  componentFactoryRegistry[type] = wrappedFactory as never;
  return wrappedFactory;
}

