import { CalendarCheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { SheetDialog } from "@/components/common/Sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Patient } from "@/data/types";
import { TODAY_KEY, capitalize, formatLong, fromKey } from "@/lib/dates";
import { useApp } from "@/state/app-context";

/** Change a patient's next return visit. */
export function NextVisitDialog({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { update } = useApp();
  const [date, setDate] = useState(patient.nextVisit < TODAY_KEY ? "" : patient.nextVisit);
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
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="nv-date">Nytt datum</FieldLabel>
        <Input id="nv-date" type="date" autoFocus min={TODAY_KEY} className="max-w-60" value={date} aria-invalid={!!error || undefined} onChange={(e) => setDate(e.target.value)} />
        {date && !error && <FieldDescription>{capitalize(formatLong(fromKey(date)))}</FieldDescription>}
        <FieldError>{error}</FieldError>
      </Field>
      <Button variant="default" size="xl" className="w-full" disabled={!date || !!error} onClick={save}>
        <CalendarCheckIcon className="size-5" weight="bold" /> Spara återbesöket
      </Button>
    </SheetDialog>
  );
}
