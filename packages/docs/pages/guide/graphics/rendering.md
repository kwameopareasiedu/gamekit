# Rendering

GameKit renders 2D graphics through its WebGL backend. Rendering is integrated with ECS through the
built-in `$spriteRenderer` system.

## Sprite Rendering

Entities are rendered by attaching a `sprite` component alongside the components required to
position them in the scene.

```typescript
const player = createEntity("player", [transform(), sprite({ path: "path/to/asset" })]);
```

The `$spriteRenderer` system processes matching entities during the `render` phase and issues the
appropriate draw calls to the WebGL backend.

The `transform` component determines the location, rotation and scale, while the `sprite`component
describes its visual properties.

## Render Lifecycle

The render lifecycle is completely managed by the built-in `$spriteRenderer` system. Your game code
simply needs to control the properties of the `sprite` component.

## Next Steps

In the next guide, we'll take a look at the [`sprite`](./sprites.md) component which is
responsible for rendering entities to the screen.
