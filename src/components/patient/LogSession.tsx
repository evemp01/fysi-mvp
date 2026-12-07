import { BarbellIcon, CaretRightIcon, CheckIcon, FeatherIcon, InfoIcon, PencilSimpleIcon, PlusIcon, ScalesIcon, WarningIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Chip } from "@/components/common/Chip";
import { ChoiceButton } from "@/components/common/ChoiceButton";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EndScreen } from "@/components/common/EndScreen";
import { StepScreen } from "@/components/common/StepScreen";
import { Stepper } from "@/components/common/Stepper";
import { PainLimitNote } from "@/components/pain/PainLimitNote";
import { PainPicker } from "@/components/pain/PainPicker";
import { PainValue, VasScale } from "@/components/pain/VasScale";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Textarea } from "@/components/ui/textarea";
import type { Effort, Exercise, Patient, ProgramItem } from "@/data/types";
import { TODAY, TODAY_KEY, addDays, capitalize, formatLong, fromKey, toKey } from "@/lib/dates";
import { EMPTY_CHECK, FEELS, flagFor, needsAttention, type ExerciseCheckValue } from "@/lib/pain";
import { doseText, extraSessions, logsOn, painInfo } from "@/lib/stats";
import { useApp, useExercises } from "@/state/app-context";
import { ExerciseCheck } from "./ExerciseCheck";
import type { SessionChecks, SessionResult } from "./RunSession";
import { WeekHeroCard } from "./WeekHeroCard";

const EFFORTS: { effort: Effort; description: string; icon: typeof FeatherIcon }[] = [
  { effort: "Lätt", description: "Jag hade orkat mer", icon: FeatherIcon },
  { effort: "Lagom", description: "Ansträngande men okej", icon: ScalesIcon },
  { effort: "Tungt", description: "Det var jobbigt", icon: BarbellIcon },
];

interface ItemForm {
  sets: number[];
  check: ExerciseCheckValue;
}

interface Props {
  patient: Patient;
  /** Edit an existing log instead of creating a new one. */
  logId?: string;
  /** Filled in from a guided session. */
  fromRun?: SessionResult;
  /** How each exercise felt, answered during the guided session. */
  fromRunChecks?: SessionChecks;
  onClose: () => void;
  /** After a guided session: "Tillbaka" on the first question goes back into the session. */
  onBackToSession?: () => void;
}

function initialForm(patient: Patient, logId?: string, fromRun?: SessionResult, fromRunChecks?: SessionChecks) {
  const log = logId ? patient.logs.find((l) => l.id === logId) : undefined;
  const items: Record<string, ItemForm> = {};
  for (const it of patient.program.items) {
    const saved = log?.items[it.exerciseId];
    items[it.exerciseId] = fromRun
      ? { sets: fromRun[it.exerciseId] ?? [], check: fromRunChecks?.[it.exerciseId] ?? EMPTY_CHECK }
      : saved
        ? {
            sets: [...saved.sets],
            check: {
              // Older logs have a flag but no feel: show them as uncomfortable ("Gjorde ont" stays).
              feel: saved.feel ?? (saved.flag === "Gjorde ont" ? "Gjorde ont" : saved.flag ? "Kändes obekvämt" : null),
              pain: saved.pain ?? null,
              area: saved.area ?? [],
              type: saved.type ?? [],
              comment: saved.comment,
            },
          }
        : { sets: Array(it.sets).fill(it.reps), check: EMPTY_CHECK };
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
  };
}
type Form = ReturnType<typeof initialForm>;
type Step = "plan" | "sets" | "exercises" | "pain" | "where" | "effort" | "note";

/**
 * Logging a session, one question per screen. After a guided session only the session questions are left
 * (pain now, how it felt, a note); without one the patient first says if it went as planned and which
 * exercises felt uncomfortable or hurt. A "no" skips the follow-up questions. Ends on a done screen.
 */
export function LogSession({ patient, logId, fromRun, fromRunChecks, onClose, onBackToSession }: Props) {
  const { update } = useApp();
  const { getExercise } = useExercises();
  const [initial] = useState(() => initialForm(patient, logId, fromRun, fromRunChecks));
  const [form, setForm] = useState<Form>(initial);
  const [adjustSets, setAdjustSets] = useState(!!logId);
  const [step, setStep] = useState<Step>(fromRun ? "pain" : logId ? "sets" : "plan");
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<{ extra: boolean } | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const lastPain = painInfo(patient)?.last.pain;
  const alreadyLogged = logsOn(patient, form.date).length;
  const items = patient.program.items;

  const set = (changes: Partial<Form>) => setForm((f) => ({ ...f, ...changes }));
  const setItem = (id: string, changes: Partial<ItemForm>) => setForm((f) => ({ ...f, items: { ...f.items, [id]: { ...f.items[id], ...changes } } }));

  // Steps depend on the answers: "Ja, som planerat" skips the sets, pain 0 skips the body map.
  const steps: Step[] = [
    ...(fromRun ? [] : logId ? (["sets"] as Step[]) : (["plan", ...(adjustSets ? ["sets"] : [])] as Step[])),
    ...(fromRun ? [] : (["exercises"] as Step[])),
    "pain",
    ...(form.pain ? (["where"] as Step[]) : []),
    "effort",
    "note",
  ];
  const at = steps.indexOf(step);
  const go = (s: Step) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };
  const next = () => go(steps[at + 1]);
  const requestClose = () => (fromRun || JSON.stringify(form) !== JSON.stringify(initial) ? setConfirmClose(true) : onClose());
  const back = () => (at > 0 ? go(steps[at - 1]) : onBackToSession ? onBackToSession() : requestClose());
  const common = { step: at + 1, total: steps.length, onBack: back, onClose: requestClose };

  // After a guided session the sets and answers come from the session as it is now: the patient can go back and change them.
  const currentItems = (): Record<string, ItemForm> =>
    fromRun ? Object.fromEntries(items.map((it) => [it.exerciseId, { sets: fromRun[it.exerciseId] ?? [], check: fromRunChecks?.[it.exerciseId] ?? EMPTY_CHECK }])) : form.items;

  const save = () => {
    const logItems = Object.fromEntries(
      Object.entries(currentItems()).map(([id, x]) => {
        const c = x.check;
        const attention = needsAttention(c.feel);
        return [id, { sets: x.sets.filter((v) => v > 0), feel: c.feel, flag: flagFor(c.feel), comment: attention ? c.comment : "", pain: attention ? c.pain : null, area: attention ? c.area : [], type: attention ? c.type : [] }];
      }),
    );
    const log = { id: logId ?? `${form.date}-${Date.now().toString(36)}`, date: form.date, items: logItems, pain: form.pain, area: form.area, type: form.type, note: form.note.trim(), effort: form.effort };
    const logs = [...patient.logs.filter((l) => l.id !== log.id), log].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    update((d) => void (d.patients[patient.id].logs = logs));
    setSavedAt({ extra: !logId && extraSessions({ ...patient, logs }, log.date) >= 2 });
    window.scrollTo({ top: 0 });
  };

  // The week card on "Hur kändes passet?" counts the session being logged, so the patient sees it add up.
  const withThisSession = { ...patient, logs: [...patient.logs.filter((l) => l.id !== logId), { ...patient.logs[0], id: "pending", date: form.date, items: {}, pain: form.pain }] };

  // Places marked on the exercises, used to pre-fill the body map for the whole session.
  const exerciseAreas = () => {
    const marked = Object.values(currentItems()).filter((x) => needsAttention(x.check.feel));
    return { area: [...new Set(marked.flatMap((x) => x.check.area))], type: [...new Set(marked.flatMap((x) => x.check.type))] };
  };

  const confirm = (
    <ConfirmDialog
      open={confirmClose}
      onOpenChange={setConfirmClose}
      title="Spara passet?"
      description="Du har inte skickat passet till Erik än."
      confirmLabel="Spara passet"
      onConfirm={save}
      altLabel="Stäng utan att spara"
      onAlt={onClose}
      cancelLabel="Fortsätt fylla i"
    />
  );

  if (savedAt)
    return (
      <EndScreen
        footer={
          <Button variant="default" size="xl" className="w-full" onClick={onClose}>
            Till startsidan
          </Button>
        }>
        <div className="grid justify-items-center gap-2 text-center">
          <span className="grid size-19 place-items-center rounded-full bg-success text-white">
            <CheckIcon className="size-10" weight="bold" />
          </span>
          <h1 className="text-[1.6rem]">{logId ? "Ändringarna är sparade" : `Bra jobbat, ${patient.firstName}!`}</h1>
          <p className="text-muted-foreground">Erik ser passet direkt i sin översikt.</p>
        </div>
        <WeekHeroCard patient={patient} />
        {savedAt.extra && (
          <Alert variant="warning">
            <WarningIcon />
            <AlertTitle>Låt kroppen vila</AlertTitle>
            <AlertDescription>Du har tränat mer än planerat. Programmet är anpassat för din utveckling, och vilan är en del av det.</AlertDescription>
          </Alert>
        )}
      </EndScreen>
    );

  if (checkingId) {
    const exercise = getExercise(checkingId);
    return (
      <ExerciseCheck
        exerciseName={exercise?.name ?? ""}
        exercise={exercise}
        value={form.items[checkingId].check}
        painLimit={patient.painLimit}
        onExit={() => setCheckingId(null)}
        onClose={requestClose}
        onDone={(check) => {
          setItem(checkingId, { check });
          setCheckingId(null);
        }}
      />
    );
  }

  return (
    <>
      {step === "plan" && (
        <StepScreen {...common} title="Gjorde du passet som planerat?" answersLow>
          <DatePicker form={form} set={set} alreadyLogged={alreadyLogged} />
          <div className="grid gap-2.5">
            <ChoiceButton
              icon={<CheckIcon weight="bold" className="text-success" />}
              title="Ja, som planerat"
              description={items.map((it) => getExercise(it.exerciseId)?.name).filter(Boolean).join(", ")}
              onClick={() => {
                setAdjustSets(false);
                setForm((f) => ({ ...f, items: Object.fromEntries(items.map((it) => [it.exerciseId, { ...f.items[it.exerciseId], sets: Array(it.sets).fill(it.reps) }])) }));
                go("exercises");
              }}
            />
            <ChoiceButton
              icon={<PencilSimpleIcon className="text-brand" />}
              title="Inte riktigt"
              description="Fler eller färre set eller repetitioner"
              onClick={() => {
                setAdjustSets(true);
                go("sets");
              }}
            />
          </div>
        </StepScreen>
      )}

      {step === "sets" && (
        <StepScreen
          {...common}
          title={logId ? "Hur mycket gjorde du?" : "Vad gjorde du?"}
          description="Tryck på en siffra för att skriva in antalet, eller använd − och +."
          footer={
            <Button variant="default" size="xl" className="w-full" onClick={next}>
              Nästa
            </Button>
          }>
          {logId && <DatePicker form={form} set={set} alreadyLogged={0} />}
          <div className="grid gap-3">
            {items.map((it) => {
              const exercise = getExercise(it.exerciseId);
              return exercise ? <SetsEditor key={it.exerciseId} item={it} exercise={exercise} sets={form.items[it.exerciseId].sets} onChange={(sets) => setItem(it.exerciseId, { sets })} /> : null;
            })}
          </div>
        </StepScreen>
      )}

      {step === "exercises" && (
        <StepScreen
          {...common}
          title="Gjorde någon övning ont eller kändes obekvämt?"
          description="Tryck på övningen för att berätta hur den kändes. Annars går du bara vidare."
          answersLow
          footer={
            <Button variant="default" size="xl" className="w-full" onClick={next}>
              {items.some((it) => needsAttention(form.items[it.exerciseId].check.feel)) ? "Nästa" : "Nej, allt kändes bra"}
            </Button>
          }>
          <ItemGroup className="gap-2">
            {items.map((it) => {
              const exercise = getExercise(it.exerciseId);
              if (!exercise) return null;
              const c = form.items[it.exerciseId].check;
              const feel = needsAttention(c.feel) ? FEELS.find((f) => f.feel === c.feel) : undefined;
              return (
                <Item key={it.exerciseId} asChild variant="outline" className="bg-card">
                  <button type="button" onClick={() => setCheckingId(it.exerciseId)}>
                    {feel && (
                      <ItemMedia variant="icon" className="bg-transparent">
                        <feel.icon weight="duotone" className={`size-7 ${feel.className}`} />
                      </ItemMedia>
                    )}
                    <ItemContent>
                      <ItemTitle>{exercise.name}</ItemTitle>
                      {feel && (
                        <ItemDescription>
                          {[feel.feel, c.pain != null && `${c.pain}/10`, c.area.length > 0 && c.area.join(", ").toLowerCase()].filter(Boolean).join(" · ")}
                        </ItemDescription>
                      )}
                    </ItemContent>
                    <ItemActions>
                      <CaretRightIcon className="size-5 text-muted-foreground" />
                    </ItemActions>
                  </button>
                </Item>
              );
            })}
          </ItemGroup>
        </StepScreen>
      )}

      {step === "pain" && (
        <StepScreen
          {...common}
          title="Hur ont har du nu efter passet?"
          description={fromRun ? "Övningarna är redan sparade från passet. 0 = ingen smärta, 10 = värsta tänkbara." : "0 = ingen smärta, 10 = värsta tänkbara."}
          hero={<PainValue value={form.pain} />}
          onSkip={() => (set({ pain: null, area: [], type: [] }), go("effort"))}
          answersLow
          footer={
            <>
              <Button
                variant="default"
                size="xl"
                className="w-full"
                disabled={form.pain == null}
                onClick={() => {
                  // Pre-fill the body map with what was marked on the exercises.
                  if (form.pain && !form.area.length && !form.type.length) set(exerciseAreas());
                  next();
                }}>
                Nästa
              </Button>
            </>
          }>
          {lastPain != null && form.pain == null && (
            <Button variant="chip" size="chip-sm" className="justify-self-start" onClick={() => set({ pain: lastPain })}>
              Samma som sist: {lastPain}
            </Button>
          )}
          <VasScale value={form.pain} onChange={(pain) => set(pain ? { pain } : { pain, area: [], type: [] })} hideLabel />
          <PainLimitNote pain={form.pain} limit={patient.painLimit} />
        </StepScreen>
      )}

      {step === "where" && (
        <StepScreen
          {...common}
          title="Var och hur gör det ont?"
          onSkip={() => (set({ area: [], type: [] }), next())}
          description={exerciseAreas().area.length ? "Det du markerade på övningarna är redan ifyllt." : undefined}
          footer={
            <>
              <Button variant="default" size="xl" className="w-full" onClick={next}>
                Nästa
              </Button>
            </>
          }>
          <PainPicker area={form.area} type={form.type} onChange={(v) => set(v)} />
        </StepScreen>
      )}

      {step === "effort" && (
        <StepScreen {...common} title="Hur kändes passet?" hero={<WeekHeroCard patient={withThisSession} />} answersLow>
          <div className="grid gap-2.5">
            {EFFORTS.map(({ effort, description, icon: Icon }) => (
              <ChoiceButton
                key={effort}
                icon={<Icon weight="duotone" className="text-brand" />}
                title={effort}
                description={description}
                selected={form.effort === effort}
                onClick={() => {
                  set({ effort });
                  next();
                }}
              />
            ))}
          </div>
        </StepScreen>
      )}

      {step === "note" && (
        <StepScreen
          {...common}
          title="Något mer till Erik?"
          description="Valfritt. Bara om något var annorlunda än vanligt."
          footer={
            <Button variant="default" size="xl" className="w-full" onClick={save}>
              <CheckIcon className="size-5" weight="bold" /> {logId ? "Spara ändringarna" : "Skicka till Erik"}
            </Button>
          }>
          <Textarea aria-label="Meddelande till Erik" placeholder="T.ex. Jag var extra trött i dag" className="min-h-28" value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </StepScreen>
      )}
      {confirm}
    </>
  );
}

function DatePicker({ form, set, alreadyLogged }: { form: Form; set: (c: Partial<Form>) => void; alreadyLogged: number }) {
  return (
    <div className="grid gap-2">
      <div className="flex gap-1.5">
        <Chip selected={!form.otherDate} onSelect={() => set({ date: TODAY_KEY, otherDate: false })}>
          I dag
        </Chip>
        <Chip selected={form.otherDate} onSelect={() => set({ otherDate: true, date: form.date === TODAY_KEY ? toKey(addDays(TODAY, -1)) : form.date })}>
          Annan dag
        </Chip>
      </div>
      {form.otherDate && (
        <Field className="gap-1">
          <FieldLabel htmlFor="log-date" className="text-[.9rem] font-medium text-muted-foreground">
            Datum för passet
          </FieldLabel>
          <Input id="log-date" type="date" className="max-w-60" value={form.date} max={TODAY_KEY} min={toKey(addDays(TODAY, -60))} onChange={(e) => e.target.value && set({ date: e.target.value > TODAY_KEY ? TODAY_KEY : e.target.value })} />
          <FieldDescription className="font-bold text-foreground">{capitalize(formatLong(fromKey(form.date)))}</FieldDescription>
        </Field>
      )}
      {alreadyLogged > 0 && (
        <Alert variant="info" className="text-[.9rem]">
          <InfoIcon />
          Du har redan loggat {alreadyLogged === 1 ? "ett pass" : `${alreadyLogged} pass`} {form.otherDate ? "den dagen" : "i dag"}. Det här sparas som ett nytt pass.
        </Alert>
      )}
    </div>
  );
}

function SetsEditor({ item, exercise, sets, onChange }: { item: ProgramItem; exercise: Exercise; sets: number[]; onChange: (sets: number[]) => void }) {
  const step = exercise.unit === "sek" ? 5 : 1;
  const setAt = (k: number, v: number) => onChange(sets.map((x, i) => (i === k ? Math.max(0, Math.min(300, v)) : x)));
  return (
    <div className="grid gap-2 rounded-2xl border bg-card p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-[1.05rem]">{exercise.name}</strong>
        <span className="text-[.9rem] text-muted-foreground">Plan: {doseText(item, exercise)}</span>
      </div>
      {sets.length ? (
        sets.map((v, k) => (
          <div key={k} className="grid grid-cols-[4em_auto_auto_1fr] items-center gap-2.5">
            <span className="text-[.9rem] font-bold">Set {k + 1}</span>
            <Stepper value={v} onChange={(n) => setAt(k, n)} label={`Set ${k + 1}`} min={0} step={step} />
            <span className="text-[.9rem] text-muted-foreground">{exercise.unit === "sek" ? "sek" : "rep"}</span>
            <Button size="icon-sm" className="justify-self-end text-muted-foreground" aria-label={`Ta bort set ${k + 1}`} onClick={() => onChange(sets.filter((_, i) => i !== k))}>
              <XIcon />
            </Button>
          </div>
        ))
      ) : (
        <Badge variant="warning" className="justify-self-start">
          Hoppade över
        </Badge>
      )}
      <Button size="sm" className="justify-self-start" onClick={() => onChange([...sets, sets.at(-1) ?? item.reps])}>
        <PlusIcon className="size-4" /> Lägg till set
      </Button>
    </div>
  );
}
