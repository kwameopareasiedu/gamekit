import { debug, defined, warn } from "@/utils/helpers";
import { getAudioAsset } from "@/core/assets";

/** Represent a playing instance of an audio file */
interface Playback {
  readonly id: number;
  readonly src: string;
  readonly duration: number;
  readonly nodes: {
    readonly source: AudioBufferSourceNode;
    readonly pan: StereoPannerNode;
    readonly output: GainNode;
  };
  state: "idle" | "playing" | "paused" | "stopped" | "ended";
  volume: number;
  pan: number;
  loop: boolean;
  muted: boolean;
  onend?: () => void;
}

/** Represents an audio channel containing a sequential list of audio filter nodes */
interface AudioChannel {
  readonly filters: AudioNode[];
  readonly gain: GainNode;
  muted: boolean;
}

export const MASTER_CHANNEL_NAME = "master";

/** @internal The audio context object allowing access to the web audio API */
let ctx: AudioContext | null = null;
/** @internal A record of filter channels */
const channels: Record<string, AudioChannel> = {};
/** @internal A list of tracked audio source nodes */
const playbacks: Playback[] = [];

/** Creates and registers a new audio channel, which are just a list of sequential filter nodes */
export function createChannel(/***/ id: string, nodes: AudioNode[]) {
  if (channels[id]) throw `audio channel: ${id} already exists`;

  const ctx = ensureAudioContext();
  const gain = ctx.createGain();

  channels[id] = {
    muted: false,
    gain: ctx.createGain(),
    filters: nodes,
  };
}

/** Get the state of a playback */
export function getPlaybackState(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  return playback.state;
}

/** Starts a **new** playback of the audio at the `src` path and returns its id */
export function startPlayback(src: string, opts?: { loop?: boolean }) {
  const id = createPlayback(src, opts);
  const playback = playbacks[id];

  playback.nodes.source.start();
  playback.state = "playing";
  return id;
}

/** Pauses a playing audio playback instance */
export function pausePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.nodes.source.playbackRate.value = 0;
  playback.state = "paused";
}

/** Resumes a paused playback instance */
export function resumePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "paused") return warn(`playback state not "paused"`);

  playback.nodes.source.playbackRate.value = 1;
  playback.state = "playing";
}

/** Stops a playing playback instance */
export function stopPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.state = "stopped";
  playback.nodes.source.stop();
}

/** Restarts a playback instance */
export function restartPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  playback.nodes.source.stop();
  playback.nodes.output.disconnect();

  createPlayback(playback.src, {
    id,
    loop: playback.loop,
    onend: playback.onend,
  });

  // Include the id, so the created playback is associated with it
  startPlayback(playback.src, { id, loop: playback.loop } as never);
}

/** Update properties of a playback instance */
export function configurePlayback(
  id: number,
  opts: { volume?: number; pan?: number; mute?: boolean },
) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  if (defined(opts.volume)) {
    playback.volume = opts.volume;
    playback.nodes.output.gain.value = playback.muted ? 0 : opts.volume;
  }

  if (defined(opts.pan)) {
    playback.pan = opts.pan;
    playback.nodes.pan.pan.value = opts.pan;
  }

  if (defined(opts.mute)) {
    playback.muted = opts.mute;
    playback.nodes.output.gain.value = opts.mute ? 0 : playback.volume;
  }
}

/** @internal Initializes the audio module */
export function initAudio() {
  debug("initializing audio module");

  ctx = new AudioContext();

  createChannel(MASTER_CHANNEL_NAME, [ctx.createGain()]);

  debug("initialized audio module");
}

/** @internal Asserts that the `AudioContext` object is not null */
export function ensureAudioContext() {
  if (!ctx) throw new Error("unable to create audio context");
  return ctx;
}

/** @internal Disposes the audio module */
export async function disposeAudio() {
  debug("disposing audio module");

  const ctx = ensureAudioContext();
  await ctx.close();

  debug("disposed audio module");
}

/** @internal Creates and returns a playback instance from the `src` path, but does not start it */
function createPlayback(src: string, opts?: { id?: number; loop?: boolean; onend?: () => void }) {
  const ctx = ensureAudioContext();
  const sourceNode = ctx.createBufferSource();
  const gainNode = ctx.createGain();
  const panNode = ctx.createStereoPanner();
  const id = opts?.id ?? playbacks.length;
  const buffer = getAudioAsset(src);
  const playback: Playback = {
    id: id,
    src: src,
    nodes: {
      source: sourceNode,
      output: gainNode,
      pan: panNode,
    },
    state: "idle",
    duration: buffer.duration,
    loop: sourceNode.loop,
    muted: false,
    pan: 0,
    volume: 1,
    onend: opts?.onend,
  };

  sourceNode.buffer = buffer;
  sourceNode.loop = opts?.loop ?? false;
  sourceNode.onended = () => {
    const pb = playbacks[id];
    const state: Playback["state"] = pb.state === "playing" ? "ended" : "stopped";
    pb.state = state;

    debug(`playback: ${id} ${state}`);
    opts?.onend?.();
  };

  //  if (opts?.channel) {
  //    const channel =
  //  }

  sourceNode.connect(panNode);
  panNode.connect(gainNode);
  gainNode.connect(ctx.destination);

  playbacks[id] = playback;
  debug(playbacks);
  return id;
}
