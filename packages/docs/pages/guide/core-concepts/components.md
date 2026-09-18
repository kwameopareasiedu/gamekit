# Components

Components describe individual pieces of an entity's state. They contain no behavior or logic and
are represented as plain data.

As an example, an entity's position, rotation, and scale is stored in a `transform` component,
while its current and maximum health can be stored in a `health` component.

An entity's capabilities are therefore defined by the components it contains rather than by a class
hierarchy.

Components should contain plain, serializable data. Including non-serializable data (e.g: functions)
will throw and error.

## Declaring a Component

Components are plain JavaScript objects. You'd typically create a function with configurable
parameters to return a component object. To simplify this, GameKit provides the
`createComponentFactory` function.

As an example, let's create a transform component, which encapsulates a position, rotation and
scale:

```typescript
import { createComponentFactory } from "gamekit-engine/core/component";

export const transform = createComponentFactory(
  "transform",
  (data?: {
    pos?: [number, number];
    rot?: number;
    scale?: [number, number]
  }) => {
    return {
      pos: data?.pos ?? [0, 0],
      rot: data?.rot ?? 0,
      scale: data?.scale ?? [1, 1],
    };
  },
  { hmr: false }
);

```

In the above example, `transform` is a function that can be used to create component objects, as
shown below:

```typescript
const transformComponent1 = transform();                // { pos: [0, 0], rot: 0, scale: [1, 1] }
const transformComponent2 = transform({ pos: [9, 2] }); // { pos: [9, 2], rot: 0, scale: [1, 1] }
```

## Dependencies

Sometimes, a component may require another component to function properly. As an example, for a
`sprite` component to be rendered, it requires position, rotation and scale from a `transform`
component.

This makes the sprite `sprite` dependent on the `transform` component. This relationship needs to be
specified when using `createComponentFactory` as shown below:

```typescript
export const transform = createComponentFactory(/* ... */);

export const sprite = createComponentFactory(
  "sprite",
  ...
  { requires: [transform] },
);
```

So an entity which includes the `sprite` component but not the `transform` component will throw an
error.

```typescript
const entity1 = createEntity("player", [sprite]);            // ❌ Error (sprite requires transform)
const entity2 = createEntity("player", [transform, sprite]); // ✅ Works
```

## Component HMR

HMR (Hot Module Reload) allows updates made to a component source code to be applied to a running
scene.

Components by default have HMR enabled, meaning changing a component value in your source code will
update all live entities which contain that component.

This can be useful for some components and unnecessary for some. As an example, you wouldn't want
your player to reset position anytime you make a change to your source code.

To prevent a component from being updated during a code change by default, indicate it using the
options argument when using `createComponentFactory` as shown below:

```typescript
export const transform = createComponentFactory(
  "transform",
  ...
    { hmr: false } // <- Indicates that transform fields will not be updated during an HMR event
);
```

> Component HMR can be overridden by entity HMR (More on this in the entity guide)

## Next Steps

In the next guide, we'll explore [entities](./entities.md) in more detail and see how they relate
with components.
