import { Scene } from "@/core/scene";
import { Entity } from "@/core/entity";

export type SystemLifecycleFn<S> = (scene: Scene, state: S, entities: Array<Entity>) => void;

/** Systems are processors for component data, essentially representing behaviour */
export interface System<S> {
  /** Unique id of this system */
  readonly id: string;
  /** Priority index, determining order of execution. Lower means higher priority */
  readonly priority?: number;
  /**
   * List of component ids for querying entities. Entities with all these component ids would be
   * passed to the system lifecycle methods.
   *
   * If not specified, all entities will be passed to the system lifecycle methods
   */
  readonly componentIds?: string[];
  /** Creates the initial state for this system inside it's registered scene */
  readonly createState?: () => S;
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

/**
 * Creates and registers a system object, returning it. The returned system object can be
 * registered to a {@link Scene} to activate it.
 */
export function defineSystem<S = unknown>(config: System<S>) {
  return Object.freeze({ ...config, priority: config.priority ?? 0 });
}
