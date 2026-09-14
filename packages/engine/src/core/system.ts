import { Entity } from "@/core/entity";
import { ComponentFactory, computeComponentArchetype } from "@/core/component";
import { HmrAware } from "@/types/hmr-aware";

export type BaseSystemState = Record<string, Any>;

export interface SystemEvent<D> {
  readonly type: string;
  readonly data: D;
}

export interface SystemContext {
  /** Emits an event to the scene event queue */
  readonly emit: (type: string, data: Any) => void;
}

/** Systems are processors for component data. Systems are essentially behavior functions */
export interface System<S extends BaseSystemState> extends HmrAware {
  /** A unique key of the sorted system's component ids */
  readonly componentArchetype: string;
  /** Component ids to filter entities passed to the lifecycle functions */
  readonly componentIds?: string[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly createState?: () => S | Promise<S>;
  /** Called **once** to initialize the system */
  readonly start?: (state: S, entities: Array<Entity>, ctx: SystemContext) => void | Promise<void>;
  /** Called every frame to update the system */
  readonly update?: (state: S, entities: Array<Entity>, ctx: SystemContext) => void | Promise<void>;
  /** Called every frame to react to events generated in the update phase */
  readonly react?: (state: S, events: Record<string, SystemEvent<Any>[]>) => void | Promise<void>;
  /** Called every frame to render the system */
  readonly render?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called after every frame to run cleanup before the next frame */
  readonly flush?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: (state: S, entities: Array<Entity>) => void | Promise<void>;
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
    componentArchetype: computeComponentArchetype(args.componentFactories),
    createState: args.createState,
    start: args.start,
    update: args.update,
    react: args.react,
    render: args.render,
    flush: args.flush,
    dispose: args.dispose,
  };

  systemRegistry[args.id] = system as never;
  return system;
}
