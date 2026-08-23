import { Scene } from "@/core/scene";
import { Entity } from "@/core/entity";
import { Registry } from "@/utils/registry";
import { HmrAware } from "@/utils/types";

export type SystemLifecycleFn<S> = (scene: Scene, state: S, entities: Array<Entity>) => void;

/** Systems are processors for component data. Systems are essentially behaviour functions */
export interface System<S> extends HmrAware {
  readonly __type: "system";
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

/** Registry to track system objects. Used during HMR */
export const __internal__componentFactoryRegistry = new Registry<System<unknown>>();

/** Creates and returns a system */
export function createSystem<S = unknown>(config: Omit<System<S>, keyof HmrAware>) {
  const system: System<S> = {
    ...config,
    priority: config.priority ?? 0,
    __id: config.id,
    __type: "system",
    __version: Date.now(),
  };

  __internal__componentFactoryRegistry.register(config.id, system as never);
  return system;
}
