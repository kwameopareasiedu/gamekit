/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native } from "dom-types";
import { ElementRef, Widget, WidgetBuilder } from "@/core/ui";

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLAttributesBy_native[K] & {
      children?: Any;
      ref?: ElementRef<HTMLElementTagNameMap[K]>;
      key?: string | number;
    };
  };
}

export function Fragment({ children: _children }: { children?: Widget | Widget[] }): Widget {
  const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];

  return {
    key: undefined,
    ref: undefined,
    type: "fragment",
    props: {},
    children: children.flat(Infinity),
  };
}

export function jsx(
  type: keyof HTMLElementTagNameMap | WidgetBuilder,
  props: { children?: Any; ref?: ElementRef<Any>; [k: string]: unknown },
  key?: string,
): Widget {
  const { ref, children: _children, ...propsRest } = props;
  const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];

  if (typeof type === "function") {
    if (type === Fragment) {
      return Fragment({ ...propsRest, children });
    } else {
      return {
        key: key,
        ref: ref,
        type: "function",
        get: type,
        props: propsRest,
        children: children.flat(Infinity),
      };
    }
  } else {
    return {
      key: key,
      ref: ref,
      type: "html",
      tag: type,
      props: propsRest,
      children: children.flat(Infinity),
    };
  }
}

export const jsxs = jsx;
