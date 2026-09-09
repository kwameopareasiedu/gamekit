import { Entity } from "@/core/entity";
import { ComponentFactory } from "@/core/component";
import { HmrAware } from "@/types/hmr-aware";

export type BaseSystemState = Record<string, Any>;
export type SystemLifecycleFn<S> = (state: S, entities: Array<Entity>) => void | Promise<void>;

/** Systems are processors for component data. Systems are essentially behavior functions */
export interface System<S extends BaseSystemState> extends HmrAware {
  /** Priority index, determining order of execution */
  readonly priority?: number;
  /** A unique key of the sorted system's component ids */
  readonly componentArchetype: string;
  /** Component ids to filter entities passed to the lifecycle functions */
  readonly componentIds?: string[];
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

/** @internal Registry to track system objects. Used during HMR reconciliation */
export const systemRegistry: Record<string, System<BaseSystemState>> = {};

/** Creates and returns a system */
export function createSystem<S extends BaseSystemState>(
  args: Omit<System<S>, keyof HmrAware | "componentIds" | "componentArchetype"> & {
    readonly id: System<S>["__id"];
    readonly componentFactories?: ComponentFactory<never, object>[];
  },
) {
  const system: System<S> = {
    __id: args.id,
    __version: Date.now(),
    componentIds: args.componentFactories?.map((factory) => factory.__id),
    componentArchetype:
      args.componentFactories
        ?.toSorted((fa, fb) => fb.__id.localeCompare(fa.__id))
        .map((fac) => fac.__id)
        .join(":") ?? "",
    createState: args.createState,
    start: args.start,
    update: args.update,
    render: args.render,
    flush: args.flush,
    dispose: args.dispose,
    priority: args.priority ?? 0,
  };

  systemRegistry[args.id] = system as never;
  return system;
}
