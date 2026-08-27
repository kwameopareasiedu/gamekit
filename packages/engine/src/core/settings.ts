export type Resolution = [number, number];

export type ResolutionName = "vga" | "svga" | "xga" | "hd" | "wxga" | "fullHd";

export const resolutions: Record<ResolutionName, Resolution> = {
  vga: [640, 480],
  svga: [800, 600],
  xga: [1024, 768],
  hd: [1280, 720],
  wxga: [1366, 768],
  fullHd: [1920, 1080],
};
