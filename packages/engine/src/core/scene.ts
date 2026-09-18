import {
  BaseSystemState,
  NativeSystemEvent,
  System,
  SystemContext,
  SystemEvent,
} from "@/core/system";
import {
  Entity,
  entityIsCompatibleWithSystem,
  updateEntityComponentArchetype,
} from "@/core/entity";
import { debug } from "@/utils/helpers";
import { createTimeout, Timeout, updateTimeout } from "@/utils/timeout";
import { flushRenderer, getRendererInfo, setTextureAtlas } from "@/core/renderer";
import { downloadAsset, getAsset } from "@/core/assets";
import { createAtlas, TextureAtlas } from "@/utils/atlas";

/** Scenes represents a logical part of your game (E.g. main menu, level) */
export interface Scene {
  readonly id: string;
  readonly entities: Entity[];
  readonly systems: Record<string, System<BaseSystemState>>;
  readonly systemStates: Record<string, BaseSystemState>;
  readonly systemUpdateCountdowns: Record<string, number>;
  readonly systemContext: SystemContext;
  readonly systemEvents: Record<string, SystemEvent<Any>[]>;
  readonly assetPaths?: string[];
  readonly timeouts: Timeout[];
  entitiesByArchetype: Record<string, Entity[]>;
  entitiesById: Record<string, Entity[]>;
  assetAtlas: TextureAtlas;
}

/** @internal Registry to track scene objects. Used during HMR reconciliation */
const sceneRegistry: Record<string, Scene> = {};
/** @internal The current scene, set from the app module */
let currentScene: Scene | null = null;

/** Creates and returns a scene */
export function createScene(args: {
  id: string;
  entities: Record<string, Entity>;
  systems: System<Any>[];
  assetPaths?: string[];
}) {
  const uniqueSystems: Record<string, System<Any>> = {};

  for (const system of args.systems) {
    if (uniqueSystems[system.__id]) {
      throw new Error(`duplicate "${system.__id}" system in "${args.id}" scene`);
    } else uniqueSystems[system.__id] = system;
  }

  const systemStates = args.systems.reduce(
    (states, system) => ({ ...states, [system.__id]: {} }),
    {} as Scene["systemStates"],
  );

  const systemUpdateCountdowns = args.systems.reduce(
    (tickRates, system) => ({ ...tickRates, [system.__id]: system.updateInterval }),
    {} as Scene["systemUpdateCountdowns"],
  );

  const systemEvents: Record<string, SystemEvent<Any>[]> = {
    [NativeSystemEvent.ADD_ENTITY]: [],
    [NativeSystemEvent.REMOVE_ENTITY]: [],
  };

  const systemContext: SystemContext = {
    emit: (type, data) => {
      if (!systemEvents[type]) {
        systemEvents[type] = [];
      }

      systemEvents[type].push({ type, data });
    },
  };

  const uniqueStaticEntities: Record<string, Entity> = {};
  const entities: Entity[] = [];

  for (const [staticId, entity] of Object.entries(args.entities)) {
    if (staticId === "") {
      throw new Error(`empty id for static "${entity.__id}" entity in "${args.id}" scene`);
    } else if (uniqueSystems[staticId]) {
      throw new Error(`duplicates static "${entity.__id}" entity in "${args.id}" scene`);
    } else {
      uniqueStaticEntities[staticId] = entity;
      entity.__staticId = staticId;
      entities.push(entity);
    }
  }

  const scene: Scene = {
    id: args.id,
    entities: entities,
    systems: uniqueSystems as never,
    systemStates: systemStates,
    systemUpdateCountdowns: systemUpdateCountdowns,
    systemEvents: systemEvents,
    systemContext: systemContext,
    assetPaths: args.assetPaths,
    assetAtlas: { info: {}, textures: [] },
    entitiesByArchetype: {},
    entitiesById: {},
    timeouts: [],
  };

  updateSceneEntityGroups(scene);

  sceneRegistry[args.id] = scene;

  return scene;
}

/** Adds a new entity to the scene */
export function addEntity(entity: Entity) {
  if (!currentScene) throw new Error("no current scene");

  scheduleTask(() => {
    currentScene!.entities.push(entity);

    for (const systemId in currentScene!.systems) {
      const system = currentScene!.systems[systemId];

      if (entityIsCompatibleWithSystem(entity, system)) {
        currentScene!.entitiesByArchetype[system.componentArchetype].push(entity);
      }
    }

    currentScene!.systemEvents[NativeSystemEvent.ADD_ENTITY].push({
      type: NativeSystemEvent.ADD_ENTITY,
      data: entity,
    });

    debug(`added "${entity.__id}" to "${currentScene!.id}"`);
  });
}

/** Removes an entity from the scene */
export function removeEntity(entity: Entity) {
  if (!currentScene) throw new Error("no current scene");

  scheduleTask(() => {
    currentScene!.entities.splice(currentScene!.entities.indexOf(entity, 1));

    for (const systemId in currentScene!.systems) {
      const system = currentScene!.systems[systemId];

      if (entityIsCompatibleWithSystem(entity, system)) {
        const entitiesByArchetype = currentScene!.entitiesByArchetype[system.componentArchetype];
        entitiesByArchetype.splice(entitiesByArchetype.indexOf(entity), 1);
      }
    }

    currentScene!.systemEvents[NativeSystemEvent.REMOVE_ENTITY].push({
      type: NativeSystemEvent.REMOVE_ENTITY,
      data: entity,
    });

    debug(`removed "${entity.__id}" from "${currentScene!.id}"`);
  });
}

/** Schedules a task to be executed immediately after the end of the current frame */
export function scheduleTask(task: () => void): void;

/**
 * Schedules a task to be executed after a specified number of milliseconds has elapsed.
 * If `timeoutMs` is zero, `task` is executed immediately after the current frame
 */
export function scheduleTask(timeoutMs: number, task: () => void): void;

export function scheduleTask(taskOrTimeoutMs: number | (() => void), task?: () => void) {
  if (!currentScene) throw new Error("no current scene");

  if (typeof taskOrTimeoutMs === "function") {
    currentScene.timeouts.push(createTimeout(0, taskOrTimeoutMs));
  } else {
    if (!task) throw new Error("cannot schedule an undefined task");
    currentScene.timeouts.push(createTimeout(taskOrTimeoutMs, task));
  }
}

/** @internal Called by the app module to set the current scene */
export function setCurrentScene(scene: Scene) {
  if (!scene) throw new Error("cannot set a null current scene");
  currentScene = scene;
}

/** @internal Initializes a scene's systems */
export async function startScene(scene: Scene) {
  debug(`starting "${scene.id}"`);

  if (scene.assetPaths) {
    await Promise.all(scene.assetPaths.map(downloadAsset));
    debug(`fetched ${scene.assetPaths.length} assets for "${scene.id}" [${scene.assetPaths}]`);

    const { maxTextureSize } = getRendererInfo();
    const assetImages = scene.assetPaths.map((path) => getAsset<HTMLImageElement>(path));

    scene.assetAtlas = await createAtlas(assetImages, {
      width: maxTextureSize,
      height: maxTextureSize,
      padding: 2,
    });

    debug(`"${scene.id}" texture atlas`, scene.assetAtlas);

    setTextureAtlas(scene.assetAtlas);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    // Populate system state with initial data from createState
    scene.systemStates[system.__id] = system.createState
      ? ((await system.createState()) ?? {})
      : {};

    scene.systemUpdateCountdowns[system.__id] = system.updateInterval;

    if (system.start) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.start(state, entities, scene.systemContext);
    }
  }

  debug(`started "${scene.id}" `);
}

/** @internal Updates a scene's systems */
export async function updateScene(scene: Scene) {
  const completedTimeouts: Timeout[] = [];

  for (const timeout of scene.timeouts) {
    await updateTimeout(timeout);

    if (timeout.completed) {
      completedTimeouts.push(timeout);
    }
  }

  for (const timeout of completedTimeouts) {
    scene.timeouts.splice(scene.timeouts.indexOf(timeout), 1);
  }

  // Systems react to events generated by previous frame timeouts
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.react) {
      const [state] = getSystemSceneData(system, scene);
      await system.react(state, scene.systemEvents);
    }
  }

  resetSceneSystemEvents(scene);

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];
    const updateCountdown = scene.systemUpdateCountdowns[systemId];

    if (system.update && updateCountdown === 1) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.update(state, entities, scene.systemContext);
    }
  }

  // Systems react to events generated during update lifecycle phase
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.react) {
      const [state] = getSystemSceneData(system, scene);
      await system.react(state, scene.systemEvents);
    }
  }

  resetSceneSystemEvents(scene);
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

  /** Decrement/Reset system update countdowns */
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];
    const updateCountdown = scene.systemUpdateCountdowns[systemId];

    if (updateCountdown === undefined || updateCountdown <= 1) {
      scene.systemUpdateCountdowns[systemId] = Math.max(1, system.updateInterval);
    } else scene.systemUpdateCountdowns[systemId]--;
  }

  if (hmrAvailable) {
    const newScene = sceneRegistry[scene.id];

    if (newScene) {
      // Add added static entities
      for (const newEntity of newScene.entities) {
        if (scene.entities.every((ent) => ent.__staticId !== newEntity.__staticId)) {
          scene.entities.push(newEntity);
          updateSceneEntityGroups(scene);

          debug(`added "${newEntity.__id}" to "${scene.id}"`);
        }
      }

      // Remove removed static entities
      for (const currentEntity of scene.entities) {
        if (!currentEntity.__staticId) continue;

        if (newScene.entities.every((ent) => ent.__staticId !== currentEntity.__staticId)) {
          scene.entities.splice(scene.entities.indexOf(currentEntity), 1);
          // TODO: Emit removed entity event
          updateSceneEntityGroups(scene);

          debug(`removed "${currentEntity.__id}" to "${scene.id}"`);
        }
      }

      // Update existing entities
      for (const currentEntity of scene.entities) {
        const newEntity = newScene.entities.find(
          (ent) => ent.__staticId === currentEntity.__staticId,
        );

        if (!newEntity) continue;

        for (const compId in currentEntity.components) {
          const currentComponent = currentEntity.components[compId];
          const newComponent = newEntity.components[compId];

          if (currentComponent && !newComponent) {
            // Remove removed components from all entities
            delete currentEntity.components[compId];
            debug(`removed "${currentComponent.__id}" from "${currentEntity.__id}"`);
          } else if (!currentComponent && newComponent) {
            // Add added components to all entities
            currentEntity.components[compId] = { ...newComponent };
            debug(`added "${newComponent.__id}" to "${currentEntity.__id}"`);
          } else if (
            currentComponent &&
            newComponent &&
            currentComponent.__version !== newComponent.__version
          ) {
            // Add added keys to components of all entities
            for (const newCompKey in newComponent) {
              if (!(newCompKey in currentComponent)) {
                currentComponent[newCompKey] = newComponent[newCompKey];
                debug(`added "${newComponent.__id}.${newCompKey}" to "${currentEntity.__id}"`);
              }
            }

            // Remove removed keys from components of all entities
            for (const currentCompKey in currentComponent) {
              if (!(currentCompKey in newComponent)) {
                delete currentComponent[currentCompKey];
                debug(
                  `removed "${newComponent.__id}.${currentCompKey}" from "${currentEntity.__id}"`,
                );
              }
            }

            if (currentEntity.__staticId && newComponent.__hmr) {
              // Update updated keys of components of static entities only

              for (const newCompKey in newComponent) {
                if (
                  newCompKey in currentComponent &&
                  !newCompKey.startsWith("__") &&
                  JSON.stringify(currentComponent[newCompKey]) !==
                    JSON.stringify(newComponent[newCompKey])
                ) {
                  currentComponent[newCompKey] = newComponent[newCompKey];
                  debug(`updated "${newComponent.__id}.${newCompKey}" of "${currentEntity.__id}"`);
                }
              }
            }
          }
        }

        updateEntityComponentArchetype(currentEntity);
        updateSceneEntityGroups(scene);
      }

      const currentSystems = Object.values(scene.systems);
      const newSystems = Object.values(newScene.systems);

      // Add added systems
      for (const newSystem of newSystems) {
        if (currentSystems.every((sys) => sys.__id !== newSystem.__id)) {
          scene.systems[newSystem.__id] = newSystem;
          scene.systemStates[newSystem.__id] = newSystem.createState?.() ?? {};
          scene.systemUpdateCountdowns[newSystem.__id] = newSystem.updateInterval ?? 1;
          updateSceneEntityGroups(scene);

          const [state, entities] = getSystemSceneData(newSystem, scene);
          newSystem.start?.(state, entities, scene.systemContext);
          debug(`added "${newSystem.__id}" to "${scene.id}"`);
        }
      }

      // Remove removed systems
      for (const currentSystem of currentSystems) {
        if (newSystems.every((sys) => sys.__id !== currentSystem.__id)) {
          const [state, entities] = getSystemSceneData(currentSystem, scene);
          currentSystem.dispose?.(state, entities);

          delete scene.systemUpdateCountdowns[currentSystem.__id];
          delete scene.systemStates[currentSystem.__id];
          delete scene.systems[currentSystem.__id];

          debug(`removed "${currentSystem.__id}" from "${scene.id}"`);
        }
      }

      // Update updated systems
      for (const currentSystem of currentSystems) {
        for (const updatedSystem of newSystems) {
          if (
            currentSystem.__id === updatedSystem.__id &&
            currentSystem.__version !== updatedSystem.__version
          ) {
            const currentState = scene.systemStates[currentSystem.__id];
            const newState = updatedSystem.createState?.() ?? {};
            const mergedState = { ...newState, ...currentState };

            scene.systems[updatedSystem.__id] = updatedSystem;
            scene.systemStates[updatedSystem.__id] = mergedState;
            scene.systemUpdateCountdowns[updatedSystem.__id] = updatedSystem.updateInterval;
            updateSceneEntityGroups(scene);

            const [state, entities] = getSystemSceneData(updatedSystem, scene);
            updatedSystem.start?.(state, entities, scene.systemContext);
            debug(`updated "${updatedSystem.__id}" in "${scene.id}"`);
          }
        }
      }
    }
  }
}

/** @internal Disposes of a scene's systems */
export async function disposeScene(scene: Scene) {
  debug(`disposing "${scene.id}"`);

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.dispose) {
      const [state, entities] = getSystemSceneData(system, scene);
      await system.dispose(state, entities);
    }
  }

  debug(`disposed "${scene.id}"`);
}

/** @internal Updates a scene's entit groups */
function updateSceneEntityGroups(scene: Scene) {
  // Group entities by system component archetypes
  scene.entitiesByArchetype = Object.values(scene.systems).reduce(
    (map, system) => {
      if (map[system.componentArchetype]) return map;

      const matchingEntities = scene.entities.filter((entity) => {
        return entityIsCompatibleWithSystem(entity, system);
      });

      return { ...map, [system.componentArchetype]: matchingEntities };
    },
    {} as Scene["entitiesByArchetype"],
  );

  // Group entities by ids
  scene.entitiesById = scene.entities.reduce(
    (map, entity) => {
      if (!map[entity.__id]) map[entity.__id] = [];

      map[entity.__id].push(entity);
      return map;
    },
    {} as Scene["entitiesByArchetype"],
  );
}

/** @internal Returns the system's state and entities from the given scene */
function getSystemSceneData(system: System<BaseSystemState>, scene: Scene) {
  const state = scene.systemStates[system.__id];
  const entities = scene.entitiesByArchetype[system.componentArchetype];

  return [state, entities] as const;
}

/**
 * @internal Resets the system events object of a scene, making sure that add/remove entity entries
 * are recreated
 */
function resetSceneSystemEvents(scene: Scene) {
  for (const type in scene.systemEvents) {
    delete scene.systemEvents[type];
  }

  scene.systemEvents[NativeSystemEvent.ADD_ENTITY] = [];
  scene.systemEvents[NativeSystemEvent.REMOVE_ENTITY] = [];
}
