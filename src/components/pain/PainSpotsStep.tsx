import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { StepScreen } from "@/components/common/StepScreen";
import { Button } from "@/components/ui/button";
import type { PainSpot } from "@/data/types";
import { hasContent } from "@/lib/pain";
import { PainPicker } from "./PainPicker";
import { PainSpotList } from "./PainSpotList";

/** One place being added or changed: first where (`area`), then how it feels there (`type`). index -1 = new. */
interface SpotEdit {
  index: number;
  spot: PainSpot;
  part: "area" | "type";
}
const NEW_SPOT: SpotEdit = { index: -1, spot: { area: [], type: [] }, part: "area" };

interface PainSpotsStepProps {
  spots: PainSpot[];
  onChange: (spots: PainSpot[]) => void;
  /** Done with the step (also when nothing was chosen: the question is optional). */
  onNext: () => void;
  /** "Tillbaka" out of the step, to the previous question. */
  onBack: () => void;
  /** Step counter and cross, as for the other steps. */
  step: number;
  total: number;
  onClose?: () => void;
  eyebrow?: string;
  /** "now": pain after the workout ("gör ont"); "past": during an exercise ("kändes"). */
  tense: "now" | "past";
  /** Extra line on the list, e.g. that the exercises' places are already filled in. */
  listNote?: string;
  /** Label each place with when it hurt (during an exercise / after the workout). */
  showWhen?: boolean;
}

/**
 * Where and how it hurts, one place at a time, so each feeling stays with its place:
 * where (body map), then how it feels there, then the list of places with "Lägg till ett ställe".
 * With no place yet the step opens straight on choosing the first one.
 */
export function PainSpotsStep({ spots, onChange, onNext, onBack, step, total, onClose, eyebrow, tense, listNote, showWhen }: PainSpotsStepProps) {
  const [spotEdit, setSpotEdit] = useState<SpotEdit | null>(null);
  const edit = spotEdit ?? (spots.length ? null : NEW_SPOT);
  const now = tense === "now";
  const common = { step, total, onClose, eyebrow };

  const save = (e: SpotEdit) => {
    const next = !hasContent(e.spot) ? spots.filter((_, i) => i !== e.index) : e.index < 0 ? [...spots, e.spot] : spots.map((s, i) => (i === e.index ? e.spot : s));
    onChange(next);
    setSpotEdit(null);
    if (!next.length) onNext(); // Nothing chosen and no places left: the question was skipped.
  };

  if (edit?.part === "area")
    return (
      <StepScreen
        key="spot-area"
        {...common}
        // Back from the first place leaves the step; otherwise back to the list of places.
        onBack={() => (spots.length ? setSpotEdit(null) : onBack())}
        title={spots.length && edit.index < 0 ? (now ? "Var mer gör det ont?" : "Var mer kändes det?") : now ? "Var gör det ont?" : "Var kändes det?"}
        description={`Valfritt. Ett ställe i taget: välj var, sedan hur det ${now ? "känns" : "kändes"} där.`}
        footer={
          <Button variant="default" size="xl" className="w-full" onClick={() => setSpotEdit({ ...edit, part: "type" })}>
            Nästa
          </Button>
        }>
        <PainPicker part="area" area={edit.spot.area} type={edit.spot.type} onChange={(v) => setSpotEdit({ ...edit, spot: { ...edit.spot, ...v } })} />
      </StepScreen>
    );

  if (edit?.part === "type")
    return (
      <StepScreen
        key="spot-type"
        {...common}
        onBack={() => setSpotEdit({ ...edit, part: "area" })}
        title={now ? (edit.spot.area.length ? "Hur känns det där?" : "Hur känns det?") : edit.spot.area.length ? "Hur kändes det där?" : "Hur kändes det?"}
        description={edit.spot.area.length ? `${edit.spot.area.join(", ")}. Valfritt.` : "Valfritt."}
        footer={
          <Button variant="default" size="xl" className="w-full" onClick={() => save(edit)}>
            {hasContent(edit.spot) ? "Spara stället" : "Nästa"}
          </Button>
        }>
        <PainPicker part="type" area={edit.spot.area} type={edit.spot.type} onChange={(v) => setSpotEdit({ ...edit, spot: { ...edit.spot, ...v } })} />
      </StepScreen>
    );

  return (
    <StepScreen
      key="spot-list"
      {...common}
      onBack={onBack}
      title={now ? "Var och hur gör det ont?" : "Var och hur kändes det?"}
      description={[listNote, now ? "Gör det ont någon annanstans också?" : "Kändes det någon annanstans också?"].filter(Boolean).join(" ")}
      footer={
        <Button variant="default" size="xl" className="w-full" onClick={onNext}>
          Nästa
        </Button>
      }>
      <PainSpotList showWhen={showWhen} spots={spots} onEdit={(index) => setSpotEdit({ index, spot: spots[index], part: "area" })} onRemove={(index) => onChange(spots.filter((_, i) => i !== index))} />
      <Button variant="outline" size="sm" className="self-start" onClick={() => setSpotEdit(NEW_SPOT)}>
        <PlusIcon className="size-4" weight="bold" /> Lägg till ett ställe
      </Button>
    </StepScreen>
  );
}
