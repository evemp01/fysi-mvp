import { CaretRightIcon, ChatCircleIcon, CheckIcon, ClipboardTextIcon, PencilSimpleIcon, PhoneIcon, PlayIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChoiceButton } from "@/components/common/ChoiceButton";
import { SheetDialog } from "@/components/common/Sheet";
import { ExerciseThumbnail } from "@/components/exercise/ExerciseThumbnail";
import { ExerciseInstructionsDialog } from "@/components/patient/ExerciseInstructionsDialog";
import { ExerciseRow } from "@/components/patient/ExerciseRow";
import { WeekHeroCard } from "@/components/patient/WeekHeroCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { TODAY_KEY } from "@/lib/dates";
import { logsOn, sessionMinutes, severalPerDay, shareDone } from "@/lib/stats";
import { usePatient, useExercises } from "@/state/app-context";

/**
 * The patient's start page, kept to two things: the week (one line) and one "Dagens pass" card.
 * The start button sits inside the card, with the content it starts; the exercises open in a sheet.
 * New messages show as a slim row (the chat tab also has a badge).
 */
export function TodayPage() {
  const patient = usePatient(useParams().patientId);
  const { getExercise } = useExercises();
  const navigate = useNavigate();
  const [showExercises, setShowExercises] = useState(false);
  const [anotherOpen, setAnotherOpen] = useState(false);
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

  return (
    <>
      <WeekHeroCard patient={patient} compact />

      {/* The one thing on the page: today's session, with its start button inside (content and action together). */}
      <Card className="grid gap-4 rounded-[22px] p-4.5">
        {/* Wraps with large text: the title takes the row and "Visa övningar" moves under it. */}
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="grid min-w-0 flex-[1_1_11rem] gap-0.5">
            <h2 className="text-[1.3rem]">{lastLog && !moreToday ? "Dagens pass är klart" : "Dagens pass"}</h2>
            <span className="text-muted-foreground">
              <span className="whitespace-nowrap">{items.length} övningar</span> · <span className="whitespace-nowrap">ca {sessionMinutes(items, getExercise)} min</span>
            </span>
          </div>
          <Button size="sm" className="flex-none" onClick={() => setShowExercises(true)}>
            Visa övningar <CaretRightIcon className="size-4" />
          </Button>
        </div>
        <button type="button" className="grid grid-cols-3 gap-2 rounded-xl" aria-label="Visa övningarna" onClick={() => setShowExercises(true)}>
          {exercises.slice(0, 3).map((e, i) => (
            <span key={e.id} className="relative">
              <ExerciseThumbnail exercise={e} className="w-full" />
              {/* More than three: the last picture says how many more there are. */}
              {i === 2 && exercises.length > 3 && (
                <span className="absolute inset-0 grid place-items-center rounded-xl bg-foreground/55 text-[1.3rem] font-extrabold text-background">+{exercises.length - 2}</span>
              )}
            </span>
          ))}
        </button>
        {lastLog && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[.95rem]">
            <span className="flex min-w-0 flex-[1_1_12rem] items-start gap-2">
              <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-success text-white">
                <CheckIcon className="size-3.5" weight="bold" />
              </span>
              <span>
                {todaysLogs.length === 1 ? "Du har tränat i dag" : `Du har tränat ${todaysLogs.length} pass i dag`}
                {lastLog.pain != null && <span className="whitespace-nowrap text-muted-foreground"> · smärta {lastLog.pain}/10</span>}
              </span>
            </span>
            <Button variant="ghost" size="sm" className="-mr-2 flex-none text-brand hover:text-brand" onClick={() => navigate(`log?id=${lastLog.id}`)}>
              <PencilSimpleIcon className="size-4" /> Ändra
            </Button>
          </div>
        )}
        {patient.booking && (
          <span className="flex items-center gap-2 text-[.95rem] text-muted-foreground">
            <PhoneIcon className="size-4.5 flex-none text-brand" /> Telefonmöte med Erik: {patient.booking}
          </span>
        )}

      </Card>

      {/* Actions on the page background, right under the card they belong to. */}
      {canStart ? (
        <div className="grid gap-2">
          <Button variant="default" size="lg" className="min-h-17 w-full text-[1.25rem] shadow-[0_6px_18px_-6px_var(--primary)]" onClick={() => navigate("session")}>
            <PlayIcon weight="fill" className="size-6" /> {moreToday && lastLog ? `Starta pass ${todaysLogs.length + 1} av ${perDay}` : "Starta träningspass"}
          </Button>
          <Button variant="ghost" size="sm" className="-mb-1 justify-self-center text-brand hover:text-brand" onClick={() => navigate("log")}>
            Har du redan tränat? Logga passet
          </Button>
        </div>
      ) : null}
      {lastLog && !moreToday && (
        <div className="grid gap-2 text-center">
          <p className="text-muted-foreground">Bra jobbat! Låt kroppen vila till nästa pass.</p>
          <Button size="lg" className="w-full" onClick={() => setAnotherOpen(true)}>
            <PlusIcon className="size-5" /> Ett pass till
          </Button>
        </div>
      )}

      {latestFromErik && !patient.seenByPatient && (
        <Item asChild variant="outline" className="rounded-2xl border-warning/45 bg-warning-soft [a]:hover:bg-warning-soft">
          <Link to="chat">
            <ItemMedia variant="icon" className="size-10 rounded-full bg-warning/25 text-warning-foreground">
              <ChatCircleIcon weight="fill" className="size-5.5" />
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

      <SheetDialog open={anotherOpen} onClose={() => setAnotherOpen(false)} title="Ett pass till">
        <div className="grid gap-2.5">
          <ChoiceButton icon={<PlayIcon weight="fill" className="text-brand" />} title="Träna ett pass" description="Starta passet med övningarna" onClick={() => navigate("session")} />
          <ChoiceButton icon={<ClipboardTextIcon className="text-brand" />} title="Logga ett pass" description="Som du redan har gjort" onClick={() => navigate("log")} />
        </div>
      </SheetDialog>

      <ExerciseInstructionsDialog patient={patient} exerciseId={instructionsFor} onClose={() => setInstructionsFor(null)} onAsk={askAbout} />
    </>
  );
}
