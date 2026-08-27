import { Entity } from "@/core/entity";
import { HmrAware } from "@/utils/types";
import { ComponentFactory } from "@/core/component";

export type BaseSystemState = Record<string, Any>;
export type SystemLifecycleFn<S> = (state: S, entities: Array<Entity>) => void | Promise<void>;

/** Systems are processors for component data. Systems are essentially behaviour functions */
export interface System<S extends BaseSystemState> extends HmrAware {
  /** Priority index, determining order of execution */
  readonly priority?: number;
  /**
   * Entities with components matching these will be passed to the lifecycle functions.
   * If not specified or empty, all entities will be passed to the lifecycle functions
   */
  readonly componentFactories?: ComponentFactory<unknown, object>[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly createState?: () => S | Promise<S>;
  /** Called **once** to initialize the system */
  readonly start?: SystemLifecycleFn<S>;
  /** Called (multiple times) every frame to update the system */
  readonly update?: SystemLifecycleFn<S>;
  /** Called every frame to render the system */
  readonly render?: SystemLifecycleFn<S>;
  /** Called after every frame to run cleanup before the next frame */
  readonly flush?: SystemLifecycleFn<S>;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: SystemLifecycleFn<S>;
}

/** Registry to track system objects. Used during HMR reconciliation */
export const __internal__systemRegistry: Record<string, System<BaseSystemState>> = {};

/** Returns the unique archetype string of the system's components */
export function __internal__getSystemComponentArchetype(system: System<BaseSystemState>) {
  return system.componentFactories?.map((factory) => factory.__id)?.join(":") ?? "";
}

/** Creates and returns a system */
export function createSystem<S extends BaseSystemState>(
  args: Omit<System<S>, keyof HmrAware> & { id: System<S>["__id"] },
) {
  const system: System<S> = {
    componentFactories: args.componentFactories,
    createState: args.createState,
    start: args.start,
    update: args.update,
    render: args.render,
    flush: args.flush,
    dispose: args.dispose,
    priority: args.priority ?? 0,
    __id: args.id,
    __version: Date.now(),
  };

  __internal__systemRegistry[args.id] = system as never;
  return system;
}
