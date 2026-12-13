import { BarbellIcon, FlagCheckeredIcon, MapPinIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import type { PainSpot } from "@/data/types";
import { spotWhen } from "@/lib/pain";
import { useExercises } from "@/state/app-context";
import { PainTypeTag } from "./PainTypeIcon";

interface PainSpotListProps {
  spots: PainSpot[];
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  /** Label each place with when it hurt (session log only). */
  showWhen?: boolean;
}

/** The places the patient has described, each with its own pain types. */
export function PainSpotList({ spots, onEdit, onRemove, showWhen }: PainSpotListProps) {
  const { getExercise } = useExercises();
  return (
    <ItemGroup className="gap-2">
      {spots.map((s, i) => {
        const where = s.area.join(", ") || "Inget ställe valt";
        return (
          <Item key={i} variant="outline" className="flex-wrap bg-card">
            <ItemMedia variant="icon" className="bg-danger-soft text-danger">
              <MapPinIcon weight="fill" />
            </ItemMedia>
            <ItemContent className="min-w-40">
              {/* During an exercise or after the workout, so places from the exercises and new ones can be told apart. */}
              {showWhen && (
              <Badge variant="secondary" dot={false} className="whitespace-normal">
                {s.exerciseId ? <BarbellIcon weight="bold" /> : <FlagCheckeredIcon weight="bold" />}
                {spotWhen(s, (id) => getExercise(id)?.name)}
              </Badge>
              )}
              <ItemTitle>{where}</ItemTitle>
              <ItemDescription className="flex flex-wrap gap-x-3 gap-y-1">
                {s.type.length ? s.type.map((t) => <PainTypeTag key={t} type={t} size={18} />) : "Ingen känsla vald"}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button variant="outline" size="sm" onClick={() => onEdit(i)} aria-label={`Ändra ${where}`}>
                <PencilSimpleIcon className="size-4" /> Ändra
              </Button>
              <Button size="icon-sm" className="text-muted-foreground" aria-label={`Ta bort ${where}`} onClick={() => onRemove(i)}>
                <TrashIcon />
              </Button>
            </ItemActions>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
