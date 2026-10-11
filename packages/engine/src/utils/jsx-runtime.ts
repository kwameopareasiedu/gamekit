/* eslint-disable @typescript-eslint/no-namespace */

import type { HTMLAttributesBy_native } from "dom-types";
import { defined } from "@/utils/helpers";
import { FunctionWidget, setWidgetCallbackTarget, Widget } from "@/core/ui";

export namespace JSX {
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLAttributesBy_native[K] & {
      children?: Any;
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
    callbacks: { mount: [], unmount: [] },
    children: [children],
  };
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
          elementType: "text",
          key: undefined,
          props: { content },
          callbacks: { mount: [], unmount: [] },
          children: [],
        };
      } else {
        return {
          elementType: "html",
          type: child.type,
          key: child.key,
          props: child.props,
          callbacks: child.callbacks,
          children: child.children,
        };
      }
    });

    return {
      key: key,
      type: type,
      props: propsRest,
      callbacks: { mount: [], unmount: [] },
      children: childrenWidgets,
      elementType: "html",
    };
  } else {
    // Before creating a function component, set a callback target object so invocations of
    // onmount/onunmount store their callback functions in it, then we assign it to the created
    // component instance

    const callbacks: Widget["callbacks"] = { mount: [], unmount: [] };
    setWidgetCallbackTarget(callbacks);

    const comp = type(props);
    setWidgetCallbackTarget(null);

    return { ...comp, callbacks };
  }
}

export const jsxs = jsx;
