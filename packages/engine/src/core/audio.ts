import { debug, defined, warn } from "@/utils/helpers";
import { getAudioAsset } from "@/core/assets";

/** Represent a playing instance of an audio file */
interface Playback {
  readonly id: number;
  readonly src: string;
  readonly duration: number;
  readonly channelId?: string;
  readonly nodes: {
    readonly source: AudioBufferSourceNode;
    readonly pan: StereoPannerNode;
    readonly output: GainNode;
  };
  readonly onend?: () => void;
  state: "idle" | "playing" | "paused" | "stopped" | "ended";
  volume: number;
  pan: number;
  loop: boolean;
  muted: boolean;
}

/** Represents an audio filter inout */
interface FilterNode {
  readonly input: AudioNode;
  readonly output: AudioNode;
}

/** Represents an audio channel containing a sequential list of audio filter nodes */
interface AudioChannel {
  readonly id: string;
  readonly input: GainNode;
  readonly output: GainNode;
  volume: number;
  muted: boolean;
}

export const MASTER_CHANNEL_NAME = "master";

/** @internal The audio context object allowing access to the web audio API */
let ctx: AudioContext | null = null;
/** @internal A record of filter channels */
const channels: Record<string, AudioChannel> = {};
/** @internal A list of tracked audio source nodes */
const playbacks: Playback[] = [];

/** Get the state of a playback */
export function getPlaybackState(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  return playback.state;
}

/** Starts a **new** playback of the audio at the `src` path and returns its id */
export function startPlayback(src: string, args?: { loop?: boolean; channelId?: string }) {
  const id = createPlayback(src, args);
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

  createPlayback(playback.src, { id, loop: playback.loop, onend: playback.onend });

  // Include the id, so the created playback is associated with it
  startPlayback(playback.src, { id, loop: playback.loop } as never);
}

/** Update properties of a playback instance */
export function configurePlayback(
  id: number,
  args: { volume?: number; pan?: number; mute?: boolean },
) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  if (defined(args.volume)) {
    playback.volume = args.volume;
    playback.nodes.output.gain.value = playback.muted ? 0 : args.volume;
  }

  if (defined(args.pan)) {
    playback.pan = args.pan;
    playback.nodes.pan.pan.value = args.pan;
  }

  if (defined(args.mute)) {
    playback.muted = args.mute;
    playback.nodes.output.gain.value = args.mute ? 0 : playback.volume;
  }
}

/** Creates a delay (seconds) filter audio node */
export function delay(time: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createDelay(time);

  node.delayTime.value = time;
  return { input: node, output: node } as FilterNode;
}

/** Creates a gain filter audio node */
export function gain(factor: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createGain();

  node.gain.value = factor;
  return { input: node, output: node } as FilterNode;
}

/** Creates a low pass filter audio node */
export function lowpass(cutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();

  node.frequency.value = cutoff;
  node.type = "lowpass";
  return { input: node, output: node } as FilterNode;
}

/** Creates a high pass filter audio node */
export function highpass(cutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();

  node.frequency.value = cutoff;
  node.type = "highpass";
  return { input: node, output: node } as FilterNode;
}

/** Creates a band pass filter audio node */
export function bandpass(minCutoff: number, maxCutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();

  node.frequency.value = Math.sqrt(minCutoff * maxCutoff);
  node.Q.value = node.frequency.value / (maxCutoff - minCutoff);
  node.type = "bandpass";
  return { input: node, output: node } as FilterNode;
}

/** Creates a feedback filter audio node, which feeds its output back to its input */
export function feedback(node: FilterNode) {
  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  input.connect(node.input);
  input.connect(output);
  node.output.connect(input);

  return { input, output } as FilterNode;
}

/** Creates a new filter which connects all the given filter audio nodes in serial */
export function serial(...nodes: FilterNode[]) {
  if (nodes.length < 2) throw new Error("serial needs at least 2 filter nodes");

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  input.connect(nodes[0].input);
  nodes[nodes.length - 1].output.connect(output);

  for (let i = 0; i < nodes.length - 1; i++) {
    const currentNode = nodes[i];
    const nextNode = nodes[i + 1];

    currentNode.output.connect(nextNode.input);
  }

  return { input, output } as FilterNode;
}

/** Creates a new filter which connects all the given filter audio nodes in parallel */
export function parallel(...nodes: FilterNode[]) {
  if (nodes.length < 2) throw new Error("parallel needs at least 2 filter nodes");

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  for (const currentNode of nodes) {
    input.connect(currentNode.input);
    currentNode.output.connect(output);
  }

  return { input, output } as FilterNode;
}

/** Creates a feedback comb filter which adds a delayed version of the audio to itself */
export function comb(delayTime: number, feedbackGain: number) {
  return feedback(serial(delay(delayTime), gain(feedbackGain)));
}

/** Creates and all-pass filter audio node */
export function allpass(delayTime: number, feedbackGain: number) {
  return parallel(
    serial(comb(delayTime, feedbackGain), delay(delayTime), gain(1 - feedbackGain * feedbackGain)),
    gain(-feedbackGain),
  );
}

/** Creates a reverb filter */
export function reverb(damping: number, mixRatio: number) {
  return parallel(
    serial(
      parallel(
        comb(0.0297, 1 - damping),
        comb(0.0371, 1 - damping),
        comb(0.0411, 1 - damping),
        comb(0.0437, 1 - damping),
      ),
      allpass(0.005, 0.7),
      allpass(0.017, 0.7),
      gain(mixRatio),
    ),
    gain(1 - mixRatio),
  );
}

/** Creates a new audio channel, which are just a list of sequential filter nodes */
export function createChannel(
  id: string,
  args?: { volume?: number; muted?: boolean; filter?: FilterNode },
) {
  if (channels[id]) throw new Error(`audio channel: ${id} already exists`);

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  const channel: AudioChannel = {
    id: id,
    input: input,
    output: output,
    volume: args?.volume ?? 1,
    muted: args?.muted ?? false,
  };

  if (args?.filter) {
    input.connect(args.filter.input);
    args.filter.output.connect(output);
  } else input.connect(output);

  output.gain.value = args?.muted ? 0 : (args?.volume ?? 1);

  if (id === MASTER_CHANNEL_NAME) {
    output.connect(ctx.destination);
  } else {
    const masterChannel = channels[MASTER_CHANNEL_NAME];
    output.connect(masterChannel.input);
  }

  channels[id] = channel;
}

/** Update properties of an audio channel instance */
export function configureChannel(
  id: string,
  args: { volume?: number; mute?: boolean },
) {
  const channel = channels[id];
  if (!channel) throw new Error(`invalid channel id: ${id}`);

  if (defined(args.volume)) {
    channel.volume = args.volume;
    channel.output.gain.value = channel.muted ? 0 : args.volume;
  }

  if (defined(args.mute)) {
    channel.muted = args.mute;
    channel.output.gain.value = args.mute ? 0 : channel.volume;
  }
}

/** @internal Initializes the audio module */
export function initAudio() {
  debug("initializing audio module");

  ctx = new AudioContext();

  createChannel(MASTER_CHANNEL_NAME);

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

/** @internal Creates a playback instance from the `src` path, but does not start it */
function createPlayback(
  src: string,
  args?: { id?: number; loop?: boolean; channelId?: string; onend?: () => void },
) {
  if (args?.channelId) {
    const channel = channels[args.channelId];
    if (!channel) throw new Error(`audio channel: ${args.channelId} not found`);
  }

  const ctx = ensureAudioContext();
  const sourceNode = ctx.createBufferSource();
  const panNode = ctx.createStereoPanner();
  const outputNode = ctx.createGain();
  const channelId = args?.channelId ?? MASTER_CHANNEL_NAME;
  const id = args?.id ?? playbacks.length;
  const buffer = getAudioAsset(src);
  const playback: Playback = {
    id: id,
    src: src,
    duration: buffer.duration,
    channelId: args?.channelId,
    onend: args?.onend,
    nodes: {
      source: sourceNode,
      output: outputNode,
      pan: panNode,
    },
    state: "idle",
    loop: sourceNode.loop,
    muted: false,
    pan: 0,
    volume: 1,
  };

  sourceNode.buffer = buffer;
  sourceNode.loop = args?.loop ?? false;
  sourceNode.onended = () => {
    const pb = playbacks[id];
    const state: Playback["state"] = pb.state === "playing" ? "ended" : "stopped";
    pb.state = state;

    debug(`playback: ${id} ${state}`);
    args?.onend?.();
  };

  sourceNode.connect(panNode);
  panNode.connect(outputNode);
  outputNode.connect(channels[channelId].input);

  playbacks[id] = playback;
  debug(playbacks);
  return id;
}
