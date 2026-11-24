import { createComponentFactory } from "@/core/component";
import { Flip } from "@/utils/types";
import { AudioEffect } from "@/core/audio";
import { Bounds } from "@/utils/math";

/** Creates a metadata component containing data used to identify an entity */
export const $metadata = createComponentFactory({
  name: "gamekit::$metadata",
  get: (data: {
    /** Unique entity id */
    id: string;
    /** Optional entity description */
    description?: string;
    /** Optional entity tags */
    tags?: string[];
    /** Optional entity categories */
    categories?: string[];
  }) => data,
});

/** Creates a transform component containing position, rotation and scale data */
export const $transform = createComponentFactory({
  name: "gamekit::$transform",
  get: (data?: {
    /** Position array [x, y] */
    pos?: [number, number];
    /** Rotation in radian */
    rot?: number;
    /** Scale array [sx, sy] */
    scale?: [number, number];
  }) => {
    return {
      pos: data?.pos ?? [0, 0],
      rot: data?.rot ?? 0,
      scale: data?.scale ?? [1, 1],
    };
  },
  hmr: false,
});

/** Creates a sprite component containing data used to render a sprite image */
export const $sprite = createComponentFactory({
  name: "gamekit::$sprite",
  get: (data: {
    /** Relative path from the `assets` directory */
    src: string;
    /** Dimensions of the rendered sprite [w, h] */
    size?: [number, number];
    /** Offset of the sprite from the center [x, y] */
    offset?: [number, number];
    /** Index of layer on which to draw. Higher layers are drawn on top of lower ones */
    layer?: number;
    /** Indicates how the sprite is flipped */
    flip?: Flip;
    /** The [x, y, w, h] cropping bounds */
    crop?: Bounds;
    /** The opacity of the sprite */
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
    };
  },
  deps: [$transform],
  singleton: false,
});

/** Creates an animated sprite component containing data used to render a spritesheet animation */
export const $animatedSprite = createComponentFactory({
  name: "gamekit::$animated-sprite",
  get: (data: {
    /** Relative path from the `assets` directory */
    src: string;
    /** Dimensions of the rendered sprite [w, h] */
    size: [number, number];
    /** Dimensions of each sprite in the sprite sheet [w, h] */
    spriteSize: [number, number];
    /** Duration of the entire animation in milliseconds */
    durationMs: number;
    /** Offset of the sprite from the center [x, y] */
    offset?: [number, number];
    /** Index of layer on which to draw. Higher layers are drawn on top of lower ones */
    layer?: number;
    /** The opacity of the sprite */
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
      spriteBounds: [] as Bounds[],
      spriteIndex: 0,
      spriteDuration: 0,
    };
  },
  deps: [$transform],
  singleton: false,
});

/** Creates an audio source component containing data used to control audio playback */
export const $audioSource = createComponentFactory({
  name: "gamekit::$audio-source",
  get: (data: {
    /** Relative path from the `assets` directory */
    src: string;
    /** Indicates if the playback is looping */
    loop?: boolean;
    /** Indicates if the playback should start automatically */
    autoplay?: boolean;
    /** Speed of the playback */
    speed?: number;
    /** Normalized volume of the playback */
    volume?: number;
    /** ID of channel to attach to playback */
    channelId?: string;
    /** List of audio effects to apply to playback */
    effects?: AudioEffect[];
    /** Spatial options of the playback. Setting this enables spatialization of the playback */
    spatial?: {
      /** Minimum distance from the audio listener at which the playback is at max volume */
      minDistance: number;
      /** Maximum distance from the audio listener at which the playback is effectively muted */
      maxDistance: number;
      /** Curve function to use for falloff computation */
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
      autoplay: data.autoplay ?? false,
      channelId: data.channelId,
      volume: data.volume ?? 1,
      speed: data.speed ?? 1,
      effects: data.effects,
      spatial: data.spatial,
      onend: data.onend,
      playback: -1,
    };
  },
  deps: [$transform],
});
