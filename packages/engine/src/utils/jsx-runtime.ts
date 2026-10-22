/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native, SVGAttributesBy_native } from "dom-types";
import { Ref, Widget, WidgetBuilder } from "@/core/ui";

type ElementTagNameMap = HTMLElementTagNameMap & SVGElementTagNameMap;

type AttributesBy_native = HTMLAttributesBy_native & SVGAttributesBy_native;

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof ElementTagNameMap]: AttributesBy_native[K] & {
      children?: Any;
      ref?: Ref<ElementTagNameMap[K]>;
      key?: unknown;
    };
  };

  export type IntrinsicAttributes = {
    key?: unknown;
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
  props: { children?: Any; ref?: Ref<Any>; [k: string]: unknown },
  key?: string,
): Widget {
  const { ref, children: _children, ...propsRest } = props;
  const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];

  if (typeof type === "function") {
    if (type === Fragment) {
      return Fragment({
        ...propsRest,
        children: children.flat(Infinity),
      });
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
