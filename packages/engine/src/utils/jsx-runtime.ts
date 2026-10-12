/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native } from "dom-types";
import { ElementRef, FunctionWidget, setWidgetBindTarget, Widget } from "@/core/ui";
import { defined } from "@/utils/helpers";

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLAttributesBy_native[K] & {
      children?: Any;
      ref?: ElementRef<HTMLElementTagNameMap[K]>;
      key?: string | number;
    };
  };
}

export function Fragment({ key, children }: Any): Widget {
  return {
    key: key,
    type: "div",
    elementType: "html",
    props: {},
    binds: { mounts: [], unmounts: [] },
    children: [children],
  };
}

export function jsx(
  type: keyof HTMLElementTagNameMap | FunctionWidget,
  { ref, ...props }: Record<string, unknown> & { ref?: ElementRef },
  key?: string,
): Widget {
  if (typeof type === "string") {
    const { children: _children, ...propsRest } = props;
    const children = !_children ? [] : Array.isArray(_children) ? _children : [_children];
    const childrenWidgets = children.map((child): Widget => {
      if (!defined(child) || typeof child !== "object") {
        const content = child?.toString() ?? "";

        return {
          elementType: "text",
          key: undefined,
          ref: undefined,
          props: { content },
          binds: { mounts: [], unmounts: [] },
          children: [],
        };
      } else {
        return {
          elementType: "html",
          type: child.type,
          key: child.key,
          ref: child.ref,
          props: child.props,
          binds: child.binds,
          children: child.children,
        };
      }
    });

    return {
      key: key,
      ref: ref,
      type: type,
      props: propsRest,
      binds: { mounts: [], unmounts: [] },
      children: childrenWidgets,
      elementType: "html",
    };
  } else {
    // Set a bind target so ref, onmount and onunmount hooks can bind to it
    const bindTarget: Widget["binds"] = { mounts: [], unmounts: [] };
    setWidgetBindTarget(bindTarget);

    const comp = type(props);
    setWidgetBindTarget(null);

    return { ...comp, binds: bindTarget };
  }
}

export const jsxs = jsx;
