import { debug } from "@/utils/helpers";

/** @internal The URL map of the consumer project's `assets` directory */
const assetUrls: Record<string, string> = {};
/** @internal Internal image download cache */
const imageCache: Record<string, HTMLImageElement> = {};

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__registerAssetUrls($assetUrls: Record<string, string>) {
  for (const [key, value] of Object.entries($assetUrls)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  debug("registered asset urls", assetUrls);
}

/** Downloads an image asset, caches it and returns it */
export async function getImageAsset(src: string) {
  if (imageCache[src]) return imageCache[src] as never;

  const url = assetUrls[src];
  const image = new Image();
  image.src = url;

  await image.decode();
  imageCache[src] = image;

  return image;
}
