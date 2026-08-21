/** Components are plain objects of properties for some behaviour with the `__id` field */
export type Component<C extends object> = C & { readonly __id: string };

/** Represents a component factory function */
export type ComponentFactory<A, R extends object> = (init?: A) => R;

/** Creates and registers a component factory method */
export function defineComponent<A, C extends object>(id: string, factory: ComponentFactory<A, C>) {
  const wrappedFactory = (init?: A) => ({ ...factory(init), __id: id }) satisfies Component<C>;
  ComponentFactoryRegistry.instance.register(id, wrappedFactory);
  return wrappedFactory;
}

// /** Transform encapsulates an (x, y) position and a radian rotation (r) */
// export interface Transform extends Component {
//   x: number;
//   y: number;
//   r: number;
// }
//
// /** Creates a {@link Transform} component object */
// export function createTransformComponent(data?: Partial<ComponentWithoutId<Transform>>) {
//   const _data: ComponentWithoutId<Transform> = {
//     x: data?.x ?? 0,
//     y: data?.y ?? 0,
//     r: data?.r ?? 0,
//   };
//   return component<Transform>({ id: "__gamekit_transform", ..._data });
// }

/** Store for component creation functions for adding components to entities during HMR */
export class ComponentFactoryRegistry {
  public static readonly instance = new ComponentFactoryRegistry();
  private readonly factories: Record<string, ComponentFactory<unknown, object>>;

  private constructor() {
    this.factories = {};
  }

  /** Registers a component factory method */
  register<A, R extends object>(componentId: string, factory: ComponentFactory<A, R>) {
    this.factories[componentId] = factory as never;
  }

  /** Returns a component factory method matching the given component id */
  get<C extends object>(componentId: string) {
    return this.factories[componentId] as ComponentFactory<unknown, C>;
  }
}
