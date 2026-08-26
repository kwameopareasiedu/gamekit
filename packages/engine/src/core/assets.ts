import { info } from "@/utils/helpers";

type AssetUrls = Record<string, string>;

let assetUrls: AssetUrls | null = null;

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__loadAssetUrls(urlMap: AssetUrls) {
  assetUrls = Object.entries(urlMap).reduce((map, [key, value]) => {
    const newKey = key.split("../../src/assets/")[1];
    return { ...map, [newKey]: value };
  }, {} as AssetUrls);

  info(assetUrls);
}
