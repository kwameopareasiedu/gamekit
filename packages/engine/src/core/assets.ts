import { debug } from "@/utils/helpers";

export type AssetCategory = "image" | "raw";

type AssetType<T extends AssetCategory> = T extends "image" ? HTMLImageElement : Blob;

const urlMap: Record<string, string> = {};
const cache = {
  image: {} as Record<string, HTMLImageElement>,
  raw: {} as Record<string, Blob>,
} as const;

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__loadAssetUrls(rawMap: Record<string, string>) {
  for (const [key, value] of Object.entries(rawMap)) {
    const newKey = key.split("../../src/assets/")[1];
    urlMap[newKey] = value;
  }

  debug("loaded assets manifest", urlMap);
}

/** Downloads an asset from the provided info, caches it and returns it */
export async function downloadAsset<C extends AssetCategory>(
  path: string,
  category: C
): Promise<AssetType<C>> {
  if (cache[category][path]) return cache[category][path] as never;

  const url = urlMap[path];

  switch (category) {
    case "image": {
      const image = new Image();
      image.src = url;

      await image.decode();
      cache[category][path] = image;
      break;
    }
    case "raw": {
      cache[category][path] = await fetch(url).then((res) => res.blob());
      break;
    }
    default:
      throw new Error(`unknown category: ${category}`);
  }

  return cache[category][path] as AssetType<C>;
}

/** Retrieves a cached asset and returns it, else returns `undefined` */
export function getAsset<C extends AssetCategory>(path: string, category: C): AssetType<C> {
  return cache[category][path] as AssetType<C>;
}
