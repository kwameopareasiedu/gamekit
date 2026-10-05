# Shadow Garden

Shadow Garden is a small top-down survival game built as a milestone project for **GameKit**, a custom web-based 2D game
engine.

The project serves primarily as a practical integration test for the engine. Its scope is intentionally limited so
development remains focused on validating engine systems rather than producing a full game.

## Gameplay

The player moves through a dark arena while hostile shadows pursue them.

Safe zones periodically appear around the world. Reaching one provides temporary protection against nearby shadows,
requiring the player to continuously move between safety and danger while surviving for as long as possible.

## Engine Features Tested

Shadow Garden exercises several GameKit features together in a real gameplay scenario:

* Entity-Component-System (ECS) architecture
* Runtime entity creation and removal
* System lifecycle and event communication
* Sprite rendering and texture atlases
* GPU instancing
* Camera movement
* Logical resolution and letterboxing
* Framebuffer rendering
* Screen-space post-processing shaders
* Hot Module Replacement (HMR)

The project is also used to identify architectural and performance issues that are difficult to observe through isolated
engine tests.

## Architecture

Gameplay is implemented using GameKit's ECS architecture.

Entities contain data components describing properties such as transforms, sprites, health, and gameplay roles. Systems
operate on matching entities to implement movement, enemy behavior, spawning, interactions, rendering, and other game
logic.

Communication between otherwise isolated systems is handled through GameKit's system event mechanism.

## Rendering

Sprites are rendered through GameKit's WebGL backend using texture atlases and GPU instancing.

The completed scene is rendered to an offscreen framebuffer before being drawn to the canvas. This allows full-screen
fragment shaders to apply post-processing effects to the final frame.

The camera and projection system maintain a fixed logical game space while the renderer adapts to different physical
display resolutions.

## Scope

Shadow Garden deliberately does not depend on several engine features that have not yet been implemented, including:

* Physics
* Audio
* User interface
* Networking

Where necessary, gameplay interactions use lightweight game-specific logic rather than introducing premature
general-purpose engine systems.

## Purpose

Shadow Garden is not intended to demonstrate a finished or production-ready game. It represents a development milestone
for GameKit: the point at which its core ECS, rendering, camera, HMR, and post-processing systems can operate together
to support a small playable game.

Future milestone projects will expand in scope as additional GameKit capabilities are introduced.
