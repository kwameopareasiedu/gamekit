/** Represents a construct which is hot-module replaceable */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

/** State representation of disk-based assets which need to be fetched over the network */
export interface Asset {
  readonly id: string;
  readonly path: string;
  status: "fetching" | "fetched" | "fetch-error";
  loadProgress: number;
  errorMessage?: string;
}

export type AssetDeclaration = Pick<Asset, "id" | "path">;
