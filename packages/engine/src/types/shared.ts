/** Represents a hot-module replaceable object */
export interface HmrAware {
  /** @internal Internal id of the HmrAware object */
  readonly __id: string;
  /** @internal Current version of the HmrAware object */
  readonly __version: number;
}
