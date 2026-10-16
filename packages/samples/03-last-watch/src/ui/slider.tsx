import { oncreate, state } from "gamekit-engine/core/ui";
import { cn } from "gamekit-engine/utils/helpers";
import { JSX } from "gamekit-engine/utils/jsx-runtime";

interface SliderProps extends Omit<JSX.IntrinsicElements["input"], "type"> {
  thumbClass?: string;
}

export function Slider({ class: className, style, oninput, thumbClass, ...props }: SliderProps) {
  const [val, setVal] = state(parseInt(props.value?.toString() ?? "0") || 0);

  oncreate(() => console.log(val));

  return (
    <div class={cn("relative w-full", className)} style={style}>
      <input
        {...props}
        type="range"
        class="w-full appearance-none"
        oninput={(e: Event) => {
          const el = e.target as HTMLInputElement;
          const value = Number(el.value) || 0;
          const max = Number(props.max ?? "0");
          const percent = (100 * value) / max;
          setVal(percent);
          oninput?.(e);
        }}
      />

      <span
        class={cn("absolute text-white top-0 left-0 w-5 h-full z-10 pointer-events-none", thumbClass)}
        style={{ left: `${val}%`, transform: `translateX(${-val}%)` }}
      />
    </div>
  );
}
