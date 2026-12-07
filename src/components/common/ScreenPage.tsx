import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ScreenPageProps {
  title: string;
  /** The back button. May ask for confirmation first, so it is a callback rather than a link. */
  onBack: () => void;
  children: ReactNode;
}

/** A full page inside the patient app, for focused tasks (guided session, logging): back button, title, content. */
export function ScreenPage({ title, onBack, children }: ScreenPageProps) {
  return (
    <div className="grid content-start gap-3 text-[1.0625rem]">
      <div className="grid justify-items-start gap-2">
        <Button size="sm" onClick={onBack}>
          <ArrowLeftIcon className="size-4" /> Tillbaka
        </Button>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
