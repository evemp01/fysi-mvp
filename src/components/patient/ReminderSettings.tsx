import { BellIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/common/Chip";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import type { Patient, Reminder } from "@/data/types";
import { DAYS } from "@/lib/dates";
import { reminderText } from "@/lib/stats";
import { useApp } from "@/state/app-context";

/** Reminder settings on the patient's profile page. Changes apply right away. */
export function ReminderSettings({ patient }: { patient: Patient }) {
  const { update } = useApp();
  const r = patient.reminder;
  const set = (changes: Partial<Reminder>) => update((d) => Object.assign(d.patients[patient.id].reminder, changes));
  const toggleDay = (i: number) => set({ days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() });

  return (
    <div className="grid gap-3">
      <div>
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="reminder-on">Påminn mig om att träna</FieldLabel>
              <FieldDescription>Bara de dagar du inte redan har tränat. Du kan stänga av när du vill.</FieldDescription>
            </FieldContent>
            <Switch id="reminder-on" checked={r.on} onCheckedChange={(on) => set({ on })} />
          </Field>
          {r.on && (
            <>
              <Field>
                <FieldLabel htmlFor="reminder-time">Tid</FieldLabel>
                <Input id="reminder-time" type="time" value={r.time} onChange={(e) => e.target.value && set({ time: e.target.value })} className="max-w-40 text-[1.1rem]" />
              </Field>
              <FieldSet>
                <FieldLegend variant="label">Dagar</FieldLegend>
                {/* All seven on one row at normal text size; wraps only with larger text. */}
                <div className="grid grid-cols-[repeat(auto-fit,minmax(2.6rem,1fr))] gap-1">
                  {DAYS.map((d, i) => (
                    <Chip key={d} size="sm" className="w-full min-w-0 px-0" selected={r.days.includes(i)} onSelect={() => toggleDay(i)}>
                      {d}
                    </Chip>
                  ))}
                </div>
              </FieldSet>
            </>
          )}
        </FieldGroup>
      </div>
      <Alert variant="info" className="text-[.9rem]">
        <BellIcon />
        {reminderText(patient)}.
      </Alert>
      <p className="text-[.9rem] text-muted-foreground">I testversionen skickas inga riktiga notiser till mobilen.</p>
    </div>
  );
}
