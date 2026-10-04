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
    playOnMount?: boolean;
    channelId?: string;
    effects?: AudioEffect[];
  }) => ({
    src: data.src,
    loop: data.loop ?? false,
    playOnMount: data.playOnMount ?? false,
    channelId: data.channelId,
    effects: data.effects,
    playback: -1,
  }),
);
