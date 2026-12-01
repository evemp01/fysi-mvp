import { UserPlusIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { SheetDialog } from "@/components/common/Sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { patient } from "@/data/seed";
import { TODAY_KEY } from "@/lib/dates";
import { useApp } from "@/state/app-context";

const empty = () => ({ firstName: "", lastName: "", age: "", diagnosis: "", nextVisit: "" });
type Form = ReturnType<typeof empty>;
type Errors = Partial<Record<keyof Form, string>>;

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

/** What is missing or wrong, in the order the fields are shown. */
function validate(f: Form): Errors {
  const errors: Errors = {};
  const age = Number(f.age);
  if (!f.firstName.trim()) errors.firstName = "Skriv förnamnet.";
  if (!f.lastName.trim()) errors.lastName = "Skriv efternamnet.";
  if (!f.age.trim()) errors.age = "Skriv åldern.";
  else if (!Number.isInteger(age) || age < 1 || age > 119) errors.age = "Skriv en ålder mellan 1 och 119.";
  if (f.nextVisit && f.nextVisit < TODAY_KEY) errors.nextVisit = "Datumet har redan varit.";
  if (!f.diagnosis.trim()) errors.diagnosis = "Skriv diagnos eller besvär.";
  return errors;
}

const FIELD_IDS: Record<keyof Form, string> = { firstName: "np-first", lastName: "np-last", age: "np-age", nextVisit: "np-visit", diagnosis: "np-diagnosis" };

/** New patient without a program. Saving opens the program editor. */
export function AddPatientDialog({ onClose }: { onClose: () => void }) {
  const { state, update } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  /** Typing in a field clears its error. */
  const set = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch) as (keyof Form)[]) delete next[k];
      return next;
    });
  };

  const dirty = !!(form.firstName.trim() || form.lastName.trim() || form.age.trim() || form.diagnosis.trim());
  const requestClose = () => (dirty ? setConfirmDiscard(true) : onClose());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    const first = (Object.keys(FIELD_IDS) as (keyof Form)[]).find((k) => found[k]);
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    const firstName = form.firstName.trim(),
      name = `${firstName} ${form.lastName.trim()}`;
    const id = makeId(name, state.patients);
    update((d) => {
      d.patients[id] = patient({ id, name, firstName, age: Number(form.age), diagnosis: form.diagnosis.trim(), nextVisit: form.nextVisit || null, program: { days: 3, perDay: 1, spread: true, perWeek: 3, items: [] } });
      // Newest first, so the patient is easy to find in a long list.
      d.order.unshift(id);
    });
    onClose();
    navigate(`/fysio/patients/${id}/program`);
    toast.success(`${name} är tillagd. Lägg till övningar i programmet.`);
  };

  const field = (key: keyof Form) => ({ id: FIELD_IDS[key], "aria-invalid": !!errors[key] || undefined });

  return (
    <>
      <SheetDialog open onClose={requestClose} title="Ny patient">
        <form onSubmit={submit} noValidate className="grid gap-4">
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.firstName}>
              <FieldLabel htmlFor="np-first">Förnamn *</FieldLabel>
              <Input {...field("firstName")} autoFocus autoComplete="off" value={form.firstName} onChange={(e) => set({ firstName: e.target.value })} />
              <FieldError>{errors.firstName}</FieldError>
            </Field>
            <Field data-invalid={!!errors.lastName}>
              <FieldLabel htmlFor="np-last">Efternamn *</FieldLabel>
              <Input {...field("lastName")} autoComplete="off" value={form.lastName} onChange={(e) => set({ lastName: e.target.value })} />
              <FieldError>{errors.lastName}</FieldError>
            </Field>
            <Field data-invalid={!!errors.age}>
              <FieldLabel htmlFor="np-age">Ålder *</FieldLabel>
              <Input {...field("age")} inputMode="numeric" autoComplete="off" value={form.age} onChange={(e) => set({ age: e.target.value.replace(/[^0-9]/g, "").slice(0, 3) })} />
              <FieldError>{errors.age}</FieldError>
            </Field>
            <Field data-invalid={!!errors.nextVisit}>
              <FieldLabel htmlFor="np-visit">Nästa besök (valfritt)</FieldLabel>
              <Input {...field("nextVisit")} type="date" min={TODAY_KEY} value={form.nextVisit} onChange={(e) => set({ nextVisit: e.target.value })} />
              {!form.nextVisit && <FieldDescription>Lämna tomt om inget är bokat. Du kan boka senare.</FieldDescription>}
              <FieldError>{errors.nextVisit}</FieldError>
            </Field>
            <Field data-invalid={!!errors.diagnosis} className="sm:col-span-2">
              <FieldLabel htmlFor="np-diagnosis">Diagnos *</FieldLabel>
              <Input {...field("diagnosis")} autoComplete="off" placeholder="T.ex. Knäartros, vänster knä" value={form.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} />
              <FieldDescription>Programmet startar när du sparar det första gången.</FieldDescription>
              <FieldError>{errors.diagnosis}</FieldError>
            </Field>
          </FieldGroup>
          <Button type="submit" variant="default">
            <UserPlusIcon className="size-4.5" />
            Lägg till patient
          </Button>
          <p className="text-center text-[.9rem] text-muted-foreground">* måste fyllas i</p>
        </form>
      </SheetDialog>
      <ConfirmDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} title="Kasta patienten?" description="Det du har fyllt i sparas inte." confirmLabel="Kasta" onConfirm={onClose} cancelLabel="Fortsätt fylla i" />
    </>
  );
}
