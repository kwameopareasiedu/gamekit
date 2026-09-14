# Systems

A **system** contains the behavior and logic of a scene. While components store data and entities
compose that data, systems operate on entities whose components match their requirements.

Systems do not own entities. The scene manages entities, determines which ones match each system,
and supplies them during the system lifecycle functions.

## Defining a System

GameKit provides the `createSystem` function. This registers your system with an internal registry,
which is used during HMR (_more on HMR later_).

```typescript
import { createSystem } from "gamekit-engine/core/system";

/* ... */

export const playerMovement = createSystem({
  id: "player-movement",
  componentFactories: [playerMarker],
  update(state, entities) {
    /* Update logic here */
  },
});
```

In the example above, we created a system called `playerMovement`, which operates on entities with
the `playerMaker` component, and implements the `update` lifecycle function.

Therefore, entity that do not have the required `playerMarker` component are skipped from the player
movement system.

## Lifecycle

Systems follow a lifecycle managed by the scene:

```text
start → update → render → dispose
          ↑        |
          |________|
```

| Function  | Description                                                                    |
|-----------|--------------------------------------------------------------------------------|
| `start`   | Called once by the scene to initialize the system                              |
| `update`  | Called one or more times per frame to run update logic                         |
| `react`   | Called one or more times per frame to process events generated during `update` |
| `render`  | Called once per frame during the frame render phase                            |
| `dispose` | Called once by the scene to perform cleanup                                    |

A system may implement only the lifecycle functions it requires.

Each of these functions are called with the following arguments:

1. The state object which is a mutable object the system can read/write data from
2. The list of entities that match the system's component declaration.

The scene controls when these functions run and passes the system's current state and matching
entities to them.

## System State

Systems may maintain state that belongs to the system itself rather than to an individual entity.

This state is created when the system is initialized and is provided to its lifecycle functions
alongside the matching entities.

> Entity-specific state should remain in components.

## Systems Within a Scene

Systems exist as part of a scene. A scene determines which systems are active, manages their
lifecycle, and maintains the relationship between systems and matching entities.

Together, the responsibilities remain clearly separated:

```text
Components  →    Plain data
Entities    →    Composition and identity
Systems     →    Behavior/Logic
Scenes      →    Entity/System Orchestration
```

## Next Steps

In the next guide, we'll go over how [systems events](./system-events.md) and how they enable
system-to-system communication.
