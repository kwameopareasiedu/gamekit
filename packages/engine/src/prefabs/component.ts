import { createComponentFactory } from "@/core/component";
import { AnimatedSprite, Sprite, Transform } from "@/utils/types";
import { AudioEffect } from "@/core/audio";
import { Bounds } from "@/utils/math";

/**
 * Creates a metadata component consisting of a required `id` string and optional `description`,
 * `tags` and `categories`.
 */
export const $metadata = createComponentFactory({
  name: "gamekit::$metadata",
  get: (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
});

/** Creates a transform component which contains position, rotation and scale data */
export const $transform = createComponentFactory({
  name: "gamekit::$transform",
  get: (data?: { pos?: [number, number]; rot?: number; scale?: [number, number] }) => {
    return {
      pos: data?.pos ?? [0, 0],
      rot: data?.rot ?? 0,
      scale: data?.scale ?? [1, 1],
    } satisfies Transform;
  },
  hmr: false,
});

/** Creates a sprite component to render images on an entity */
export const $sprite = createComponentFactory({
  name: "gamekit::$sprite",
  get: (data: {
    src: string;
    size?: [number, number];
    offset?: [number, number];
    layer?: number;
    flip?: "x" | "y" | boolean;
    crop?: Bounds;
    opacity?: number;
  }) => {
    return {
      src: data.src,
      size: data.size ?? [24, 24],
      offset: data.offset ?? [0, 0],
      layer: Math.max(0, data.layer ?? 0),
      flip: data.flip ?? false,
      crop: data.crop ?? [0, 0, 0, 0],
      opacity: data.opacity ?? 1,
    } satisfies Sprite;
  },
  deps: [$transform],
  singleton: false,
});

/** Creates an animated sprite component to render a sprite sheet on an entity */
export const $animatedSprite = createComponentFactory({
  name: "gamekit::$animated-sprite",
  get: (data: {
    src: string;
    size: [number, number];
    spriteSize: [number, number];
    durationMs: number;
    offset?: [number, number];
    layer?: number;
    opacity?: number;
  }) => {
    return {
      src: data.src,
      size: data.size,
      spriteSize: data.spriteSize,
      totalDuration: 0.001 * data.durationMs,
      layer: Math.max(0, data.layer ?? 0),
      opacity: data.opacity ?? 1,
      offset: data.offset ?? [0, 0],
      spriteBounds: [] as AnimatedSprite["spriteBounds"],
      spriteIndex: 0,
      spriteDuration: 0,
    } satisfies AnimatedSprite;
  },
  deps: [$transform],
  singleton: false,
});

/** Creates an audio source component play audio from and entity */
export const $audioSource = createComponentFactory({
  name: "gamekit::$audio-source",
  get: (data: {
    src: string;
    loop?: boolean;
    autoPlay?: boolean;
    channelId?: string;
    effects?: AudioEffect[];
    spatial?: {
      minDistance: number;
      maxDistance: number;
      falloff: "lin" | "log" | "exp";
    };
    onend?: () => void;
  }) => {
    if (data.spatial) {
      if (data.spatial.minDistance < 0) {
        throw new Error("audioSource spatial minDistance cannot be less than 0");
      } else if (data.spatial.maxDistance < data.spatial.minDistance) {
        throw new Error("audioSource spatial maxDistance cannot be less than maxDistance");
      }
    }

    return {
      src: data.src,
      loop: data.loop ?? false,
      autoPlay: data.autoPlay ?? false,
      channelId: data.channelId,
      effects: data.effects,
      spatial: data.spatial,
      onend: data.onend,
      playback: -1,
    };
  },
  deps: [$transform],
});
