# Hot Module Replacement

GameKit supports **Hot Module Replacement (HMR)** during development, allowing game code to be
updated without having to refresh the browser to restart your running scene whenever possible.

HMR is handled automatically by the engine out of the box, so your code doesn't have to

## Systems HMR

Systems can be replaced while the scene is running.

When a system changes, GameKit disposes the existing system before replacing it with the updated
definition. The new system then continues through its normal lifecycle.

The steps taken are outlined below:

1. Change the source code of a system (or a file which contains a system definition)
2. The dev server detects the change and notifies GameKit
3. The engine waits until the end of the current frame
4. GameKit calls the `dispose` function of the target system
5. The new system is swapped in its place, and its `start` function is called to initialize itself
6. The next frame begins with the updated system

External resources owned by a system should therefore be released during `dispose`.

## Entities HMR

Entity definitions act as templates for creating entities. Once an entity is live though, its
component values are considered runtime state.

When an entity definition changes, HMR reconciles its **component structure**, not its existing
component values.

Remember that an entity is simply a collection of components with a unique ID, so a "**definition
change**" means one of three things:

1. A component was added to the entity definition
2. A component was removed from the entity definition
3. A component was updated in the entity definition

### Component Added

When a component is added to the entity definition source, during HMR, the engine will iterate over
all live instances and add the component to them.

### Component Removed

When a component is removed from the entity definition source, during HMR, the engine will iterate
over all live instances and remove the component from them.

> Note that this will also affect which systems can operate on the updated entities.

### Component Updated

When a component is updated in the entity definition source, during HMR, the engine will iterate
over all live instances and add/remove component value keys accordingly

> Existing component value keys are not updated during HMR. They will only be applied to new
> entities created afterward.
> 
> If you need live instance to update component values, you will need to refresh the page.

## Full Reloads

Some changes cannot be reconciled safely with the running scene. In these cases, GameKit performs a
full page reload rather than attempting to preserve potentially incompatible runtime state.

HMR prioritizes preserving a valid and predictable game state over preserving every live edit.

