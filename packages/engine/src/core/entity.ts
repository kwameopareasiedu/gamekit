import { Component, ComponentFactory } from "@/core/component";
import { HmrAware } from "@/types/hmr-aware";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity extends HmrAware {
  readonly components: Record<string, Component<object> | undefined>;
}

/** @internal Registry to track system objects. Used during HMR reconciliation */
export const entityRegistry: Record<string, Entity> = {};

/** Creates and returns an entity */
export function createEntity(id: string, components: Component<object>[]) {
  const uniqueComponents = {} as Record<string, Component<object>>;

  for (const comp of components) {
    if (uniqueComponents[comp.__id]) {
      throw `duplicated entity component: "${comp.__id}"`;
    }

    uniqueComponents[comp.__id] = comp;
  }

  for (const comp of components) {
    const requirements = (comp as { __requires?: string[] }).__requires ?? [];
    const requirementsSatisfied =
      requirements.every((reqCompId) => !!uniqueComponents[reqCompId]) ?? true;

    if (!requirementsSatisfied) {
      const requirementIds = requirements.map((reqCompId) => reqCompId);
      throw `component: "${comp.__id}" requires: ${requirementIds.join(", ")}`;
    }
  }

  const entity: Entity = { __id: id, __version: Date.now(), components: uniqueComponents };
  entityRegistry[id] = entity;
  return entity;
}

/** Extracts the typed component object from an entity, given its corresponding factory function */
export function getEntityComponent<C extends object>(
  entity: Entity,
  componentFactory: ComponentFactory<never, C>,
) {
  return entity.components[componentFactory.__id] as Omit<C, keyof HmrAware | "__requires">;
}
