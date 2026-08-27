import { info } from "@/utils/helpers";

type AssetUrls = Record<string, string>;
type ImageAssetTypePattern = `${string}.png` | `${string}.jpg` | `${string}.jpeg` | `${string}.bmp`;
type AssetTypeReturn<T extends string> = T extends ImageAssetTypePattern ? ImageBitmap : Blob;

const IMAGE_FILE_EXTS = ["png", "jpg", "jpeg", "bmp"];

const assetUrls: AssetUrls = {};
const assetCache: Record<string, ImageBitmap | Blob> = {};

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__loadAssetUrls(urlMap: AssetUrls) {
  for (const [key, value] of Object.entries(urlMap)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  info("loaded assets manifest");
}

/** Downloads an asset from the provided path */
export async function fetchAsset<T extends string>(path: T): Promise<AssetTypeReturn<T>> {
  if (assetCache[path]) return assetCache[path] as never;

  const url = assetUrls[path];
  const blob = await fetch(url).then((res) => res.blob());
  const ext = path.split(".").at(-1)?.trim().toLowerCase() ?? "";

  assetCache[path] = IMAGE_FILE_EXTS.includes(ext) ? await createImageBitmap(blob) : blob;

  return assetCache[path] as never;
}
