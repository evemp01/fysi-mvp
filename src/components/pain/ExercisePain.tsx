import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { VasScale } from "./VasScale";

interface ExercisePainProps {
  exerciseName: string;
  value: number | null;
  onChange: (value: number | null) => void;
  /** Over the patient's pain limit: show the same calm note as for the whole session. */
  limit?: number;
}

/** Optional pain for one exercise, 0–10: a compact row of the same scale as for the whole session. */
export function ExercisePain({ exerciseName, value, onChange, limit }: ExercisePainProps) {
  return (
    <div className="grid gap-1">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <span className="text-[.95rem] font-bold">
          Hur ont gjorde det? <span className="font-medium text-muted-foreground">Valfritt</span>
        </span>
        {value != null && (
          <Button size="sm" className="min-h-8 px-2.5" onClick={() => onChange(null)}>
            <XIcon className="size-3.5" /> Rensa
          </Button>
        )}
      </div>
      <VasScale compact label={`Smärta i ${exerciseName.toLowerCase()}, 0 till 10`} value={value} onChange={onChange} />
      {limit != null && value != null && value > limit && (
        <p className="text-[.9rem] font-semibold text-danger">Över din gräns på {limit}/10. Ta det lugnare med den här övningen.</p>
      )}
    </div>
  );
}
