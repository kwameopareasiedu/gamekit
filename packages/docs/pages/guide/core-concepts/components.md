# Components

Components describe individual pieces of an entity's state. They contain no behavior or logic and
are represented as plain data.

As an example, an entity's position, rotation, and scale is stored in a `Transform` component,
while its current and maximum health can be stored in a `Health` component.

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
    } satisfies Transform;
  },
);

```

In the above example, `transform` is a function that can be used to create component objects, as
shown below:

```typescript
const transformComponent1 = transform();                // { pos: [0, 0], rot: 0, scale: [1, 1] }
const transformComponent2 = transform({ pos: [9, 2] }); // { pos: [9, 2], rot: 0, scale: [1, 1] }
```

> Declaring a component factory at the top-level of a file makes it eligible for HMR.

## Next Steps

In the next guide, we'll explore [entities](./entities.md) in more detail and see how they relate
with components.
