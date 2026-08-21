import { Component } from "@/core/component";

/** Entities are simply a group of components with an id that represent a game world object */
export interface Entity {
  readonly id: string;
  readonly components: Record<string, Component<object> | undefined>;
}

/** Creates and returns an entity */
export function defineEntity(id: string, components: Component<object>[]) {
  const uniqueComponents = {} as Record<string, Component<object>>;

  for (const comp of components) {
    if (uniqueComponents[comp.__id]) throw `duplicated entity component: "${comp.__id}"`;

    uniqueComponents[comp.__id] = comp;
  }

  const entity: Entity = { id, components: uniqueComponents };

  return entity;
}
