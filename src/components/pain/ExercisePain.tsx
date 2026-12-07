import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { NO_PAIN, type ExercisePainValue } from "@/lib/pain";
import { PainPicker } from "./PainPicker";
import { VasScale } from "./VasScale";

interface ExercisePainProps {
  exerciseName: string;
  value: ExercisePainValue;
  onChange: (value: ExercisePainValue) => void;
  /** Over the patient's pain limit: show a calm note. */
  limit?: number;
}

/**
 * Optional pain for one exercise: a slim row of the 0–10 scale. Above 0 the body map and pain types
 * show right away (same as for the whole session), so the patient can show where and how it hurts.
 */
export function ExercisePain({ exerciseName, value, onChange, limit }: ExercisePainProps) {
  return (
    <div className="grid gap-1">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <span className="text-[.95rem] font-bold">
          Hur ont gjorde det? <span className="font-medium text-muted-foreground">Valfritt</span>
        </span>
        {value.pain != null && (
          <Button size="sm" className="min-h-8 px-2.5" onClick={() => onChange(NO_PAIN)}>
            <XIcon className="size-3.5" /> Rensa
          </Button>
        )}
      </div>
      <VasScale
        compact
        label={`Smärta i ${exerciseName.toLowerCase()}, 0 till 10`}
        value={value.pain}
        onChange={(pain) => onChange(pain ? { ...value, pain } : { pain, area: [], type: [] })}
      />
      {limit != null && value.pain != null && value.pain > limit && (
        <p className="text-[.9rem] font-semibold text-danger">Över din gräns på {limit}/10. Ta det lugnare med den här övningen.</p>
      )}
      {!!value.pain && <PainPicker area={value.area} type={value.type} onChange={(v) => onChange({ ...value, ...v })} />}
    </div>
  );
}
