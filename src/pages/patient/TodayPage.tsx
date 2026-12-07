import { CaretRightIcon, CheckIcon, ClipboardTextIcon, PhoneIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { InitialsAvatar } from "@/components/common/InitialsAvatar";
import { PatientDock } from "@/components/layout/PatientDock";
import { ExerciseInstructionsDialog } from "@/components/patient/ExerciseInstructionsDialog";
import { ExerciseRow } from "@/components/patient/ExerciseRow";
import { WeekHeroCard } from "@/components/patient/WeekHeroCard";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { TODAY_KEY } from "@/lib/dates";
import { logsOn, severalPerDay, shareDone } from "@/lib/stats";
import { usePatient, useExercises } from "@/state/app-context";

export function TodayPage() {
  const patient = usePatient(useParams().patientId);
  const { getExercise } = useExercises();
  const navigate = useNavigate();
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

  const todaysLogs = logsOn(patient, TODAY_KEY);
  const lastLog = todaysLogs.at(-1);
  const perDay = patient.program.perDay || 1;
  const moreToday = severalPerDay(patient.program) && todaysLogs.length < perDay;
  const latestFromErik = patient.messages.findLast((m) => m.from === "physio");

  return (
    <>
      <WeekHeroCard patient={patient} />

      {lastLog && (
        <Item variant="card">
          <ItemMedia variant="icon" className="rounded-full bg-success text-white">
            <CheckIcon weight="bold" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{todaysLogs.length === 1 ? "Du har tränat i dag" : `Du har tränat ${todaysLogs.length} pass i dag`}</ItemTitle>
            <ItemDescription>
              {lastLog.pain == null ? "Ingen smärta angiven" : `Smärta ${lastLog.pain} av 10`}
              {todaysLogs.length > 1 && " i senaste passet"}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button size="sm" onClick={() => navigate(`log?id=${lastLog.id}`)}>
              Ändra
            </Button>
          </ItemActions>
        </Item>
      )}

      {!lastLog || moreToday ? (
        <>
          {/* The start button sits fixed at the bottom (same place as Nästa elsewhere); logging without a session is the smaller choice up here. */}
          <Button size="sm" className="justify-self-start" onClick={() => navigate("log")}>
            <ClipboardTextIcon className="size-4" /> Redan tränat? Logga passet
          </Button>
          <PatientDock>
            <Button variant="default" size="xl" className="min-h-15 w-full text-[1.2rem]" onClick={() => navigate("session")}>
              <PlayIcon weight="fill" className="size-6" /> {moreToday && lastLog ? `Starta pass ${todaysLogs.length + 1} av ${perDay}` : "Starta träningspass"}
            </Button>
          </PatientDock>
        </>
      ) : (
        <div className="-mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <Button size="sm" onClick={() => navigate("session")}>
            <PlayIcon weight="fill" className="size-4" /> Träna ett pass till
          </Button>
          <Button size="sm" onClick={() => navigate("log")}>
            <ClipboardTextIcon className="size-4" /> Logga ett pass till
          </Button>
        </div>
      )}


      {latestFromErik && !patient.seenByPatient && (
        <Item asChild variant="outline" className="rounded-2xl border-warning/45 bg-warning-soft [a]:hover:bg-warning-soft">
          <Link to="chat">
            <ItemMedia>
              <InitialsAvatar className="size-10">E</InitialsAvatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Nytt från Erik</ItemTitle>
              <ItemDescription className="line-clamp-2 text-foreground">{latestFromErik.text}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <CaretRightIcon className="size-5.5 text-muted-foreground" />
            </ItemActions>
          </Link>
        </Item>
      )}

      <div className="mt-1 flex items-baseline justify-between gap-2.5">
        <h2>Ditt pass</h2>
        <span className="text-[.9rem] text-muted-foreground">{patient.program.items.length} övningar</span>
      </div>
      {patient.program.items.map((item) => {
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

      {patient.booking && (
        <Item variant="card">
          <ItemMedia variant="icon" className="rounded-full bg-brand-muted text-brand">
            <PhoneIcon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Telefonmöte med Erik</ItemTitle>
            <ItemDescription>{patient.booking}</ItemDescription>
          </ItemContent>
        </Item>
      )}

      <ExerciseInstructionsDialog patient={patient} exerciseId={instructionsFor} onClose={() => setInstructionsFor(null)} onAsk={askAbout} />
    </>
  );
}
