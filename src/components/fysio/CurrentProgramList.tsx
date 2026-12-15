import { FlagIcon } from "@phosphor-icons/react";
import { Fragment } from "react";
import { ScrollList } from "@/components/common/ScrollList";
import { ExerciseThumbnail } from "@/components/exercise/ExerciseThumbnail";
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import type { Patient } from "@/data/types";
import { formatShort, fromKey } from "@/lib/dates";
import { spotText } from "@/lib/pain";
import { doseText, exerciseStats } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useExercises } from "@/state/app-context";

/** The patient's current exercises with what they actually do per session (last 14 days) and their flags. */
export function CurrentProgramList({ patient }: { patient: Patient }) {
  const { getExercise } = useExercises();
  return (
    // lg: fills the rest of the card (its height comes from the column next to it); smaller screens: capped.
    <ScrollList className="lg:min-h-48 lg:flex-1" scrollClassName="lg:absolute lg:inset-0" viewportClassName="max-lg:max-h-112">
      <ItemGroup className="gap-0">
        {patient.program.items.map((item, i) => {
          const exercise = getExercise(item.exerciseId);
          if (!exercise) return null;
          const s = exerciseStats(patient, item);
          const unit = exercise.unit === "sek" ? "sek" : "repetitioner";
          const share = s.avg == null ? null : Math.min(100, Math.round((s.avg / s.plan) * 100));
          return (
            <Fragment key={item.exerciseId}>
              {i > 0 && <ItemSeparator className="my-0" />}
              <Item role="listitem" size="sm" className="flex-wrap px-0">
                <ItemMedia className="w-13 translate-y-0! self-center!">
                  <ExerciseThumbnail exercise={exercise} className="w-full" />
                </ItemMedia>
                <ItemContent className="min-w-48">
                  <ItemTitle>{exercise.name}</ItemTitle>
                  <ItemDescription>Ordinerat {doseText(item, exercise)}</ItemDescription>
                  {s.avg == null ? (
                    <ItemDescription>Inga pass de senaste 14 dagarna</ItemDescription>
                  ) : (
                    <div className="mt-1 grid gap-1">
                      <span className="text-[.95rem]">
                        Gör <strong className="tabular-nums">{s.avg}</strong> {unit} av {s.plan} per pass
                      </span>
                      <Progress value={share} aria-label={`${share} % av ordinerad mängd`} className="h-2 max-w-60 bg-border" indicatorClassName={cn(share! < 60 ? "bg-danger" : share! < 90 ? "bg-warning" : "bg-brand")} />
                    </div>
                  )}
                  {s.lastPain && (
                    <span className={cn("text-[.9rem]", s.lastPain.pain > patient.painLimit ? "font-bold text-danger" : "text-muted-foreground")}>
                      Smärta i övningen senast {s.lastPain.pain}/10{s.lastPain.spots.length > 0 && ` (${s.lastPain.spots.map(spotText).join("; ").toLowerCase()})`}, {formatShort(fromKey(s.lastPain.date))}
                    </span>
                  )}
                </ItemContent>
                {s.lastFlag && (
                  <ItemActions className="flex-col items-end gap-1">
                    <Badge variant="danger" dot={false}>
                      <FlagIcon weight="fill" className="size-3.5" />
                      {s.flagCount === 1 ? "Flaggad" : `Flaggad ${s.flagCount} ggr`}
                    </Badge>
                    <span className="text-[.82rem] text-muted-foreground">
                      Senast {s.lastFlag.flag.toLowerCase()}, {formatShort(fromKey(s.lastFlag.date))}
                    </span>
                  </ItemActions>
                )}
              </Item>
            </Fragment>
          );
        })}
      </ItemGroup>
    </ScrollList>
  );
}
