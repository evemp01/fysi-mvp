import { Button } from "@/components/ui/button";
import { vasColor } from "@/lib/stats";
import { cn } from "@/lib/utils";

const LABELS = ["Ingen smärta", "Lite ont", "Lite ont", "Lite ont", "Måttligt ont", "Måttligt ont", "Måttligt ont", "Mycket ont", "Mycket ont", "Mycket ont", "Värsta tänkbara"];

/** 0–10 pain scale. `compact`: one slim row without the end labels, for pain per exercise. */
export function VasScale({ value, onChange, compact, label = "Smärta 0 till 10" }: { value: number | null; onChange: (v: number) => void; compact?: boolean; label?: string }) {
  if (compact)
    return (
      <div role="group" aria-label={label} className="grid grid-cols-11 gap-0.5">
        {LABELS.map((_, v) => (
          <Button
            key={v}
            variant="outline"
            aria-pressed={value === v}
            aria-label={`${v}, ${LABELS[v].toLowerCase()}`}
            onClick={() => onChange(v)}
            style={{ "--vas": vasColor(v) } as React.CSSProperties}
            className={cn("min-h-10 rounded-lg px-0 text-[.95rem] font-extrabold", value === v ? "border-(--vas) bg-(--vas) text-[#13201a] hover:bg-(--vas)" : "shadow-[inset_0_-3px_0_var(--vas)]")}>
            {v}
          </Button>
        ))}
      </div>
    );
  return (
    <>
      <div role="group" aria-label={label} className="mt-2 grid grid-cols-6 gap-1 min-[441px]:grid-cols-11">
        {LABELS.map((_, v) => (
          <Button
            key={v}
            variant="outline"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            style={{ "--vas": vasColor(v) } as React.CSSProperties}
            className={cn("min-h-12.5 rounded-[10px] px-0 text-[1.1rem] font-extrabold", value === v ? "scale-106 border-(--vas) bg-(--vas) text-[#13201a] hover:bg-(--vas)" : "shadow-[inset_0_-5px_0_var(--vas)]")}>
            {v}
          </Button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[.9rem] text-muted-foreground">
        <span>Ingen smärta</span>
        <span>Värsta tänkbara</span>
      </div>
      {value != null && <p className="mt-1.5 font-bold">{LABELS[value]}</p>}
    </>
  );
}
