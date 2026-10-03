# Audio

GameKit provides an audio system for playing and processing audio assets. Audio files declared by a
scene are loaded and decoded for playback through the browser's Web Audio API.

## Playback

Use `startPlayback` to create a new playback instance of a loaded audio asset.

```ts
import { createScene } from "gamekit-engine/core/scene";
import { startPlayback } from "gamekit-engine/core/audio";

const scene = createScene({
  id: "game",
  assets: [
    { path: "music.mp3", category: "audio" }, // <- Load audio assets in scene
  ],
  entities: [/* ... */],
  systems: [/* ... */],
});

/* In a system lifecycle somewhere (in response to an event, input, etc) */
const playback = await startPlayback("music.mp3");
const playback2 = await startPlayback("music.mp3", { channelId: "menu-sfx" }); // Plays music.mp3 through the "menu-sfx" channel
```

Each call creates an independent playback, allowing the same audio asset to be played multiple times
simultaneously with different settings and effects.

A playback can be controlled using its returned handle:

```ts
import {
  pausePlayback,
  resumePlayback,
  stopPlayback,
  restartPlayback
} from "gamekit-engine/core/audio";

pausePlayback(playback);
resumePlayback(playback);
stopPlayback(playback);
restartPlayback(playback);
```

You can use `configurePlayback` to update the settings of a playback instance. These settings
include volume, stereo pan and mute.

```typescript
import { configurePlayback } from "gamekit-engine/core/audio";

configurePlayback(playback, { volume: 0.3 });
configurePlayback(playback, { pan: -1 }); // Plays only on left speaker
configurePlayback(playback, { mute: true });
```

## Channels

Audio can be routed through channels. Channels provide shared control over multiple playback
instances and can apply a common filter configuration.

Channels are useful for grouping related audio such as music, sound effects, ambience or dialog.

All audio is ultimately routed through the `master` channel before reaching the speaker output.

```text
Playback -> Master channel -> Speakers

Playback -> Custom channel -> Master channel -> Speakers
```

Use `createChannel` to create a custom audio channel.

```typescript
import { createChannel } from "gamekit-engine/core/audio";

createChannel("menu-sfx");
createChannel("explosions", { volume: 0.5 });
createChannel("npc-dialog", { volume: 0.7, filter: lowpass(5500) }); // Channel uses a low-pass filter with a frequency cutoff of 5.5Khz
```

You can later use `configureChannel` to update the update a channel's properties. This can be in
your settings, where you want to adjust the volume or mute a group of sounds:

```typescript
import { configureChannel } from "gamekit-engine/core/audio";

configureChannel("menu-sfx", { mute: true });
configureChannel("explosions", { volume: 1 });
```

## Filters

Filters attach to playbacks and channels, processing their output. GameKit provides basic filters
including:

- Gain
- Delay
- Low-pass
- High-pass
- Band-pass
- Comb
- All-pass
- Reverb

Filters can be composed to create more complex effects. Serial filters process the signal
sequentially, while parallel filters process the same signal through multiple paths before combining
their outputs.

```typescript
import { serial, parallel, lowpass, highpass, delay } from "gamekit-engine/core/audio";

serial(lowpass(4000), delay(0.2),);

parallel(lowpass(1000), highpass(6000));
```

## Reverb

GameKit provides a lightweight Schroeder-style reverb constructed from parallel comb filters
followed by serial all-pass filters.

```ts
reverb({
  decay: 1.5,
  damping: 0.4,
  mix: 0.3,
});
```

`decay` controls the duration of the reverb tail, `damping` controls high-frequency absorption, and
`mix` controls the balance between the original and reverberated signals.
