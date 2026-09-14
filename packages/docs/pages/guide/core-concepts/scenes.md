# Scenes

A **scene** represents a self-contained game world. It groups the entities, systems, and assets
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
  assetPaths: ["player.png", "enemy.png"],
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

## Entity & System Management

The scene acts as the runtime orchestrator for its systems, managing their lifecycle.

When a scene starts, it creates state objects for each system, then it executes the `start` function
of each system to initialize them.

The scene groups all entities based on the components each system declares (known as **archetype**),
and passes them to the system during the update/render phase of the engine.

## System Lifecycle

The scene controls system execution through the GameKit lifecycle:

```text
start → update → render → dispose
          ↑        |
          |________|
```

| Function  | Description                                            |
|-----------|--------------------------------------------------------|
| `start`   | Called once by the scene to initialize the system      |
| `update`  | Called one or more times per frame to run update logic |
| `render`  | Called once per frame during the frame render phase    |
| `dispose` | Called once by the scene to perform cleanup            |

When a scene ends, its systems are disposed and scene-owned resources are released.

## Scene Isolation

Scenes own their runtime state independently. Entities and systems belonging to one scene do not
carry over to another.

This keeps each scene self-contained and allows GameKit to initialize and dispose its resources as a
single unit.

## Next Steps

In the next guide, we'll explore [components](./components.md) in more detail.
