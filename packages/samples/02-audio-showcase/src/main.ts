import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import { KEY_ENTER, KEY_SPACE, keyDown } from "gamekit-engine/core/input";
import {
  getPlaybackState,
  pausePlayback,
  restartPlayback,
  resumePlayback,
  startPlayback,
  stopPlayback,
} from "gamekit-engine/core/audio";
import { debug } from "gamekit-engine/utils/helpers";

let playback: number | null = null;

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
          id: "first-system",
          update() {
            if (keyDown(KEY_SPACE)) {
              if (playback === null) {
                playback = startPlayback("clipper.mp3", { loop: true });
              } else {
                switch (getPlaybackState(playback!)) {
                  case "playing":
                    debug("pausing playback");
                    pausePlayback(playback);
                    break;
                  case "paused":
                    debug("resuming playback");
                    resumePlayback(playback);
                    break;
                }
              }
            } else if (keyDown(KEY_ENTER)) {
              if (playback !== null) {
                switch (getPlaybackState(playback)) {
                  case "playing":
                    debug("stopping playback");
                    stopPlayback(playback);
                    break;
                  case "stopped":
                    debug("restarting playback");
                    restartPlayback(playback);
                    break;
                }
              }
            }
          },
        }),
      ],
    }),
  });
}
