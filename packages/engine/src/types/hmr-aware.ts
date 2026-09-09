/** Represents a hot-module replaceable object */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}
