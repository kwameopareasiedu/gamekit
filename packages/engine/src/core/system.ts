import { Entity } from "@/core/entity";
import { HmrAware } from "@/utils/types";
import { ComponentFactory } from "@/core/component";

export type SystemLifecycleFn<S> = (state: S, entities: Array<Entity>) => void;

/** Systems are processors for component data. Systems are essentially behaviour functions */
export interface System<S extends object> extends HmrAware {
  /** Priority index, determining order of execution */
  readonly priority?: number;
  /**
   * Entities with components matching these will be passed to the lifecycle methods.
   * If not specified or empty, all entities will be passed to the lifecycle methods
   */
  readonly componentFactories?: ComponentFactory<unknown, object>[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly __internal__createState?: () => S;
  /** Called **once** to initialize the system */
  readonly __internal__start?: SystemLifecycleFn<S>;
  /** Called (multiple times) every frame to update the system */
  readonly __internal__update?: SystemLifecycleFn<S>;
  /** Called every frame to render the system */
  readonly __internal__render?: SystemLifecycleFn<S>;
  /** Called after every frame to run cleanup before the next frame */
  readonly __internal__flush?: SystemLifecycleFn<S>;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly __internal__dispose?: SystemLifecycleFn<S>;
}

/** Registry to track system objects. Used during HMR reconciliation */
export const __internal__systemRegistry: Record<string, System<object>> = {};

/** Returns the unique archetype string of the system's components */
export function __internal__getSystemComponentArchetype(system: System<object>) {
  return system.componentFactories?.map((factory) => factory.__id)?.join(":") ?? "";
}

/** Creates and returns a system */
export function createSystem<S extends object>(args: {
  id: System<S>["__id"];
  /** Priority index, determining order of execution */
  priority?: System<S>["priority"];
  /**
   * Entities with components matching these will be passed to the lifecycle methods.
   * If not specified or empty, all entities will be passed to the lifecycle methods
   */
  componentFactories?: System<S>["componentFactories"];
  /** Creates the initial state for this system inside it's registered scene */
  createState?: System<S>["__internal__createState"];
  /** Called **once** to initialize the system */
  start?: System<S>["__internal__start"];
  /** Called (multiple times) every frame to update the system */
  update?: System<S>["__internal__update"];
  /** Called every frame to render the system */
  render?: System<S>["__internal__render"];
  /** Called after every frame to run cleanup before the next frame */
  flush?: System<S>["__internal__flush"];
  /** Called **once** to run cleanup when the scene is being disposed */
  dispose?: System<S>["__internal__dispose"];
}) {
  const system: System<S> = {
    componentFactories: args.componentFactories,
    __internal__createState: args.createState,
    __internal__start: args.start,
    __internal__update: args.update,
    __internal__render: args.render,
    __internal__flush: args.flush,
    __internal__dispose: args.dispose,
    priority: args.priority ?? 0,
    __id: args.id,
    __version: Date.now(),
  };

  __internal__systemRegistry[args.id] = system as never;
  return system;
}
