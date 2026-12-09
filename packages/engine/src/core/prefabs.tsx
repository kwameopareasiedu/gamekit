import { createComponentFactory } from "@/core/component";
import {
  AudioEffect,
  configurePlayback,
  createPlayback,
  disposePlayback,
  getListenerOrientation,
} from "@/core/audio";
import { Flip } from "@/utils/types";
import {
  Bounds,
  clamp,
  cycle,
  Vector2,
  vectorDistance,
  vectorDot,
  worldPointToLocal,
} from "@/utils/math";
import { createSystem, DefaultSystemEvent } from "@/core/system";
import { Entity, getEntityComponent } from "@/core/entity";
import { getCamera } from "@/core/camera";
import { getAssetUrl, getImageAsset } from "@/core/assets";
import { cn, getTimeDelta } from "@/utils/helpers";
import { bufferImage, Shader } from "@/core/renderer";
import { JSX } from "@/utils/jsx-runtime";
import { onmount, onunmount, ref } from "@/core/ui";

const MUFFLER_EFFECT_NAME = "gamekit::spatial-muffler-lowpass";
const OPEN_CUTOFF = 20000;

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
    /** Custom object shader for rendering  */
    shader?: Shader<Any>;
  }) => {
    return {
      src: data.src,
      size: data.size ?? [24, 24],
      offset: data.offset ?? [0, 0],
      layer: Math.max(0, data.layer ?? 0),
      flip: data.flip ?? false,
      crop: data.crop ?? [0, 0, 0, 0],
      opacity: data.opacity ?? 1,
      shader: data.shader ?? null,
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
    cell: [number, number];
    /** Duration of the entire animation in milliseconds */
    durationMs: number;
    /** Indicates if the animation should loop continuously */
    loop?: boolean;
    /** Offset of the sprite from the center [x, y] */
    offset?: [number, number];
    /** Index of layer on which to draw. Higher layers are drawn on top of lower ones */
    layer?: number;
    /** The opacity of the sprite */
    opacity?: number;
    /** Custom object shader for rendering  */
    shader?: Shader<Any>;
  }) => {
    return {
      src: data.src,
      size: data.size,
      cell: data.cell,
      totalDuration: 0.001 * data.durationMs,
      layer: Math.max(0, data.layer ?? 0),
      opacity: data.opacity ?? 1,
      offset: data.offset ?? [0, 0],
      spriteBounds: [] as Bounds[],
      loop: data.loop ?? false,
      spriteIndex: 0,
      spriteDuration: 0,
      shader: data.shader ?? null,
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

/** @internal A system responsible for rendering `$sprite` components in entities */
export const $spriteRenderer = createSystem({
  name: "gamekit::sprite-renderer",
  deps: [$sprite, $transform],
  render: ({ entities }) => {
    for (const entity of entities) {
      const { pos, rot, scale } = getEntityComponent(entity, $transform)!;
      const sprites = getEntityComponent(entity, $sprite)!;

      for (const sprite of sprites) {
        const { src, size, offset, layer, flip, crop, opacity, shader } = sprite;
        const img = getImageAsset(src);
        bufferImage(img, pos, rot, scale, size, offset, layer, flip, crop, opacity, shader);
      }
    }
  },
});

/** @internal A system responsible for rendering `$animatedSprite` components in entities */
export const $animatedSpriteRenderer = createSystem({
  name: "gamekit::animated-sprite-renderer",
  deps: [$animatedSprite, $transform],
  start({ entities }) {
    for (const entity of entities) {
      const animatedSprites = getEntityComponent(entity, $animatedSprite)!;

      for (const animatedSprite of animatedSprites) {
        const { src, cell, totalDuration, spriteBounds } = animatedSprite;
        const img = getImageAsset(src);

        for (let y = 0; y < img.height; y += cell[1]) {
          for (let x = 0; x < img.width; x += cell[0]) {
            spriteBounds.push([x, y, ...cell]);
          }
        }

        animatedSprite.spriteDuration = totalDuration / spriteBounds.length;
      }
    }
  },
  update: ({ entities }) => {
    const dt = getTimeDelta();

    for (const entity of entities) {
      const animatedSprites = getEntityComponent(entity, $animatedSprite)!;

      for (const animatedSprite of animatedSprites) {
        const { totalDuration, spriteDuration, spriteBounds, spriteIndex, loop } = animatedSprite;
        if (spriteIndex === spriteBounds.length - 1 && !loop) continue;

        if (spriteDuration <= 0) {
          animatedSprite.spriteIndex = cycle(spriteIndex + 1, 0, spriteBounds.length - 1);
          animatedSprite.spriteDuration = totalDuration / spriteBounds.length;
        }

        animatedSprite.spriteDuration -= dt;
      }
    }
  },
  render: ({ entities }) => {
    for (const entity of entities) {
      const { pos, rot, scale } = getEntityComponent(entity, $transform)!;
      const animatedSprites = getEntityComponent(entity, $animatedSprite)!;

      for (const animatedSprite of animatedSprites) {
        const { src, size, cell, offset, layer, opacity, spriteIndex, spriteBounds, shader } =
          animatedSprite;
        const newScale = [scale[0] * (size[0] / cell[0]), scale[1] * (size[1] / cell[1])] as [
          number,
          number,
        ];
        const bounds = spriteBounds[spriteIndex];
        const img = getImageAsset(src);
        bufferImage(img, pos, rot, newScale, size, offset, layer, false, bounds, opacity, shader);
      }
    }
  },
  react: {
    [DefaultSystemEvent.ADD_ENTITY]: ({ data }) => {
      const entity = data as Entity;

      const animatedSprites = getEntityComponent(entity, $animatedSprite);

      for (const animatedSprite of animatedSprites) {
        const { src, cell, totalDuration, spriteBounds } = animatedSprite;
        const img = getImageAsset(src);

        for (let y = 0; y < img.height; y += cell[1]) {
          for (let x = 0; x < img.width; x += cell[0]) {
            spriteBounds.push([x, y, ...cell]);
          }
        }

        animatedSprite.spriteDuration = totalDuration / spriteBounds.length;
      }
    },
  },
});

/** @internal A system responsible for processing `$audioSource` components in entities */
export const $audioSourcePlayer = createSystem({
  name: "gamekit::audio-source-player",
  deps: [$audioSource],
  createState() {
    return {
      localUp: [0, 1] as Vector2,
    };
  },
  start({ entities }) {
    for (const entity of entities) {
      const comp = getEntityComponent(entity, $audioSource)!;
      const { src, loop, channelId, effects, autoplay, volume, speed, spatial, onend } = comp;
      // If spatialization is enabled, add a low-pass muffler for sounds behind listener position
      const resolvedEffects: AudioEffect[] | undefined = spatial
        ? [...(effects ?? []), { id: MUFFLER_EFFECT_NAME, type: "lowpass", cutoff: OPEN_CUTOFF }]
        : effects;

      comp.playback = createPlayback(src, {
        loop,
        autoplay,
        channelId,
        volume,
        speed,
        effects: resolvedEffects,
        onend,
      });
    }
  },
  update({ entities, state }) {
    for (const entity of entities) {
      const { playback, spatial } = getEntityComponent(entity, $audioSource)!;

      if (playback !== -1 && spatial) {
        // Run spatial audio calculation with the camera position as the listener position
        const { minDistance, maxDistance, falloff } = spatial;
        const { pos } = getEntityComponent(entity, $transform)!;
        const listenerPos = getCamera().pos;
        const listenerForward = getListenerOrientation();
        const camDist = vectorDistance(pos, listenerPos);
        const clampedDist = clamp(camDist, minDistance, maxDistance);
        const clampedDistRatio = (clampedDist - minDistance) / (maxDistance - minDistance);

        // If source is out of range, set volume to 0 and return early
        if (clampedDistRatio === 1) {
          configurePlayback(playback, { volume: 0, pan: 0 });
          continue;
        }

        const distanceGain = (() => {
          switch (falloff) {
            case "lin":
              return 1 - clampedDistRatio;
            case "log": {
              const invClampedDistRatio = 1 - clampedDistRatio;
              return invClampedDistRatio * invClampedDistRatio * invClampedDistRatio;
            }
            case "exp":
              return 1 - clampedDistRatio * clampedDistRatio * clampedDistRatio;
          }
        })();

        const localSourcePos = worldPointToLocal(listenerPos, listenerForward, pos);
        const dot = vectorDot(localSourcePos, state.localUp) || 0;
        const directionalGain = 0.5 * (1 + Math.abs(dot));
        const volume = distanceGain * directionalGain;
        const pan = Math.sign(localSourcePos[0]) * Math.abs(Math.abs(dot) - 1) || 0;
        const invVDistRatio = 1 - Math.abs(localSourcePos[1]) / maxDistance;
        const mufflerCutoff =
          dot < 0
            ? OPEN_CUTOFF *
              (invVDistRatio * invVDistRatio * invVDistRatio * invVDistRatio * invVDistRatio)
            : OPEN_CUTOFF;

        configurePlayback(playback, {
          volume,
          pan,
          effect: {
            id: MUFFLER_EFFECT_NAME,
            type: "lowpass",
            cutoff: mufflerCutoff,
          },
        });
      }
    }
  },
  react: {
    [DefaultSystemEvent.ADD_ENTITY]: ({ data }) => {
      const entity = data as Entity;
      const audioSource = getEntityComponent(entity, $audioSource);

      if (audioSource) {
        const { src, loop, channelId, effects, autoplay, volume, speed, spatial, onend } =
          audioSource;
        // If spatialization is enabled, add a low-pass muffler for sounds behind listener
        const resolvedEffects: AudioEffect[] | undefined = spatial
          ? [...(effects ?? []), { id: MUFFLER_EFFECT_NAME, type: "lowpass", cutoff: 20000 }]
          : effects;

        audioSource.playback = createPlayback(src, {
          loop,
          channelId,
          autoplay,
          volume,
          speed,
          effects: resolvedEffects,
          onend,
        });
      }
    },
    [DefaultSystemEvent.REMOVE_ENTITY]: ({ data }) => {
      const entity = data as Entity;
      const comp = getEntityComponent(entity, $audioSource);

      if (comp && comp.playback !== -1) {
        disposePlayback(comp.playback);
      }
    },
  },
  dispose({ entities }) {
    for (const entity of entities) {
      const { playback } = getEntityComponent(entity, $audioSource)!;
      if (playback !== -1) disposePlayback(playback);
    }
  },
});

interface SVGProps extends Partial<JSX.IntrinsicElements["div"]> {
  /** Relative path from the `assets` directory */
  src: string;
}

/**
 * A component which renders SVG asset files (E.g: `/src/assets/icon1.svg`)
 *
 * ```jsx
 *  <SVG path="icon1.svg" class="text-green-500" />
 * ```
 */
export function SVG({ src, class: _class, ...props }: SVGProps) {
  const root = ref<HTMLDivElement>();

  onmount(() => {
    const url = getAssetUrl(src);

    fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`svg asset: ${src} not found`);

      const markup = await res.text();
      if (!markup.startsWith("<svg"))
        throw new Error(`svg asset: ${src} does not start with "<svg"`);

      root.value!.innerHTML = markup;
    });
  });

  onunmount(() => {
    root.value!.innerHTML = "";
  });

  return <div ref={root} class={cn("gamekit__svg", _class)} {...props} />;
}

interface ImgProps extends Partial<JSX.IntrinsicElements["img"]> {
  /** Relative path from the `assets` directory */
  src: string;
}

/**
 * A component which renders images from the assets (E.g: `/src/assets/icon1.img`)
 *
 * ```jsx
 *  <Img src="icon1.img" />
 * ```
 */
export function Img({ src, alt, ...props }: ImgProps) {
  return <img src={getAssetUrl(src)} alt={alt} {...props} />;
}
