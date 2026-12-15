import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChoiceButtonProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  selected?: boolean;
  onClick: () => void;
  className?: string;
}

/** A big answer button for one-question-per-screen steps: icon, title, short help text. */
export function ChoiceButton({ icon, title, description, selected, onClick, className }: ChoiceButtonProps) {
  return (
    <Button
      variant="outline"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-auto min-h-17 w-full justify-start gap-3.5 rounded-2xl px-4 py-3 text-left whitespace-normal [&_svg:not([class*='size-'])]:size-8",
        selected && "border-primary bg-brand-muted hover:bg-brand-muted",
        className,
      )}>
      {icon}
      <span className="grid gap-0.5">
        <span className="text-[1.15rem]">{title}</span>
        {description && <span className="text-[.9rem] font-medium text-muted-foreground">{description}</span>}
      </span>
    </Button>
  );
}
