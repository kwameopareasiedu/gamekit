/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native } from "dom-types";
import { FunctionWidget, Widget } from "@/types/shared";
import { defined } from "@/utils/helpers";

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLAttributesBy_native[K] & {
      children?: Any;
      key?: string | number;
    };
  };
}

export function Fragment({ key, children }: Any): Widget {
  return { key: key, type: "div", elementType: "html", props: {}, children: [children] };
}

export function jsx(
  type: keyof HTMLElementTagNameMap | FunctionWidget,
  props: Record<string, unknown>,
  key?: string,
): Widget {
  if (typeof type === "string") {
    const { children: _children, ...propsRest } = props;
    const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];
    const childrenWidgets = children.map((child): Widget => {
      if (!defined(child) || typeof child !== "object") {
        const content = child?.toString() ?? "";

        return {
          type: "text",
          elementType: "text",
          key: undefined,
          props: { content },
          children: [],
        };
      } else {
        return {
          key: child.key,
          type: child.type,
          elementType: "html",
          props: child.props,
          children: child.children,
        };
      }
    });

    return { key, type, props: propsRest, children: childrenWidgets, elementType: "html" };
  } else return type(props);
}

export const jsxs = jsx;
