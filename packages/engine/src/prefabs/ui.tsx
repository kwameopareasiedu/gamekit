import { onmount, onunmount, ref } from "@/core/ui";
import { getAssetUrl } from "@/core/assets";
import { cn } from "@/utils/helpers";
import { JSX } from "@/utils/jsx-runtime";

interface SVGProps extends Partial<JSX.IntrinsicElements["div"]> {
  /** Relative path from the `assets` directory */
  src: string;
}

/**
 * A component which renders SVG asset files (E.g: `/src/assets/icon1.svg`)
 *
 * ```jsx
 *  <SVG path="icon1.svg" class="text-green-500" />
 * ```
 */
export function SVG({ src, class: _class, ...props }: SVGProps) {
  const root = ref<HTMLDivElement>();

  onmount(() => {
    const url = getAssetUrl(src);

    fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`svg asset: ${src} not found`);

      const markup = await res.text();
      if (!markup.startsWith("<svg"))
        throw new Error(`svg asset: ${src} does not start with "<svg"`);

      root.value!.innerHTML = markup;
    });
  });

  onunmount(() => {
    root.value!.innerHTML = "";
  });

  return <div ref={root} class={cn("gamekit__svg", _class)} {...props} />;
}

interface ImgProps extends Partial<JSX.IntrinsicElements["img"]> {
  /** Relative path from the `assets` directory */
  src: string;
}

/**
 * A component which renders images from the assets (E.g: `/src/assets/icon1.img`)
 *
 * ```jsx
 *  <Img src="icon1.img" />
 * ```
 */
export function Img({ src, alt, ...props }: ImgProps) {
  return <img src={getAssetUrl(src)} alt={alt} {...props} />;
}
