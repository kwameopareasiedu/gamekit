import { Component, ComponentFactory, computeComponentArchetype } from "@/core/component";
import { BaseSystemState, System } from "@/core/system";
import { HmrAware } from "@/types/shared";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity extends HmrAware {
  /** List of components making up this entity */
  readonly components: Record<string, Component<AnyObject> | undefined>;
  /** A unique key of the sorted system's component ids */
  componentArchetype: string;
  /** @internal Declaration ID which is set if the scene created before runtime */
  __staticId?: string;
}

/** Creates and returns an entity instance */
export function createEntity(type: string, components: Component<object>[]) {
  const uniqueComponents = {} as Record<string, Component<AnyObject>>;

  for (const comp of components) {
    if (uniqueComponents[comp.__id]) {
      throw new Error(`"${type}" entity duplicates "${comp.__id}" component`);
    }

    uniqueComponents[comp.__id] = comp;
  }

  for (const comp of components) {
    const requirements = (comp as { __requires?: string[] }).__requires ?? [];
    const requirementsSatisfied =
      requirements.every((reqCompId) => !!uniqueComponents[reqCompId]) ?? true;

    if (!requirementsSatisfied) {
      const requirementIds = requirements.map((reqCompId) => reqCompId);
      throw new Error(`"${comp.__id}" entity requires components: ${requirementIds.join(", ")}`);
    }
  }

  const entity: Entity = {
    __id: type,
    __version: Date.now(),
    components: uniqueComponents,
    componentArchetype: computeComponentArchetype(components),
  };

  return entity;
}

/** Extracts the typed component object from an entity, given its corresponding factory function */
export function getEntityComponent<C extends object>(
  entity: Entity,
  componentFactory: ComponentFactory<never, C>,
) {
  return entity.components[componentFactory.__id] as
    Omit<C, keyof HmrAware | "__requires" | "__hmr"> | undefined;
}

/** Returns `true` if an entity has the specified component(s) */
export function entityHasComponent(
  entity: Entity,
  componentFactory: ComponentFactory<never, object> | ComponentFactory<never, object>[],
) {
  if (Array.isArray(componentFactory)) {
    return componentFactory.every((fac) => entity.components[fac.__id]);
  } else return !!entity.components[componentFactory.__id];
}

/** @internal Determines if an entity is compatible with a given system */
export function entityMatchesSystem(entity: Entity, system: System<BaseSystemState>) {
  return system.componentArchetype && entity.componentArchetype.includes(system.componentArchetype);
}

/** @internal Recomputes the entity's `componentArchetype` based on the component list */
export function updateEntityComponentArchetype(entity: Entity) {
  entity.componentArchetype = computeComponentArchetype(Object.values(entity.components));
}
