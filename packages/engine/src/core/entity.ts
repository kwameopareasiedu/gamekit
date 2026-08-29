import { Component } from "@/core/component";
import { HmrAware } from "@/utils/types";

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

  const entity: Entity = { __id: id, __version: Date.now(), components: uniqueComponents };
  entityRegistry[id] = entity;
  return entity;
}
