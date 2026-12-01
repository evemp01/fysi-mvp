import { CheckIcon } from "@phosphor-icons/react";
import { Progress } from "@/components/ui/progress";
import type { Patient } from "@/data/types";
import { TODAY_KEY, formatShort } from "@/lib/dates";
import { logsOn, programEnd, programWeek, sessionsThisWeek, spreadText, trainingDaysThisWeek } from "@/lib/stats";
import { cn } from "@/lib/utils";

function Dots({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {Array.from({ length: Math.max(total, done) }, (_, i) => (
        <i key={i} className={cn("grid size-8.5 place-items-center rounded-full border-2 border-white/45 text-[.85rem] font-extrabold not-italic", i < done && "border-white bg-white text-hero")}>
          {i < done ? <CheckIcon className="size-4.5" weight="bold" /> : i + 1}
        </i>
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
export function WeekHeroCard({ patient }: { patient: Patient }) {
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
          value: done / perWeek,
          dots: [perWeek, done],
          text: (perWeek - done > 0 ? `${passText(perWeek - done)} kvar. Välj själv vilka dagar men kom ihåg att låta kroppen återhämta sig.` : "Veckans mål är nått. Snyggt jobbat!") + endText,
        }
      : days >= 7
        ? {
            label: "I dag",
            big: `${today} av ${perDay}`,
            unit: "pass i dag",
            value: today / perDay,
            dots: [perDay, today],
            text: `${todayText} Den här veckan: ${done} av ${perWeek}.`,
          }
        : {
            label: "Den här veckan",
            big: `${daysDone} av ${days}`,
            unit: "träningsdagar",
            value: daysDone / days,
            dots: [days, daysDone],
            text:
              (today > 0
                ? `I dag: ${today} av ${perDay} pass. ${todayText}`
                : days - daysDone > 0
                  ? `${days - daysDone === 1 ? "En träningsdag" : `${days - daysDone} träningsdagar`} kvar. De dagarna gör du ${perDay} pass, ${spreadText(patient.program)}.`
                  : "Veckans träningsdagar är klara. Snyggt jobbat!") + endText,
          };

  return (
    <div className="grid gap-2.5 rounded-[22px] bg-hero px-4.5 pt-4.5 pb-4 text-white">
      <div className="flex items-center justify-between gap-3">
        <span className="opacity-85">{view.label}</span>
        <span className="rounded-full bg-warning px-2.5 py-0.75 text-[.82rem] font-extrabold whitespace-nowrap text-[#2a1a00]">
          Vecka {programWeek(patient)} av {patient.weeks}
        </span>
      </div>
      <div>
        <span className="text-[2.4rem] leading-none font-extrabold tracking-[-0.03em]">{view.big}</span> <span className="opacity-85">{view.unit}</span>
      </div>
      <Progress value={Math.min(100, view.value * 100)} className="h-2 bg-white/20" indicatorClassName="bg-warning" />
      <Dots total={view.dots[0]} done={view.dots[1]} />
      <span className="text-[.9rem] opacity-90">{view.text}</span>
    </div>
  );
}
