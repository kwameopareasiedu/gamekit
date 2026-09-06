import { debug } from "@/utils/helpers";
import { boundsContains, boundsIntersect } from "@/utils/math";
import { Bounds } from "@/utils/types";

type AssetUrls = Record<string, string>;
type ImageTypePattern = `${string}.png` | `${string}.jpg` | `${string}.jpeg` | `${string}.bmp`;
type AssetTypeReturn<T extends string> = T extends ImageTypePattern ? HTMLImageElement : Blob;

type Item = { id: string; w: number; h: number };
type ItemRegion = { id: string; layer: number; x: number; y: number; w: number; h: number };
type FreeRegion = { x: number; y: number; w: number; h: number };
type AtlasOpts = { width: number; height: number };

const IMAGE_FILE_EXTS = ["png", "jpg", "jpeg", "bmp"];

const assetUrls: AssetUrls = {};
const assetCache: Record<string, HTMLImageElement | Blob> = {};

/** Asset URLs import registrant (Called in _start.ts) */
export async function __internal__loadAssetUrls(urlMap: AssetUrls) {
  for (const [key, value] of Object.entries(urlMap)) {
    const newKey = key.split("../../src/assets/")[1];
    assetUrls[newKey] = value;
  }

  debug("loaded assets manifest");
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
export function getAsset<T extends string, R = AssetTypeReturn<T>>(path: T): R {
  return assetCache[path] as never;
}

/** @internal Packs a number of items into an atlas */
export function packItems(items: Item[], opts: AtlasOpts) {
  const totalRegion: FreeRegion = { x: 0, y: 0, w: opts.width, h: opts.height };
  const layers: FreeRegion[][] = [[totalRegion]];
  const placements: ItemRegion[] = [];

  for (const item of items) {
    const placement = findItemPlacement(layers, item, opts);
    if (!placement) throw `unable to pack item: ${item.id}`;

    // If item requires a new layer, extend the layers
    if (placement.layer === layers.length) {
      layers.push([totalRegion]);
    }

    fitItemInLayer(layers[placement.layer], placement);
    placements.push(placement);
  }

  return placements;
}

/**
 * @internal Finds a region in the provided layers which can fit the provided item, and also
 * indicates if the item can't fit in any existing bin region, but can fit in a new bin.
 *
 * `placement` is null if the item cannot fit in the provided dimensions at all
 */
function findItemPlacement(layers: FreeRegion[][], item: Item, opts: AtlasOpts) {
  let itemRegion: ItemRegion | null = null;
  let bestShortSide = Infinity;
  let bestLongSide = Infinity;

  for (const layer of layers) {
    for (const free of layer) {
      if (item.w > free.w || item.h > free.h) {
        // Skip fragments smaller than item
        continue;
      }

      const remainingWidth = free.w - item.w;
      const remainingHeight = free.h - item.h;
      const shortSide = Math.min(remainingWidth, remainingHeight);
      const longSide = Math.max(remainingWidth, remainingHeight);

      // Check for free regions which can hold the item with the least remaining short side
      // In essence, this consumes smaller fragments first, increasing the packing density
      if (shortSide < bestShortSide || (shortSide === bestShortSide && longSide < bestLongSide)) {
        const ldx = layers.indexOf(layer);
        itemRegion = { x: free.x, y: free.y, w: item.w, h: item.h, layer: ldx, id: item.id };
        bestShortSide = shortSide;
        bestLongSide = longSide;
      }
    }
  }

  if (!itemRegion) {
    if (item.w <= opts.width && item.h <= opts.height) {
      const ldx = layers.length;
      itemRegion = { x: 0, y: 0, w: item.w, h: item.h, layer: ldx, id: item.id };
    }
  }

  return itemRegion;
}

/** @internal Subdivides the layer free regions to make room for the given region */
function fitItemInLayer(layer: FreeRegion[], item: ItemRegion) {
  for (let ldx = layer.length - 1; ldx >= 0; ldx--) {
    const free = layer[ldx];

    const intersectsItem = boundsIntersect(
      [item.x, item.y, item.w, item.h],
      [free.x, free.y, free.w, free.h],
    );

    if (!intersectsItem) continue;

    // Remove the intersecting free region
    layer.splice(ldx, 1);

    const itemBottom = item.y + item.h;
    const itemRight = item.x + item.w;
    const freeBottom = free.y + free.h;
    const freeRight = free.x + free.w;

    if (free.y < item.y) {
      // Add region above intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: free.w, h: item.y - free.y });
    }

    if (freeBottom > itemBottom) {
      // Add region below intersection, if it exists
      layer.push({ x: free.x, y: itemBottom, w: free.w, h: freeBottom - itemBottom });
    }

    if (free.x < item.x) {
      // Add region to the left of the intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: item.x - free.x, h: free.h });
    }

    if (freeRight > itemRight) {
      // Add region to the right of the intersection, if it exists
      layer.push({ x: itemRight, y: free.y, w: freeRight - itemRight, h: free.h });
    }
  }

  const redundantRegions: FreeRegion[] = [];

  for (const a of layer) {
    for (const b of layer) {
      if (a === b) continue;

      const ab: Bounds = [a.x, a.y, a.w, a.h];
      const bb: Bounds = [b.x, b.y, b.w, b.h];

      if (boundsContains(ab, bb)) {
        redundantRegions.push(b);
      }
    }
  }

  for (const region of redundantRegions) {
    layer.splice(layer.indexOf(region), 1);
  }
}
