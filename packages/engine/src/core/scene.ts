import { DefaultSystemEvent, System, SystemEvent } from "@/core/system";
import { Entity, entityMatchesSystem, updateEntityComponentArchetype } from "@/core/entity";
import { debug, getTimeDelta } from "@/utils/helpers";
import { createTimeout, Timeout, updateTimeout } from "@/utils/timeout";
import { flushRenderer, getMaxTextureSize, updateRenderer } from "@/core/renderer";
import { fetchAudioAsset, fetchImageAsset } from "@/core/assets";
import { createAtlas, ImageAtlas } from "@/utils/atlas";
import { merge as deepMerge } from "lodash";
import { disposeUI, renderUI, setCurrentUI, UserInterface } from "@/core/ui";
import {
  createTransition,
  Transition,
  TransitionCurve,
  TransitionMode,
  updateTransition,
} from "@/utils/transition";
import { Component } from "@/core/component";
import { $animatedSpriteRenderer, $audioSourcePlayer, $spriteRenderer } from "@/core/prefabs";

/** Represents metadata about a scene asset */
export interface AssetInfo {
  /** Relative path from the `assets` directory */
  readonly src: string;
  /** Asset type, which determines the loading mechanism */
  readonly type: "image" | "audio";
}

/** Scenes represents a logical part of your game (E.g. main menu, level) */
export interface Scene {
  /** @internal Debug name for the scene */
  readonly name: string;
  /** @internal List of entities managed by the scene */
  readonly entities: Entity[];
  /** @internal Map of unique systems operating in the scene */
  readonly systems: Record<string, System<object>>;
  /** @internal The scene's user interface object */
  readonly ui?: UserInterface<Any>;
  /** @internal List of assets fetched over the network at scene start */
  readonly assets?: AssetInfo[];
  /** @internal List of timeouts generated during a frame */
  readonly timeouts: Timeout[];
  /** @internal List of managed transition objects */
  readonly transitions: Transition[];
  /** @internal System generated events during the current frame */
  events: Record<string, SystemEvent<Any>[]>;
  /**
   * @internal Map of entities grouped by component archetype,
   * which prevents looping over entities per frame, thus boosting performance
   */
  entitiesByArchetype: Record<string, Entity[]>;
  /** @internal Atlas object created from the scene image assets, to be uploaded to the GPU at scene start */
  imageAtlas: ImageAtlas;
  /** @internal Pause state */
  paused: boolean;
}

const uiRoot = document.querySelector("#__ui")! as HTMLDivElement;
const sceneRegistry: Record<string, Scene> = {};
let currentScene: Scene | null = null;

/** Creates a scene object */
export function createScene(args: {
  /** Debug name for the scene */
  name: string;
  /** Map of unique entities which exist during scene creation */
  entities: Record<string, Entity>;
  /** List of unique systems which operate within the scene */
  systems: System<Any>[];
  /** List of assets to be loaded at scene start */
  assets?: AssetInfo[];
  /** The scene's user interface object */
  ui?: UserInterface<Any>;
}): Scene {
  const systemMap: Record<string, System<Any>> = {
    [$spriteRenderer.__name]: $spriteRenderer,
    [$animatedSpriteRenderer.__name]: $animatedSpriteRenderer,
    [$audioSourcePlayer.__name]: $audioSourcePlayer,
  };

  for (const system of args.systems) {
    if (systemMap[system.__name]) {
      throw new Error(`duplicate "${system.__name}" system in "${args.name}" scene`);
    } else systemMap[system.__name] = system;
  }

  const entities: Entity[] = [];

  for (const [sceneId, entity] of Object.entries(args.entities)) {
    if (sceneId === "") {
      throw new Error(`empty id for entity "${entity.__name}" in "${args.name}" scene`);
    } else {
      entity.__staticId = sceneId;
      entities.push(entity);
    }
  }

  const scene: Scene = {
    name: args.name,
    entities: entities,
    systems: systemMap as never,
    events: {},
    assets: args.assets,
    imageAtlas: { info: {}, images: [] },
    entitiesByArchetype: {},
    timeouts: [],
    transitions: [],
    ui: args.ui,
    paused: false,
  };

  updateSceneEntitiesByArchetype(scene);

  sceneRegistry[args.name] = scene;

  return scene;
}

/**
 * Adds a new entity to the current scene
 * @param {Entity} entity The new entity object to add
 */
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

    emitEvent(DefaultSystemEvent.ADD_ENTITY, entity);
    debug(`added "${entity.__name}" entity`);
  });
}

/**
 * Removes an entity from the current scene
 * @param {Entity} entity The entity object to remove
 */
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

    emitEvent(DefaultSystemEvent.REMOVE_ENTITY, entity);
    debug(`removed "${entity.__name}" entity`);
  });
}

/**
 * Emits an event to the systems of the current scene
 * @param {string} type The event type. Multiple event instances with the same type are grouped together
 * @param data Optional data associated with the event
 */
export function emitEvent(type: string, data?: unknown) {
  if (!currentScene) throw new Error("no current scene");

  if (!currentScene.events[type]) {
    currentScene.events[type] = [];
  }

  currentScene.events[type].push({ type, data });
}

/**
 * Schedules a task to be executed after the end of the current frame
 * @param task The task function to execute
 * @returns {Timeout} A timeout object which can be used to cancel the task before it executes
 */
export function scheduleTask(task: () => void): Timeout;

/**
 * Schedules a task to be executed after a specified number of milliseconds has elapsed.
 * If `timeoutMs` is zero, `task` is executed immediately after the current frame
 * @param {number} timeoutMs The number of milliseconds to wait before executing the task
 * @param task The task function to execute
 * @returns {Timeout} A timeout object which can be used to cancel the task before it executes
 */
export function scheduleTask(timeoutMs: number, task: () => void): Timeout;

export function scheduleTask(taskOrTimeoutMs: number | (() => void), task?: () => void) {
  if (!currentScene) throw new Error("no current scene");

  if (typeof taskOrTimeoutMs === "function") {
    const timeout = createTimeout(0, taskOrTimeoutMs);
    currentScene.timeouts.push(timeout);
    return timeout;
  } else {
    if (!task) throw new Error("undefined task");
    const timeout = createTimeout(taskOrTimeoutMs, task);
    currentScene.timeouts.push(timeout);
    return timeout;
  }
}

/**
 * Starts a transition that animates a numeric value from 0 to 1
 * @param {number} durationMs The duration of the transition in milliseconds
 * @param [opts] Additional begin transition options
 * @returns {Transition} The newly created transition object which can be used with transition functions
 */
export function beginTransition(
  durationMs: number,
  opts?: {
    /** A custom curve function to control the behavior of the transition */
    curve?: TransitionCurve;
    /** Determines how the transition behaves when it reaches its send */
    mode?: TransitionMode;
    /** Callback for state change to start */
    onstart?: () => void;
    /** Callback for state change to pause */
    onpause?: () => void;
    /** Callback for state change to stop */
    onstop?: () => void;
    /** Callback for state change to restart */
    onrestart?: () => void;
    /** Callback for state change to reverse */
    onreverse?: () => void;
    /** Callback for when the transition value changes */
    onvalue?: (val: number) => void;
  },
): Transition {
  if (!currentScene) throw new Error("no current scene");

  const transition = createTransition(durationMs, opts);
  currentScene.transitions.push(transition);

  return transition;
}

/** Pauses the current scene */
export function pauseScene() {
  scheduleTask(() => {
    if (!currentScene) throw new Error("no current scene");
    if (currentScene.ui) currentScene.ui.dirty = true;
    currentScene.paused = true;
  });
}

/** Resumes the current scene */
export function resumeScene() {
  scheduleTask(() => {
    if (!currentScene) throw new Error("no current scene");
    if (currentScene.ui) currentScene.ui.dirty = true;
    currentScene.paused = false;
  });
}

/** Checks if the current scene is paused
 * @returns {boolean} The pause state of the current scene */
export function sceneIsPaused(): boolean {
  if (!currentScene) throw new Error("no current scene");
  return currentScene.paused;
}

/**
 * @internal Called by the app module to set the current scene
 * @param {Scene} scene Non-null scene object
 */
export function setCurrentScene(scene: Scene) {
  if (!scene) throw new Error("null scene");
  currentScene = scene;
}

/**
 * @internal Loads a scene's declared assets, starts its systems and initializes its UI (if set)
 * @param {Scene} scene Non-null scene object
 */
export async function startScene(scene: Scene) {
  debug(`starting "${scene.name}" scene`);

  if (scene.assets) {
    const maxTextureSize = getMaxTextureSize();
    const imageAssetsInfo = scene.assets.filter((info) => info.type === "image");
    const imageAssets = await Promise.all(imageAssetsInfo.map((info) => fetchImageAsset(info.src)));

    scene.imageAtlas = await createAtlas(imageAssets, {
      width: maxTextureSize,
      height: maxTextureSize,
      padding: 2,
    });

    debug(`"${scene.name}" texture atlas`, scene.imageAtlas);

    updateRenderer({ atlas: scene.imageAtlas });

    const audioAssetsInfo = scene.assets.filter((info) => info.type === "audio");
    await Promise.all(audioAssetsInfo.map((info) => fetchAudioAsset(info.src)));
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];
    // Initialize the system state before starting
    system.state = system.createState?.() ?? {};
    // Reset the system update countdown
    system.updateCountdown = system.updateInterval;

    if (system.start) {
      const entities = getSystemSceneEntities(scene, system);
      await system.start({ state: system.state, entities });
    }
  }

  if (scene.ui) {
    // Initialize the UI state
    scene.ui.state = scene.ui.createState?.() ?? {};
    // Reset the UI internal instance
    scene.ui.instance = undefined;

    setCurrentUI(scene.ui);
  }

  debug(`started "${scene.name}" scene`);
}

/**
 * @internal Updates a scene's systems
 * @param {Scene} scene Non-null scene object
 */
export function updateScene(scene: Scene) {
  // Process events leftover from previous frame
  dispatchSceneEvents(scene);

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];
    const systemCanUpdate = !scene.paused || (scene.paused && system.updateMode === "always");

    if (systemCanUpdate) {
      if (system.updateCountdown <= 0) {
        if (system.update) {
          const entities = getSystemSceneEntities(scene, system);
          system.update({ state: system.state, entities });
        }

        system.updateCountdown = system.updateInterval;
      } else system.updateCountdown -= getTimeDelta();
    }
  }

  // Process events generated in current frame
  dispatchSceneEvents(scene);
}

/**
 * @internal Renders a scene's systems as its UI (if set)
 * @param {Scene} scene Non-null scene object
 */
export function renderScene(scene: Scene) {
  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.render) {
      const entities = getSystemSceneEntities(scene, system);
      system.render({ state: system.state, entities });
    }
  }

  flushRenderer();

  if (scene.ui?.dirty) {
    renderUI(uiRoot, scene.ui);
  }
}

/**
 * @internal Runs end-of-frame logic of a scene's
 * @param {Scene} scene Non-null scene object
 * @param {boolean} hmrAvailable Indicates if HMR was triggered during the current frame
 */
export function flushScene(scene: Scene, hmrAvailable: boolean) {
  // Update transitions and remove completed ones
  const completedTransitions: Transition[] = [];

  for (const transition of scene.transitions) {
    updateTransition(transition);

    if (transition.state === "stopped") {
      completedTransitions.push(transition);
    }
  }

  for (const transition of completedTransitions) {
    const index = scene.transitions.indexOf(transition);
    scene.transitions.splice(index, 1);
  }

  // Update timeouts and remove completed ones
  const completedTimeouts: Timeout[] = [];

  for (const timeout of scene.timeouts) {
    void updateTimeout(timeout);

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

    if (system.flush) {
      const entities = getSystemSceneEntities(scene, system);
      system.flush({ state: system.state, entities });
    }
  }

  // Process pending HMR event
  if (hmrAvailable) {
    debug(`performing HMR`);

    const newScene = sceneRegistry[scene.name];

    if (newScene) {
      // Add new static entities to current scene
      for (const newEntity of newScene.entities) {
        if (scene.entities.every((ent) => ent.__staticId !== newEntity.__staticId)) {
          scene.entities.push(newEntity);
          updateSceneEntitiesByArchetype(scene);
          debug(`added "${newEntity.__name}" to "${scene.name}" scene`);
        }
      }

      // Remove removed static entities from current scene
      for (const currentEntity of scene.entities) {
        if (!currentEntity.__staticId) continue;

        if (newScene.entities.every((ent) => ent.__staticId !== currentEntity.__staticId)) {
          scene.entities.splice(scene.entities.indexOf(currentEntity), 1);
          updateSceneEntitiesByArchetype(scene);
          debug(`removed "${currentEntity.__name}" to "${scene.name}" scene`);
        }
      }

      // Update components of all entities in current scene
      for (const currentEntity of scene.entities) {
        const newEntity = newScene.entities.find(
          (ent) => ent.__staticId === currentEntity.__staticId,
        );

        if (!newEntity) continue;

        for (let cdx = 0; cdx < newEntity.components.length; cdx++) {
          const currentComponent = currentEntity.components[cdx] as Component<Any>;
          const newComponent = newEntity.components[cdx] as Component<Any>;

          if (currentComponent && !newComponent) {
            // Remove component from current entity
            delete currentEntity.components[cdx];
            debug(`removed ${currentEntity.__name}.${currentComponent.__name}`);
          } else if (
            (!currentComponent && newComponent) ||
            currentComponent.__name !== newComponent.__name
          ) {
            // Add new component to current entity
            currentEntity.components[cdx] = newComponent;
            debug(`added ${currentEntity.__name}.${newComponent.__name}`);
          } else {
            // Add new keys to component of current entity
            for (const newCompKey in newComponent) {
              if (!(newCompKey in currentComponent)) {
                currentComponent[newCompKey] = newComponent[newCompKey];
                debug(`added ${currentEntity.__name}.${newComponent.__name}.${newCompKey}`);
              }
            }

            // Remove removed keys from component of current entities
            for (const currentCompKey in currentComponent) {
              if (!(currentCompKey in newComponent)) {
                delete currentComponent[currentCompKey];
                debug(`removed ${currentEntity.__name}.${newComponent.__name}.${currentCompKey}`);
              }
            }
          }
        }

        updateEntityComponentArchetype(currentEntity);
        updateSceneEntitiesByArchetype(scene);
      }

      const currentSystems = Object.values(scene.systems);
      const newSystems = Object.values(newScene.systems);

      // Add new systems to current scene
      for (const newSystem of newSystems) {
        if (currentSystems.every((sys) => sys.__name !== newSystem.__name)) {
          scene.systems[newSystem.__name] = newSystem;
          updateSceneEntitiesByArchetype(scene);

          const entities = getSystemSceneEntities(scene, newSystem);
          newSystem.start?.({ state: newSystem.state, entities });
          debug(`added "${newSystem.__name}" system`);
        }
      }

      // Remove removed systems from current scene
      for (const currentSystem of currentSystems) {
        if (newSystems.every((sys) => sys.__name !== currentSystem.__name)) {
          const entities = getSystemSceneEntities(scene, currentSystem);
          currentSystem.dispose?.({ state: currentSystem.state, entities });

          delete scene.systems[currentSystem.__name];
          debug(`removed "${currentSystem.__name}" system"`);
        }
      }

      // Update updated systems in current scene
      for (const currentSystem of currentSystems) {
        for (const updatedSystem of newSystems) {
          if (currentSystem.__name === updatedSystem.__name) {
            updatedSystem.state = deepMerge({}, updatedSystem.state, currentSystem.state);

            scene.systems[updatedSystem.__name] = updatedSystem;
            updateSceneEntitiesByArchetype(scene);

            debug(`updated "${updatedSystem.__name}" system`);
          }
        }
      }

      // Reconcile UI
      if (scene.ui && newScene.ui) {
        (newScene.ui as Writable<UserInterface<Any>>).state = scene.ui.state;
        (newScene.ui as Writable<UserInterface<Any>>).instance = scene.ui.instance;
        (newScene.ui as Writable<UserInterface<Any>>).binding = scene.ui.binding;
        (scene as Writable<Scene>).ui = newScene.ui;

        setCurrentUI(scene.ui);
      }
    }

    debug(`finished HMR`);
  }
}

/**
 * @internal Disposes of a scene's systems
 * @param {Scene} scene Non-null scene object
 */
export async function disposeScene(scene: Scene) {
  debug(`disposing "${scene.name}" scene`);

  if (scene.ui) {
    disposeUI(uiRoot, scene.ui);
  }

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];

    if (system.dispose) {
      const entities = getSystemSceneEntities(scene, system);
      await system.dispose({ state: system.state, entities });
    }
  }

  debug(`disposed "${scene.name}" scene`);
}

/**
 * @internal Regroups a scene's entities by system component archetype
 * @param {Scene} scene Non-null scene object
 */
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

/**
 * @internal Returns a system's state and entities from the given scene
 * @param {Scene} scene Non-null scene object
 * @param {System} system Non-null system object
 */
function getSystemSceneEntities(scene: Scene, system: System<object>) {
  return scene.entitiesByArchetype[system.componentArchetype];
}

/**
 * @internal Dispatches a scene's events to its systems and user interface
 * @param {Scene} scene Non-null scene object
 */
function dispatchSceneEvents(scene: Scene) {
  const sceneEvents = scene.events;
  // Clear events here before systems react
  scene.events = {};

  for (const systemId in scene.systems) {
    const system = scene.systems[systemId];
    const systemCanUpdate = !scene.paused || (scene.paused && system.updateMode === "always");

    if (systemCanUpdate && system.react) {
      const entities = getSystemSceneEntities(scene, system);
      system.react({ state: system.state, entities, events: sceneEvents });
    }
  }

  if (scene.ui?.react) scene.ui.react({ events: sceneEvents, state: scene.ui.state });
}
