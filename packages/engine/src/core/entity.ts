import { Component, ComponentFactory, computeComponentArchetype } from "@/core/component";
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
  __sceneId?: string;
}

/** Creates and returns an entity instance */
export function createEntity(name: string, components: Component<object>[]) {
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

  const entity: Entity = {
    __name: name,
    components: components,
    componentArchetype: computeComponentArchetype(components),
  };

  return entity;
}

/** Returns the first component instance matching the given factory function (and `id` if provided) */
export function getEntityComponent<C extends object, O extends { id?: string; all?: boolean }>(
  entity: Entity,
  componentFactory: ComponentFactory<never, C>,
  opts?: O,
): O["all"] extends true ? C[] : C | undefined {
  if (opts?.all) {
    return entity.components.filter((comp) => {
      return comp.__name === componentFactory.__name && (opts?.id ? comp.__id === opts.id : true);
    }) as never;
  }

  return entity.components.find((comp) => {
    return comp.__name === componentFactory.__name && (opts?.id ? comp.__id === opts.id : true);
  }) as never;
}

/** @internal Determines if an entity is compatible with a given system */
export function entityMatchesSystem(entity: Entity, system: System<object>) {
  return system.componentArchetype && entity.componentArchetype.includes(system.componentArchetype);
}

/** @internal Recomputes the entity's `componentArchetype` based on the component list */
export function updateEntityComponentArchetype(entity: Entity) {
  entity.componentArchetype = computeComponentArchetype(Object.values(entity.components));
}
