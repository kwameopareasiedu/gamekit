import { System, SystemLifecycleFn } from "@/core/system";
import { Entity } from "@/core/entity";
import { scheduleTask } from "@/core/app";
import { info } from "@/utils/helpers";

/**
 * {@link Scene} represents a logical part of your game.
 *
 * This can be a main menu, or a level within your game.
 */
export class Scene {
  readonly label: string;
  private readonly entities: Entity[];
  private readonly systems: System<unknown>[];
  private readonly systemStates: Record<string, unknown>;
  private entityArchetypes: Record<string, Entity[]>;

  constructor(
    label: string,
    entities: Entity[],
    systems: System<unknown>[],
    systemStates?: Record<string, unknown>,
  ) {
    this.label = label;
    this.entities = entities;
    this.systems = systems;
    this.systemStates = systemStates ?? this.createSystemStates(systems);
    this.entityArchetypes = this.createEntityArchetypes(entities, systems);
  }

  /** Adds a new entity to the scene */
  addEntity(entity: Entity) {
    scheduleTask(() => {
      this.entities.push(entity);
      this.entityArchetypes = this.createEntityArchetypes(this.entities, this.systems);
    });
  }

  /** Removes an entity from the scene */
  removeEntity(entity: Entity) {
    scheduleTask(() => {
      this.entities.splice(this.entities.indexOf(entity, 1));
      this.entityArchetypes = this.createEntityArchetypes(this.entities, this.systems);
    });
  }

  /** **INTERNAL CALL**: Called once to initialize systems */
  __start() {
    info(`starting ${this.label} scene`);

    for (const system of this.systems) {
      this.executeSystemLifecycle(system, system.start);
    }

    info(`started ${this.label} scene`);
  }

  /** **INTERNAL CALL**: Called (multiple times) every frame to update systems */
  __update() {
    for (const system of this.systems) {
      this.executeSystemLifecycle(system, system.update);
    }
  }

  /** **INTERNAL CALL**: Called every frame to render systems */
  __render() {
    for (const system of this.systems) {
      this.executeSystemLifecycle(system, system.render);
    }
  }

  /** **INTERNAL CALL**: Called at the end of every frame to flush systems before the next frame */
  __flush() {
    for (const system of this.systems) {
      this.executeSystemLifecycle(system, system.flush);
    }
  }

  /** **INTERNAL CALL**: Called once to dispose of systems */
  __dispose() {
    info(`disposing ${this.label} scene`);

    for (const system of this.systems) {
      this.executeSystemLifecycle(system, system.dispose);
    }

    info(`disposed ${this.label} scene`);
  }

  private executeSystemLifecycle(
    system: System<unknown>,
    lifecycleFn?: SystemLifecycleFn<unknown>,
  ) {
    if (!lifecycleFn) return;

    const state = this.systemStates[system.id];
    const archetypeKey = system.componentIds?.join(":") ?? "";
    const entities = this.entityArchetypes[archetypeKey];

    lifecycleFn(this, state, entities);
  }

  private createSystemStates(systems: System<unknown>[]) {
    return systems.reduce(
      (states, sys) => (sys.createState ? { ...states, [sys.id]: sys.createState() } : states),
      {} as Scene["systemStates"],
    );
  }

  private createEntityArchetypes(entities: Entity[], systems: System<unknown>[]) {
    return systems.reduce(
      (archetypes, system) => {
        const key = system.componentIds?.join(":") ?? "";

        const matchingEntities = entities.filter((entity) => {
          return system.componentIds && system.componentIds.length > 0
            ? system.componentIds.every((componentId) => componentId in entity.components)
            : true;
        });

        return { ...archetypes, [key]: [...matchingEntities] };
      },
      {} as Scene["entityArchetypes"],
    );
  }
}
