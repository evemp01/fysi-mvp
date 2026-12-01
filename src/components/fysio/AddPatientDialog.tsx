import { UserPlusIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { SheetDialog } from "@/components/common/Sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { patient } from "@/data/seed";
import { TODAY, TODAY_KEY, addDays, toKey } from "@/lib/dates";
import { useApp } from "@/state/app-context";

const empty = () => ({ firstName: "", lastName: "", age: "", diagnosis: "", nextVisit: toKey(addDays(TODAY, 14)) });

/** Unique, readable id from the name, e.g. "erik-lund", "erik-lund-2". */
function makeId(name: string, taken: Record<string, unknown>) {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "patient";
  let id = base;
  for (let n = 2; taken[id]; n++) id = `${base}-${n}`;
  return id;
}

/** New patient without a program. Saving opens the program editor. */
export function AddPatientDialog({ onClose }: { onClose: () => void }) {
  const { state, update } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const firstName = form.firstName.trim(),
    lastName = form.lastName.trim(),
    diagnosis = form.diagnosis.trim(),
    age = Number(form.age);
  const valid = firstName && lastName && diagnosis && Number.isInteger(age) && age > 0 && age < 120 && form.nextVisit;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const name = `${firstName} ${lastName}`;
    const id = makeId(name, state.patients);
    update((d) => {
      d.patients[id] = patient({ id, name, firstName, age, diagnosis, nextVisit: form.nextVisit, program: { frequency: "week", perWeek: 3, perDay: 1, items: [] } });
      d.order.push(id);
    });
    onClose();
    navigate(`/fysio/patients/${id}/program`);
    toast.success(`${name} är tillagd. Lägg till övningar i programmet.`);
  };

  return (
    <SheetDialog open onClose={onClose} title="Ny patient">
      <form onSubmit={submit} className="grid gap-4">
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="np-first">Förnamn</FieldLabel>
            <Input id="np-first" autoFocus autoComplete="off" value={form.firstName} onChange={(e) => set({ firstName: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="np-last">Efternamn</FieldLabel>
            <Input id="np-last" autoComplete="off" value={form.lastName} onChange={(e) => set({ lastName: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="np-age">Ålder</FieldLabel>
            <Input id="np-age" type="number" inputMode="numeric" min={1} max={119} value={form.age} onChange={(e) => set({ age: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="np-visit">Nästa besök</FieldLabel>
            <Input id="np-visit" type="date" min={TODAY_KEY} value={form.nextVisit} onChange={(e) => set({ nextVisit: e.target.value })} />
          </Field>
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="np-diagnosis">Diagnos</FieldLabel>
            <Input id="np-diagnosis" autoComplete="off" placeholder="T.ex. Knäartros, vänster knä" value={form.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} />
            <FieldDescription>Programmet startar när du sparar det första gången.</FieldDescription>
          </Field>
        </FieldGroup>
        <Button type="submit" variant="default" disabled={!valid}>
          <UserPlusIcon className="size-4.5" />
          Lägg till patient
        </Button>
      </form>
    </SheetDialog>
  );
}
