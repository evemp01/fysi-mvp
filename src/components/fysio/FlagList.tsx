import { CaretRightIcon, FlagIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { ScrollList } from "@/components/common/ScrollList";
import { SheetDialog } from "@/components/common/Sheet";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import type { Patient } from "@/data/types";
import { capitalize, formatLong, formatShort, fromKey } from "@/lib/dates";
import { spotText, spotWhen, spotsOf } from "@/lib/pain";
import { doseText, flags, type FlagEntry } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useExercises } from "@/state/app-context";

/** "2 set × 8 rep", or "3 set (10, 8 och 6 rep)" when the sets differ. */
const doneText = (sets: number[], unit: string) => {
  if (!sets.length) return "Hoppade över övningen";
  if (sets.every((n) => n === sets[0])) return `${sets.length} set × ${sets[0]} ${unit}`;
  return `${sets.length} set (${sets.slice(0, -1).join(", ")} och ${sets[sets.length - 1]} ${unit})`;
};

const flagTone = (f: FlagEntry) => (f.flag === "Gjorde ont" ? "danger" : "warning");

/** Flags and comments from the patient's logs, last 3 weeks. Shows 3 rows, then scrolls. Each row opens the full text. */
export function FlagList({ patient }: { patient: Patient }) {
  const { getExercise } = useExercises();
  const [open, setOpen] = useState<FlagEntry | null>(null);
  const list = flags(patient);
  if (!list.length)
    return (
      <Empty className="p-5">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FlagIcon />
          </EmptyMedia>
          <EmptyDescription>Inget flaggat. {patient.firstName} har inte markerat att något känts konstigt.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <>
      <ScrollList maxItems={3}>
        <ItemGroup className="gap-2">
          {list.map((f, i) => (
            <Item key={i} asChild size="sm" className={cn("cursor-pointer text-left transition-[filter] hover:brightness-95", f.flag ? (flagTone(f) === "danger" ? "bg-danger-soft" : "bg-warning-soft") : "bg-background hover:bg-muted")}>
              <button type="button" onClick={() => setOpen(f)}>
                <ItemContent className="min-w-0">
                  <ItemTitle className="flex-wrap">
                    {formatShort(fromKey(f.date))}
                    <span className="font-normal">{f.exerciseId ? getExercise(f.exerciseId)?.name : "Om passet"}</span>
                    {f.flag && <Badge variant={flagTone(f)}>{f.flag}</Badge>}
                  </ItemTitle>
                  {f.comment && <ItemDescription className="line-clamp-2 text-foreground">”{f.comment}”</ItemDescription>}
                </ItemContent>
                <ItemActions>
                  <CaretRightIcon className="size-4.5 text-muted-foreground" />
                </ItemActions>
              </button>
            </Item>
          ))}
        </ItemGroup>
      </ScrollList>
      {open && <FlagDialog patient={patient} entry={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Full comment plus the rest of that session, so the physio sees it in context. */
function FlagDialog({ patient, entry, onClose }: { patient: Patient; entry: FlagEntry; onClose: () => void }) {
  const { getExercise } = useExercises();
  const log = patient.logs.find((l) => l.id === entry.logId);
  const exercise = entry.exerciseId ? getExercise(entry.exerciseId) : undefined;
  const item = entry.exerciseId ? patient.program.items.find((it) => it.exerciseId === entry.exerciseId) : undefined;
  const result = entry.exerciseId ? log?.items[entry.exerciseId] : undefined;
  const unit = exercise?.unit === "sek" ? "sek" : "rep";
  return (
    <SheetDialog open onClose={onClose} title={exercise?.name ?? "Om passet"}>
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        {capitalize(formatLong(fromKey(entry.date)))}
        {entry.flag && <Badge variant={flagTone(entry)}>{entry.flag}</Badge>}
      </div>
      {entry.comment ? <blockquote className="rounded-[14px] bg-card px-4 py-3 text-[1.05rem] whitespace-pre-wrap">”{entry.comment}”</blockquote> : <p className="text-muted-foreground">{patient.firstName} skrev ingen kommentar.</p>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[.95rem]">
        {result && (
          <>
            <dt className="text-muted-foreground">Gjorde</dt>
            <dd>{doneText(result.sets, unit)}</dd>
          </>
        )}
        {item && (
          <>
            <dt className="text-muted-foreground">Ordinerat</dt>
            <dd>{doseText(item, exercise)}</dd>
          </>
        )}
        {result && (result.pain != null || result.area?.length || result.type?.length) ? (
          <>
            {/* What the patient said right after this exercise: how much, and where and how, place by place. */}
            <dt className="text-muted-foreground">Smärta i övningen</dt>
            <dd>
              {[result.pain != null && `${result.pain}/10`, ...spotsOf({ area: result.area ?? [], type: result.type ?? [], spots: result.spots }).map((s) => spotText(s).toLowerCase())].filter(Boolean).join("; ")}
            </dd>
          </>
        ) : null}
        {log?.pain != null && (
          <>
            <dt className="text-muted-foreground">Smärta efter passet</dt>
            <dd>
              {log.pain}/10
              {spotsOf(log).map((s) => `; ${spotText(s).toLowerCase()} (${spotWhen(s, (id) => getExercise(id)?.name).toLowerCase()})`)}
            </dd>
          </>
        )}
        {log?.effort && (
          <>
            <dt className="text-muted-foreground">Ansträngning</dt>
            <dd>{log.effort}</dd>
          </>
        )}
      </dl>
    </SheetDialog>
  );
}
