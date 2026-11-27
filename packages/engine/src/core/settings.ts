/** Represents the viewport resolution. Resolution also determines the scaling aspect ratio */
export type Resolution = readonly [number, number];

/** Map of supported aspect ratio */
export const resolutions = {
  /** Represents a 640x480 resolution */
  vga: [640, 480] as const,
  /** Represents a 800x600 resolution */
  svga: [800, 600] as const,
  /** Represents a 1024x768 resolution */
  xga: [1024, 768] as const,
  /** Represents a 1280x720 resolution */
  hd: [1280, 720] as const,
  /** Represents a 1366x768 resolution */
  wxga: [1366, 768] as const,
  /** Represents a 1920x1080 resolution */
  fullHd: [1920, 1080] as const,
};
