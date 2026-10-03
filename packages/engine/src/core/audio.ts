import { debug, defined, warn } from "@/utils/helpers";
import { getAudioAsset } from "@/core/assets";
import { clamp } from "@/utils/math";

/** Represent a playing instance of an audio file */
interface Playback {
  readonly id: number;
  readonly src: string;
  readonly duration: number;
  readonly channelId?: string;
  readonly nodes: {
    readonly in: AudioBufferSourceNode;
    readonly pan: StereoPannerNode;
    readonly out: GainNode;
  };
  readonly onend?: () => void;
  state: "idle" | "playing" | "paused" | "stopped" | "ended";
  volume: number;
  pan: number;
  loop: boolean;
  muted: boolean;
}

/** Represents parameters for supported audio effects */
type AudioEffect =
  | { id: string; type: "delay"; delayTime: number }
  | { id: string; type: "gain"; gain: number }
  | { id: string; type: "lowpass"; cutoff: number }
  | { id: string; type: "highpass"; cutoff: number }
  | { id: string; type: "bandpass"; minCutoff: number; maxCutoff: number }
  | { id: string; type: "reverb"; damping: number; mixRatio: number };

/** Represents an audio effect node which can be attached to playbacks or channels */
interface AudioEffectNode<T extends object> {
  readonly in: AudioNode;
  readonly out: AudioNode;
  readonly params: T;
}

type DelayEffectNode = AudioEffectNode<{ time: AudioParam }>;
type GainEffectNode = AudioEffectNode<{ gain: AudioParam }>;
type LowPassEffectNode = AudioEffectNode<{ freq: AudioParam }>;
type HighPassEffectNode = AudioEffectNode<{ freq: AudioParam }>;
type BandPassEffectNode = AudioEffectNode<{ freq: AudioParam; q: AudioParam }>;
type CombEffectNode = AudioEffectNode<{ delayTime: AudioParam; gain: AudioParam }>;
type AllPassEffectNode = AudioEffectNode<{
  comb: CombEffectNode["params"];
  delayTime: AudioParam;
  pGain: AudioParam;
  nGain: AudioParam;
}>;
type ReverbEffectNode = AudioEffectNode<{
  c1: CombEffectNode["params"];
  c2: CombEffectNode["params"];
  c3: CombEffectNode["params"];
  c4: CombEffectNode["params"];
  ap1: AllPassEffectNode["params"];
  ap2: AllPassEffectNode["params"];
  wetGain: AudioParam;
  dryGain: AudioParam;
}>;

/** Represents an audio channel containing a sequential list of audio filter nodes */
interface AudioChannel {
  readonly id: string;
  readonly in: GainNode;
  readonly out: GainNode;
  readonly effects: Record<string, AudioEffectNode<Any>>;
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

  playback.nodes.in.start();
  playback.state = "playing";
  return id;
}

/** Pauses a playing audio playback instance */
export function pausePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.nodes.in.playbackRate.value = 0;
  playback.state = "paused";
}

/** Resumes a paused playback instance */
export function resumePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "paused") return warn(`playback state not "paused"`);

  playback.nodes.in.playbackRate.value = 1;
  playback.state = "playing";
}

/** Stops a playing playback instance */
export function stopPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.state = "stopped";
  playback.nodes.in.stop();
}

/** Restarts a playback instance */
export function restartPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  playback.nodes.in.stop();
  playback.nodes.out.disconnect();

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
    playback.nodes.out.gain.value = playback.muted ? 0 : args.volume;
  }

  if (defined(args.pan)) {
    playback.pan = args.pan;
    playback.nodes.pan.pan.value = args.pan;
  }

  if (defined(args.mute)) {
    playback.muted = args.mute;
    playback.nodes.out.gain.value = args.mute ? 0 : playback.volume;
  }
}

/** Creates a new audio channel, which are just a list of sequential filter nodes */
export function createChannel(
  id: string,
  args?: { volume?: number; muted?: boolean; effects?: AudioEffect[] },
) {
  if (channels[id]) throw new Error(`audio channel: ${id} already exists`);

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();
  const effectNodes: Record<string, AudioEffectNode<Any>> = {};

  if (args?.effects && args.effects.length > 0) {
    let lastEffectNode: AudioEffectNode<Any> | null = null;

    for (const effect of args.effects) {
      const effectNode = (() => {
        switch (effect.type) {
          case "delay":
            return createDelayEffect(Math.max(0, effect.delayTime));
          case "gain":
            return createGainEffect(Math.max(0, effect.gain));
          case "lowpass":
            return createLowpassEffect(clamp(effect.cutoff, 0, 24000));
          case "highpass":
            return createHighpassEffect(clamp(effect.cutoff, 0, 24000));
          case "bandpass":
            return createBandpassEffect(
              clamp(effect.minCutoff, 0, 24000),
              clamp(effect.maxCutoff, 0, 24000),
            );
          case "reverb":
            return createReverbEffect(clamp(effect.damping, 0, 1), clamp(effect.mixRatio, 0, 1));
        }
      })();

      if (lastEffectNode) {
        lastEffectNode.out.connect(effectNode.in);
      } else input.connect(effectNode.in);

      lastEffectNode = effectNode;

      if (effectNodes[effect.id])
        throw new Error(`duplicate effect id: ${effect.id} in audio channel: ${id}`);

      effectNodes[effect.id] = effectNode;
    }

    if (lastEffectNode) lastEffectNode.out.connect(output);
  } else input.connect(output);

  output.gain.value = args?.muted ? 0 : (args?.volume ?? 1);

  if (id !== MASTER_CHANNEL_NAME) {
    const masterChannel = channels[MASTER_CHANNEL_NAME];
    output.connect(masterChannel.in);
  } else output.connect(ctx.destination);

  channels[id] = {
    id: id,
    in: input,
    out: output,
    effects: effectNodes,
    volume: args?.volume ?? 1,
    muted: args?.muted ?? false,
  };
}

/** Update properties of an audio channel instance */
export function configureChannel(
  id: string,
  args: { volume?: number; mute?: boolean; effect?: AudioEffect },
) {
  const channel = channels[id];
  if (!channel) throw new Error(`invalid channel id: ${id}`);

  if (defined(args.volume)) {
    channel.volume = args.volume;
    channel.out.gain.value = channel.muted ? 0 : args.volume;
  }

  if (defined(args.mute)) {
    channel.muted = args.mute;
    channel.out.gain.value = args.mute ? 0 : channel.volume;
  }

  if (defined(args.effect)) {
    const effectNode = channel.effects[args.effect.id];
    if (!effectNode)
      return warn(
        `effect: ${args.effect.id} (${args.effect.type}) not found on audio channel: ${id}`,
      );

    switch (args.effect.type) {
      case "delay":
        (effectNode as DelayEffectNode).params.time.value = Math.max(0, args.effect.delayTime);
        break;
      case "gain":
        (effectNode as GainEffectNode).params.gain.value = Math.max(0, args.effect.gain);
        break;
      case "lowpass":
        (effectNode as LowPassEffectNode).params.freq.value = clamp(args.effect.cutoff, 0, 24000);
        break;
      case "highpass":
        (effectNode as HighPassEffectNode).params.freq.value = clamp(args.effect.cutoff, 0, 24000);
        break;
      case "bandpass": {
        const minCutoff = clamp(args.effect.minCutoff, 0, 24000);
        const maxCutoff = clamp(args.effect.maxCutoff, 0, 24000);
        const frequency = Math.sqrt(minCutoff * maxCutoff);
        const q = frequency / (maxCutoff - minCutoff);
        (effectNode as BandPassEffectNode).params.freq.value = frequency;
        (effectNode as BandPassEffectNode).params.q.value = q;
        break;
      }
      case "reverb": {
        const damping = clamp(args.effect.damping, 0, 1);
        const mixRatio = clamp(args.effect.mixRatio, 0, 1);
        (effectNode as ReverbEffectNode).params.c1.gain.value = 1 - damping;
        (effectNode as ReverbEffectNode).params.c2.gain.value = 1 - damping;
        (effectNode as ReverbEffectNode).params.c3.gain.value = 1 - damping;
        (effectNode as ReverbEffectNode).params.c4.gain.value = 1 - damping;
        (effectNode as ReverbEffectNode).params.wetGain.value = mixRatio;
        (effectNode as ReverbEffectNode).params.dryGain.value = 1 - mixRatio;
        break;
      }
    }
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
      in: sourceNode,
      out: outputNode,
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
  outputNode.connect(channels[channelId].in);

  playbacks[id] = playback;
  debug(playbacks);
  return id;
}

/** @internal Creates a new effect by connecting the given effect nodes in serial */
function serialConnect(...nodes: AudioEffectNode<Any>[]) {
  if (nodes.length < 2) throw new Error("serial needs at least 2 effect nodes");

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  input.connect(nodes[0].in);
  nodes[nodes.length - 1].out.connect(output);

  for (let i = 0; i < nodes.length - 1; i++) {
    const currentNode = nodes[i];
    const nextNode = nodes[i + 1];

    currentNode.out.connect(nextNode.in);
  }

  return { in: input, nodes: {}, out: output } as unknown as AudioEffectNode<Any>;
}

/** @internal Creates a new effect by connecting the given effect nodes in parallel */
function parallelConnect(...nodes: AudioEffectNode<Any>[]) {
  if (nodes.length < 2) throw new Error("parallel needs at least 2 effect nodes");

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  for (const currentNode of nodes) {
    input.connect(currentNode.in);
    currentNode.out.connect(output);
  }

  return { in: input, nodes: {}, out: output } as unknown as AudioEffectNode<Any>;
}

/** @internal Creates a feedback effect by routing the output of the output of given node back to its input */
function feedbackConnect(node: AudioEffectNode<Any>) {
  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  input.connect(node.in);
  input.connect(output);
  node.out.connect(input);

  return { in: input, nodes: {}, out: output } as unknown as AudioEffectNode<Any>;
}

/** @internal Creates a delay (seconds) audio effect node */
function createDelayEffect(delayTime: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createDelay(delayTime);
  const params = { time: node.delayTime };

  node.delayTime.value = delayTime;
  return { in: node, params, out: node } as DelayEffectNode;
}

/** @internal Creates a gain audio effect node */
function createGainEffect(factor: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createGain();
  const params = { gain: node.gain };

  node.gain.value = factor;
  return { in: node, params, out: node } as GainEffectNode;
}

/** @internal Creates a low pass audio effect node */
function createLowpassEffect(cutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency };

  node.frequency.value = cutoff;
  node.type = "lowpass";
  return { in: node, params, out: node } as LowPassEffectNode;
}

/** @internal Creates a high pass audio effect node */
function createHighpassEffect(cutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency };

  node.frequency.value = cutoff;
  node.type = "highpass";
  return { in: node, params, out: node } as HighPassEffectNode;
}

/** @internal Creates a band pass audio effect node */
function createBandpassEffect(minCutoff: number, maxCutoff: number) {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency, q: node.Q };

  node.frequency.value = Math.sqrt(minCutoff * maxCutoff);
  node.Q.value = node.frequency.value / (maxCutoff - minCutoff);
  node.type = "bandpass";
  return { in: node, params, out: node } as BandPassEffectNode;
}

/** @internal Creates a feedback comb filter which adds a delayed version of the audio to itself */
function createCombEffect(delayTime: number, feedbackGain: number) {
  const delayNode = createDelayEffect(delayTime);
  const gainNode = createGainEffect(feedbackGain);
  const effect = feedbackConnect(serialConnect(delayNode, gainNode));

  (effect as Writable<CombEffectNode>).params = {
    delayTime: delayNode.params.time,
    gain: gainNode.params.gain,
  };

  return effect as CombEffectNode;
}

/** @internal Creates and all-pass audio effect node */
function createAllpassEffect(delayTime: number, feedbackGain: number) {
  const combNode = createCombEffect(delayTime, feedbackGain);
  const delayNode = createDelayEffect(delayTime);
  const pGainNode = createGainEffect(1 - feedbackGain * feedbackGain);
  const nGainNode = createGainEffect(-feedbackGain);
  const effect = parallelConnect(serialConnect(combNode, delayNode, pGainNode), nGainNode);

  (effect as Writable<AllPassEffectNode>).params = {
    comb: combNode.params,
    delayTime: delayNode.params.time,
    pGain: pGainNode.params.gain,
    nGain: nGainNode.params.gain,
  };

  return effect as AllPassEffectNode;
}

/** @internal Creates a reverb filter */
function createReverbEffect(damping: number, mixRatio: number) {
  const c1Node = createCombEffect(0.0297, 1 - damping);
  const c2Node = createCombEffect(0.0371, 1 - damping);
  const c3Node = createCombEffect(0.0411, 1 - damping);
  const c4Node = createCombEffect(0.0437, 1 - damping);
  const ap1Node = createAllpassEffect(0.005, 0.7);
  const ap2Node = createAllpassEffect(0.017, 0.7);
  const wetGainNode = createGainEffect(mixRatio);
  const dryGainNode = createGainEffect(1 - mixRatio);

  const effect = parallelConnect(
    serialConnect(parallelConnect(c1Node, c2Node, c3Node, c4Node), ap1Node, ap2Node, wetGainNode),
    dryGainNode,
  );

  (effect as Writable<ReverbEffectNode>).params = {
    c1: c1Node.params,
    c2: c2Node.params,
    c3: c3Node.params,
    c4: c4Node.params,
    ap1: ap1Node.params,
    ap2: ap2Node.params,
    wetGain: wetGainNode.params.gain,
    dryGain: dryGainNode.params.gain,
  };

  return effect as ReverbEffectNode;
}
