import { CalendarBlankIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { sv } from "react-day-picker/locale";
import { PainChart } from "@/components/charts/PainChart";
import { SheetDialog } from "@/components/common/Sheet";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Patient } from "@/data/types";
import { TODAY, addDays, formatShort, fromKey, toKey } from "@/lib/dates";
import { painInfo } from "@/lib/stats";

type Preset = "14" | "28" | "all";

/** Pain chart in a big dialog, with a date range picked from presets or a calendar. */
export function PainChartDialog({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const series = painInfo(patient)?.series ?? [];
  // Earliest day worth showing: program start or first pain report, whichever comes first.
  const first = [patient.since, series[0]?.date].filter((d): d is string => !!d).sort()[0];
  const earliest = first ? fromKey(first) : addDays(TODAY, -28);

  const presetRange = (p: Preset): { from: Date; to: Date } => ({ from: p === "all" ? earliest : addDays(TODAY, -Number(p)), to: TODAY });
  const [preset, setPreset] = useState<Preset | "">("28");
  const [range, setRange] = useState<{ from: Date; to: Date }>(() => presetRange("28"));
  const [picking, setPicking] = useState<DateRange | undefined>();
  const [open, setOpen] = useState(false);

  const from = toKey(range.from),
    to = toKey(range.to);
  const shown = series.filter((l) => l.date >= from && l.date <= to);
  const avg = shown.length ? shown.reduce((s, l) => s + l.pain, 0) / shown.length : null;
  const over = shown.filter((l) => l.pain > patient.painLimit).length;

  const choosePreset = (p: Preset) => {
    setPreset(p);
    setRange(presetRange(p));
  };

  /** First click starts a new range, second click ends it (either order). Never extends the old range. */
  const pick = (_: DateRange | undefined, day: Date) => {
    if (!picking?.from) return setPicking({ from: day, to: undefined });
    const [start, end] = picking.from <= day ? [picking.from, day] : [day, picking.from];
    setRange({ from: start, to: end });
    setPreset("");
    setPicking(undefined);
    setOpen(false);
  };

  return (
    <SheetDialog open onClose={onClose} title="Smärta (VAS 0–10)" className="max-w-240 sm:max-w-240">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup type="single" spacing={1} aria-label="Period" value={preset} onValueChange={(v) => v && choosePreset(v as Preset)} className="grid grid-cols-3 gap-1 rounded-[14px] border bg-background p-1">
          <ToggleGroupItem variant="seg" size="seg" value="14">
            14 dagar
          </ToggleGroupItem>
          <ToggleGroupItem variant="seg" size="seg" value="28">
            28 dagar
          </ToggleGroupItem>
          <ToggleGroupItem variant="seg" size="seg" value="all">
            Hela tiden
          </ToggleGroupItem>
        </ToggleGroup>
        <Popover
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            setPicking(undefined);
          }}
        >
          <PopoverTrigger asChild>
            <Button aria-label="Välj period i kalendern">
              <CalendarBlankIcon className="size-5" />
              {formatShort(range.from)} – {formatShort(range.to)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              className="[--cell-size:--spacing(9)]"
              locale={sv}
              numberOfMonths={2}
              defaultMonth={addDays(range.to, -31)}
              selected={picking ?? range}
              onSelect={pick}
              disabled={{ after: TODAY }}
              startMonth={earliest}
              endMonth={TODAY}
            />
            <p className="px-3 pb-3 text-[.88rem] text-muted-foreground">{picking?.from ? "Välj slutdatum." : "Välj startdatum."}</p>
          </PopoverContent>
        </Popover>
      </div>

      <PainChart patient={patient} from={from} to={to} className="h-80" />

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[.95rem]">
        <span className="text-muted-foreground">
          <span className="mr-1.5 inline-block w-4 border-t-2 border-dashed border-warning align-middle" />
          Smärtgräns {patient.painLimit}/10
        </span>
        <span>
          {shown.length ? (
            <>
              {shown.length} {shown.length === 1 ? "skattning" : "skattningar"} · snitt <strong>{avg!.toFixed(1).replace(".", ",")}</strong> · högst <strong>{Math.max(...shown.map((l) => l.pain))}</strong>
              {over > 0 && (
                <>
                  {" "}
                  · <strong className="text-danger">{over}</strong> över gränsen
                </>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">Inga smärtskattningar den här perioden.</span>
          )}
        </span>
      </div>
    </SheetDialog>
  );
}
