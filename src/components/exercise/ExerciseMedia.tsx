import { Disclosure } from "@/components/common/Disclosure";
import { VideoCameraIcon } from "@phosphor-icons/react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Exercise, ProgramItem } from "@/data/types";
import { DemoPlayer } from "./DemoPlayer";
import { ExerciseFigure } from "./ExerciseFigure";
import { MediaGallery } from "./MediaGallery";
import { MissingImage } from "./ExerciseThumbnail";
import { cn } from "@/lib/utils";

/**
 * What to show at the top of an exercise: the physio's own video for this patient,
 * the exercise's uploaded media, or the animated figure.
 */
/** `fill`: fill the parent's height instead of a fixed aspect ratio (guided session, so it fits without scrolling). */
export function ExerciseMedia({ exercise, item, compact, fill }: { exercise: Exercise; item?: ProgramItem; compact?: boolean; fill?: boolean }) {
  if (item?.media?.length)
    return (
      <>
        <Alert variant="brand" className="px-3 py-2 text-[.9rem]">
          <VideoCameraIcon />
          <AlertDescription>
            <strong>Video från Erik</strong>, gjord för dig
          </AlertDescription>
        </Alert>
        <MediaGallery items={item.media} title={exercise.name} />
        {!compact && exercise.pose && (
          <Disclosure summary="Visa standardinstruktionen">
            <DemoPlayer pose={exercise.pose} />
          </Disclosure>
        )}
      </>
    );
  if (exercise.media?.length) return <MediaGallery items={exercise.media} title={exercise.name} />;
  if (!exercise.pose)
    return (
      <div className="aspect-16/10 overflow-hidden rounded-[18px]">
        <MissingImage large />
      </div>
    );
  if (compact)
    return (
      <div className={cn("rounded-[18px] bg-brand-soft", fill ? "grid min-h-0 flex-1 place-items-center [&>svg]:size-full" : "aspect-16/10")}>
        <ExerciseFigure pose={exercise.pose} animated />
      </div>
    );
  return <DemoPlayer pose={exercise.pose} />;
}
