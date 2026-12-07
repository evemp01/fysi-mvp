import { ArrowLeftIcon, SkipForwardIcon } from "@phosphor-icons/react";
import { CloseButton } from "./CloseButton";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface StepScreenProps {
  /** 1-based. With `total` 0 no step counter or bar is shown. */
  step: number;
  total: number;
  /** Small line above the title, e.g. the exercise name. */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  onBack: () => void;
  /** Optional step: a small "Hoppa över" up in the corner (not a big button competing with Nästa). */
  onSkip?: () => void;
  /** The cross top right: leave the whole flow (asks whether to save). "Tillbaka" only goes one step back. */
  onClose?: () => void;
  children?: ReactNode;
  /** Buttons, kept at the bottom of the screen. */
  footer?: ReactNode;
  /** Fills the middle between the title and the answers (a picture, the chosen value) so it isn't left empty. */
  hero?: ReactNode;
  /** Put the answers (children) at the bottom, next to the buttons and the thumb. */
  answersLow?: boolean;
}

/** One question per screen (logging, check after an exercise): back, progress, title, content, buttons fixed at the bottom. Needs a flex-column parent that fills the screen. */
export function StepScreen({ step, total, eyebrow, title, description, onBack, onSkip, onClose, children, footer, hero, answersLow }: StepScreenProps) {
  return (
    // Fills the focus frame: the middle scrolls, the buttons stay in the same place at the bottom.
    <div className="-mb-4.5 flex min-h-0 flex-1 flex-col text-[1.0625rem]">
      <div className="-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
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
            {(onSkip || onClose) && (
              <div className="flex items-center gap-1.5">
                {onSkip && (
                  <Button size="sm" onClick={onSkip}>
                    <SkipForwardIcon className="size-4" /> Hoppa över
                  </Button>
                )}
                {onClose && <CloseButton onClick={onClose} />}
              </div>
            )}
          </div>
          {total > 0 && <Progress value={(step / total) * 100} aria-label={`Steg ${step} av ${total}`} className="h-2 bg-muted" />}
        </div>
        {/* Read at the top, tap at the bottom: the title stays up here, answers can sit low (answersLow). */}
        <div className="grid gap-1">
          {eyebrow && <span className="text-[.95rem] font-bold text-brand">{eyebrow}</span>}
          <h1 className="text-[1.6rem] leading-tight">{title}</h1>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {hero && <div className="grid min-h-28 flex-1 place-items-center">{hero}</div>}
        {answersLow ? <div className={cn("grid gap-3", !hero && "mt-auto")}>{children}</div> : children}
      </div>
      {footer && <div className="-mx-4 grid flex-none gap-2 border-t bg-background px-4 pt-3 pb-4.5">{footer}</div>}
    </div>
  );
}
