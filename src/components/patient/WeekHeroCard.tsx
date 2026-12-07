import { CheckIcon } from "@phosphor-icons/react";
import type { Patient } from "@/data/types";
import { TODAY_KEY, formatShort } from "@/lib/dates";
import { logsOn, programEnd, programWeek, sessionsThisWeek, spreadText, trainingDaysThisWeek } from "@/lib/stats";
import { cn } from "@/lib/utils";

/** Start page: a check per finished session (or day), empty circles for the rest. Small and flat, not numbered, so they don't read as buttons. */
function Checks({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-hidden="true">
      {Array.from({ length: Math.max(total, done) }, (_, i) => (
        <i key={i} className={cn("grid size-7 place-items-center rounded-full border-2 border-border not-italic", i < done && "border-primary bg-primary text-primary-foreground")}>
          {i < done && <CheckIcon className="size-4" weight="bold" />}
        </i>
      ))}
    </div>
  );
}

/** One segment per session (or day). Flat bars, so they don't read as buttons. */
function Segments({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: Math.max(total, done) }, (_, i) => (
        <i key={i} className={cn("h-2.5 flex-1 rounded-full bg-muted", i < done && "bg-primary")} />
      ))}
    </div>
  );
}

const passText = (n: number) => (n === 1 ? "Ett pass" : `${n} pass`);

/**
 * Card at the top of the patient's day. Three shapes:
 * one session per training day ("2 av 3 pass klara"), every day with several sessions
 * ("I dag: 1 av 3"), and some days a week with several sessions ("1 av 3 träningsdagar").
 */
export function WeekHeroCard({ patient, compact }: { patient: Patient; compact?: boolean }) {
  const { days, perWeek } = patient.program;
  const perDay = patient.program.perDay || 1;
  const today = logsOn(patient, TODAY_KEY).length;
  const done = sessionsThisWeek(patient);
  const daysDone = trainingDaysThisWeek(patient);
  const end = programEnd(patient);
  const endText = end ? ` Programmet slutar ${formatShort(end)}.` : "";
  const todayText = today >= perDay ? "Dagens pass är gjorda. Bra jobbat!" : `${passText(perDay - today)} kvar i dag, ${patient.program.spread ? "gärna med några timmars mellanrum" : "gärna direkt efter varandra"}.`;

  const view =
    perDay === 1
      ? {
          label: "Den här veckan",
          big: `${done} av ${perWeek}`,
          unit: "pass klara",
          dots: [perWeek, done],
          text: (perWeek - done > 0 ? `${passText(perWeek - done)} kvar. Vila gärna en dag mellan passen.` : "Veckans mål är nått. Snyggt jobbat!") + endText,
        }
      : days >= 7
        ? {
            label: "I dag",
            big: `${today} av ${perDay}`,
            unit: "pass i dag",
            dots: [perDay, today],
            text: `${todayText} Den här veckan: ${done} av ${perWeek}.`,
          }
        : {
            label: "Den här veckan",
            big: `${daysDone} av ${days}`,
            unit: "träningsdagar",
            dots: [days, daysDone],
            text:
              (today > 0
                ? `I dag: ${today} av ${perDay} pass. ${todayText}`
                : days - daysDone > 0
                  ? `${days - daysDone === 1 ? "En träningsdag" : `${days - daysDone} träningsdagar`} kvar. De dagarna gör du ${perDay} pass, ${spreadText(patient.program)}.`
                  : "Veckans träningsdagar är klara. Snyggt jobbat!") + endText,
          };

  // Start page: one line and the bars under the greeting, not a whole card.
  if (compact)
    return (
      <div className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span>
            <strong className="text-[1.15rem]">{view.big}</strong>{" "}
            {/* "pass i dag" already says when; the others get "den här veckan". */}
            <span className="text-muted-foreground">{view.label === "I dag" ? view.unit : `${view.unit} ${view.label.toLowerCase()}`}</span>
          </span>
          <span className="text-[.85rem] font-bold text-brand">
            Vecka {programWeek(patient)} av {patient.weeks}
          </span>
        </div>
        <Checks total={view.dots[0]} done={view.dots[1]} />
      </div>
    );

  return (
    <div className="grid gap-2.5 rounded-[22px] border bg-card px-4.5 pt-4 pb-4 text-card-foreground">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{view.label}</span>
        <span className="rounded-full bg-brand-muted px-2.5 py-0.75 text-[.82rem] font-extrabold whitespace-nowrap text-brand">
          Vecka {programWeek(patient)} av {patient.weeks}
        </span>
      </div>
      <div>
        <span className="text-[2.2rem] leading-none font-extrabold tracking-[-0.03em]">{view.big}</span> <span className="text-muted-foreground">{view.unit}</span>
      </div>
      <Segments total={view.dots[0]} done={view.dots[1]} />
      <span className="text-[.9rem] text-muted-foreground">{view.text}</span>
    </div>
  );
}
