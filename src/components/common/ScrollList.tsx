import { CaretDownIcon } from "@phosphor-icons/react";
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

/** Part of the next row left visible under the last whole one, so it's obvious the list goes on. */
const PEEK = 28;

interface ScrollListProps {
  children: ReactNode;
  /** Show at most this many rows (`[data-slot=item]`) before scrolling. */
  maxItems?: number;
  /** On the outer, positioned wrapper. */
  className?: string;
  /** On the ScrollArea, e.g. `absolute inset-0` to fill a wrapper sized by its parent. */
  scrollClassName?: string;
  viewportClassName?: string;
}

/**
 * Scrolling list of `Item`s that says clearly when there is more: a fade at the bottom,
 * an always visible scrollbar and a "N till" button that scrolls down.
 */
export function ScrollList({ children, maxItems, className, scrollClassName, viewportClassName }: ScrollListProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();
  const [hidden, setHidden] = useState(0);

  /** Rows that start below the visible part. */
  const measure = useCallback(() => {
    const v = viewport.current;
    if (!v) return;
    const bottom = v.getBoundingClientRect().top + v.clientHeight;
    const rows = [...v.querySelectorAll<HTMLElement>("[data-slot=item]")];
    setHidden(v.scrollHeight - v.scrollTop - v.clientHeight > 2 ? rows.filter((r) => r.getBoundingClientRect().bottom > bottom + 2).length : 0);
  }, []);

  useLayoutEffect(() => {
    const v = viewport.current;
    if (!v) return;
    const fit = () => {
      if (maxItems) {
        const rows = v.querySelectorAll<HTMLElement>("[data-slot=item]");
        const last = rows[maxItems - 1];
        setMaxHeight(rows.length > maxItems && last ? last.getBoundingClientRect().bottom - v.getBoundingClientRect().top + v.scrollTop + PEEK : undefined);
      }
      measure();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(v);
    if (v.firstElementChild) ro.observe(v.firstElementChild);
    return () => ro.disconnect();
  }, [maxItems, measure, children]);

  const scrollDown = () => viewport.current?.scrollBy({ top: viewport.current.clientHeight * 0.8, behavior: "smooth" });

  return (
    <div className={cn("relative", className)}>
      <ScrollArea type="auto" className={scrollClassName} viewportRef={viewport} viewportClassName={cn("pr-3", viewportClassName)} viewportStyle={maxHeight ? { maxHeight } : undefined} onScrollCapture={measure}>
        {children}
      </ScrollArea>
      {hidden > 0 && (
        <div className="pointer-events-none absolute right-3 bottom-0 left-0 flex h-20 items-end justify-center bg-linear-to-t from-card via-card/85 to-transparent pb-1.5">
          <Button size="sm" className="pointer-events-auto rounded-full shadow-sm" onClick={scrollDown}>
            <CaretDownIcon weight="bold" className="size-4" />
            {hidden} till
          </Button>
        </div>
      )}
    </div>
  );
}
