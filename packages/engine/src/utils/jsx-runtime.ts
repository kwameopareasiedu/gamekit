/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native } from "dom-types";
import { FunctionWidget, Widget } from "@/types/shared";

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLAttributesBy_native[K] & {
      children?: Any;
      key?: string | number;
    };
  };
}

export function Fragment({ children }: Any) {
  return { type: "div", props: { class: "fragment" }, children: [children] } as Widget;
}

export function jsx(
  type: keyof HTMLElementTagNameMap | FunctionWidget,
  props: Record<string, unknown>,
  key?: string,
) {
  if (typeof type === "string") {
    const { children: _children, ...propsRest } = props;
    const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];
    return { type, key, props: propsRest, children };
  } else return type(props);
}

export const jsxs = jsx;
