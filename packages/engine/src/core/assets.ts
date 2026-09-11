import { debug } from "@/utils/helpers";

type AssetUrls = Record<string, string>;
type ImageTypePattern =
  `${string}.png` | `${string}.jpg` | `${string}.jpeg` | `${string}.bmp` | `${string}.svg`;
type AssetTypeReturn<T extends string> = T extends ImageTypePattern ? HTMLImageElement : Blob;

const IMAGE_FILE_EXTS = ["png", "jpg", "jpeg", "bmp", "svg"];

const assetUrls: AssetUrls = {};
const assetCache: Record<string, HTMLImageElement | Blob> = {};

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__loadAssetUrls(urlMap: AssetUrls) {
  for (const [key, value] of Object.entries(urlMap)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  debug("loaded assets manifest", assetUrls);
}

/** Downloads an asset from the provided path, caches it and returns it */
export async function downloadAsset<T extends string>(path: T): Promise<AssetTypeReturn<T>> {
  if (assetCache[path]) return assetCache[path] as never;

  const url = assetUrls[path];
  const ext = path.split(".").at(-1)?.trim().toLowerCase() ?? "";

  if (IMAGE_FILE_EXTS.includes(ext)) {
    const image = new Image();
    image.src = url;

    await image.decode();
    assetCache[path] = image;
  } else {
    assetCache[path] = await fetch(url).then((res) => res.blob());
  }

  return assetCache[path] as never;
}

/** Retrieves an asset matching the provided path from the cache, else returns `undefined` */
export function getAsset<R = AssetTypeReturn<string>>(path: string): R {
  return assetCache[path] as never;
}
