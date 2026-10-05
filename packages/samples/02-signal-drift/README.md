# Signal Drift

A small GameKit milestone project focused on spatial audio and attenuation.

## Concept

You are drifting through a dark, open space searching for signal sources.

The sources are stationary and scattered throughout the world. Their audio provides the primary
means of locating them: as you move closer, the signal becomes louder and its position shifts across
the stereo field.

There is no navigation system, collision, or physics simulation. Movement is intentionally simple so
the project can focus on testing GameKit's audio and rendering capabilities.

## Gameplay

The player controls a small craft that can move freely through the space.

Each signal source continuously emits an audio signal. The source's position determines how it is
heard:

- Distance from the player controls volume through attenuation.
- Horizontal position relative to the player controls stereo panning.
- Signals become easier to locate as the player approaches them.

The objective is simply to locate the signal sources scattered around the environment.

## GameKit Features

Signal Drift exercises the following engine capabilities:

- ECS entities and systems
- Sprite rendering
- Camera movement
- Audio playback
- Independent audio playback instances
- Audio channels
- Audio filters
- 2D spatial audio
- Distance-based attenuation
- Stereo panning
- System events
- Framebuffer rendering and post-processing

## Scope

The project deliberately avoids features that are not required for the milestone.

There is no:

- Physics simulation
- Collision detection
- Navigation or pathfinding
- Realistic 3D spatialization
- Doppler effect
- Occlusion or obstruction simulation

Spatial audio uses a simple 2D model: distance affects gain, while horizontal displacement affects
stereo pan.

## Milestone Goal

Signal Drift should demonstrate that GameKit can combine its ECS, rendering, camera, and audio
systems into a small interactive experience where audio is an important part of gameplay rather than
merely background music.
