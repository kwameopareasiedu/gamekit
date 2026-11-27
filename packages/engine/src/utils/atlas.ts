import { Bounds, boundsContains, boundsIntersect } from "@/utils/math";

/** Represents an item area to be placed in the atlas */
type Item = { id: string; w: number; h: number };
/** Represents a bounds  (x,y,w,h) with a layer index (l) */
type Rect = { x: number; y: number; w: number; h: number; l: number };
/** Represents options to create a texture atlas */
type AtlasOpts = { width: number; height: number; padding?: number };

/** Represents layers of images and information about individual images in each layer */
export interface ImageAtlas {
  /** Map of packed rect information */
  readonly info: Record<string, Rect>;
  /** List of image layers of this atlas */
  readonly images: HTMLImageElement[];
}

/**
 * Creates a texture atlas from the provided images and also returns metadata
 * @param {HTMLImageElement[]} images The images to pack into the atlas
 * @param {AtlasOpts} opts Additional packing options
 * @returns {Promise<ImageAtlas>} A promise which resolves to the newly create atlas object
 */
export async function createAtlas(
  images: HTMLImageElement[],
  opts: AtlasOpts,
): Promise<ImageAtlas> {
  if (images.length === 0) throw new Error("atlas requires at least one image");

  const imageRects = packItems(
    images.map((img) => ({ id: img.src, w: img.width, h: img.height })),
    opts,
  );
  const imageRectEntries = Object.entries(imageRects).sort(([, r1], [, r2]) => r2.l - r1.l);

  const textures: HTMLImageElement[] = [];
  const canvas = document.createElement("canvas");
  canvas.width = opts.width;
  canvas.height = opts.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("unable to create atlas canvas buffer");

  let currentLayer = 0;

  async function flushCanvasToTexture() {
    const texture = document.createElement("img");
    texture.src = canvas.toDataURL("image/png");
    await texture.decode();
    textures.push(texture);

    ctx!.clearRect(0, 0, canvas.width, canvas.height);
  }

  for (const [rectId, rect] of imageRectEntries) {
    if (rect.l > currentLayer) {
      // If the layer index changes, store the accumulated image
      // to a new img element and clear the canvas element
      await flushCanvasToTexture();
      currentLayer = rect.l;
    }

    // Draw image into its placement region on the canvas
    const img = images.find((img) => img.src === rectId)!;
    ctx.drawImage(img, 0, 0, img.width, img.height, rect.x, rect.y, rect.w, rect.h);
  }

  if (imageRectEntries.length > 0) await flushCanvasToTexture();

  return { info: imageRects, images: textures } satisfies ImageAtlas as ImageAtlas;
}

/**
 * @internal Packs a number of items into one or more rect layers
 * @param {Item[]} items The list of rect-like items to pack
 * @param {AtlasOpts} opts Additional packing options
 * @returns {Record<string, Rect>} A map of placements of the items
 */
export function packItems(items: Item[], opts: AtlasOpts): Record<string, Rect> {
  const padding = opts.padding ?? 0;
  const layers: Rect[][] = [[{ x: 0, y: 0, w: opts.width, h: opts.height, l: 0 }]];
  const placements: Record<string, Rect> = {};

  for (const item of items) {
    const rect = findItemRect(layers, item, opts);
    if (!rect) throw new Error(`unable to pack item: ${item.id}`);

    if (rect.l === layers.length) {
      // If item requires a new layer, extend the layers
      layers.push([{ x: 0, y: 0, w: opts.width, h: opts.height, l: rect.l }]);
    }

    placeRectInLayer(layers[rect.l], rect);

    placements[item.id] = {
      x: rect.x + padding,
      y: rect.y + padding,
      w: rect.w - 2 * padding,
      h: rect.h - 2 * padding,
      l: rect.l,
    };
  }

  return placements;
}

/**
 * @internal Finds a region in the provided layers which can fit the provided item, or null
 * @param {Rect[][]} layers The rect layers to search in
 * @param {Item} item Rect-like item to find a placement for
 * @param {AtlasOpts} opts Additional packing options
 * @returns {Rect | null} A suitable rect in the layers to fit the item, or null if item cannot fit
 */
function findItemRect(layers: Rect[][], item: Item, opts: AtlasOpts): Rect | null {
  const padding = opts.padding ?? 0;
  const itemWidth = item.w + 2 * padding;
  const itemHeight = item.h + 2 * padding;

  let itemRect: Rect | null = null;
  let bestShortSide = Infinity;
  let bestLongSide = Infinity;

  for (const layer of layers) {
    for (const free of layer) {
      if (itemWidth > free.w || itemHeight > free.h) {
        // Skip fragments smaller than item
        continue;
      }

      const remainingWidth = free.w - itemWidth;
      const remainingHeight = free.h - itemHeight;
      const shortSide = Math.min(remainingWidth, remainingHeight);
      const longSide = Math.max(remainingWidth, remainingHeight);

      // Check for free regions which can hold the item with the least remaining short side
      // In essence, this consumes smaller fragments first, increasing the packing density
      if (shortSide < bestShortSide || (shortSide === bestShortSide && longSide < bestLongSide)) {
        itemRect = { x: free.x, y: free.y, w: itemWidth, h: itemHeight, l: layers.indexOf(layer) };
        bestShortSide = shortSide;
        bestLongSide = longSide;
      }
    }
  }

  if (!itemRect) {
    if (itemWidth <= opts.width && itemHeight <= opts.height) {
      itemRect = { x: 0, y: 0, w: itemWidth, h: itemHeight, l: layers.length };
    }
  }

  return itemRect;
}

/**
 * @internal Subdivides the layer's maximal rects to make room for the given `rect`
 * @param {Rect[]} layer The layer to subdivide
 * @param {Rect} rect The rect to fit within the layer
 */
function placeRectInLayer(layer: Rect[], rect: Rect) {
  for (let ldx = layer.length - 1; ldx >= 0; ldx--) {
    const free = layer[ldx];

    const intersectsItem = boundsIntersect(
      [rect.x, rect.y, rect.w, rect.h],
      [free.x, free.y, free.w, free.h],
    );

    if (!intersectsItem) continue;

    // Remove the intersecting free region
    layer.splice(ldx, 1);

    const rectRight = rect.x + rect.w;
    const rectBottom = rect.y + rect.h;
    const freeRight = free.x + free.w;
    const freeBottom = free.y + free.h;

    if (free.y < rect.y) {
      // Add region above intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: free.w, h: rect.y - free.y, l: rect.l });
    }

    if (freeBottom > rectBottom) {
      // Add region below intersection, if it exists
      layer.push({ x: free.x, y: rectBottom, w: free.w, h: freeBottom - rectBottom, l: rect.l });
    }

    if (free.x < rect.x) {
      // Add region to the left of the intersection, if it exists
      layer.push({ x: free.x, y: free.y, w: rect.x - free.x, h: free.h, l: rect.l });
    }

    if (freeRight > rectRight) {
      // Add region to the right of the intersection, if it exists
      layer.push({ x: rectRight, y: free.y, w: freeRight - rectRight, h: free.h, l: rect.l });
    }
  }

  const redundantRegions: Rect[] = [];

  for (const a of layer) {
    for (const b of layer) {
      if (a === b) continue;

      const aa: Bounds = [a.x, a.y, a.w, a.h];
      const bb: Bounds = [b.x, b.y, b.w, b.h];

      if (boundsContains(aa, bb)) {
        redundantRegions.push(b);
      }
    }
  }

  for (const region of redundantRegions) {
    layer.splice(layer.indexOf(region), 1);
  }
}
