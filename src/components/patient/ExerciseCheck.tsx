import { useState } from "react";
import { ChoiceButton } from "@/components/common/ChoiceButton";
import { StepScreen } from "@/components/common/StepScreen";
import { PainLimitNote } from "@/components/pain/PainLimitNote";
import { PainPicker } from "@/components/pain/PainPicker";
import { VasScale } from "@/components/pain/VasScale";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_CHECK, FEELS, type ExerciseCheckValue } from "@/lib/pain";

interface ExerciseCheckProps {
  exerciseName: string;
  value: ExerciseCheckValue;
  painLimit: number;
  /** Finished (also right away after "Kändes bra"). */
  onDone: (value: ExerciseCheckValue) => void;
  /** "Tillbaka" on the first question. */
  onExit: () => void;
}

type Step = "feel" | "pain" | "where" | "comment";
const DETAIL: Step[] = ["pain", "where", "comment"];

/**
 * How did the exercise feel? One question per screen. "Kändes bra" is one tap; "Kändes obekvämt" or
 * "Gjorde ont" goes on to how much, where and how, and a note to the physio – each skippable.
 */
export function ExerciseCheck({ exerciseName, value, painLimit, onDone, onExit }: ExerciseCheckProps) {
  const [step, setStep] = useState<Step>("feel");
  const [draft, setDraft] = useState<ExerciseCheckValue>(value);
  const set = (changes: Partial<ExerciseCheckValue>) => setDraft((d) => ({ ...d, ...changes }));
  const detailIndex = DETAIL.indexOf(step);
  const next = () => (step === "pain" && !draft.pain ? setStep("comment") : setStep(DETAIL[detailIndex + 1]));
  const back = () => {
    if (step === "feel") return onExit();
    if (step === "comment" && !draft.pain) return setStep("pain");
    setStep(detailIndex === 0 ? "feel" : DETAIL[detailIndex - 1]);
  };
  const common = { eyebrow: exerciseName, onBack: back, step: detailIndex + 1, total: step === "feel" ? 0 : DETAIL.length };

  if (step === "feel")
    return (
      <StepScreen key={step} {...common} title={`Hur kändes ${exerciseName.toLowerCase()}?`}>
        <div className="grid gap-2.5">
          {FEELS.map(({ feel, description, icon: Icon, className }) => (
            <ChoiceButton
              key={feel}
              icon={<Icon weight="duotone" className={className} />}
              title={feel}
              description={description}
              selected={draft.feel === feel}
              onClick={() => {
                if (feel === "Kändes bra") return onDone({ ...EMPTY_CHECK, feel });
                set({ feel });
                setStep("pain");
              }}
            />
          ))}
        </div>
      </StepScreen>
    );

  if (step === "pain")
    return (
      <StepScreen
        {...common}
        title="Hur ont gjorde det?"
        description="0 = ingen smärta, 10 = värsta tänkbara."
        footer={
          <>
            <Button className="w-full" onClick={() => (set({ pain: null, area: [], type: [] }), setStep("comment"))}>
              Hoppa över
            </Button>
            <Button variant="default" size="xl" className="w-full" disabled={draft.pain == null} onClick={next}>
              Nästa
            </Button>
          </>
        }>
        <div>
          <VasScale value={draft.pain} onChange={(pain) => set(pain ? { pain } : { pain, area: [], type: [] })} />
        </div>
        <PainLimitNote pain={draft.pain} limit={painLimit} />
      </StepScreen>
    );

  if (step === "where")
    return (
      <StepScreen
        {...common}
        title="Var och hur gjorde det ont?"
        footer={
          <>
            <Button className="w-full" onClick={() => (set({ area: [], type: [] }), setStep("comment"))}>
              Hoppa över
            </Button>
            <Button variant="default" size="xl" className="w-full" onClick={next}>
              Nästa
            </Button>
          </>
        }>
        <PainPicker area={draft.area} type={draft.type} onChange={(v) => set(v)} />
      </StepScreen>
    );

  return (
    <StepScreen
      {...common}
      title="Vill du berätta mer för Erik?"
      description="Valfritt. Till exempel när det kändes, eller vad du gjorde då."
      footer={
        <Button variant="default" size="xl" className="w-full" onClick={() => onDone({ ...draft, comment: draft.comment.trim() })}>
          Klar
        </Button>
      }>
      <Textarea aria-label="Kommentar till Erik" placeholder="T.ex. det högg till i knät på sista setet" className="min-h-28" value={draft.comment} onChange={(e) => set({ comment: e.target.value })} />
    </StepScreen>
  );
}
