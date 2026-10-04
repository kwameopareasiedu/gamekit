import { init } from "gamekit-engine/core/app";
import { addEntity, createScene, removeEntity } from "gamekit-engine/core/scene";
import { createEntity, getEntityComponent } from "gamekit-engine/core/entity";
import { audioSource, transform } from "gamekit-engine/prefabs/component";
import { createSystem } from "gamekit-engine/core/system";
import { setListenerOrientation } from "gamekit-engine/core/audio";
import {
  KEY_DOWN,
  KEY_LEFT,
  KEY_RIGHT,
  KEY_SPACE,
  KEY_A,
  KEY_D,
  KEY_UP,
  keyDown,
  keyHeld,
} from "gamekit-engine/core/input";
import { debug, getTimeDelta } from "gamekit-engine/utils/helpers";
import { radToDeg } from "gamekit-engine/utils/math";

function createAudioSourceEntity() {
  return createEntity("main-music", [
    transform({ pos: [0, 50] }),
    audioSource({
      src: "gta-sa.mp3",
      loop: true,
      autoPlay: true,
      spatial: {
        minDistance: 10,
        maxDistance: 100,
        maxMufflerCutoff: 150,
        falloff: "lin",
      },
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
          createState() {
            return {
              rotation: 0,
            };
          },
          update({ entities, state }) {
            if (keyDown(KEY_SPACE)) {
              for (const entity of entities) removeEntity(entity);
              addEntity(createAudioSourceEntity());
            }

            const moveSpeed = 50;
            const rotateSpeed = 1.5;
            const dt = getTimeDelta();

            if (keyHeld(KEY_D)) state.rotation += rotateSpeed * dt;
            if (keyHeld(KEY_A)) state.rotation -= rotateSpeed * dt;
            if (keyHeld(KEY_A) || keyHeld(KEY_D))
              debug(`Listener Rotation: ${radToDeg(state.rotation).toFixed(1)}°`);

            setListenerOrientation(state.rotation);

            for (const entity of entities) {
              const tx = getEntityComponent(entity, transform)!;

              if (keyHeld(KEY_LEFT)) tx.pos[0] -= moveSpeed * dt;
              if (keyHeld(KEY_RIGHT)) tx.pos[0] += moveSpeed * dt;
              if (keyHeld(KEY_UP)) tx.pos[1] += moveSpeed * dt;
              if (keyHeld(KEY_DOWN)) tx.pos[1] -= moveSpeed * dt;

              if (keyHeld(KEY_LEFT) || keyHeld(KEY_RIGHT) || keyHeld(KEY_UP) || keyHeld(KEY_DOWN))
                debug("Pos", ...tx.pos);
            }
          },
        }),
      ],
    }),
  });
}
