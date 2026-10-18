import { oncreate, ref } from "@/core/ui";
import { getAssetUrl } from "@/core/assets";
import { cn } from "@/utils/helpers";

interface SVGProps {
  path: string;
  class?: string;
}

/**
 * A component which renders SVG asset files (E.g: `/src/assets/icon1.svg`)
 *
 * ```jsx
 *  <SVG path="icon1.svg" class="text-green-500" />
 * ```
 */
export function SVG({ path, class: _class }: SVGProps) {
  const root = ref<HTMLDivElement>();

  oncreate(() => {
    const url = getAssetUrl(path);

    fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`svg asset: ${path} not found`);

      const markup = await res.text();
      if (!markup.startsWith("<svg"))
        throw new Error(`svg asset: ${path} does not start with "<svg"`);

      console.log(root.element);
      root.element!.innerHTML = markup;
    });
  });

  return <div ref={root} class={cn("gamekit::svg", _class)} />;
}
