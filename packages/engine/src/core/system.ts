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
  /** Wait time between update calls in seconds */
  readonly updateInterval: number;
  /** A unique key of the sorted system's component ids */
  readonly componentArchetype: string;
  /** Component ids to filter entities passed to the lifecycle functions */
  readonly componentIds?: string[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly createState?: () => S;
  /** Called **once** to initialize the system */
  readonly start?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Called every frame to update the system */
  readonly update?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Called every frame to react to events generated in the update phase */
  readonly react?: (args: {
    state: S;
    entities: Array<Entity>;
    events: Record<string, SystemEvent<Any>[]>;
  }) => void | Promise<void>;
  /** Called every frame to render the system */
  readonly render?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Called after every frame to run cleanup before the next frame */
  readonly flush?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Countdown to next update tick */
  updateCountdown: number;
  /** Current state object */
  state: S;
}

/** Creates and returns a system */
export function createSystem<S extends BaseSystemState>(
  args: Pick<
    System<S>,
    "createState" | "start" | "update" | "react" | "render" | "flush" | "dispose"
  > & {
    /** Unique system id in scene */
    readonly id: System<S>["__id"];
    /** A unique key of the sorted system's component ids */
    readonly componentFactories?: ComponentFactory<never, object>[];
    /** Wait time between update calls in milliseconds (E.g. A value of 50 means update every 50ms) */
    readonly updateIntervalMs?: number;
  },
) {
  const updateInterval = 0.001 * Math.max(0, args.updateIntervalMs || 0);
  const initialState = args.createState?.() ?? ({} as S);

  const system: System<S> = {
    __id: args.id,
    __version: Date.now(),
    updateInterval: 0.001 * Math.max(0, args.updateIntervalMs || 0),
    componentIds: args.componentFactories?.map((factory) => factory.__id),
    componentArchetype: computeComponentArchetype(args.componentFactories),
    updateCountdown: updateInterval,
    createState: args.createState,
    state: initialState,
    start: args.start,
    update: args.update,
    react: args.react,
    render: args.render,
    flush: args.flush,
    dispose: args.dispose,
  };

  return system;
}
