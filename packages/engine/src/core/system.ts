import { Entity } from "@/core/entity";
import { ComponentFactory, computeComponentArchetype } from "@/core/component";

import { HmrAware } from "@/types/shared";

export type BaseSystemState = Record<string, Any>;

/** Represents a system event instance */
export interface SystemEvent<D> {
  readonly type: string;
  readonly data: D;
}

/** @internal Built in system event names enum */
export enum NativeSystemEvent {
  ADD_ENTITY = "gamekit::add-entity",
  REMOVE_ENTITY = "gamekit::remove-entity",
}

/** Systems are processors for component data. Systems are essentially behavior functions */
export interface System<S extends BaseSystemState> extends HmrAware {
  /** Indicates the frames per update rate (E.g. A value of 5 means update every 5 frames) */
  readonly updateInterval: number;
  /** A unique key of the sorted system's component ids */
  readonly componentArchetype: string;
  /** Component ids to filter entities passed to the lifecycle functions */
  readonly componentIds?: string[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly createState?: () => S | Promise<S>;
  /** Called **once** to initialize the system */
  readonly start?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called every frame to update the system */
  readonly update?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called every frame to react to events generated in the update phase */
  readonly react?: (state: S, events: Record<string, SystemEvent<Any>[]>) => void | Promise<void>;
  /** Called every frame to render the system */
  readonly render?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called after every frame to run cleanup before the next frame */
  readonly flush?: (state: S, entities: Array<Entity>) => void | Promise<void>;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: (state: S, entities: Array<Entity>) => void | Promise<void>;
}

/** Creates and returns a system */
export function createSystem<S extends BaseSystemState>(
  args: Omit<
    System<S>,
    keyof HmrAware | "updateInterval" | "componentIds" | "componentArchetype"
  > & {
    /** Unique system id in scene */
    readonly id: System<S>["__id"];
    /** A unique key of the sorted system's component ids */
    readonly componentFactories?: ComponentFactory<never, object>[];
    /** Indicates the frames per update rate (E.g. A value of 5 means update every 5 frames) */
    readonly updateInterval?: number;
  },
) {
  const system: System<S> = {
    __id: args.id,
    __version: Date.now(),
    updateInterval: Math.max(1, args.updateInterval || 0),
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

  return system;
}
