import { createComponentFactory } from "@/core/component";
import { Bounds } from "@/types/shared";
import { Sprite, Transform } from "@/types/prefabs";
import { AudioEffect } from "@/core/audio";

/**
 * Creates a metadata component consisting of a required `id` string and optional `description`,
 * `tags` and `categories`.
 */
export const metadata = createComponentFactory(
  "gamekit::metadata",
  (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
);

/** Creates a transform component which contains position, rotation and scale data */
export const transform = createComponentFactory(
  "gamekit::transform",
  (data?: { pos?: [number, number]; rot?: number; scale?: [number, number] }) => {
    return {
      pos: data?.pos ?? [0, 0],
      rot: data?.rot ?? 0,
      scale: data?.scale ?? [1, 1],
    } satisfies Transform;
  },
  { hmr: false },
);

/** Creates a sprite component to render images on an entity */
export const sprite = createComponentFactory(
  "gamekit::sprite",
  (data: {
    src: string;
    size?: [number, number];
    layer?: number;
    flip?: "x" | "y" | boolean;
    crop?: Bounds;
  }) => {
    return {
      src: data.src,
      size: data.size ?? [24, 24],
      layer: Math.max(0, data.layer ?? 0),
      flip: data.flip ?? false,
      crop: data.crop ?? [0, 0, 0, 0],
    } satisfies Sprite;
  },
  { requires: [transform] },
);

/** Creates an audio source component play audio from and entity */
export const audioSource = createComponentFactory(
  "gamekit::audio-source",
  (data: {
    src: string;
    loop?: boolean;
    autoPlay?: boolean;
    channelId?: string;
    effects?: AudioEffect[];
    spatial?: {
      minDistance: number;
      maxDistance: number;
      maxMufflerCutoff: number;
      falloff: "lin" | "log" | "exp";
    };
  }) => {
    if (data.spatial) {
      if (data.spatial.minDistance < 0) {
        throw new Error("audioSource spatial minDistance cannot be less than 0");
      } else if (data.spatial.maxDistance < data.spatial.minDistance) {
        throw new Error("audioSource spatial maxDistance cannot be less than maxDistance");
      } else if (data.spatial.maxMufflerCutoff < 0) {
        throw new Error("audioSource spatial maxMufflerCutoff cannot be less than 0");
      }
    }

    return {
      src: data.src,
      loop: data.loop ?? false,
      autoPlay: data.autoPlay ?? false,
      channelId: data.channelId,
      effects: data.effects,
      spatial: data.spatial,
      playback: -1,
    };
  },
  { requires: [transform] },
);
