import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** A closing screen (session done, log sent): the message in the middle, the button fixed at the bottom like the step screens. */
export function EndScreen({ children, footer, onBack }: { children: ReactNode; footer: ReactNode; onBack?: () => void }) {
  return (
    <div className="-mb-4.5 flex min-h-0 flex-1 flex-col text-[1.0625rem]">
      {onBack && (
        <div className="flex min-h-10 items-center">
          <Button size="sm" onClick={onBack}>
            <ArrowLeftIcon className="size-4" /> Tillbaka
          </Button>
        </div>
      )}
      <div className="-mx-4 grid min-h-0 flex-1 content-center gap-4 overflow-y-auto px-4 pb-4">{children}</div>
      <div className="-mx-4 grid flex-none gap-2 border-t bg-background px-4 pt-3 pb-4.5">{footer}</div>
    </div>
  );
}
