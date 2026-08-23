import { System, SystemLifecycleFn } from "@/core/system";
import { Entity } from "@/core/entity";
import { scheduleTask } from "@/core/app";
import { info } from "@/utils/helpers";
import { Registry } from "@/utils/registry";

/**
 * {@link Scene} represents a logical part of your game.
 *
 * This can be a main menu, or a level within your game.
 */
export interface Scene {
  readonly label: string;
  readonly entities: Entity[];
  readonly systems: System<unknown>[];
  readonly systemStates: Record<string, unknown>;
  entityArchetypes: Record<string, Entity[]>;
}

/** Registry to track scene objects. Used during HMR */
export const __internal_sceneRegistry = new Registry<Scene>();

/** Creates and returns a scene */
export function createScene(
  label: string,
  entities: Entity[],
  systems: System<unknown>[],
  systemStates?: Record<string, unknown>,
) {
  const scene: Scene = {
    label: label,
    entities: entities,
    systems: systems,
    systemStates: systemStates ?? createSystemStates(systems),
    entityArchetypes: createEntityArchetypes(entities, systems),
  };

  __internal_sceneRegistry.register(label, scene);

  return scene;
}

/** Adds a new entity to the scene */
export function addEntityToScene(scene: Scene, entity: Entity) {
  scheduleTask(() => {
    scene.entities.push(entity);
    scene.entityArchetypes = createEntityArchetypes(scene.entities, scene.systems);
  });
}

/** Removes an entity from the scene */
export function removeEntityFromScene(scene: Scene, entity: Entity) {
  scheduleTask(() => {
    scene.entities.splice(scene.entities.indexOf(entity, 1));
    scene.entityArchetypes = createEntityArchetypes(scene.entities, scene.systems);
  });
}

/** Initializes a scene's systems */
export function __internal__startScene(scene: Scene) {
  info(`starting ${scene.label} scene`);

  for (const system of scene.systems) {
    executeSystemLifecycle(scene, system, scene.systemStates, scene.entityArchetypes, system.start);
  }

  info(`started ${scene.label} scene`);
}

/** Updates a scene's systems */
export function __internal__updateScene(scene: Scene) {
  for (const system of scene.systems) {
    executeSystemLifecycle(
      scene,
      system,
      scene.systemStates,
      scene.entityArchetypes,
      system.update,
    );
  }
}

/** Renders a scene's systems */
export function __internal__renderScene(scene: Scene) {
  for (const system of scene.systems) {
    executeSystemLifecycle(
      scene,
      system,
      scene.systemStates,
      scene.entityArchetypes,
      system.render,
    );
  }
}

/** Flushes a scene's systems at the end of a frame */
export function __internal__flushScene(scene: Scene) {
  for (const system of scene.systems) {
    executeSystemLifecycle(scene, system, scene.systemStates, scene.entityArchetypes, system.flush);
  }
}

/** Disposes of a scene's systems */
export function __internal__disposeScene(scene: Scene) {
  info(`disposing ${scene.label} scene`);

  for (const system of scene.systems) {
    executeSystemLifecycle(
      scene,
      system,
      scene.systemStates,
      scene.entityArchetypes,
      system.dispose,
    );
  }

  info(`disposed ${scene.label} scene`);
}

/** Returns a map of system id to states by calling `createState` on the system object */
function createSystemStates(systems: System<unknown>[]) {
  return systems.reduce(
    (states, sys) => (sys.createState ? { ...states, [sys.id]: sys.createState() } : states),
    {} as Scene["systemStates"],
  );
}

/** Returns a map of component archetypes to entity sub lists */
function createEntityArchetypes(entities: Entity[], systems: System<unknown>[]) {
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

/** Executes a system lifecycle function */
function executeSystemLifecycle<S>(
  scene: Scene,
  system: System<S>,
  systemStates: Record<string, S>,
  entityArchetypes: Record<string, Entity[]>,
  lifecycleFn?: SystemLifecycleFn<unknown>,
) {
  if (!lifecycleFn) return;

  const state = systemStates[system.id];
  const archetypeKey = system.componentIds?.join(":") ?? "";
  const entities = entityArchetypes[archetypeKey];

  lifecycleFn(scene, state, entities);
}
