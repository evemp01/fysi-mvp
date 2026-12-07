import { CaretRightIcon, ChatCircleIcon, CheckIcon, ClipboardTextIcon, PhoneIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { SheetDialog } from "@/components/common/Sheet";
import { ExerciseThumbnail } from "@/components/exercise/ExerciseThumbnail";
import { PatientDock } from "@/components/layout/PatientDock";
import { ExerciseInstructionsDialog } from "@/components/patient/ExerciseInstructionsDialog";
import { ExerciseRow } from "@/components/patient/ExerciseRow";
import { WeekHeroCard } from "@/components/patient/WeekHeroCard";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { TODAY_KEY } from "@/lib/dates";
import { logsOn, sessionMinutes, severalPerDay, shareDone } from "@/lib/stats";
import { usePatient, useExercises } from "@/state/app-context";

/**
 * The patient's start page, kept to two things: the week (one line) and one "Dagens pass" card.
 * The exercises open from the card; the start button is fixed at the bottom; new messages show
 * as a slim row (the chat tab also has a badge).
 */
export function TodayPage() {
  const patient = usePatient(useParams().patientId);
  const { getExercise } = useExercises();
  const navigate = useNavigate();
  const [showExercises, setShowExercises] = useState(false);
  const [instructionsFor, setInstructionsFor] = useState<string | null>(null);
  const askAbout = (name: string) => navigate("chat", { state: { prefill: `Fråga om ${name.toLowerCase()}: ` } });

  if (!patient.program.items.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardTextIcon />
          </EmptyMedia>
          <EmptyTitle>Inget program ännu</EmptyTitle>
          <EmptyDescription>Din fysioterapeut har inte skickat några övningar till dig än. De dyker upp här när de är klara.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  const items = patient.program.items;
  const exercises = items.map((it) => getExercise(it.exerciseId)).filter((e) => !!e);
  const todaysLogs = logsOn(patient, TODAY_KEY);
  const lastLog = todaysLogs.at(-1);
  const perDay = patient.program.perDay || 1;
  const moreToday = severalPerDay(patient.program) && todaysLogs.length < perDay;
  const canStart = !lastLog || moreToday;
  const latestFromErik = patient.messages.findLast((m) => m.from === "physio");
  const tip = items.map((it) => patient.patientNotes[it.exerciseId]?.at(-1)?.text).find(Boolean);

  return (
    <>
      <WeekHeroCard patient={patient} compact />

      {/* The one thing on the page: today's session. Tap to see the exercises. */}
      <Item asChild variant="card" className="grid gap-3 rounded-[22px] p-4 hover:border-brand">
        <button type="button" onClick={() => setShowExercises(true)}>
          <div className="flex items-center justify-between gap-3">
            <div className="grid gap-0.5 text-left">
              <span className="text-[1.3rem] font-extrabold">{lastLog && !moreToday ? "Dagens pass är klart" : "Dagens pass"}</span>
              <span className="text-muted-foreground">
                {items.length} övningar · ca {sessionMinutes(items, getExercise)} min
              </span>
            </div>
            <span className="flex items-center gap-1 text-[.95rem] font-bold text-brand">
              Visa <CaretRightIcon className="size-4" weight="bold" />
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {exercises.slice(0, 3).map((e) => (
              <ExerciseThumbnail key={e.id} exercise={e} className="w-full" />
            ))}
          </div>
          {lastLog ? (
            <span className="flex items-center gap-2 text-left text-[.95rem]">
              <span className="grid size-6 flex-none place-items-center rounded-full bg-success text-white">
                <CheckIcon className="size-3.5" weight="bold" />
              </span>
              {todaysLogs.length === 1 ? "Du har tränat i dag" : `Du har tränat ${todaysLogs.length} pass i dag`}
              {lastLog.pain != null && <span className="text-muted-foreground">· smärta {lastLog.pain}/10</span>}
            </span>
          ) : (
            tip && <span className="text-left text-[.95rem] text-warning-foreground">Ditt tips: {tip}</span>
          )}
          {patient.booking && (
            <span className="flex items-center gap-2 text-left text-[.95rem] text-muted-foreground">
              <PhoneIcon className="size-4.5 flex-none text-brand" /> Telefonmöte med Erik: {patient.booking}
            </span>
          )}
        </button>
      </Item>

      {lastLog && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => navigate(`log?id=${lastLog.id}`)}>
            Ändra dagens logg
          </Button>
          {!moreToday && (
            <>
              <Button size="sm" onClick={() => navigate("session")}>
                <PlayIcon weight="fill" className="size-4" /> Träna ett pass till
              </Button>
              <Button size="sm" onClick={() => navigate("log")}>
                <ClipboardTextIcon className="size-4" /> Logga ett pass till
              </Button>
            </>
          )}
        </div>
      )}

      {latestFromErik && !patient.seenByPatient && (
        <Item asChild variant="outline" size="sm" className="rounded-2xl bg-card">
          <Link to="chat">
            <ItemMedia variant="icon" className="bg-brand-muted text-brand">
              <ChatCircleIcon weight="fill" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Nytt meddelande från Erik</ItemTitle>
              <ItemDescription className="line-clamp-1">{latestFromErik.text}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <CaretRightIcon className="size-5 text-muted-foreground" />
            </ItemActions>
          </Link>
        </Item>
      )}

      {canStart && (
        <PatientDock>
          <div className="grid gap-1">
            <Button variant="ghost" size="sm" className="justify-self-center text-brand hover:text-brand" onClick={() => navigate("log")}>
              Har du redan tränat? Logga passet
            </Button>
            <Button variant="default" size="xl" className="min-h-15 w-full text-[1.2rem]" onClick={() => navigate("session")}>
              <PlayIcon weight="fill" className="size-6" /> {moreToday && lastLog ? `Starta pass ${todaysLogs.length + 1} av ${perDay}` : "Starta träningspass"}
            </Button>
          </div>
        </PatientDock>
      )}

      <SheetDialog open={showExercises} onClose={() => setShowExercises(false)} title="Dagens pass">
        <p className="text-muted-foreground">Tryck på en övning för att se hur du gör.</p>
        {items.map((item) => {
          const exercise = getExercise(item.exerciseId);
          if (!exercise) return null;
          return (
            <ExerciseRow
              key={item.exerciseId}
              exercise={exercise}
              item={item}
              doneToday={!!lastLog && shareDone(item, todaysLogs[0]?.items[item.exerciseId]) >= 0.9}
              lastNote={patient.patientNotes[item.exerciseId]?.at(-1)?.text}
              onOpen={() => setInstructionsFor(item.exerciseId)}
            />
          );
        })}
        {canStart && (
          <Button
            variant="default"
            size="xl"
            className="w-full"
            onClick={() => {
              setShowExercises(false);
              navigate("session");
            }}>
            <PlayIcon weight="fill" className="size-5" /> Starta träningspass
          </Button>
        )}
      </SheetDialog>

      <ExerciseInstructionsDialog patient={patient} exerciseId={instructionsFor} onClose={() => setInstructionsFor(null)} onAsk={askAbout} />
    </>
  );
}
