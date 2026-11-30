import {
  ARCHETYPE_SEPARATOR,
  Component,
  ComponentFactory,
  computeComponentArchetype,
} from "@/core/component";
import { System } from "@/core/system";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity {
  /** The name of the entity */
  readonly __name: string;
  /** @internal The entity's component list */
  readonly components: Component<object>[];
  /** @internal A unique key of the sorted system's component ids */
  componentArchetype: string;
  /** @internal Scene-assigned ID which is set if the statically part of scene */
  __staticId?: string;
}

/**
 * Creates an entity instance
 * @param {string} name Entity name
 * @param {Component[]} components List of components that make up the entity
 * @returns {Entity} The newly created entity
 */
export function createEntity(name: string, components: Component<object>[]): Entity {
  for (const comp of components) {
    // Apply component singleton check
    if (comp.__singleton) {
      const count = components.filter((cmp) => cmp.__name === comp.__name).length;
      if (count > 1) throw new Error(`"${name}" entity has multiple "${comp.__name}" components`);
    }

    // Apply component dependency check
    const deps = (comp as Component<object>).__deps ?? [];
    const depsPresent = deps.every((name) => !!components.find((c) => c.__name === name)) ?? true;

    if (!depsPresent) {
      const typesRequired = deps.map((type) => type);
      throw new Error(`"${name}" entity requires components: ${typesRequired.join(", ")}`);
    }
  }

  //noinspection UnnecessaryLocalVariableJS
  const entity: Entity = {
    __name: name,
    components: components,
    componentArchetype: computeComponentArchetype(components),
  };

  return entity;
}

/**
 * Returns the first component instance matching the given factory function (and `id` if provided)
 * @param {Entity} entity The target entity
 * @param {ComponentFactory} factory Component factory function matching the component to find
 * @param {string} [componentId] ID of a specific component instance to return if multiple components
 * of the matching type exist on the entity
 * @returns A single matching component or a list of matching components
 */
export function getEntityComponent<
  F extends ComponentFactory<never, object, boolean>,
  I extends string | undefined = undefined,
>(
  entity: Entity,
  factory: F,
  componentId?: I,
): I extends string
  ? ReturnType<F> | undefined
  : F["__singleton"] extends true
    ? ReturnType<F> | undefined
    : ReturnType<F>[] {
  if (factory.__singleton || componentId) {
    return entity.components.find((comp) => {
      return comp.__name === factory.__name && (componentId ? comp.__id === componentId : true);
    }) as never;
  }

  return entity.components.filter((comp) => comp.__name === factory.__name) as never;
}

/**
 * @internal Determines if an entity is compatible with a given system
 * @param {Entity} entity The target entity
 * @param {System} system The target system
 * @returns {boolean} `true` if the entity's component archetype string contains the system's archetype string
 */
export function entityMatchesSystem(entity: Entity, system: System<object>): boolean {
  const systemComponents = system.componentArchetype.split(ARCHETYPE_SEPARATOR);
  const entityComponents = entity.componentArchetype.split(ARCHETYPE_SEPARATOR);

  return systemComponents.every((compName) => entityComponents.includes(compName));
}

/**
 * @internal Recomputes the entity's `componentArchetype` based on the component list
 * @param {Entity} entity The target entity
 */
export function updateEntityComponentArchetype(entity: Entity) {
  entity.componentArchetype = computeComponentArchetype(Object.values(entity.components));
}
