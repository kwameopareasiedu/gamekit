import { debug, defined, warn } from "@/utils/helpers";
import { getAudioAsset } from "@/core/assets";
import { clamp, Vector2, vectorFromRotation } from "@/utils/math";

/** Represents parameters for supported audio effects */
export type AudioEffect =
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

/** Represents a delay effect node which delays the audio signal by some time */
type DelayEffectNode = AudioEffectNode<{ time: AudioParam }>;
/** Represents a gain effect node which multiplies the audio signal by some gain factor */
type GainEffectNode = AudioEffectNode<{ gain: AudioParam }>;
/** Represents a low pass effect node which filters out frequencies higher than a cutoff */
type LowPassEffectNode = AudioEffectNode<{ freq: AudioParam }>;
/** Represents a high pass effect node which filters out frequencies lower than a cutoff */
type HighPassEffectNode = AudioEffectNode<{ freq: AudioParam }>;
/** Represents a band pass effect node which filters out frequencies outside a given range */
type BandPassEffectNode = AudioEffectNode<{ freq: AudioParam; q: AudioParam }>;
/** Represents a comb effect node which adds a delayed version of a signal to itself */
type CombEffectNode = AudioEffectNode<{ delayTime: AudioParam; gain: AudioParam }>;
/** Represents an all pass effect node which shifts the phase relationship between frequencies */
type AllPassEffectNode = AudioEffectNode<{
  comb: CombEffectNode["params"];
  delayTime: AudioParam;
  pGain: AudioParam;
  nGain: AudioParam;
}>;
/** Represents a reverb effect node which simulates the effect of audio reflections in a physical space */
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

/** Represent a playing instance of an audio file */
interface Playback {
  /** A unique playback id */
  readonly id: number;
  /** Relative path from the `assets` directory */
  readonly src: string;
  /** Duration of the playback in milliseconds */
  readonly duration: number;
  /** ID of audio channel connected to playback */
  readonly channelId?: string;
  /** List of audio effects to apply to playback  */
  readonly effects?: AudioEffect[];
  /** Map of audio effect nodes corresponding to the effects list */
  readonly effectNodes: Record<string, AudioEffectNode<Any>>;
  /** Common nodes for playback objects */
  readonly nodes: {
    /** The source node for the playback */
    readonly in: AudioBufferSourceNode;
    /** The stereo pan node of the playback */
    readonly pan: StereoPannerNode;
    /** The output node of the playback */
    readonly out: GainNode;
  };
  /** Callback for when the playback ends */
  readonly onend?: () => void;
  /** Current state of the playback */
  state: "idle" | "playing" | "paused" | "stopped" | "ended";
  /** Normalized volume of the playback */
  volume: number;
  /** Speed of the playback */
  speed: number;
  /** Pan value of the playback */
  pan: number;
  /** Indicates if the playback is looping */
  loop: boolean;
  /** Indicates if the playback is muted */
  muted: boolean;
}

/** Represents an audio channel containing a sequential list of audio filter nodes */
interface AudioChannel {
  /** A unique channel id */
  readonly id: string;
  /** The channel input node to which playbacks can connect */
  readonly in: GainNode;
  /** The channel output node */
  readonly out: GainNode;
  /** List of audio effects to apply to channel */
  readonly effects?: AudioEffect[];
  /** Map of audio effect nodes corresponding to the effects list */
  readonly effectNodes: Record<string, AudioEffectNode<Any>>;
  /** Normalized volume of the channel */
  volume: number;
  /** Indicates if the channel is muted */
  muted: boolean;
}

export const MASTER_CHANNEL_NAME = "master";

/** @internal The audio context object allowing access to the web audio API */
let ctx: AudioContext | null = null;
/** @internal A record of filter channels */
const channels: Record<string, AudioChannel> = {};
/** @internal A list of tracked audio source nodes */
const playbacks: (Playback | null)[] = [];
/** @internal A vector representing the listener direction (used for spatial audio computation) */
const listenerOrientation: Vector2 = [0, 1];

/**
 * Creates a playback instance from the given path
 * @param {string} src Relative path from the `assets` directory
 * @param [opts] Additional create playback options
 * @returns {number} The playback id which can be used with other playback functions
 */
export function createPlayback(
  src: string,
  opts?: {
    /** Explicit id to assign to playback (Overwrites another playback with the same id) */
    id?: number;
    /** Indicates if the playback is looping */
    loop?: boolean;
    /** Speed of the playback */
    speed?: number;
    /** Normalized volume of the playback */
    volume?: number;
    /** If `true` the playback starts immediately after creation */
    autoplay?: boolean;
    /** ID of channel to attach to playback */
    channelId?: string;
    /** List of audio effects to apply to playback */
    effects?: AudioEffect[];
    /** Callback for when the playback ends */
    onend?: () => void;
  },
): number {
  const channelId = opts?.channelId ?? MASTER_CHANNEL_NAME;
  const channel = channels[channelId];
  if (!channel) throw new Error(`audio channel: ${channelId} not found`);

  const ctx = ensureAudioContext();
  const sourceNode = ctx.createBufferSource();
  const panNode = ctx.createStereoPanner();
  const outputNode = ctx.createGain();
  const id = opts?.id ?? playbacks.length;
  const buffer = getAudioAsset(src);
  let effectNodes: Record<string, AudioEffectNode<Any>> = {};

  sourceNode.buffer = buffer;
  sourceNode.loop = opts?.loop ?? false;
  sourceNode.playbackRate.value = opts?.speed ?? 1;
  sourceNode.onended = () => {
    const playback = playbacks[id];

    if (playback) {
      playback.state = playback.state === "playing" ? "ended" : "stopped";
      if (playback.state === "ended") playback?.onend?.();
      debug(`playback: ${id} ${playback.state}`);
    }
  };

  if (opts?.effects && opts.effects.length > 0) {
    const { nodes, first, last } = createEffectChain(opts?.effects);

    sourceNode.connect(first.in);
    last.out.connect(panNode);
    effectNodes = nodes;
  } else sourceNode.connect(panNode);

  panNode.connect(outputNode);
  outputNode.connect(channel.in);

  playbacks[id] = {
    id: id,
    src: src,
    duration: buffer.duration,
    channelId: channelId,
    effects: opts?.effects,
    effectNodes: effectNodes,
    onend: opts?.onend,
    nodes: {
      in: sourceNode,
      out: outputNode,
      pan: panNode,
    },
    state: "idle",
    loop: sourceNode.loop,
    speed: opts?.speed ?? 1,
    muted: false,
    pan: 0,
    volume: opts?.volume ?? 1,
  };

  if (opts?.autoplay) {
    startPlayback(id);
  }

  return id;
}

/**
 * Update properties of a playback instance
 * @param {number} id The target playback id
 * @param opts Playback properties to update
 */
export function configurePlayback(
  id: number,
  opts: {
    /** Normalized volume of the playback */
    volume?: number;
    /** Speed of the playback */
    speed?: number;
    /** Pan value of the playback */
    pan?: number;
    /** Indicates if the playback is muted */
    mute?: boolean;
    /** An effect object to update */
    effect?: AudioEffect;
  },
) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  if (defined(opts.volume)) {
    playback.volume = opts.volume;
    playback.nodes.out.gain.value = playback.muted ? 0 : opts.volume;
  }

  if (defined(opts.speed)) {
    playback.speed = opts.speed;
    playback.nodes.in.playbackRate.value = playback.state === "paused" ? 0 : opts.speed;
  }

  if (defined(opts.pan)) {
    playback.pan = opts.pan;
    playback.nodes.pan.pan.value = opts.pan;
  }

  if (defined(opts.mute)) {
    playback.muted = opts.mute;
    playback.nodes.out.gain.value = opts.mute ? 0 : playback.volume;
  }

  if (defined(opts.effect)) {
    const effectNode = playback.effectNodes[opts.effect.id];

    if (!effectNode) {
      warn(`effect: ${opts.effect.id} (${opts.effect.type}) not found on playback: ${id}`);
    } else updateEffect(effectNode, opts.effect);
  }
}

/**
 * Gets the state of a playback
 * @param {number} id The target playback id
 * @returns {Playback["state"]} The current state of the playback
 */
export function getPlaybackState(id: number): Playback["state"] {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  return playback.state;
}

/**
 * Starts a playback instance
 * @param {number} id The target playback id
 */
export function startPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state === "playing") return warn(`playback state already "playing"`);

  playback.nodes.in.start();
  playback.state = "playing";
}

/**
 * Pauses a playing audio playback instance
 * @param {number} id The target playback id
 */
export function pausePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.nodes.in.playbackRate.value = 0;
  playback.state = "paused";
}

/**
 * Resumes a paused playback instance
 * @param {number} id The target playback id
 */
export function resumePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "paused") return warn(`playback state not "paused"`);

  playback.nodes.in.playbackRate.value = playback.speed;
  playback.state = "playing";
}

/**
 * Stops a playing playback instance
 * @param {number} id The target playback id
 */
export function stopPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state !== "playing") return warn(`playback state not "playing"`);

  playback.state = "stopped";
  playback.nodes.in.stop();
  playback.nodes.out.disconnect();

  createPlayback(playback.src, {
    id: id,
    loop: playback.loop,
    volume: playback.volume,
    speed: playback.speed,
    channelId: playback.channelId,
    effects: playback.effects,
    onend: playback.onend,
  });
}

/**
 * Restarts a playback instance
 * @param {number} id The target playback id
 */
export function restartPlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);
  if (playback.state === "playing") stopPlayback(id);

  startPlayback(id);
}

/**
 * Disposes of a playback instance
 * @param {number} id The target playback id
 */
export function disposePlayback(id: number) {
  const playback = playbacks[id];
  if (!playback) throw new Error(`invalid playback id: ${id}`);

  if (playback.state === "playing") stopPlayback(id);
  playbacks[id] = null;
}

/**
 * Creates a new {@link AudioChannel audio channel}
 * @param {string} id Unique channel name
 * @param [opts] Additional create channel options
 */
export function createChannel(
  id: string,
  opts?: {
    /** Normalized volume of the channel */
    volume?: number;
    /** Indicates if the channel is muted */
    muted?: boolean;
    /** List of audio effects to apply to channel */
    effects?: AudioEffect[];
  },
) {
  if (channels[id]) throw new Error(`audio channel: ${id} already exists`);

  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();
  let effectNodes: Record<string, AudioEffectNode<Any>> = {};

  if (opts?.effects && opts.effects.length > 0) {
    const { nodes, first, last } = createEffectChain(opts?.effects);

    input.connect(first.in);
    last.out.connect(output);
    effectNodes = nodes;
  } else input.connect(output);

  output.gain.value = opts?.muted ? 0 : (opts?.volume ?? 1);

  if (id !== MASTER_CHANNEL_NAME) {
    const masterChannel = channels[MASTER_CHANNEL_NAME];
    output.connect(masterChannel.in);
  } else output.connect(ctx.destination);

  channels[id] = {
    id: id,
    in: input,
    out: output,
    effects: opts?.effects,
    effectNodes: effectNodes,
    volume: opts?.volume ?? 1,
    muted: opts?.muted ?? false,
  };
}

/**
 * Update properties of an audio channel instance
 * @param {string} id The target channel id
 * @param opts Channel properties to update
 */
export function configureChannel(
  id: string,
  opts: {
    /** Normalized volume of the channel */
    volume?: number;
    /** Indicates if the channel is muted */
    mute?: boolean;
    /** An effect object to update */
    effect?: AudioEffect;
  },
) {
  const channel = channels[id];
  if (!channel) throw new Error(`invalid channel id: ${id}`);

  if (defined(opts.volume)) {
    channel.volume = opts.volume;
    channel.out.gain.value = channel.muted ? 0 : opts.volume;
  }

  if (defined(opts.mute)) {
    channel.muted = opts.mute;
    channel.out.gain.value = opts.mute ? 0 : channel.volume;
  }

  if (defined(opts.effect)) {
    const effectNode = channel.effectNodes[opts.effect.id];

    if (!effectNode) {
      warn(`effect: ${opts.effect.id} (${opts.effect.type}) not found on audio channel: ${id}`);
    } else updateEffect(effectNode, opts.effect);
  }
}

/**
 * Sets the clockwise listener orientation
 * @param {number} rot Rotation in radian
 */
export function orientListener(rot: number) {
  vectorFromRotation(rot, listenerOrientation);
}

/**
 * @internal Returns the listener orientation vector
 * @returns {Vector2} The listener orientation vector
 */
export function getListenerOrientation(): Vector2 {
  return listenerOrientation;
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

  for (const playback of playbacks) {
    if (playback) disposePlayback(playback.id);
  }

  playbacks.length = 0;

  for (const key in channels) {
    delete channels[key];
  }

  await ctx.close();

  debug("disposed audio module");
}

/**
 * @internal Creates a new effect by connecting the given effect nodes in serial
 * @param {...AudioEffectNode[]} nodes List of nodes to connect serially
 * @returns {AudioEffectNode} A node containing the connected nodes
 */
function serialConnect(...nodes: AudioEffectNode<Any>[]): AudioEffectNode<Any> {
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

/**
 * @internal Creates a new effect by connecting the given effect nodes in parallel
 * @param {...AudioEffectNode[]} nodes List of nodes to connect in parallel
 * @returns {AudioEffectNode} A node containing the connected nodes
 */
function parallelConnect(...nodes: AudioEffectNode<Any>[]): AudioEffectNode<Any> {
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

/**
 * @internal Creates a feedback effect by routing the output of the output of given node back to its input
 * @param {AudioEffectNode} node The node to connect in feedback
 * @returns {AudioEffectNode} A node containing the connected nodes
 */
function feedbackConnect(node: AudioEffectNode<Any>): AudioEffectNode<Any> {
  const ctx = ensureAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  input.connect(node.in);
  input.connect(output);
  node.out.connect(input);

  return { in: input, nodes: {}, out: output } as unknown as AudioEffectNode<Any>;
}

/**
 * @internal Creates a delay audio effect node
 * @param {number} delayTime Delay time in seconds
 * @returns {DelayEffectNode} The newly created delay effect node
 */
function createDelayEffectNode(delayTime: number): DelayEffectNode {
  const ctx = ensureAudioContext();
  const node = ctx.createDelay(delayTime);
  const params = { time: node.delayTime };

  node.delayTime.value = delayTime;
  return { in: node, params, out: node } as DelayEffectNode;
}

/**
 * @internal Creates a gain audio effect node
 * @param {number} factor Gain factor
 * @returns {GainEffectNode} The newly created gain effect node
 */
function createGainEffectNode(factor: number): GainEffectNode {
  const ctx = ensureAudioContext();
  const node = ctx.createGain();
  const params = { gain: node.gain };

  node.gain.value = factor;
  return { in: node, params, out: node } as GainEffectNode;
}

/**
 * @internal Creates a low pass audio effect node
 * @param {number} cutoff Cutoff frequency in Hz
 * @returns {LowPassEffectNode} The newly created low pass effect node
 */
function createLowpassEffectNode(cutoff: number): LowPassEffectNode {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency };

  node.frequency.value = cutoff;
  node.type = "lowpass";
  return { in: node, params, out: node } as LowPassEffectNode;
}

/**
 * @internal Creates a high pass audio effect node
 * @param {number} cutoff Cutoff frequency in Hz
 * @returns {HighPassEffectNode} The newly created high pass effect node
 */
function createHighpassEffectNode(cutoff: number): HighPassEffectNode {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency };

  node.frequency.value = cutoff;
  node.type = "highpass";
  return { in: node, params, out: node } as HighPassEffectNode;
}

/**
 * @internal Creates a band pass audio effect node
 * @param {number} minCutoff Min frequency of pass range
 * @param {number} maxCutoff Max frequency of pass range
 * @returns {BandPassEffectNode} The newly created band pass effect node
 */
function createBandpassEffectNode(minCutoff: number, maxCutoff: number): BandPassEffectNode {
  const ctx = ensureAudioContext();
  const node = ctx.createBiquadFilter();
  const params = { freq: node.frequency, q: node.Q };

  node.frequency.value = Math.sqrt(minCutoff * maxCutoff);
  node.Q.value = node.frequency.value / (maxCutoff - minCutoff);
  node.type = "bandpass";
  return { in: node, params, out: node } as BandPassEffectNode;
}

/**
 * @internal Creates a feedback comb effect which adds a delayed version of the audio to itself
 * @param {number} delayTime Delay time in seconds
 * @param {number} feedbackGain Feedback gain factor
 * @returns {CombEffectNode} The newly created comb effect node
 */
function createCombEffectNode(delayTime: number, feedbackGain: number): CombEffectNode {
  const delayNode = createDelayEffectNode(delayTime);
  const gainNode = createGainEffectNode(feedbackGain);
  const effect = feedbackConnect(serialConnect(delayNode, gainNode));

  (effect as Writable<CombEffectNode>).params = {
    delayTime: delayNode.params.time,
    gain: gainNode.params.gain,
  };

  return effect as CombEffectNode;
}

/**
 * @internal Creates an all-pass audio effect node
 * @param {number} delayTime Delay time in seconds of the internal delay node
 * @param {number} feedbackGain Feedback gain factor of the internal gain node
 * @returns {AllPassEffectNode} The newly created all pass effect node
 */
function createAllpassEffectNode(delayTime: number, feedbackGain: number): AllPassEffectNode {
  const combNode = createCombEffectNode(delayTime, feedbackGain);
  const delayNode = createDelayEffectNode(delayTime);
  const pGainNode = createGainEffectNode(1 - feedbackGain * feedbackGain);
  const nGainNode = createGainEffectNode(-feedbackGain);
  const effect = parallelConnect(serialConnect(combNode, delayNode, pGainNode), nGainNode);

  (effect as Writable<AllPassEffectNode>).params = {
    comb: combNode.params,
    delayTime: delayNode.params.time,
    pGain: pGainNode.params.gain,
    nGain: nGainNode.params.gain,
  };

  return effect as AllPassEffectNode;
}

/**
 * @internal Creates a reverb audio effect node
 * @param {number} damping Damping ratio of the internal nodes
 * @param {number} mixRatio Ratio of the wet signal combined with the original audio signal
 * @returns {ReverbEffectNode} The newly created reverb effect node
 */
function createReverbEffectNode(damping: number, mixRatio: number): ReverbEffectNode {
  const c1Node = createCombEffectNode(0.0297, 1 - damping);
  const c2Node = createCombEffectNode(0.0371, 1 - damping);
  const c3Node = createCombEffectNode(0.0411, 1 - damping);
  const c4Node = createCombEffectNode(0.0437, 1 - damping);
  const ap1Node = createAllpassEffectNode(0.005, 0.7);
  const ap2Node = createAllpassEffectNode(0.017, 0.7);
  const wetGainNode = createGainEffectNode(mixRatio);
  const dryGainNode = createGainEffectNode(1 - mixRatio);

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

/**
 * @internal Creates a chain of serially connected audio effect nodes
 * @param {AudioEffect[]} effects List of effects from which to create the effect node chain
 * @returns The effect chain object
 */
function createEffectChain(effects: AudioEffect[]) {
  if (effects.length === 0) throw new Error("at least one effect required for a chain");

  const effectNodes: Record<string, AudioEffectNode<Any>> = {};
  const effectNodeList: AudioEffectNode<Any>[] = [];
  let lastEffectNode: AudioEffectNode<Any> | null = null;

  for (const effect of effects) {
    const effectNode = (() => {
      switch (effect.type) {
        case "delay":
          return createDelayEffectNode(Math.max(0, effect.delayTime));
        case "gain":
          return createGainEffectNode(Math.max(0, effect.gain));
        case "lowpass":
          return createLowpassEffectNode(clamp(effect.cutoff, 0, 24000));
        case "highpass":
          return createHighpassEffectNode(clamp(effect.cutoff, 0, 24000));
        case "bandpass":
          return createBandpassEffectNode(
            clamp(effect.minCutoff, 0, 24000),
            clamp(effect.maxCutoff, 0, 24000),
          );
        case "reverb":
          return createReverbEffectNode(clamp(effect.damping, 0, 1), clamp(effect.mixRatio, 0, 1));
      }
    })();

    if (!lastEffectNode) lastEffectNode = effectNode;
    else lastEffectNode.out.connect(effectNode.in);

    if (effectNodes[effect.id]) throw new Error(`duplicate effect id: ${effect.id}`);

    effectNodes[effect.id] = effectNode;
    effectNodeList.push(effectNode);
  }

  return { nodes: effectNodes, first: effectNodeList[0], last: effectNodeList.at(-1)! };
}

/**
 * @internal Applies the updated object to the given audio effect node
 * @param {AudioEffectNode} effectNode The effect node to update
 * @param {AudioEffect} effect The effect to apply to the node
 */
function updateEffect(effectNode: AudioEffectNode<Any>, effect: AudioEffect) {
  switch (effect.type) {
    case "delay":
      (effectNode as DelayEffectNode).params.time.value = Math.max(0, effect.delayTime);
      break;
    case "gain":
      (effectNode as GainEffectNode).params.gain.value = Math.max(0, effect.gain);
      break;
    case "lowpass":
      (effectNode as LowPassEffectNode).params.freq.value = clamp(effect.cutoff, 0, 24000);
      break;
    case "highpass":
      (effectNode as HighPassEffectNode).params.freq.value = clamp(effect.cutoff, 0, 24000);
      break;
    case "bandpass": {
      const minCutoff = clamp(effect.minCutoff, 0, 24000);
      const maxCutoff = clamp(effect.maxCutoff, 0, 24000);
      const frequency = Math.sqrt(minCutoff * maxCutoff);
      const q = frequency / (maxCutoff - minCutoff);
      (effectNode as BandPassEffectNode).params.freq.value = frequency;
      (effectNode as BandPassEffectNode).params.q.value = q;
      break;
    }
    case "reverb": {
      const damping = clamp(effect.damping, 0, 1);
      const mixRatio = clamp(effect.mixRatio, 0, 1);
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
