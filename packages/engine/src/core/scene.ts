import { __internal__getSystemComponentArchetype, BaseSystemState, System } from "@/core/system";
import { Entity } from "@/core/entity";
import { scheduleTask } from "@/core/app";
import { info } from "@/utils/helpers";
import { __internal__updateTimeout, Timeout } from "@/utils/timeout";
import { __internal__applyDrawCalls } from "@/rendering/renderer";
import { fetchAsset } from "@/core/assets";

/** Scenes represents a logical part of your game (E.g. main menu, level) */
export interface Scene {
  readonly id: string;
  readonly entities: Entity[];
  readonly systems: Record<string, System<BaseSystemState>>;
  readonly assetPaths?: string[];
  readonly systemStates: Record<string, BaseSystemState>;
  archetypeEntities: Record<string, Entity[]>;
  assets: Record<string, string>;
  newTimeouts: Timeout[];
  timeouts: Timeout[];
}

/** Registry to track scene objects. Used during HMR reconciliation */
export const __internal__sceneRegistry: Record<string, Scene> = {};

/** Creates and returns a scene */
export function createScene(args: {
  id: string;
  entities: Entity[];
  systems: System<BaseSystemState>[];
  assetPaths?: string[];
}) {
  const uniqueSystems: Record<string, System<BaseSystemState>> = {};

  for (const system of args.systems) {
    if (uniqueSystems[system.__id]) {
      throw `duplicated system: "${system.__id}" in scene: ${args.id}`;
    } else uniqueSystems[system.__id] = system;
  }

  // Initialize all system states to empty objects
  const systemStates = args.systems.reduce(
    (states, system) => ({ ...states, [system.__id]: {} }),
    {} as Scene["systemStates"],
  );

  const scene: Scene = {
    id: args.id,
    entities: args.entities,
    systems: uniqueSystems,
    systemStates: systemStates,
    assetPaths: args.assetPaths,
    archetypeEntities: {},
    newTimeouts: [],
    timeouts: [],
    assets: {},
  };

  __internal__updateSceneArchetypeEntities(scene);

  __internal__sceneRegistry[args.id] = scene;

  return scene;
}

/** Adds a new entity to the scene */
export function addEntityToScene(scene: Scene, entity: Entity) {
  info(`adding entity: ${entity.__id} from scene: ${scene.id}`);

  scheduleTask(() => {
    scene.entities.push(entity);
    __internal__updateSceneArchetypeEntities(scene);
    info(`added entity: ${entity.__id} from scene: ${scene.id}`);
  });
}

/** Removes an entity from the scene */
export function removeEntityFromScene(scene: Scene, entity: Entity) {
  info(`removing entity: ${entity.__id} from scene: ${scene.id}`);

  scheduleTask(() => {
    scene.entities.splice(scene.entities.indexOf(entity, 1));
    __internal__updateSceneArchetypeEntities(scene);
    info(`removed entity: ${entity.__id} from scene: ${scene.id}`);
  });
}

/** Initializes a scene's systems */
export async function __internal__startScene(scene: Scene) {
  info(`starting scene: ${scene.id}`);

  if (scene.assetPaths) {
    await Promise.all(scene.assetPaths.map(fetchAsset));
    info(`fetched assets for scene: ${scene.id}`);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    // Populate system state with initial data from createState
    scene.systemStates[system.__id] = system.createState
      ? ((await system.createState()) ?? {})
      : {};

    if (system.start) {
      const [state, entities] = __internal__getSystemSceneData(system, scene);
      await system.start(state, entities);
    }
  }

  info(`started scene: ${scene.id}`);
}

/** Updates a scene's systems */
export async function __internal__updateScene(scene: Scene) {
  for (const timeout of scene.timeouts) {
    __internal__updateTimeout(timeout);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.update) {
      const [state, entities] = __internal__getSystemSceneData(system, scene);
      await system.update(state, entities);
    }
  }

  scene.timeouts = scene.timeouts.filter((timeout) => {
    return !timeout.completed;
  });
}

/** Renders a scene's systems */
export async function __internal__renderScene(scene: Scene) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.render) {
      const [state, entities] = __internal__getSystemSceneData(system, scene);
      await system.render(state, entities);
    }
  }

  __internal__applyDrawCalls();
}

/** Flushes a scene's systems at the end of a frame */
export async function __internal__flushScene(scene: Scene, hmrAvailable: boolean) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.flush) {
      const [state, entities] = __internal__getSystemSceneData(system, scene);
      await system.flush(state, entities);
    }
  }

  // To prevent concurrent modification errors, we add new timeouts
  // generated during this frame here, after the update phase
  scene.timeouts = [...scene.timeouts, ...scene.newTimeouts];
  scene.newTimeouts = [];

  if (hmrAvailable) {
    const newSceneSchema = __internal__sceneRegistry[scene.id];

    if (newSceneSchema) {
      const currentSystems = Object.values(scene.systems);
      const newSystems = Object.values(newSceneSchema.systems);

      for (const currentSystem of currentSystems) {
        if (newSystems.every((sys) => sys.__id !== currentSystem.__id)) {
          info(`removing system: ${currentSystem.__id} from scene: ${scene.id}`);

          const [state, entities] = __internal__getSystemSceneData(currentSystem, scene);
          currentSystem.dispose?.(state, entities);
          delete scene.systemStates[currentSystem.__id];
          delete scene.systems[currentSystem.__id];
        }
      }

      for (const newSystem of newSystems) {
        if (currentSystems.every((sys) => sys.__id !== newSystem.__id)) {
          info(`adding system: ${newSystem.__id} to scene: ${scene.id}`);

          scene.systems[newSystem.__id] = newSystem;
          scene.systemStates[newSystem.__id] = newSystem.createState?.() ?? {};

          __internal__updateSceneArchetypeEntities(scene);

          const [state, entities] = __internal__getSystemSceneData(newSystem, scene);
          newSystem.start?.(state, entities);
        }
      }

      for (const currentSystem of currentSystems) {
        for (const newSystem of newSystems) {
          if (
            currentSystem.__id === newSystem.__id &&
            currentSystem.__version !== newSystem.__version
          ) {
            info(`updating system: ${newSystem.__id} in scene: ${scene.id}`);

            const currentState = scene.systemStates[currentSystem.__id];
            const newState = newSystem.createState?.() ?? {};
            const mergedState = { ...newState, ...currentState };

            scene.systems[newSystem.__id] = newSystem;
            scene.systemStates[newSystem.__id] = mergedState;
            __internal__updateSceneArchetypeEntities(scene);
          }
        }
      }

      // TODO: Process HMR for entities and components
    }
  }
}

/** Disposes of a scene's systems */
export async function __internal__disposeScene(scene: Scene) {
  info(`disposing scene: ${scene.id}`);

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.dispose) {
      const [state, entities] = __internal__getSystemSceneData(system, scene);
      await system.dispose(state, entities);
    }
  }

  info(`disposed scene: ${scene.id}`);
}

/** Updates the archetype-to-entities map of a scene */
function __internal__updateSceneArchetypeEntities(scene: Scene) {
  scene.archetypeEntities = Object.values(scene.systems).reduce(
    (map, system) => {
      const componentArchetype = __internal__getSystemComponentArchetype(system);
      if (map[componentArchetype]) return map;

      const systemComponentIds = system.componentFactories?.map((factory) => factory.__id);
      const matchingEntities = scene.entities.filter((entity) => {
        return systemComponentIds && systemComponentIds.length > 0
          ? systemComponentIds.every((componentId) => componentId in entity.components)
          : true;
      });

      return { ...map, [componentArchetype]: matchingEntities };
    },
    {} as Scene["archetypeEntities"],
  );
}

/** Returns the system's state and entities from the given scene */
function __internal__getSystemSceneData(system: System<BaseSystemState>, scene: Scene) {
  const state = scene.systemStates[system.__id];
  const archetypeKey = __internal__getSystemComponentArchetype(system);
  const entities = scene.archetypeEntities[archetypeKey];

  return [state, entities] as const;
}
