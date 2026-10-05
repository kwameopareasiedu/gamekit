import { createSystem, NativeSystemEvent } from "@/core/system";
import { drawImage } from "@/core/renderer";
import { getImageAsset } from "@/core/assets";
import { Entity, getEntityComponent } from "@/core/entity";
import { audioSource, sprite, transform } from "@/prefabs/component";
import {
  AudioEffect,
  configurePlayback,
  createPlayback,
  disposePlayback,
  getListenerOrientation,
  startPlayback,
} from "@/core/audio";
import { getCamera } from "@/core/camera";
import { clamp, vectorDistance, vectorDot, worldPointToLocal } from "@/utils/math";
import { Vector2 } from "@/types/shared";

const MUFFLER_EFFECT_NAME = "gamekit::spatial-muffler-lowpass";
const OPEN_CUTOFF = 20000;

/** @internal A system responsible for rendering sprite components in entities */
export const spriteRenderer = createSystem({
  id: "gamekit::sprite-renderer",
  componentFactories: [sprite, transform],
  render: ({ entities }) => {
    for (const entity of entities) {
      const { src, size, layer, flip, crop } = getEntityComponent(entity, sprite)!;
      const { pos, rot, scale } = getEntityComponent(entity, transform)!;
      const img = getImageAsset(src);

      drawImage(img, pos, rot, scale, size, layer, flip, crop);
    }
  },
});

/** @internal A system responsible for processing audio source components in entities */
export const audioSourcePlayer = createSystem({
  id: "gamekit::audio-source-player",
  componentFactories: [audioSource],
  createState() {
    return {
      localUp: [0, 1] as Vector2,
    };
  },
  start({ entities }) {
    for (const entity of entities) {
      const comp = getEntityComponent(entity, audioSource)!;
      const { src, loop, channelId, effects, autoPlay, spatial } = comp;
      // If spatialization is enabled, add a low-pass muffler for sounds behind listener position
      const resolvedEffects: AudioEffect[] | undefined = spatial
        ? [...(effects ?? []), { id: MUFFLER_EFFECT_NAME, type: "lowpass", cutoff: OPEN_CUTOFF }]
        : effects;

      comp.playback = createPlayback(src, { loop, channelId, effects: resolvedEffects });

      if (autoPlay) startPlayback(comp.playback);
    }
  },
  update({ entities, state }) {
    for (const entity of entities) {
      const { playback, spatial } = getEntityComponent(entity, audioSource)!;

      if (playback !== -1 && spatial) {
        // Run spatial audio calculation with the camera position as the listener position
        const { minDistance, maxDistance, falloff } = spatial;
        const { pos } = getEntityComponent(entity, transform)!;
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
  react({ events }) {
    const addEntityEvents = events[NativeSystemEvent.ADD_ENTITY];
    const removeEntityEvents = events[NativeSystemEvent.REMOVE_ENTITY];

    if (addEntityEvents) {
      for (const evt of addEntityEvents) {
        const entity = evt.data as Entity;
        const comp = getEntityComponent(entity, audioSource);

        if (comp) {
          const { src, loop, channelId, effects, autoPlay, spatial } = comp;
          // If spatialization is enabled, add a low-pass muffler for sounds behind listener
          const resolvedEffects: AudioEffect[] | undefined = spatial
            ? [...(effects ?? []), { id: MUFFLER_EFFECT_NAME, type: "lowpass", cutoff: 20000 }]
            : effects;

          comp.playback = createPlayback(src, { loop, channelId, effects: resolvedEffects });
          if (autoPlay) startPlayback(comp.playback);
        }
      }
    }

    if (removeEntityEvents) {
      for (const evt of removeEntityEvents) {
        const entity = evt.data as Entity;
        const comp = getEntityComponent(entity, audioSource);

        if (comp && comp.playback !== -1) {
          disposePlayback(comp.playback);
        }
      }
    }
  },
  dispose({ entities }) {
    for (const entity of entities) {
      const { playback } = getEntityComponent(entity, audioSource)!;
      if (playback !== -1) disposePlayback(playback);
    }
  },
});
