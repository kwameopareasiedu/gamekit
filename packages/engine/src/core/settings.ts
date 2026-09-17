export type Resolution = readonly [number, number];

export const resolutions = {
  vga: [640, 480] as const,
  svga: [800, 600] as const,
  xga: [1024, 768] as const,
  hd: [1280, 720] as const,
  wxga: [1366, 768] as const,
  fullHd: [1920, 1080] as const,
};
