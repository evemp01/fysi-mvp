import { ArrowCounterClockwiseIcon, ChatTextIcon, CheckIcon, FlagIcon, InfoIcon, PencilSimpleIcon, PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react";
import type { KeyboardEvent, ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Chip } from "@/components/common/Chip";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Alert } from "@/components/ui/alert";
import { Stepper } from "@/components/common/Stepper";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import { ScreenPage } from "@/components/common/ScreenPage";
import { PainLimitNote } from "@/components/pain/PainLimitNote";
import { PainPicker } from "@/components/pain/PainPicker";
import { VasScale } from "@/components/pain/VasScale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { Effort, Exercise, Flag, Patient, ProgramItem } from "@/data/types";
import { TODAY, TODAY_KEY, addDays, capitalize, formatLong, fromKey, toKey } from "@/lib/dates";
import { doseText, extraSessions, logsOn, painInfo, sessionsThisWeek } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useApp, useExercises } from "@/state/app-context";
import { ExercisePain } from "@/components/pain/ExercisePain";
import { NO_PAIN, type ExercisePainValue } from "@/lib/pain";
import type { SessionPain, SessionResult } from "./RunSession";

const EFFORTS: Effort[] = ["Lätt", "Lagom", "Tungt"];

interface ItemForm {
  sets: number[];
  flag: Flag | null;
  comment: string;
  open: boolean;
  pain: ExercisePainValue;
}

interface Props {
  patient: Patient;
  /** Edit an existing log instead of creating a new one. */
  logId?: string;
  /** Filled in from a guided session. */
  fromRun?: SessionResult;
  /** Pain per exercise given during the guided session. */
  fromRunPain?: SessionPain;
  onClose: () => void;
}

function initialForm(patient: Patient, logId?: string, fromRun?: SessionResult, fromRunPain?: SessionPain) {
  const log = logId ? patient.logs.find((l) => l.id === logId) : undefined;
  const items: Record<string, ItemForm> = {};
  for (const it of patient.program.items) {
    const saved = log?.items[it.exerciseId];
    items[it.exerciseId] = fromRun
      ? { sets: fromRun[it.exerciseId] ?? [], flag: null, comment: "", open: false, pain: fromRunPain?.[it.exerciseId] ?? NO_PAIN }
      : saved
        ? { sets: [...saved.sets], flag: saved.flag, comment: saved.comment, open: !!(saved.flag || saved.comment), pain: { pain: saved.pain ?? null, area: saved.area ?? [], type: saved.type ?? [] } }
        : { sets: Array(it.sets).fill(it.reps), flag: null, comment: "", open: false, pain: NO_PAIN };
  }
  return {
    date: log?.date ?? TODAY_KEY,
    otherDate: !!log && log.date !== TODAY_KEY,
    items,
    pain: log?.pain ?? null,
    area: log?.area ?? [],
    type: log?.type ?? [],
    effort: log?.effort ?? null,
    note: log?.note ?? "",
    noteOpen: !!log?.note,
  };
}
type Form = ReturnType<typeof initialForm>;

export function LogSession({ patient, logId, fromRun, fromRunPain, onClose }: Props) {
  const { update } = useApp();
  const { getExercise } = useExercises();
  const [initial] = useState(() => initialForm(patient, logId, fromRun, fromRunPain));
  const [form, setForm] = useState<Form>(initial);
  const [confirmClose, setConfirmClose] = useState(false);
  // UI only: whether the comment is being written (textarea + Klar) or is done (shown as a saved row).
  const [noteEditing, setNoteEditing] = useState(false);
  const finishNote = () => (form.note.trim() ? setNoteEditing(false) : set({ noteOpen: false, note: "" }));
  const lastPain = painInfo(patient)?.last.pain;
  const alreadyLogged = logsOn(patient, form.date).length;

  const set = (changes: Partial<Form>) => setForm((f) => ({ ...f, ...changes }));
  const setItem = (id: string, changes: Partial<ItemForm>) => setForm((f) => ({ ...f, items: { ...f.items, [id]: { ...f.items[id], ...changes } } }));

  const save = () => {
    const items = Object.fromEntries(Object.entries(form.items).map(([id, x]) => [id, { sets: x.sets.filter((v) => v > 0), flag: x.open && (x.flag || x.comment.trim()) ? (x.flag ?? "Flaggad") : null, comment: x.open ? x.comment.trim() : "", pain: x.pain.pain, area: x.pain.area, type: x.pain.type }]));
    const log = { id: logId ?? `${form.date}-${Date.now().toString(36)}`, date: form.date, items, pain: form.pain, ...withExerciseAreas(form), note: form.note.trim(), effort: form.effort };
    const logs = [...patient.logs.filter((l) => l.id !== log.id), log].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    update((d) => void (d.patients[patient.id].logs = logs));
    const done = sessionsThisWeek({ ...patient, logs });
    const per = patient.program.perWeek;
    toast.success(done >= per ? `Pass sparat! Veckans mål på ${per} pass är nått.` : `Pass sparat! ${done} av ${per} pass den här veckan.`);
    if (!logId && extraSessions({ ...patient, logs }, log.date) >= 2) {
      toast.warning("Tänk på att låta din kropp vila, Fysioterapeuten har gjort ett program för din individuella utveckling.", { duration: 10000 });
    }
    onClose();
  };

  const requestClose = () => (fromRun || JSON.stringify(form) !== JSON.stringify(initial) ? setConfirmClose(true) : onClose());

  return (
    <>
      <ScreenPage title={logId ? "Ändra passet" : "Logga ditt pass"} onBack={requestClose}>
        {!logId && !form.otherDate && alreadyLogged > 0 && (
          <Alert variant="info" className="text-[.9rem]">
            <InfoIcon />
            Du har redan loggat {alreadyLogged === 1 ? "ett pass" : `${alreadyLogged} pass`} i dag. Det här sparas som ett nytt pass.
          </Alert>
        )}
        {fromRun && (
          <Alert variant="success" className="text-[.9rem]">
            <CheckIcon />
            Ifyllt från passet du just körde. Ändra om något inte stämmer.
          </Alert>
        )}

        <Card className="p-4">
          <h4>När gjorde du passet?</h4>
          <div className="mt-2 flex gap-1.5">
            <Chip selected={!form.otherDate} onSelect={() => set({ date: TODAY_KEY, otherDate: false })}>
              I dag
            </Chip>
            <Chip selected={form.otherDate} onSelect={() => set({ otherDate: true, date: form.date === TODAY_KEY ? toKey(addDays(TODAY, -1)) : form.date })}>
              Välj datum
            </Chip>
          </div>
          {form.otherDate && (
            <>
              <Field className="mt-2 gap-1">
                <FieldLabel htmlFor="log-date" className="text-[.9rem] font-medium text-muted-foreground">
                  Datum för passet
                </FieldLabel>
                <Input id="log-date" type="date" className="max-w-60" value={form.date} max={TODAY_KEY} min={toKey(addDays(TODAY, -60))} onChange={(e) => e.target.value && set({ date: e.target.value > TODAY_KEY ? TODAY_KEY : e.target.value })} />
                <FieldDescription className="font-bold text-foreground">
                  {capitalize(formatLong(fromKey(form.date)))}
                  {!logId && alreadyLogged > 0 && ` · du har redan loggat ${alreadyLogged === 1 ? "ett pass" : `${alreadyLogged} pass`} den dagen, det här blir ett till`}
                </FieldDescription>
              </Field>
            </>
          )}
        </Card>

        <Card className="p-4">
          <h4>1. Hur mycket gjorde du?</h4>
          <p className="text-[.9rem] text-muted-foreground">
            {fromRun ? "Det du gjorde under passet är ifyllt, set för set. Tryck på en siffra för att skriva in ett annat antal." : "Det planerade är redan ifyllt. Tryck på en siffra för att skriva in antalet, eller använd − och +."}
          </p>
          {patient.program.items.map((it) => {
            const exercise = getExercise(it.exerciseId);
            return exercise ? <LogExercise key={it.exerciseId} item={it} exercise={exercise} value={form.items[it.exerciseId]} note={patient.patientNotes[it.exerciseId]?.at(-1)?.text} painLimit={patient.painLimit} onChange={(c) => setItem(it.exerciseId, c)} /> : null;
          })}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-3">
            <h4>2. Hur ont har du efter passet?</h4>
            <span className="text-[.9rem] text-muted-foreground">Valfritt</span>
          </div>
          <p className="text-[.9rem] text-muted-foreground">Tryck på en siffra. 0 = ingen smärta, 10 = värsta tänkbara. Om det gör ont kan du sedan visa var och hur.</p>
          {lastPain != null && form.pain == null && (
            <Button variant="chip" size="chip-sm" className="mt-1.5" onClick={() => set({ pain: lastPain })}>
              Samma som sist: {lastPain}
            </Button>
          )}
          <VasScale value={form.pain} onChange={(pain) => set(pain ? { pain } : { pain, area: [], type: [] })} />
          {form.pain != null && (
            <Button size="sm" className="justify-self-start" onClick={() => set({ pain: null, area: [], type: [] })}>
              <ArrowCounterClockwiseIcon className="size-4" /> Rensa
            </Button>
          )}
          <PainLimitNote pain={form.pain} limit={patient.painLimit} />
          {!!form.pain && (
            // Shown right away (not folded): testers could not find the body map behind a "Visa" row.
            <div className="mt-2 grid gap-2 border-t pt-3">
              <PainPicker area={form.area} type={form.type} onChange={(v) => set(v)} />
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h4>3. Hur kändes passet?</h4>
          <SegmentedControl label="Ansträngning" className="mt-2" value={form.effort} options={EFFORTS} onChange={(effort) => set({ effort })} />
        </Card>

        <Card className="p-4">
          <h4>
            4. Något speciellt? <span className="text-[.9rem] font-medium text-muted-foreground">Valfritt</span>
          </h4>
          {form.noteOpen && !noteEditing && form.note.trim() ? (
            <SavedRow
              className="mt-2"
              title="Din kommentar"
              text={form.note}
              onEdit={() => setNoteEditing(true)}
              onRemove={() => set({ noteOpen: false, note: "" })}
            />
          ) : form.noteOpen ? (
            <div className="mt-2 grid gap-2">
              <Textarea
                autoFocus
                aria-label="Kommentar"
                placeholder="T.ex. Jag var extra trött i dag"
                value={form.note}
                onChange={(e) => set({ note: e.target.value })}
                onKeyDown={onEnter(finishNote)}
              />
              <DoneButton onClick={finishNote} />
            </div>
          ) : (
            <>
              <p className="text-[.9rem] text-muted-foreground">Bara om något var annorlunda än vanligt. Allt annat syns redan för Erik.</p>
              <Button
                size="sm"
                onClick={() => {
                  set({ noteOpen: true });
                  setNoteEditing(true);
                }}>
                <PlusIcon className="size-4" />
                Skriv en kommentar
              </Button>
            </>
          )}
        </Card>

        <Button variant="default" size="xl" className="sticky bottom-0 w-full" onClick={save}>
          <CheckIcon className="size-5" weight="bold" /> Spara och skicka till Erik
        </Button>
        <p className="text-center text-[.9rem] text-muted-foreground">Erik ser din logg direkt i sin översikt.</p>
      </ScreenPage>

      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Spara passet?"
        description="Du har fyllt i passet men inte sparat det."
        confirmLabel="Spara passet"
        onConfirm={save}
        altLabel="Stäng utan att spara"
        onAlt={onClose}
        cancelLabel="Fortsätt fylla i"
      />
    </>
  );
}

interface LogExerciseProps {
  item: ProgramItem;
  exercise: Exercise;
  value: ItemForm;
  note?: string;
  painLimit: number;
  onChange: (changes: Partial<ItemForm>) => void;
}

/** Sets done for one exercise, plus an optional flag. */
function LogExercise({ item, exercise, value, note, painLimit, onChange }: LogExerciseProps) {
  // UI only: editing the flag, or showing it as done.
  const [editing, setEditing] = useState(false);
  const filled = !!value.flag || !!value.comment.trim();
  const finish = () => (filled ? setEditing(false) : onChange({ open: false, flag: null, comment: "" }));
  const remove = () => {
    setEditing(false);
    onChange({ open: false, flag: null, comment: "" });
  };
  const step = exercise.unit === "sek" ? 5 : 1;
  const setAt = (k: number, v: number) => onChange({ sets: value.sets.map((x, i) => (i === k ? Math.max(0, Math.min(300, v)) : x)) });
  return (
    <div className={cn("grid gap-2 border-t py-3 first-of-type:border-t-0", value.open && "rounded-xl border-0 bg-warning-soft p-3")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-[1.05rem]">{exercise.name}</strong>
        <span className="text-[.9rem] text-muted-foreground">Plan: {doseText(item, exercise)}</span>
      </div>
      {note && (
        <div className="flex items-start gap-1.5 text-[.9rem] font-semibold text-warning-foreground">
          <PencilSimpleIcon className="mt-0.75 size-3.5 flex-none" />
          <span className="line-clamp-2">Din anteckning: {note}</span>
        </div>
      )}
      {value.sets.length ? (
        <div className="grid gap-1.5">
          {value.sets.map((v, k) => (
            <div key={k} className="grid grid-cols-[4em_auto_auto_1fr] items-center gap-2.5">
              <span className="text-[.9rem] font-bold">Set {k + 1}</span>
              <Stepper value={v} onChange={(n) => setAt(k, n)} label={`Set ${k + 1}`} min={0} step={step} />
              <span className="text-[.9rem] text-muted-foreground">{exercise.unit === "sek" ? "sek" : "rep"}</span>
              <Button size="icon-sm" className="justify-self-end text-muted-foreground" aria-label={`Ta bort set ${k + 1}`} onClick={() => onChange({ sets: value.sets.filter((_, i) => i !== k) })}>
                <XIcon />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <Badge variant="warning" className="justify-self-start">
          Hoppade över
        </Badge>
      )}
      <Button size="sm" className="justify-self-start" onClick={() => onChange({ sets: [...value.sets, value.sets.at(-1) ?? item.reps] })}>
        <PlusIcon className="size-4" />
        Lägg till set
      </Button>
      {value.sets.length > 0 && <ExercisePain exerciseName={exercise.name} value={value.pain} onChange={(pain) => onChange({ pain })} limit={painLimit} />}
      {value.open && !editing && filled ? (
        <SavedRow
          title={value.flag && value.flag !== "Flaggad" ? value.flag : "Flaggat"}
          text={value.comment.trim() || undefined}
          icon={<FlagIcon />}
          onEdit={() => setEditing(true)}
          onRemove={remove}
        />
      ) : value.open ? (
        <div className="grid gap-2">
          <label className="text-[.9rem] font-bold" htmlFor={`flag-${item.exerciseId}`}>
            Vad kändes konstigt?
          </label>
          <Input autoFocus id={`flag-${item.exerciseId}`} placeholder="T.ex. det högg till i knät på sista setet" value={value.comment} onChange={(e) => onChange({ comment: e.target.value })} onKeyDown={onEnter(finish)} />
          <div className="flex flex-wrap gap-2">
            <DoneButton onClick={finish} />
            <Button size="sm" onClick={remove}>
              <TrashIcon className="size-4" /> Ta bort
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="sm"
          className="justify-self-start"
          onClick={() => {
            onChange({ open: true });
            setEditing(true);
          }}>
          <FlagIcon className="size-4" /> Flagga att något kändes konstigt
        </Button>
      )}
    </div>
  );
}

/** Enter finishes the field; Shift+Enter still makes a new line in a textarea. */
const onEnter = (done: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
    e.preventDefault();
    done();
  }
};

function DoneButton({ onClick }: { onClick: () => void }) {
  return (
    <Button size="sm" variant="default" className="justify-self-start" onClick={onClick}>
      <CheckIcon className="size-4" weight="bold" /> Klar
    </Button>
  );
}

interface SavedRowProps {
  title: string;
  text?: string;
  icon?: ReactNode;
  className?: string;
  onEdit: () => void;
  onRemove: () => void;
}

/** A finished comment or flag: clearly done, with Ändra and Ta bort. */
function SavedRow({ title, text, icon = <ChatTextIcon />, className, onEdit, onRemove }: SavedRowProps) {
  return (
    <Item variant="outline" size="sm" className={cn("bg-card", className)}>
      <ItemMedia variant="icon" className="bg-success-soft text-success">
        {icon}
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="flex items-center gap-1.5">
          <CheckIcon className="size-4 text-success" weight="bold" />
          {title}
        </ItemTitle>
        {text && <ItemDescription className="text-foreground">{text}</ItemDescription>}
      </ItemContent>
      <ItemActions>
        <Button size="icon-sm" aria-label="Ändra" onClick={onEdit}>
          <PencilSimpleIcon />
        </Button>
        <Button size="icon-sm" aria-label="Ta bort" onClick={onRemove}>
          <TrashIcon />
        </Button>
      </ItemActions>
    </Item>
  );
}

/** The log's body map also gets the places marked per exercise, so the physio's pain map shows them. */
function withExerciseAreas(form: Form) {
  const items = Object.values(form.items).filter((x) => x.pain.pain);
  return {
    area: [...new Set([...form.area, ...items.flatMap((x) => x.pain.area)])],
    type: [...new Set([...form.type, ...items.flatMap((x) => x.pain.type)])],
  };
}
