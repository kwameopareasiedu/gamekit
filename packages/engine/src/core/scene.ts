import { NativeSystemEvent, System, SystemEvent } from "@/core/system";
import { Entity, entityMatchesSystem, updateEntityComponentArchetype } from "@/core/entity";
import { debug, defined, getTimeDelta } from "@/utils/helpers";
import { createTimeout, Timeout, updateTimeout } from "@/utils/timeout";
import { flushRenderer, getRendererInfo, setTextureAtlas } from "@/core/renderer";
import { downloadAudioAsset, downloadImageAsset } from "@/core/assets";
import { createAtlas, ImageAtlas } from "@/utils/atlas";
import { audioPlayer, spriteRenderer } from "@/prefabs/system";
import {
  constructWidgetElement,
  executeWidgetMountCallbacks,
  syncWidgets,
  UserInterface,
} from "@/core/ui";
import { merge as deepMerge } from "lodash";

/** Represents metadata about a scene asset */
export interface AssetInfo {
  readonly src: string;
  readonly type: "image" | "audio";
}

/** Scenes represents a logical part of your game (E.g. main menu, level) */
export interface Scene {
  readonly id: string;
  readonly entities: Entity[];
  readonly systems: Record<string, System<object>>;
  readonly events: Record<string, SystemEvent<Any>[]>;
  readonly ui?: UserInterface<Record<string, Any>>;
  readonly assets?: AssetInfo[];
  readonly timeouts: Timeout[];
  entitiesByArchetype: Record<string, Entity[]>;
  imageAtlas: ImageAtlas;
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
  assets?: AssetInfo[];
  ui?: UserInterface<Any>;
}) {
  const uniqueSystems: Record<string, System<Any>> = {
    [spriteRenderer.__id]: spriteRenderer,
    [audioPlayer.__id]: audioPlayer,
  };

  for (const system of args.systems) {
    if (uniqueSystems[system.__id]) {
      throw new Error(`duplicate "${system.__id}" system in "${args.id}" scene`);
    } else uniqueSystems[system.__id] = system;
  }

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
    events: {},
    assets: args.assets,
    imageAtlas: { info: {}, images: [] },
    entitiesByArchetype: {},
    timeouts: [],
    ui: args.ui,
  };

  updateSceneEntitiesByArchetype(scene);

  sceneRegistry[args.id] = scene;

  return scene;
}

/** Adds a new entity to the current scene */
export function addEntity(entity: Entity) {
  if (!currentScene) throw new Error("no current scene");

  scheduleTask(() => {
    currentScene!.entities.push(entity);

    for (const systemId in currentScene!.systems) {
      const system = currentScene!.systems[systemId];
      const entitiesByArchetype = currentScene!.entitiesByArchetype[system.componentArchetype];

      if (entityMatchesSystem(entity, system) && !entitiesByArchetype.includes(entity)) {
        entitiesByArchetype.push(entity);
      }
    }

    emitEvent(NativeSystemEvent.ADD_ENTITY, entity);
    debug(`added "${entity.__id}" to "${currentScene!.id}" scene`);
  });
}

/** Removes an entity from the current scene */
export function removeEntity(entity: Entity) {
  if (!currentScene) throw new Error("no current scene");

  scheduleTask(() => {
    currentScene!.entities.splice(currentScene!.entities.indexOf(entity, 1));

    for (const systemId in currentScene!.systems) {
      const system = currentScene!.systems[systemId];

      if (entityMatchesSystem(entity, system)) {
        const entitiesByArchetype = currentScene!.entitiesByArchetype[system.componentArchetype];
        const entityIndex = entitiesByArchetype.indexOf(entity);

        if (entityIndex >= 0) entitiesByArchetype.splice(entityIndex, 1);
      }
    }

    emitEvent(NativeSystemEvent.REMOVE_ENTITY, entity);
    debug(`removed "${entity.__id}" from "${currentScene!.id}" scene`);
  });
}

/** Emits an event to the systems of the current scene */
export function emitEvent(type: string, data: unknown) {
  if (!currentScene) throw new Error("no current scene");

  if (!currentScene.events[type]) {
    currentScene.events[type] = [];
  }

  currentScene.events[type].push({ type, data });
}

/** Returns the UI state object of the current scene */
export function getUiState<T extends object = Record<string, Any>>() {
  return currentScene?.ui?.state as T;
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
  if (!scene) throw new Error("cannot set a null scene");
  currentScene = scene;
}

/** @internal Initializes a scene's systems */
export async function startScene(scene: Scene) {
  debug(`starting "${scene.id}" scene`);

  if (scene.assets) {
    const { maxTextureSize } = getRendererInfo();
    const imageAssetsInfo = scene.assets.filter((info) => info.type === "image");
    const imageAssets = await Promise.all(
      imageAssetsInfo.map((info) => downloadImageAsset(info.src)),
    );

    scene.imageAtlas = await createAtlas(imageAssets, {
      width: maxTextureSize,
      height: maxTextureSize,
      padding: 2,
    });

    debug(`"${scene.id}" texture atlas`, scene.imageAtlas);

    setTextureAtlas(scene.imageAtlas);

    const audioAssetsInfo = scene.assets.filter((info) => info.type === "audio");
    await Promise.all(audioAssetsInfo.map((info) => downloadAudioAsset(info.src)));
  }

  if (scene.ui) {
    const uiRoot = document.querySelector("#__ui")! as HTMLDivElement;
    scene.ui.state = scene.ui.createState?.() ?? {};
    scene.ui.widget = scene.ui.build({ state: scene.ui.state });
    scene.ui.rootWidget = {
      type: "div",
      elementType: "html",
      children: [scene.ui.widget],
      callbacks: { mount: [], unmount: [] },
      element: uiRoot,
      props: {},
    };

    const widgetElement = constructWidgetElement(scene.ui.widget);
    uiRoot.replaceChildren(widgetElement);
    executeWidgetMountCallbacks(scene.ui.widget!);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.start) {
      const entities = getSystemSceneEntities(scene, system);
      await system.start({ state: system.state, entities });
    }
  }

  debug(`started "${scene.id}" scene`);
}

/** @internal Updates a scene's systems */
export async function updateScene(scene: Scene) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.update && system.updateCountdown <= 0) {
      const entities = getSystemSceneEntities(scene, system);
      await system.update({ state: system.state, entities });
    }
  }

  if (scene.ui) {
    const uiStateSnapshot = JSON.stringify(scene.ui.state);

    if (uiStateSnapshot !== scene.ui.stateSnapshot) {
      const updatedWidget = scene.ui.build({ state: scene.ui.state! });
      syncWidgets(scene.ui.rootWidget!, scene.ui.widget!, updatedWidget);
      scene.ui.stateSnapshot = uiStateSnapshot;
    }
  }
}

/** @internal Renders a scene's systems */
export async function renderScene(scene: Scene) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.render) {
      const entities = getSystemSceneEntities(scene, system);
      await system.render({ state: system.state, entities });
    }
  }

  flushRenderer();
}

/** @internal Flushes a scene's systems at the end of a frame */
export async function flushScene(scene: Scene, hmrAvailable: boolean) {
  const completedTimeouts: Timeout[] = [];

  for (const timeout of scene.timeouts) {
    await updateTimeout(timeout);

    if (timeout.completed) {
      completedTimeouts.push(timeout);
    }
  }

  for (const timeout of completedTimeouts) {
    const index = scene.timeouts.indexOf(timeout);
    scene.timeouts.splice(index, 1);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.react) {
      const events = scene.events;
      const entities = getSystemSceneEntities(scene, system);
      await system.react({ state: system.state, entities, events });
    }
  }

  if (scene.ui?.react) {
    const events = scene.events;
    const state = scene.ui.state!;
    scene.ui.react({ state, events });
  }

  for (const type in scene.events) {
    delete scene.events[type];
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.flush) {
      const entities = getSystemSceneEntities(scene, system);
      await system.flush({ state: system.state, entities });
    }
  }

  /** Decrement/Reset system update countdowns */
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.updateCountdown <= 0) {
      system.updateCountdown = system.updateInterval;
    } else system.updateCountdown -= getTimeDelta();
  }

  if (hmrAvailable) {
    debug(`performing HMR for "${scene.id}" scene`);

    const newScene = sceneRegistry[scene.id];

    if (newScene) {
      // Add added static entities
      for (const newEntity of newScene.entities) {
        if (scene.entities.every((ent) => ent.__staticId !== newEntity.__staticId)) {
          scene.entities.push(newEntity);
          updateSceneEntitiesByArchetype(scene);

          debug(`added "${newEntity.__id}" to "${scene.id}"`);
        }
      }

      // Remove removed static entities
      for (const currentEntity of scene.entities) {
        if (!currentEntity.__staticId) continue;

        if (newScene.entities.every((ent) => ent.__staticId !== currentEntity.__staticId)) {
          scene.entities.splice(scene.entities.indexOf(currentEntity), 1);
          updateSceneEntitiesByArchetype(scene);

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
        updateSceneEntitiesByArchetype(scene);
      }

      const currentSystems = Object.values(scene.systems);
      const newSystems = Object.values(newScene.systems);

      // Add added systems
      for (const newSystem of newSystems) {
        if (currentSystems.every((sys) => sys.__id !== newSystem.__id)) {
          scene.systems[newSystem.__id] = newSystem;
          updateSceneEntitiesByArchetype(scene);

          const entities = getSystemSceneEntities(scene, newSystem);
          newSystem.start?.({ state: newSystem.state, entities });
          debug(`added "${newSystem.__id}" to "${scene.id}"`);
        }
      }

      // Remove removed systems
      for (const currentSystem of currentSystems) {
        if (newSystems.every((sys) => sys.__id !== currentSystem.__id)) {
          const entities = getSystemSceneEntities(scene, currentSystem);
          currentSystem.dispose?.({ state: currentSystem.state, entities });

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
            updatedSystem.state = deepMerge({}, updatedSystem.state, currentSystem.state);

            scene.systems[updatedSystem.__id] = updatedSystem;
            updateSceneEntitiesByArchetype(scene);

            const entities = getSystemSceneEntities(scene, updatedSystem);
            updatedSystem.start?.({ state: updatedSystem.state, entities });
            debug(`updated "${updatedSystem.__id}" in "${scene.id}"`);
          }
        }
      }

      // Reconcile UI
      if (scene.ui && newScene.ui) {
        scene.ui.state = deepMerge({}, newScene.ui.createState?.(), scene.ui.state);

        const updatedWidget = newScene.ui.build({ state: scene.ui.state! });
        syncWidgets(scene.ui.rootWidget!, scene.ui.widget!, updatedWidget);

        (scene.ui as Writable<UserInterface<Any>>).build = newScene.ui.build;
        (scene.ui as Writable<UserInterface<Any>>).react = newScene.ui.react;
      }
    }

    debug(`finished HMR for "${scene.id}" scene`);
  }
}

/** @internal Disposes of a scene's systems */
export async function disposeScene(scene: Scene) {
  debug(`disposing "${scene.id}" scene`);

  if (defined(scene.ui?.rootWidget)) {
    // Clear all the children from the uiRoot layer
    (scene.ui.rootWidget.element as HTMLElement).replaceChildren();
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.dispose) {
      const entities = getSystemSceneEntities(scene, system);
      await system.dispose({ state: system.state, entities });
    }
  }

  debug(`disposed "${scene.id}" scene`);
}

/** @internal Regroups a scene's entities by system component archetype */
function updateSceneEntitiesByArchetype(scene: Scene) {
  scene.entitiesByArchetype = Object.values(scene.systems).reduce(
    (map, system) => {
      if (map[system.componentArchetype]) return map;

      const matchingEntities = scene.entities.filter((entity) => {
        return entityMatchesSystem(entity, system);
      });

      return { ...map, [system.componentArchetype]: matchingEntities };
    },
    {} as Scene["entitiesByArchetype"],
  );
}

/** @internal Returns the system's state and entities from the given scene */
function getSystemSceneEntities(scene: Scene, system: System<object>) {
  return scene.entitiesByArchetype[system.componentArchetype];
}
