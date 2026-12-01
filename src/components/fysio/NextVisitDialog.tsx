import { CalendarCheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { SheetDialog } from "@/components/common/Sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Patient } from "@/data/types";
import { TODAY, TODAY_KEY, addDays, capitalize, formatLong, formatShort, fromKey, toKey } from "@/lib/dates";
import { useApp } from "@/state/app-context";

/** One-tap choices, counted from today. */
const QUICK = [
  { label: "Om 1 vecka", days: 7 },
  { label: "Om 2 veckor", days: 14 },
  { label: "Om 4 veckor", days: 28 },
  { label: "Om 6 veckor", days: 42 },
];

/** Change a patient's next return visit: quick choices or any date. */
export function NextVisitDialog({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { update } = useApp();
  const [date, setDate] = useState(patient.nextVisit < TODAY_KEY ? "" : patient.nextVisit);
  const quick = QUICK.find((q) => toKey(addDays(TODAY, q.days)) === date);
  const error = date && date < TODAY_KEY ? "Datumet har redan varit." : null;

  const save = () => {
    if (!date || error) return;
    if (date !== patient.nextVisit) {
      update((d) => void (d.patients[patient.id].nextVisit = date));
      toast.success(`${patient.firstName}s återbesök är flyttat till ${formatLong(fromKey(date))}.`);
    }
    onClose();
  };

  return (
    <SheetDialog open onClose={onClose} title={`Återbesök för ${patient.firstName}`}>
      <p className="text-[.95rem] text-muted-foreground">
        Nu bokat: <strong className="text-foreground">{capitalize(formatLong(fromKey(patient.nextVisit)))}</strong>
      </p>
      <ToggleGroup type="single" variant="chip" className="flex flex-wrap gap-2" value={quick?.label ?? ""} onValueChange={(v) => v && setDate(toKey(addDays(TODAY, QUICK.find((q) => q.label === v)!.days)))} aria-label="Snabbval">
        {QUICK.map((q) => (
          <ToggleGroupItem key={q.label} value={q.label}>
            {q.label}
            <span className="font-normal opacity-75">{formatShort(addDays(TODAY, q.days))}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="nv-date">Eller välj datum</FieldLabel>
        <Input id="nv-date" type="date" min={TODAY_KEY} className="max-w-60" value={date} aria-invalid={!!error || undefined} onChange={(e) => setDate(e.target.value)} />
        {date && !error && <FieldDescription>{capitalize(formatLong(fromKey(date)))}</FieldDescription>}
        <FieldError>{error}</FieldError>
      </Field>
      <Button variant="default" size="xl" className="w-full" disabled={!date || !!error} onClick={save}>
        <CalendarCheckIcon className="size-5" weight="bold" /> Spara återbesöket
      </Button>
    </SheetDialog>
  );
}
