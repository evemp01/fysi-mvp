import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface StepScreenProps {
  /** 1-based. With `total` 0 no step counter or bar is shown. */
  step: number;
  total: number;
  /** Small line above the title, e.g. the exercise name. */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  onBack: () => void;
  children?: ReactNode;
  /** Buttons, kept at the bottom of the screen. */
  footer?: ReactNode;
}

/** One question per screen (logging, check after an exercise): back, progress, title, content, buttons at the bottom. */
export function StepScreen({ step, total, eyebrow, title, description, onBack, children, footer }: StepScreenProps) {
  return (
    <div className="grid content-start gap-4 text-[1.0625rem]">
      <div className="grid gap-2.5">
        <div className="flex min-h-10 items-center justify-between gap-3">
          <Button size="sm" onClick={onBack}>
            <ArrowLeftIcon className="size-4" /> Tillbaka
          </Button>
          {total > 0 && (
            <span className="text-[.9rem] text-muted-foreground tabular-nums">
              Steg {step} av {total}
            </span>
          )}
        </div>
        {total > 0 && <Progress value={(step / total) * 100} aria-label={`Steg ${step} av ${total}`} className="h-2 bg-muted" />}
      </div>
      <div className="grid gap-1">
        {eyebrow && <span className="text-[.95rem] font-bold text-brand">{eyebrow}</span>}
        <h1 className="text-[1.6rem] leading-tight">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
      {footer && <div className="sticky bottom-0 grid gap-2 bg-background/95 pt-2 pb-1 backdrop-blur">{footer}</div>}
    </div>
  );
}
