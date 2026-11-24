import { createSystem, DefaultSystemEvent } from "@/core/system";
import { bufferImage } from "@/core/renderer";
import { getImageAsset } from "@/core/assets";
import { Entity, getEntityComponent } from "@/core/entity";
import { $animatedSprite, $audioSource, $sprite, $transform } from "@/prefabs/component";
import {
  AudioEffect,
  configurePlayback,
  createPlayback,
  disposePlayback,
  getListenerOrientation,
} from "@/core/audio";
import { getCamera } from "@/core/camera";
import { clamp, cycle, Vector2, vectorDistance, vectorDot, worldPointToLocal } from "@/utils/math";
import { getTimeDelta } from "@/utils/helpers";

const MUFFLER_EFFECT_NAME = "gamekit::spatial-muffler-lowpass";
const OPEN_CUTOFF = 20000;

/** @internal A system responsible for rendering sprite components in entities */
export const $spriteRenderer = createSystem({
  name: "gamekit::sprite-renderer",
  deps: [$sprite, $transform],
  render: ({ entities }) => {
    for (const entity of entities) {
      const { pos, rot, scale } = getEntityComponent(entity, $transform)!;
      const sprites = getEntityComponent(entity, $sprite)!;

      for (const sprite of sprites) {
        const { src, size, offset, layer, flip, crop, opacity } = sprite;
        const img = getImageAsset(src);
        bufferImage(img, pos, rot, scale, size, offset, layer, flip, crop, opacity);
      }
    }
  },
});

/** @internal A system responsible for rendering animated sprite components in entities */
export const $animatedSpriteRenderer = createSystem({
  name: "gamekit::animated-sprite-renderer",
  deps: [$animatedSprite, $transform],
  start({ entities }) {
    for (const entity of entities) {
      const animatedSprites = getEntityComponent(entity, $animatedSprite)!;

      for (const animatedSprite of animatedSprites) {
        const { src, spriteSize, totalDuration, spriteBounds } = animatedSprite;
        const img = getImageAsset(src);

        for (let y = 0; y < img.height; y += spriteSize[1]) {
          for (let x = 0; x < img.width; x += spriteSize[0]) {
            spriteBounds.push([x, y, ...spriteSize]);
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
        const { totalDuration, spriteDuration, spriteBounds, spriteIndex } = animatedSprite;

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
        const { src, size, offset, layer, opacity, spriteIndex, spriteBounds } = animatedSprite;
        const bounds = spriteBounds[spriteIndex];
        const img = getImageAsset(src);
        bufferImage(img, pos, rot, scale, size, offset, layer, false, bounds, opacity);
      }
    }
  },
  react: {
    [DefaultSystemEvent.ADD_ENTITY]: ({ data }) => {
      const entity = data as Entity;

      const animatedSprites = getEntityComponent(entity, $animatedSprite);

      for (const animatedSprite of animatedSprites) {
        const { src, spriteSize, size, totalDuration, spriteBounds } = animatedSprite;
        const img = getImageAsset(src);

        for (let y = 0; y < img.height; y += spriteSize[1]) {
          for (let x = 0; x < img.width; x += spriteSize[0]) {
            spriteBounds.push([x, y, ...size]);
          }
        }

        animatedSprite.spriteDuration = totalDuration / spriteBounds.length;
      }
    },
  },
});

/** @internal A system responsible for processing audio source components in entities */
export const $audioPlayer = createSystem({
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
