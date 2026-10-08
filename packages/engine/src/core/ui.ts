import { SystemEvent } from "@/core/system";
import { defined } from "@/utils/helpers";

/** Represents a DOM element description */
export type Widget =
  | {
      readonly key?: string;
      readonly type: keyof HTMLElementTagNameMap;
      readonly elementType: "html";
      readonly props: Record<string, unknown>;
      readonly children: Widget[];
      element?: HTMLElement;
    }
  | {
      readonly key?: string;
      readonly type: "text";
      readonly elementType: "text";
      readonly props: { content: string };
      readonly children: Widget[];
      element?: Text;
    };

/** Represents a widget returning function */
export type FunctionWidget = (props: Record<string, unknown>) => Widget;

/** A specialized scene system which manages the scene's UI */
export interface UserInterface<S extends object> {
  readonly createState?: () => S;
  readonly build: (args: { state: S; emit: (type: string, data: unknown) => void }) => Widget;
  readonly react?: (args: {
    state: S;
    events: Record<string, SystemEvent<Any>[]>;
  }) => void | Promise<void>;
  stateSnapshot?: string;
  mountWidget?: Widget;
  element?: HTMLElement;
  widget?: Widget;
  state: S;
}

/** Creates a UI system for a scene */
export function createUI<S extends object>(
  args: Pick<UserInterface<S>, "createState" | "build" | "react">,
) {
  const userInterface: UserInterface<S> = {
    createState: args.createState,
    build: args.build,
    react: args.react,
    state: args.createState?.() ?? ({} as S),
  };

  return userInterface;
}

/** @internal Construct an HTML element tree from a widget description */
export function constructWidgetElement(widget: Widget) {
  switch (widget.elementType) {
    case "text": {
      const element = document.createTextNode("span");
      element.textContent = widget.props.content;
      widget.element = element;
      return element;
    }
    case "html": {
      const element = document.createElement(widget.type);

      for (const propKey in widget.props) {
        const propValue = widget.props[propKey];
        const propType = elementKeyType(element, propKey);

        switch (propType) {
          case "prop":
            (element as Record<string, unknown>)[propKey] = propValue;
            break;
          case "attr":
            element.setAttribute(propKey, propValue as never);
            break;
        }
      }

      for (const child of widget.children) {
        const childElement = constructWidgetElement(child);
        element.append(childElement);
      }

      widget.element = element;

      return element;
    }
  }
}

/** @internal Updates the current widget match the target widget */
export function syncWidgets(
  currentWidgetParent: Widget,
  currentWidget: Widget,
  targetWidget: Widget,
) {
  function replaceCurrentWithTarget() {
    const targetElement = constructWidgetElement(targetWidget);
    const currentWidgetIdx = currentWidgetParent.children.indexOf(currentWidget);
    currentWidgetParent.children.splice(currentWidgetIdx, 1, targetWidget);
    currentWidgetParent.element!.replaceChild(targetElement, currentWidget.element!);
  }

  if (currentWidget.elementType === "text" && targetWidget.elementType === "text") {
    if (currentWidget.props.content !== targetWidget.props.content) {
      currentWidget.props.content = targetWidget.props.content;
      currentWidget.element!.textContent = targetWidget.props.content;
    }
  } else if (currentWidget.elementType === "text" && targetWidget.elementType === "html") {
    replaceCurrentWithTarget();
  } else if (currentWidget.elementType === "html" && targetWidget.elementType === "text") {
    replaceCurrentWithTarget();
  } else if (currentWidget.elementType === "html" && targetWidget.elementType === "html") {
    if (currentWidget.type !== targetWidget.type) {
      replaceCurrentWithTarget();
    } else {
      // Widget element html types are the same

      // Add or update props current element props with target values
      for (const newProp in targetWidget.props) {
        const currentPropValue = currentWidget.props[newProp];
        const newPropValue = targetWidget.props[newProp];

        if (currentPropValue !== newPropValue) {
          const newPropType = elementKeyType(currentWidget.element!, newProp);

          switch (newPropType) {
            case "prop":
              (currentWidget.element! as unknown as Record<string, unknown>)[newProp] =
                newPropValue;
              break;
            case "attr":
              currentWidget.element!.setAttribute(newProp, newPropValue as never);
              break;
          }

          currentWidget.props[newProp] = newPropValue;
        }
      }

      // Remove current element props not in target element
      for (const currentProp in currentWidget.props) {
        if (!(currentProp in targetWidget.props)) {
          (currentWidget.element! as unknown as Record<string, unknown>)[currentProp] = "";
          delete currentWidget.props[currentProp];
        }
      }

      // Update widget children
      for (let i = 0; i < targetWidget.children.length; i++) {
        const targetChild = targetWidget.children[i];

        if (defined(targetChild.key)) {
          const currentKeyedChild = currentWidget.children.find((w) => w.key === targetChild.key);

          if (currentKeyedChild) {
            const currentChildIdx = currentWidget.children.indexOf(currentKeyedChild);

            if (i !== currentChildIdx) {
              const temp = currentWidget.children[i];
              currentWidget.children[i] = currentWidget.children[currentChildIdx];
              currentWidget.children[currentChildIdx] = temp;
            }

            syncWidgets(currentWidget, currentKeyedChild, targetChild);
          } else {
            const currentIndexedChild = currentWidget.children[i];
            const targetElement = constructWidgetElement(targetChild);

            if (currentIndexedChild) {
              currentWidget.children.splice(i, 0, targetChild);
              currentWidget.element!.insertBefore(targetElement, currentIndexedChild.element!);
            } else {
              currentWidget.children.push(targetChild);
              currentWidget.element!.append(targetElement);
            }
          }
        } else {
          const currentIndexedChild = currentWidget.children[i];

          if (currentIndexedChild) {
            if (defined(currentIndexedChild.key)) {
              const targetElement = constructWidgetElement(targetChild);
              currentWidget.children.splice(i, 0, targetChild);
              currentWidget.element!.insertBefore(targetElement, currentIndexedChild.element!);
            } else {
              syncWidgets(currentWidget, currentIndexedChild, targetChild);
            }
          } else {
            const targetElement = constructWidgetElement(targetChild);
            currentWidget.children.push(targetChild);
            currentWidget.element!.append(targetElement);
          }
        }
      }

      if (currentWidget.children.length > targetWidget.children.length) {
        for (let i = currentWidget.children.length - 1; i >= targetWidget.children.length; i--) {
          const currentChild = currentWidget.children[i];
          currentWidget.element!.removeChild(currentChild.element!);
          currentWidget.children.splice(i, 1);
        }
      }
    }
  }
}

/** @internal Determines if a characteristic name is a property of an element or an attribute */
function elementKeyType(element: HTMLElement, keyName: string) {
  return keyName in element ? "prop" : "attr";
}
