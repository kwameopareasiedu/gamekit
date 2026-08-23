/** Represents a construct which is hot-module replaceable */
export interface HmrAware {
  readonly __id: string;
  readonly __type: "entity" | "component" | "system";
  readonly __version: number;
}
