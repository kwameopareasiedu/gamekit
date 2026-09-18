# Entities

Entities represent individual objects within a scene. An entity is simply a collection of components
with a unique ID.

For example, a player entity might contain:

```text
Player
- ID
- Components 
  - transform
  - sprite
  - health
  - playerMarker
```

And an enemy entity could contain many of the same components:

```text
Enemy
- ID
- Components 
  - transform
  - sprite
  - health
  - enemyMarker
```

Neither entity contains movement, rendering, combat or other game logic. They contain only the data
required by systems.

Lastly, entities with the same component structure can still have completely different runtime
values.

## Declaring an Entity

Just like components, entities are also plain JavaScript objects. You'd typically create a function
with configurable parameters to return an entity object.

To simplify this, GameKit provides the `createEntityFactory` function. This registers your
entity-returning function with an internal registry, which is used during HMR (_more on HMR
later_).

As an example, let's create a player entity, which makes use of the `transform` component we created
in the previous guide:

```typescript
import { createEntityFactory } from "gamekit-engine/core/entity";

export const createPlayer = createEntityFactory("player", () => [
  transform(),
  sprite({ path: "player.png", size: [64, 64], layer: 0 }),
  health(100),
]);
```

## Composition

An entity's component composition determines which systems can operate on it.

A system requiring `transform` and `sprite`, for example, automatically matches every entity
containing both components.

## Entity HMR

HMR (Hot Module Reload) allows updates made to an entity source code to be applied to a running
scene.

While component factories can specify whether they participate in HMR or not, an entity can override
that at creation time.

As an example, the `transform` component is excluded from HMR, however if you want it enabled for a
particular entity, you can specify when using `createEntity` as shown below:

```typescript
import { createEntity } from "gamekit-engine/core/entity";

export const player = createEntity(
  "player",
  [
    transform({ hmr: true }), // <- This instance of the `transform` component will response to HMR
    ...
  ]
);
```

## Next Steps

In the next guide, we'll explore [systems](./systems.md) in more detail, how they implement behavior
logic and how they tie into the ECS architecture.
