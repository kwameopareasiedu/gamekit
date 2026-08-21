import { Component } from "@/core/component";

export interface Entity {
  readonly id: string;
  readonly components: Record<string, Component<object> | undefined>
}
