# Architecture

GameKit is designed around the **Entity-Component-System (ECS)** architecture. ECS separates game
data from the logic that operates on it, providing a data-oriented alternative to the traditional
object-oriented GameObject model.

In GameKit, **components** contain only data, **entities** are collections of components identified
by a unique ID, and **systems** contain the behavior that operates on entities.

## Components

Components describe individual pieces of an entity's state. They contain no behavior or logic and
are represented as plain data.

As an example, an entity's position, rotation, and scale is stored in a `transform` component,
while its current and maximum health can be stored in a `health` component.

An entity's capabilities are therefore defined by the components it contains rather than by a class
hierarchy.

## Entities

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

## Systems

Systems implement game logic/behavior. Each system declares the components it requires, and GameKit
provides it with the entities that match those requirements.

As an example, the sprite render system requires an entity to have both `transform` and `sprite`
components.

It does not need to know whether an entity represents a player, enemy, tree, projectile or anything
else. If the entity contains the required components, the system can operate on it.

The scene is responsible for determining which entities match each system and passing those
entities, along with the system's state into its lifecycle functions.

Systems remain isolated from one another. They do not directly own entities or depend on references
to other systems. Shared behavior emerges from multiple systems operating on the same component
data.

For example, a player entity containing `transform`, `sprite`, and `health` components may be
processed by a movement system during `update` and a sprite rendering system during `render`. The
systems remain independent and the entity's components are the common data they operate on.

### System Lifecycle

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

## Composition Over Inheritance

GameKit uses composition rather than object inheritance to describe game objects.

As an example, instead of defining a class hierarchy like so:

```text
GameObject -> Character -> Player
```

a player is constructed by composing the data it needs:

```text
Player Entity
- ID
- Components 
  - transform
  - sprite
  - health
  - playerMarker
```

Adding or removing a component changes which systems can operate on the entity. This makes component
composition the primary mechanism for defining an entity's capabilities.

The resulting architecture can be summarized as:

```text
Components  →    Plain data
Entities    →    Composition and identity
Systems     →    Behavior/Logic
Scenes      →    Orchestration
```

This separation is the foundation of GameKit's runtime architecture.

## Next Steps

Next, we'll explore [scenes](scenes.md) in more detail and learn how to organize your game level.
