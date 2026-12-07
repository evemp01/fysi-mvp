import { SmileyIcon, SmileySadIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { StepScreen } from "@/components/common/StepScreen";
import { PainLimitNote } from "@/components/pain/PainLimitNote";
import { PainPicker } from "@/components/pain/PainPicker";
import { PainValue, VasScale } from "@/components/pain/VasScale";
import { ExerciseMedia } from "@/components/exercise/ExerciseMedia";
import type { Exercise } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_CHECK, type ExerciseCheckValue } from "@/lib/pain";

interface ExerciseCheckProps {
  exerciseName: string;
  /** Shown as the picture on the first question. */
  exercise?: Exercise;
  value: ExerciseCheckValue;
  painLimit: number;
  /** Finished (also right away after "Kändes bra"). */
  onDone: (value: ExerciseCheckValue) => void;
  /** "Tillbaka" on the first question. */
  onExit: () => void;
  /** The cross top right (leave the session or log); left out = no cross. */
  onClose?: () => void;
}

type Step = "feel" | "where" | "type" | "pain" | "comment";
const DETAIL: Step[] = ["where", "type", "pain", "comment"];

/**
 * How did the exercise feel? "Kändes bra" is the default (green, at the bottom, one tap).
 * "Kändes obekvämt eller gjorde ont" goes on, one question per screen: where, how, how much, a note to the physio.
 * Every step but the note can be skipped. A pain of 1 or more is saved as "Gjorde ont", otherwise "Kändes obekvämt".
 */
export function ExerciseCheck({ exerciseName, exercise, value, painLimit, onDone, onExit, onClose }: ExerciseCheckProps) {
  const [step, setStep] = useState<Step>("feel");
  const [draft, setDraft] = useState<ExerciseCheckValue>(value);
  const set = (changes: Partial<ExerciseCheckValue>) => setDraft((d) => ({ ...d, ...changes }));
  const at = DETAIL.indexOf(step);
  const next = () => setStep(DETAIL[at + 1]);
  const back = () => (step === "feel" ? onExit() : setStep(at === 0 ? "feel" : DETAIL[at - 1]));
  const finish = () => onDone({ ...draft, feel: draft.pain ? "Gjorde ont" : "Kändes obekvämt", comment: draft.comment.trim() });
  const common = { eyebrow: exerciseName, onBack: back, onClose, step: at + 1, total: step === "feel" ? 0 : DETAIL.length };

  /** Nästa at the bottom; "Hoppa över" sits small in the header (`onSkip`). */
  const nextButton = (
    <Button variant="default" size="xl" className="w-full" onClick={next}>
      Nästa
    </Button>
  );
  const skip = (clear: Partial<ExerciseCheckValue>) => () => (set(clear), next());

  if (step === "feel")
    return (
      <StepScreen
        key={step}
        {...common}
        title={`Hur kändes ${exerciseName.toLowerCase()}?`}
        description="Om något kändes fel eller gjorde ont kan du visa var och hur, så ser Erik det."
        hero={
          exercise && (
            <div className="flex size-full max-h-80 min-h-28 flex-col overflow-hidden rounded-[18px]">
              <ExerciseMedia exercise={exercise} compact fill />
            </div>
          )
        }
        footer={
          <>
            <Button className="min-h-13 w-full" onClick={() => setStep("where")}>
              <SmileySadIcon weight="duotone" className="size-6 text-danger" /> Kändes obekvämt eller gjorde ont
            </Button>
            <Button variant="default" size="xl" className="w-full" onClick={() => onDone({ ...EMPTY_CHECK, feel: "Kändes bra" })}>
              <SmileyIcon weight="bold" className="size-6" /> Kändes bra
            </Button>
          </>
        }>
      </StepScreen>
    );

  if (step === "where")
    return (
      <StepScreen key={step} {...common} title="Var kändes det?" footer={nextButton} onSkip={skip({ area: [] })}>
        <PainPicker part="area" area={draft.area} type={draft.type} onChange={(v) => set(v)} />
      </StepScreen>
    );

  if (step === "type")
    return (
      <StepScreen key={step} {...common} title="Hur kändes det?" footer={nextButton} onSkip={skip({ type: [] })}>
        <PainPicker part="type" area={draft.area} type={draft.type} onChange={(v) => set(v)} />
      </StepScreen>
    );

  if (step === "pain")
    return (
      <StepScreen key={step} {...common} title="Hur ont gjorde det?" description="0 = ingen smärta, 10 = värsta tänkbara." footer={nextButton} onSkip={skip({ pain: null })} hero={<PainValue value={draft.pain} />} answersLow>
        <VasScale value={draft.pain} onChange={(pain) => set({ pain })} hideLabel />
        <PainLimitNote pain={draft.pain} limit={painLimit} />
      </StepScreen>
    );

  return (
    <StepScreen
      key={step}
      {...common}
      title="Vill du berätta något för Erik?"
      description="Valfritt. Till exempel när det kändes, eller vad du gjorde då."
      footer={
        <Button variant="default" size="xl" className="w-full" onClick={finish}>
          Klar
        </Button>
      }>
      <Textarea aria-label="Kommentar till Erik" placeholder="T.ex. det högg till i knät på sista setet" className="min-h-28" value={draft.comment} onChange={(e) => set({ comment: e.target.value })} />
    </StepScreen>
  );
}
