import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import {
  KEY_A,
  KEY_D,
  KEY_ENTER,
  KEY_M,
  KEY_N,
  KEY_S,
  KEY_SPACE,
  KEY_W,
  keyDown,
  keyHeld,
} from "gamekit-engine/core/input";
import {
  configureChannel,
  configurePlayback,
  getPlaybackState,
  pausePlayback,
  resumePlayback,
  startPlayback,
  stopPlayback,
} from "gamekit-engine/core/audio";
import { debug, defined, getTimeDelta } from "gamekit-engine/utils/helpers";
import { clamp } from "gamekit-engine/utils/math";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type AudioEffect =
  | { id: string; type: "delay"; delayTime: number }
  | { id: string; type: "gain"; gain: number }
  | { id: string; type: "lowpass"; cutoff: number }
  | { id: string; type: "highpass"; cutoff: number }
  | { id: string; type: "bandpass"; minCutoff: number; maxCutoff: number }
  | { id: string; type: "reverb"; damping: number; mixRatio: number };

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
          createState() {
            return {
              playback: null as number | null,
              volume: 1,
              pan: 0,
              mute: false,
              muteChannel: false,
              cutoff: 50,
            };
          },
          update({ state }) {
            if (keyDown(KEY_ENTER)) {
              //              if (state.playback === null) {
              //                createChannel("test-channel", {
              //                  effects: [
              //                    { id: "lp", type: "lowpass", cutoff: 15000 },
              //                    { id: "rv", type: "reverb", damping: 0.4, mixRatio: 0.9 },
              //                  ],
              //                });
              //              }

              if (defined(state.playback)) stopPlayback(state.playback);
              state.playback = startPlayback("gta-sa.mp3", {
                effects: [
                  { id: "lp", type: "lowpass", cutoff: 15000 },
                  { id: "rv", type: "reverb", damping: 0.4, mixRatio: 0.9 },
                ],
              });
            }

            if (defined(state.playback)) {
              const playbackState = getPlaybackState(state.playback);
              const dtt = getTimeDelta();

              if (keyDown(KEY_SPACE)) {
                if (playbackState === "playing") pausePlayback(state.playback);
                else if (playbackState === "paused") resumePlayback(state.playback);
              }

              if (keyHeld(KEY_W) || keyHeld(KEY_S)) {
                if (keyHeld(KEY_W)) state.volume = clamp(state.volume + dtt, 0, 2);
                if (keyHeld(KEY_S)) state.volume = clamp(state.volume - dtt, 0, 2);
                configurePlayback(state.playback, { volume: state.volume });
              }

              if (keyHeld(KEY_D) || keyHeld(KEY_A)) {
                if (keyHeld(KEY_D)) state.pan = clamp(state.pan + dtt, -1, 1);
                if (keyHeld(KEY_A)) state.pan = clamp(state.pan - dtt, -1, 1);
                configurePlayback(state.playback, { pan: state.pan });
              }

              if (keyDown(KEY_M)) {
                state.mute = !state.mute;
                configurePlayback(state.playback, { mute: state.mute });
              }

              if (keyDown(KEY_N)) {
                state.muteChannel = !state.muteChannel;
                configureChannel("master", { mute: state.muteChannel });
              }

              const effect = (window as Any).effect as AudioEffect | undefined;

              if (effect) {
                configurePlayback(state.playback, { effect });
                delete (window as Any).effect;
                debug("Effect", effect);
              }
            }
          },
        }),
      ],
    }),
  });
}
