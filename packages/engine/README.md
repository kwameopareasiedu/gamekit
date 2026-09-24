# GameKit

GameKit is a lightweight web-based 2D game engine built with TypeScript and WebGL for creating
simple games fast.

It uses an **Entity-Component-System (ECS)** architecture, keeping game data in components, entities
as collections of that data and behavior within systems.

## Features

* ECS architecture
* System lifecycle and event communication
* WebGL 2D rendering (with GPU instancing)
* Automatic texture atlas generation
* Logical resolution and letterboxing
* 2D camera with positioning and zoom
* Screen-space shaders and post-processing
* Asset discovery and loading
* Hot Module Replacement

## Samples

**Shadow Garden** is the current milestone sample: a small top-down survival game built to exercise
GameKit's ECS, runtime entities, camera, sprite rendering, texture atlases, framebuffers, shaders,
and HMR together in a playable project.

## Status

GameKit is under active development. Its current focus is establishing a small, coherent foundation
for building 2D games on the web without introducing unnecessary abstractions.
