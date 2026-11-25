# Sprites

Sprites are the primary way of displaying images in GameKit. An entity with a `sprite` component can
be processed by the built-in `$spriteRenderer` system and rendered as part of the scene.

## Sprites

The `sprite` component describes the image used to render an entity.

```typescript
const playerSprite = sprite({
  src: "./assets/player.png",
});
```

The entity's `transform` component controls its position, rotation, and scale, while the `sprite`
component defines its visual appearance.

This keeps rendering data separate from spatial data and allows systems to modify either
independently.

## Customization

Sprite can be configured with additional parameters shown below:

```typescript
type Sprite = {
  readonly src: string;             // Relative path to asset from src/assets directory
  readonly size?: [number, number]; // Width and height of the sprite in the game world (Default: [24, 24])
  readonly layer?: number;          // Layer/Z-order of the sprite (Sprites on higher indexes appear infront) (Default: 0) 
  readonly flip?: Flip;             // Flip status the image (Can be "x", "y" or true) (Default: false)
  readonly crop?: Bounds;           // Edge insets to crop sprite (Default: [0, 0, 0, 0])
}
```

## Next Steps

In the next guide, we'll explore the [camera](../../topics/camera.md) and how you can use it to view more of
the game world.
