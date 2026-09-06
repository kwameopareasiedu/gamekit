import { debug } from "@/utils/helpers";
import { boundsContains, boundsIntersect } from "@/utils/math";
import { Bounds } from "@/utils/types";

type AssetUrls = Record<string, string>;
type ImageTypePattern = `${string}.png` | `${string}.jpg` | `${string}.jpeg` | `${string}.bmp`;
type AssetTypeReturn<T extends string> = T extends ImageTypePattern ? HTMLImageElement : Blob;

type Item = { id: string; w: number; h: number };
type Rect = { x: number; y: number; w: number; h: number; l: number };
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
export function getAsset<R = AssetTypeReturn<string>>(path: string): R {
  return assetCache[path] as never;
}

/** @internal Creates a texture atlas from the provided images and also returns metadata */
export async function createAtlas(images: HTMLImageElement[], opts: AtlasOpts) {
  if (images.length === 0) throw "at least one image required for atlas";

  const imageRectsMap = packItems(
    images.map((img) => ({ id: img.src, w: img.width, h: img.height })),
    opts,
  );
  const imageRects = Object.entries(imageRectsMap).sort(([, r1], [, r2]) => r2.l - r1.l);

  const textures: HTMLImageElement[] = [];
  const canvas = document.createElement("canvas");
  canvas.width = opts.width;
  canvas.height = opts.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw "unable to create atlas canvas buffer";

  let currentLayer = 0;

  function flushCanvasToTexture() {
    const texture = document.createElement("img");
    texture.src = canvas.toDataURL("image/png");
    textures.push(texture);

    ctx!.clearRect(0, 0, canvas.width, canvas.height);
  }

  for (const [rectId, rect] of imageRects) {
    if (rect.l > currentLayer) {
      // If the layer index changes, store the accumulated image
      // to a new img element and clear the canvas element
      flushCanvasToTexture();
      currentLayer = rect.l;
    }

    // Draw image into its placement region on the canvas
    const img = images.find((img) => img.src === rectId)!;
    ctx.drawImage(img, 0, 0, img.width, img.height, rect.x, rect.y, rect.w, rect.h);
  }

  if (imageRects.length > 0) flushCanvasToTexture();

  return { meta: imageRects, textures };
}

/** @internal Packs a number of items into one or more rect layers */
export function packItems(items: Item[], opts: AtlasOpts) {
  const layers: Rect[][] = [[{ x: 0, y: 0, w: opts.width, h: opts.height, l: 0 }]];
  const placements: Record<string, Rect> = {};

  for (const item of items) {
    const rect = findItemRect(layers, item, opts);
    if (!rect) throw `unable to pack item: ${item.id}`;

    // If item requires a new layer, extend the layers
    if (rect.l === layers.length) {
      layers.push([{ x: 0, y: 0, w: opts.width, h: opts.height, l: rect.l }]);
    }

    placeItemRectInLayer(layers[rect.l], rect);
    placements[item.id] = rect;
  }

  return placements;
}

/** @internal Finds a region in the provided layers which can fit the provided item, or null */
function findItemRect(layers: Rect[][], item: Item, opts: AtlasOpts) {
  let itemRect: Rect | null = null;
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
        itemRect = { x: free.x, y: free.y, w: item.w, h: item.h, l: layers.indexOf(layer) };
        bestShortSide = shortSide;
        bestLongSide = longSide;
      }
    }
  }

  if (!itemRect) {
    if (item.w <= opts.width && item.h <= opts.height) {
      itemRect = { x: 0, y: 0, w: item.w, h: item.h, l: layers.length };
    }
  }

  return itemRect;
}

/** @internal Subdivides the layer free regions to make room for the given region */
function placeItemRectInLayer(layer: Rect[], rect: Rect) {
  for (let ldx = layer.length - 1; ldx >= 0; ldx--) {
    const free = layer[ldx];

    const intersectsItem = boundsIntersect(
      [rect.x, rect.y, rect.w, rect.h],
      [free.x, free.y, free.w, free.h],
    );

    if (!intersectsItem) continue;

    // Remove the intersecting free region
    layer.splice(ldx, 1);

    const itemBottom = rect.y + rect.h;
    const itemRight = rect.x + rect.w;
    const freeBottom = free.y + free.h;
    const freeRight = free.x + free.w;

    if (free.y < rect.y) {
      // Add region above intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: free.w, h: rect.y - free.y, l: rect.l });
    }

    if (freeBottom > itemBottom) {
      // Add region below intersection, if it exists
      layer.push({ x: free.x, y: itemBottom, w: free.w, h: freeBottom - itemBottom, l: rect.l });
    }

    if (free.x < rect.x) {
      // Add region to the left of the intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: rect.x - free.x, h: free.h, l: rect.l });
    }

    if (freeRight > itemRight) {
      // Add region to the right of the intersection, if it exists
      layer.push({ x: itemRight, y: free.y, w: freeRight - itemRight, h: free.h, l: rect.l });
    }
  }

  const redundantRegions: Rect[] = [];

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
