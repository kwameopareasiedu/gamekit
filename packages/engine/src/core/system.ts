import { Entity } from "@/core/entity";
import { ComponentFactory, computeComponentArchetype } from "@/core/component";

/** Represent modes for the `update` system lifecycle function */
export type SystemUpdateMode = "pausable" | "always";

/** Represents a system event instance */
export interface SystemEvent<D> {
  /** Unique event type name */
  readonly type: string;
  /** Optional event data */
  readonly data: D;
}

/** Built-in system event names enum */
export enum DefaultSystemEvent {
  ADD_ENTITY = "gamekit::add-entity",
  REMOVE_ENTITY = "gamekit::remove-entity",
}

/** Systems implement behavior on entities which have required components */
export interface System<S extends object> {
  /** @internal The name of the system */
  readonly __name: string;
  /** @internal Wait time between update calls in seconds */
  readonly updateInterval: number;
  /** @internal The mode in which update is executed */
  readonly updateMode: `${SystemUpdateMode}`;
  /** @internal The system's component archetype */
  readonly componentArchetype: string;
  /** @internal Called to create the initial state for this system */
  readonly createState?: () => S;
  /** @internal Called **once** to initialize the system */
  readonly start?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** @internal Called every frame to update the system */
  readonly update?: (args: { state: S; entities: Array<Entity> }) => void;
  /** @internal Called every frame to react to events generated in the update phase */
  readonly react?: (args: {
    state: S;
    entities: Array<Entity>;
    events: Record<string, SystemEvent<Any>[]>;
  }) => void;
  /** @internal Called every frame to render the system */
  readonly render?: (args: { state: S; entities: Array<Entity> }) => void;
  /** @internal Called after every frame to run cleanup before the next frame */
  readonly flush?: (args: { state: S; entities: Array<Entity> }) => void;
  /** @internal Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** @internal Countdown to next update tick */
  updateCountdown: number;
  /** @internal Current state object */
  state: S;
}

/**
 * Creates a system
 * @param args System creation arguments
 * @returns {System} The newly created system
 */
export function createSystem<S extends object>(args: {
  /** Unique name of the system */
  readonly name: string;
  /** A list of components an entity must possess to be processed by this system */
  readonly deps?: ComponentFactory<never, object, boolean>[];
  /** Number of milliseconds to wait between update calls */
  readonly updateIntervalMs?: number;
  /** The mode in which update is executed */
  readonly updateMode?: SystemUpdateMode;
  /** Called to create the initial state for this system */
  readonly createState?: () => S;
  /** Called **once** to initialize the system */
  readonly start?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
  /** Called every frame to update the system */
  readonly update?: (args: { state: S; entities: Array<Entity> }) => void;
  /** A map of events to listen out for paired with their callback function */
  readonly react?: Record<string, (args: { data: Any; entities: Entity[]; state: S }) => void>;
  /** Called every frame to render the system */
  readonly render?: (args: { state: S; entities: Array<Entity> }) => void;
  /** Called after every frame to run cleanup before the next frame */
  readonly flush?: (args: { state: S; entities: Array<Entity> }) => void;
  /** Called **once** to run cleanup when the scene is being disposed */
  readonly dispose?: (args: { state: S; entities: Array<Entity> }) => void | Promise<void>;
}): System<S> {
  const reactFn = args.react
    ? ({ events, entities, state }: Parameters<NonNullable<System<S>["react"]>>[0]) => {
        for (const evtName in args.react) {
          const matchingEvents = evtName in events ? events[evtName] : null;

          if (matchingEvents) {
            const evtReactFn = args.react[evtName];

            for (const ev of matchingEvents) {
              evtReactFn({ data: ev.data, state, entities });
            }
          }
        }
      }
    : undefined;

  const updateInterval = 0.001 * Math.max(0, args.updateIntervalMs || 0);

  //noinspection UnnecessaryLocalVariableJS
  const system: System<S> = {
    __name: args.name,
    updateInterval: updateInterval,
    updateMode: args?.updateMode ?? "pausable",
    componentArchetype: computeComponentArchetype(args.deps),
    updateCountdown: updateInterval,
    createState: args.createState,
    state: {} as S,
    start: args.start,
    update: args.update,
    react: reactFn,
    render: args.render,
    flush: args.flush,
    dispose: args.dispose,
  };

  return system;
}
