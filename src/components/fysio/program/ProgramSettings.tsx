import type { ReactNode } from "react";
import { Disclosure } from "@/components/common/Disclosure";
import { Stepper } from "@/components/common/Stepper";
import { Field, FieldDescription, FieldTitle } from "@/components/ui/field";
import { DEFAULT_PAIN_LIMIT } from "@/data/seed";
import { frequencyText } from "@/lib/stats";
import type { ProgramDraft } from "./types";

const Box = ({ label, children, hint }: { label: string; children: ReactNode; hint: string }) => (
  <Field className="items-start gap-1.5 rounded-[14px] bg-brand-soft p-3 *:w-auto">
    <FieldTitle className="text-[.9rem]">{label}</FieldTitle>
    {children}
    <FieldDescription>{hint}</FieldDescription>
  </Field>
);

/** How often (training days per week × sessions per training day) and how long. The pain limit has a default and sits under "Fler inställningar". */
export function ProgramSettings({ draft, onChange }: { draft: ProgramDraft; onChange: (changes: Partial<ProgramDraft>) => void }) {
  const set = (days: number, perDay: number) => onChange({ days, perDay, perWeek: days * perDay });
  const everyDay = draft.days >= 7;
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3">
      <Field className="col-span-full gap-2 rounded-[14px] bg-brand-soft p-3">
        <FieldTitle className="text-[.9rem]">Hur ofta?</FieldTitle>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div className="grid gap-1">
            <Stepper label="Dagar i veckan" value={draft.days} min={1} max={7} onChange={(days) => set(days, draft.perDay)} />
            <FieldDescription>{everyDay ? "dagar i veckan, alltså varje dag" : draft.days === 1 ? "dag i veckan" : "dagar i veckan"}</FieldDescription>
          </div>
          <div className="grid gap-1">
            <Stepper label="Pass per träningsdag" value={draft.perDay} min={1} max={4} onChange={(perDay) => set(draft.days, perDay)} />
            <FieldDescription>{draft.perDay === 1 ? "pass per träningsdag" : "pass per träningsdag, med några timmars mellanrum"}</FieldDescription>
          </div>
        </div>
        <FieldDescription className="text-foreground">
          <strong>{frequencyText(draft)}</strong>
          {draft.perDay > 1 && ` (${draft.perWeek} pass totalt)`}.{!everyDay && " Patienten väljer själv vilka dagar."}
        </FieldDescription>
      </Field>
      <Box label="Programlängd" hint="veckor">
        <Stepper label="Programlängd" value={draft.weeks} min={1} max={26} onChange={(weeks) => onChange({ weeks })} />
      </Box>
      <div className="col-span-full">
        <Disclosure summary={`Fler inställningar (smärtgräns ${draft.painLimit} av 10)`}>
          <Field className="items-start gap-1.5 rounded-[14px] bg-brand-soft p-3 *:w-auto">
            <FieldTitle className="text-[.9rem]">Smärtgräns</FieldTitle>
            <Stepper label="Smärtgräns" value={draft.painLimit} min={1} max={10} onChange={(painLimit) => onChange({ painLimit })} />
            <FieldDescription>
              av 10 på VAS. Du får en varning om patienten rapporterar mer smärta än så här. Lite smärta under träning är ofta okej, så länge den har gått tillbaka till morgonen efter.
              {draft.painLimit !== DEFAULT_PAIN_LIMIT && ` Förinställt är ${DEFAULT_PAIN_LIMIT}.`}
            </FieldDescription>
          </Field>
        </Disclosure>
      </div>
    </div>
  );
}
