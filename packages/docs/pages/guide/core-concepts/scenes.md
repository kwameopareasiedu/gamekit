# Scenes

A **scene** represents a self-contained game world. It groups the entities, systems and assets
required for a particular part of the game and manages their runtime.

A scene can be a game level, menu, loading screen or separate game state.

## Defining a Scene

A scene declares the resources required to construct and run it, the initial set of entities, and
the systems necessary to implement the desired logic.

```ts
import { createScene } from "gamekit-engine/core/scene";

/* ... */

const scene = createScene({
  id: "game",
  assets: [
    { path: "player.png", category: "image" },
    { path: "enemy.png", category: "image" },
  ],
  entities: [player, enemy],
  systems: [
    physics,
    spriteRenderer,
    playerMovement,
    damageController,
    enemyAI,
    /* ... */
  ],
});
```

When the scene starts, GameKit prepares its declared assets, creates its entities, initializes its
systems, and begins processing the scene.

## System Orchestration

The scene acts as the runtime orchestrator for its systems, managing their lifecycle.

When a scene starts, it creates state objects for each system, then it executes the `start` function
of each system to initialize them.

The scene groups all entities based on the components each system declares (known as **archetype**),
and passes them to the system during the update/render phase of the engine.

## Entity Management

During runtime, entities can be added to and removed from the scene using the `addEntity` and
`removeEntity` functions.

```typescript
import { addEntity, removeEntity } from "gamekit-engine/core/scene";

...

const spawnSystem = createSystem({
  id: "spawn-system",
  update() {
    if (/* Some condition is met */) {
      addEntity(/* Entity instance */);
    }
  }
});

const cleanupSystem = createSystem({
  id: "cleanup-system",
  update() {
    if (/* Some condition is met */) {
      removeEntity(/* Entity instance */);
    }
  }
});
```

## Scene Isolation

Scenes own their runtime state independently. Entities and systems belonging to one scene do not
carry over to another.

This keeps each scene self-contained and allows GameKit to initialize and dispose its resources as a
single unit.

## Next Steps

In the next guide, we'll explore [components](./components.md) in more detail.
