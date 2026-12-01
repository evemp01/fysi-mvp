import { useCallback, useState } from "react";

/**
 * Height that makes an element reach from where it starts down to the bottom of the
 * window, minus `bottom` px. Used so chats keep their header and reply box in view
 * and scroll only the messages. Never smaller than `min`.
 */
export function useFillViewport<T extends HTMLElement>(bottom = 24, min = 420) {
  const [height, setHeight] = useState<number>();
  const ref = useCallback(
    (el: T | null) => {
      if (!el) return;
      const measure = () => setHeight(Math.max(min, window.innerHeight - (el.getBoundingClientRect().top + window.scrollY) - bottom));
      measure();
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    },
    [bottom, min],
  );
  return [ref, height] as const;
}
