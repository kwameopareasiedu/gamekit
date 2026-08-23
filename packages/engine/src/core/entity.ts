import { Component } from "@/core/component";
import { HmrAware } from "@/utils/types";
import { Registry } from "@/utils/registry";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity extends HmrAware {
  readonly id: string;
  readonly components: Record<string, Component<object> | undefined>;
}

/** Registry to track system objects. Used during HMR */
export const __internal__entityRegistry = new Registry<Entity>();

/** Creates and returns an entity */
export function createEntity(id: string, components: Component<object>[]) {
  const uniqueComponents = {} as Record<string, Component<object>>;

  for (const comp of components) {
    if (uniqueComponents[comp.__id]) {
      throw `duplicated entity component: "${comp.__id}"`;
    }

    uniqueComponents[comp.__id] = comp;
  }

  const entity: Entity = {
    id,
    __id: id,
    __type: "entity",
    __version: Date.now(),
    components: uniqueComponents,
  };

  __internal__entityRegistry.register(id, entity);

  return entity;
}
