import { info } from "@/utils/helpers";
import { Registry } from "@/utils/registry";
import { HmrAware } from "@/utils/types";
import { isEqual } from "lodash";

/** Components are plain objects of properties for some behaviour with the `__id` field */
export type Component<C extends object> = C & HmrAware;

/** Represents a component factory function */
export type ComponentFactory<A, R extends object> = ((init: A) => R) & HmrAware;

/** Registry to track component factory functions. Used during HMR */
export const __internal__componentFactoryRegistry = new Registry<
  ComponentFactory<unknown, object>
>();

/** Registers a component factory function which is used to create component instances */
export function createComponentFactory<A, C extends object>(type: string, factory: (init: A) => C) {
  const hmrProps: HmrAware = { __id: type, __type: "component", __version: Date.now() };

  const wrappedFactory = Object.assign((...[init]: A extends void ? [] : [A]) => {
    const data = factory(init as never);

    if (!isEqual(data, JSON.parse(JSON.stringify(data))))
      throw `"${type}" component data must be serializable`;

    return { ...data, ...hmrProps };
  }, hmrProps);

  __internal__componentFactoryRegistry.register(type, wrappedFactory as never);
  info(`registered "${type}" component`);
  return wrappedFactory;
}

/**
 * A component which adds identifying information to an entity. Instantiation requires an `id`
 * string and optional `description`, `tags` and `categories` fields
 */
export const metadata = createComponentFactory(
  "__internal__metadata",
  (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
);

/** A component which adds a position (x,y) and rotation (r) data to an entity */
export const transform = createComponentFactory(
  "__internal__transform",
  (data?: { x?: number; y?: number; r?: number }) => ({
    x: data?.x ?? 0,
    y: data?.y ?? 0,
    r: data?.r ?? 0,
  }),
);
