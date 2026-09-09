import { BaseSystemState, getSystemComponentArchetype, System } from "@/core/system";
import { Entity, entityRegistry } from "@/core/entity";
import { scheduleTask } from "@/core/app";
import { debug } from "@/utils/helpers";
import { Timeout, updateTimeout } from "@/utils/timeout";
import { flushRenderer, getRendererInfo, setTextureAtlas } from "@/core/renderer";
import { downloadAsset, getAsset } from "@/core/assets";
import { createAtlas, TextureAtlas } from "@/utils/atlas";

/** Scenes represents a logical part of your game (E.g. main menu, level) */
export interface Scene {
  readonly id: string;
  readonly entities: Entity[];
  readonly systems: Record<string, System<BaseSystemState>>;
  readonly systemStates: Record<string, BaseSystemState>;
  readonly assetPaths?: string[];
  systemArchetypeEntities: Record<string, Entity[]>;
  assetAtlas: TextureAtlas;
  newTimeouts: Timeout[];
  timeouts: Timeout[];
}

/** @internal Registry to track scene objects. Used during HMR reconciliation */
export const sceneRegistry: Record<string, Scene> = {};

/** Creates and returns a scene */
export function createScene(args: {
  id: string;
  entities: Entity[];
  systems: System<Any>[];
  assetPaths?: string[];
}) {
  const uniqueSystems: Record<string, System<Any>> = {};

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
    systems: uniqueSystems as never,
    systemStates: systemStates,
    assetPaths: args.assetPaths,
    systemArchetypeEntities: {},
    assetAtlas: { info: {}, textures: [] },
    newTimeouts: [],
    timeouts: [],
  };

  updateSystemArchetypeEntities(scene);

  sceneRegistry[args.id] = scene;

  return scene;
}

/** Adds a new entity to the scene */
export function addEntityToScene(scene: Scene, entity: Entity) {
  debug(`adding entity: ${entity.__id} from scene: ${scene.id}`);

  scheduleTask(() => {
    scene.entities.push(entity);
    updateSystemArchetypeEntities(scene);
    debug(`added entity: ${entity.__id} from scene: ${scene.id}`);
  });
}

/** Removes an entity from the scene */
export function removeEntityFromScene(scene: Scene, entity: Entity) {
  debug(`removing entity: ${entity.__id} from scene: ${scene.id}`);

  scheduleTask(() => {
    scene.entities.splice(scene.entities.indexOf(entity, 1));
    updateSystemArchetypeEntities(scene);
    debug(`removed entity: ${entity.__id} from scene: ${scene.id}`);
  });
}

/** @internal Initializes a scene's systems */
export async function startScene(scene: Scene) {
  debug(`starting scene: ${scene.id}`);

  if (scene.assetPaths) {
    await Promise.all(scene.assetPaths.map(downloadAsset));
    debug(`fetched assets for scene: ${scene.id}`);

    const { maxTextureSize } = getRendererInfo();
    const assetImages = scene.assetPaths.map((path) => getAsset<HTMLImageElement>(path));

    scene.assetAtlas = createAtlas(assetImages, {
      width: maxTextureSize,
      height: maxTextureSize,
    });

    setTextureAtlas(scene.assetAtlas);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    // Populate system state with initial data from createState
    scene.systemStates[system.__id] = system.createState
      ? ((await system.createState()) ?? {})
      : {};

    if (system.start) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.start(state, entities);
    }
  }

  debug(`started scene: ${scene.id}`);
}

/** @internal Updates a scene's systems */
export async function updateScene(scene: Scene) {
  for (const timeout of scene.timeouts) {
    await updateTimeout(timeout);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.update) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.update(state, entities);
    }
  }

  scene.timeouts = scene.timeouts.filter((timeout) => {
    return !timeout.completed;
  });
}

/** @internal Renders a scene's systems */
export async function renderScene(scene: Scene) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.render) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.render(state, entities);
    }
  }

  flushRenderer();
}

/** @internal Flushes a scene's systems at the end of a frame */
export async function flushScene(scene: Scene, hmrAvailable: boolean) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.flush) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.flush(state, entities);
    }
  }

  // To prevent concurrent modification errors, we add new timeouts
  // generated during this frame here, after the update phase
  scene.timeouts = [...scene.timeouts, ...scene.newTimeouts];
  scene.newTimeouts = [];

  if (hmrAvailable) {
    const newSceneSchema = sceneRegistry[scene.id];

    if (newSceneSchema) {
      const currentSystems = Object.values(scene.systems);
      const newSystems = Object.values(newSceneSchema.systems);

      for (const currentSystem of currentSystems) {
        if (newSystems.every((sys) => sys.__id !== currentSystem.__id)) {
          debug(`removing system: ${currentSystem.__id} from scene: ${scene.id}`);

          const [state, entities] = getSystemSceneData(currentSystem, scene);
          currentSystem.dispose?.(state, entities);
          delete scene.systemStates[currentSystem.__id];
          delete scene.systems[currentSystem.__id];
        }
      }

      for (const newSystem of newSystems) {
        if (currentSystems.every((sys) => sys.__id !== newSystem.__id)) {
          debug(`adding system: ${newSystem.__id} to scene: ${scene.id}`);

          scene.systems[newSystem.__id] = newSystem;
          scene.systemStates[newSystem.__id] = newSystem.createState?.() ?? {};

          updateSystemArchetypeEntities(scene);

          const [state, entities] = getSystemSceneData(newSystem, scene);
          newSystem.start?.(state, entities);
        }
      }

      for (const currentSystem of currentSystems) {
        for (const updatedSystem of newSystems) {
          if (
            currentSystem.__id === updatedSystem.__id &&
            currentSystem.__version !== updatedSystem.__version
          ) {
            debug(`updating system: ${updatedSystem.__id} in scene: ${scene.id}`);

            const currentState = scene.systemStates[currentSystem.__id];
            const newState = updatedSystem.createState?.() ?? {};
            const mergedState = { ...newState, ...currentState };

            scene.systems[updatedSystem.__id] = updatedSystem;
            scene.systemStates[updatedSystem.__id] = mergedState;
            updateSystemArchetypeEntities(scene);
          }
        }
      }

      for (const entity of scene.entities) {
        const newEntity = entityRegistry[entity.__id];

        if (newEntity) {
          for (const compId in entity.components) {
            const currentComponent = entity.components[compId];
            const newComponent = newEntity.components[compId];

            if (currentComponent && !newComponent) {
              debug(`removing component: ${currentComponent.__id} from entity: ${entity.__id}`);
              delete entity.components[compId];
            } else if (!currentComponent && newComponent) {
              debug(`adding component: ${newComponent.__id} to entity: ${entity.__id}`);
              entity.components[compId] = { ...newComponent };
            } else if (currentComponent && newComponent) {
              debug(`updating component: ${currentComponent.__id} on entity: ${entity.__id}`);
              entity.components[compId] = { ...currentComponent, ...newComponent };
            }
          }
        }
      }

      // TODO: Implement entity addition/removal during HMR
    }
  }
}

/** @internal Disposes of a scene's systems */
export async function disposeScene(scene: Scene) {
  debug(`disposing scene: ${scene.id}`);

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.dispose) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.dispose(state, entities);
    }
  }

  debug(`disposed scene: ${scene.id}`);
}

/** @internal Updates the archetype-entities map of a scene */
function updateSystemArchetypeEntities(scene: Scene) {
  scene.systemArchetypeEntities = Object.values(scene.systems).reduce(
    (map, system) => {
      const componentArchetype = getSystemComponentArchetype(system);
      if (map[componentArchetype]) return map;

      const systemComponentIds = system.componentFactories?.map((factory) => factory.__id);
      const matchingEntities = scene.entities.filter((entity) => {
        return systemComponentIds && systemComponentIds.length > 0
          ? systemComponentIds.every((componentId) => componentId in entity.components)
          : true;
      });

      return { ...map, [componentArchetype]: matchingEntities };
    },
    {} as Scene["systemArchetypeEntities"],
  );
}

/** @internal Returns the system's state and entities from the given scene */
function getSystemSceneData(system: System<BaseSystemState>, scene: Scene) {
  const state = scene.systemStates[system.__id];
  const archetypeKey = getSystemComponentArchetype(system);
  const entities = scene.systemArchetypeEntities[archetypeKey];

  return [state, entities] as const;
}
