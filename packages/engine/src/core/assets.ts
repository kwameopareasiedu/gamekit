import { debug } from "@/utils/helpers";
import { ensureAudioContext as getAudioContext } from "@/core/audio";

/** @internal The URL map of the consumer project's `assets` directory */
const assetUrls: Record<string, string> = {};
/** @internal Internal image download cache */
const imageCache: Record<string, HTMLImageElement> = {};
/** @internal Internal audio download cache */
const audioCache: Record<string, AudioBuffer> = {};

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__registerAssetUrls($assetUrls: Record<string, string>) {
  for (const [key, value] of Object.entries($assetUrls)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  debug("registered asset urls", assetUrls);
}

/** Returns the full URL of a given source */
export function getAssetUrl(src: string) {
  return assetUrls[src];
}

/** Asynchronously downloads an image asset, caches it and returns it */
export async function downloadImageAsset(src: string) {
  if (imageCache[src]) return imageCache[src];

  const url = assetUrls[src];
  const image = new Image();
  image.src = url;

  await image.decode();
  imageCache[src] = image;

  return image;
}

/** Asynchronously downloads an audio asset, caches it and returns it */
export async function downloadAudioAsset(src: string) {
  if (audioCache[src]) return audioCache[src];

  const audioCtx = getAudioContext();

  const url = assetUrls[src];
  const resp = await fetch(url);
  const audioBuffer = await audioCtx.decodeAudioData(await resp.arrayBuffer());
  audioCache[src] = audioBuffer;

  return audioBuffer;
}

/** Synchronously returns a cached image asset */
export function getImageAsset(src: string) {
  if (imageCache[src]) return imageCache[src];

  throw new Error(`no cached image asset: ${src}`);
}

/** Synchronously returns a cached audio asset */
export function getAudioAsset(src: string) {
  if (audioCache[src]) return audioCache[src];

  throw new Error(`no cached audio asset: ${src}`);
}
