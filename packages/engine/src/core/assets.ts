import { debug } from "@/utils/helpers";
import { ensureAudioContext as getAudioContext } from "@/core/audio";

const assetUrls: Record<string, string> = {};
const imageCache: Record<string, HTMLImageElement> = {};
const audioCache: Record<string, AudioBuffer> = {};

/**
 * Asset URLs import registrant (Called in _start.ts)
 * @param {Record<string, string>} $assetUrls Map of asset names to absolute paths
 */
export async function __internal__registerAssetUrls($assetUrls: Record<string, string>) {
  for (const [key, value] of Object.entries($assetUrls)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  debug("registered asset urls", assetUrls);
}

/**
 * Converts an asset source path to its full URL
 * @param {string} src Relative asset path from the `assets` directory
 * @returns {string} The fully qualified URL to the asset
 */
export function getAssetUrl(src: string): string {
  return assetUrls[src];
}

/**
 * @internal Asynchronously downloads an image asset, caches it and returns it
 * @param {string} src Relative image asset path from the `assets` directory
 * @returns {Promise<HTMLImageElement>} A promise which resolves to the downloaded image asset
 */
export async function downloadImageAsset(src: string): Promise<HTMLImageElement> {
  if (imageCache[src]) return imageCache[src];

  const url = assetUrls[src];
  const image = new Image();
  image.src = url;

  await image.decode();
  imageCache[src] = image;

  return image;
}

/**
 * @internal Asynchronously downloads an audio asset, caches it and returns it
 * @param {string} src Relative audio asset path from the `assets` directory
 * @returns {Promise<AudioBuffer>} A promise which resolves to the downloaded audio asset
 */
export async function downloadAudioAsset(src: string): Promise<AudioBuffer> {
  if (audioCache[src]) return audioCache[src];

  const audioCtx = getAudioContext();

  const url = assetUrls[src];
  const resp = await fetch(url);
  const audioBuffer = await audioCtx.decodeAudioData(await resp.arrayBuffer());
  audioCache[src] = audioBuffer;

  return audioBuffer;
}

/**
 * Returns a cached image asset
 * @param {string} src Relative image asset path from the `assets` directory
 * @returns {HTMLImageElement} The cached image asset
 */
export function getImageAsset(src: string): HTMLImageElement {
  if (imageCache[src]) return imageCache[src];

  throw new Error(`no cached image asset: ${src}`);
}

/**
 * Synchronously returns a cached audio asset
 * @param {string} src Relative audio asset path from the `assets` directory
 * @returns {AudioBuffer} The cached audio asset
 */
export function getAudioAsset(src: string): AudioBuffer {
  if (audioCache[src]) return audioCache[src];

  throw new Error(`no cached audio asset: ${src}`);
}
