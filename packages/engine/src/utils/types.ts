/** Represents a construct which is hot-module replaceable */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}
