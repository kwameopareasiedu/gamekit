import { Component, ComponentFactory, computeComponentArchetype } from "@/core/component";
import { BaseSystemState, System } from "@/core/system";
import { HmrAware } from "@/types/shared";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity extends HmrAware {
  /** List of components making up this entity */
  readonly components: Record<string, Component<AnyObject> | undefined>;
  /** A unique key of the sorted system's component ids */
  componentArchetype: string;
}

/** Represents an entity factory function */
export type EntityFactory<A> = ((...[init]: A extends void ? [] : [A]) => Entity) & HmrAware;

/** @internal Registry to track entity factory functions. Used during HMR reconciliation */
export const entityFactoryRegistry: Record<string, EntityFactory<Any>> = {};

/** Registers and returns an entity factory function used to create entity instances */
export function createEntityFactory<A = void>(
  type: string,
  factory: (init: A) => Component<Any>[],
) {
  function wrappedFactory(...[init]: A extends void ? [] : [A]) {
    const components = factory(init as never) as Component<AnyObject>[];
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

  const hmrProps: HmrAware = { __id: type, __version: Date.now() };
  const hmrAwareFactory = Object.assign(wrappedFactory, hmrProps);

  entityFactoryRegistry[type] = hmrAwareFactory as never;

  return hmrAwareFactory;
}

/** Extracts the typed component object from an entity, given its corresponding factory function */
export function getEntityComponent<C extends object>(
  entity: Entity,
  componentFactory: ComponentFactory<never, C>,
) {
  return entity.components[componentFactory.__id] as
    Omit<C, keyof HmrAware | "__requires"> | undefined;
}

/** Determines if an entity is compatible with a given system */
export function entityIsCompatibleWithSystem(entity: Entity, system: System<BaseSystemState>) {
  return entity.componentArchetype.includes(system.componentArchetype);
}

/** Recomputes the entity's `componentArchetype` based on the component list */
export function updateEntityComponentArchetype(entity: Entity) {
  entity.componentArchetype = computeComponentArchetype(Object.values(entity.components));
}
