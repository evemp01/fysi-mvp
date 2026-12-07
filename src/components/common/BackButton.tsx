import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/** Round arrow, the mirror of `CloseButton`: one step back. Named "Tillbaka" for screen readers and as a tooltip. */
export function BackButton({ onClick, label = "Tillbaka" }: { onClick: () => void; label?: string }) {
  return (
    <Button size="icon-sm" className="size-10 flex-none rounded-full" aria-label={label} title={label} onClick={onClick}>
      <ArrowLeftIcon className="size-5" />
    </Button>
  );
}
