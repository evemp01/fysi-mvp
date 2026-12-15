import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/** The cross top right in the session and log: leave (the caller asks whether to save). */
export function CloseButton({ onClick, label = "Avsluta" }: { onClick: () => void; label?: string }) {
  return (
    <Button size="icon-sm" className="size-10 flex-none rounded-full" aria-label={label} title={label} onClick={onClick}>
      <XIcon className="size-5" />
    </Button>
  );
}
