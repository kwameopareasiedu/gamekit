import { createSystem, NativeSystemEvent } from "@/core/system";
import { drawImage } from "@/core/renderer";
import { getImageAsset } from "@/core/assets";
import { Entity, getEntityComponent } from "@/core/entity";
import { audioSource, sprite, transform } from "@/prefabs/component";
import { createPlayback, disposePlayback, startPlayback } from "@/core/audio";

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
  start({ entities }) {
    for (const entity of entities) {
      const comp = getEntityComponent(entity, audioSource)!;

      comp.playback = createPlayback(comp.src, {
        loop: comp.loop,
        channelId: comp.channelId,
        effects: comp.effects,
      });

      if (comp.playOnMount) {
        startPlayback(comp.playback);
      }
    }
  },
  react({ events }) {
    const addEntityEvents = events[NativeSystemEvent.ADD_ENTITY];
    const removeEntityEvents = events[NativeSystemEvent.REMOVE_ENTITY];

    if (addEntityEvents) {
      for (const evt of addEntityEvents) {
        const entity = evt.data as Entity;
        const audioSourceComp = getEntityComponent(entity, audioSource);

        if (audioSourceComp) {
          audioSourceComp.playback = createPlayback(audioSourceComp.src, {
            loop: audioSourceComp.loop,
            channelId: audioSourceComp.channelId,
            effects: audioSourceComp.effects,
          });

          if (audioSourceComp.playOnMount) {
            startPlayback(audioSourceComp.playback);
          }
        }
      }
    }

    if (removeEntityEvents) {
      for (const evt of removeEntityEvents) {
        const entity = evt.data as Entity;
        const audioSourceComp = getEntityComponent(entity, audioSource);

        if (audioSourceComp && audioSourceComp.playback !== -1) {
          disposePlayback(audioSourceComp.playback);
        }
      }
    }
  },
});
