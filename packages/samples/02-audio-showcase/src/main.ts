import { init } from "gamekit-engine/core/app";
import { addEntity, createScene, removeEntity } from "gamekit-engine/core/scene";
import { createEntity } from "gamekit-engine/core/entity";
import { audioSource } from "gamekit-engine/prefabs/component";
import { createSystem } from "gamekit-engine/core/system";
import { KEY_SPACE, keyDown, keyReleased } from "gamekit-engine/core/input";

function createAudioSourceEntity() {
  return createEntity("main-music", [
    audioSource({
      src: "gta-sa.mp3",
      loop: true,
      playOnMount: true,
    }),
  ]);
}

export default async function () {
  await init({
    initialScene: createScene({
      id: "first-scene",
      assets: [
        { src: "sample.svg", type: "image" },
        { src: "gta-sa.mp3", type: "audio" },
        { src: "clipper.mp3", type: "audio" },
      ],
      entities: {},
      systems: [
        createSystem({
          id: "player",
          componentFactories: [audioSource],
          update({ entities }) {
            if (keyDown(KEY_SPACE)) {
              addEntity(createAudioSourceEntity());
            }

            if (keyReleased(KEY_SPACE)) {
              for (const entity of entities) removeEntity(entity);
            }
          },
        }),
      ],
    }),
  });
}
