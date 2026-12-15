import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { SheetDialog } from "@/components/common/Sheet";
import { PainPicker } from "@/components/pain/PainPicker";
import { PainSpotList } from "@/components/pain/PainSpotList";
import { VasScale } from "@/components/pain/VasScale";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PainReport, PainSpot } from "@/data/types";
import { hasContent, mergeSpots } from "@/lib/pain";

/** The place being added (index -1) or changed. */
interface SpotEdit {
  index: number;
  spot: PainSpot;
}

/** Describe pain (VAS, then where and how, one place at a time) to attach to a message. */
export function PainReportDialog({ onClose, onAttach }: { onClose: () => void; onAttach: (report: PainReport) => void }) {
  const [pain, setPain] = useState<number | null>(null);
  const [spots, setSpots] = useState<PainSpot[]>([]);
  const [edit, setEdit] = useState<SpotEdit | null>(null);
  // With no place yet, the first one is open right away.
  const current = edit ?? (spots.length ? null : { index: -1, spot: { area: [], type: [] } });

  const saveSpot = (e: SpotEdit) => {
    if (hasContent(e.spot)) setSpots(e.index < 0 ? [...spots, e.spot] : spots.map((s, i) => (i === e.index ? e.spot : s)));
    setEdit(null);
  };
  const attach = () => {
    if (pain == null) return;
    // A place still open counts too, so nothing chosen is lost.
    const all = (pain ? [...spots.filter((_, i) => i !== current?.index), ...(current && hasContent(current.spot) ? [current.spot] : [])] : []).filter(hasContent);
    onAttach({ pain, ...mergeSpots(all), spots: all });
  };

  return (
    <SheetDialog open onClose={onClose} title="Beskriv din smärta">
      <p className="text-muted-foreground">Skickas med ditt meddelande, så att Erik ser hur och var det gör ont utan att du behöver komma in.</p>
      <Card className="p-4">
        <h4>Hur ont har du just nu?</h4>
        <p className="text-[.9rem] text-muted-foreground">0 = ingen smärta, 10 = värsta tänkbara</p>
        <VasScale
          value={pain}
          onChange={(v) => {
            setPain(v);
            if (!v) {
              setSpots([]);
              setEdit(null);
            }
          }}
        />
      </Card>
      {!!pain && (
        <Card className="grid gap-3 p-4">
          {current ? (
            <>
              {/* PainPicker has its own headings (Var gör det ont? / Hur känns det?). */}
              <p className="text-[.9rem] font-bold">{current.index < 0 ? `Ställe ${spots.length + 1}` : "Ändra stället"}: välj var och hur det känns där. Sedan kan du lägga till fler.</p>
              <PainPicker area={current.spot.area} type={current.spot.type} onChange={(v) => setEdit({ ...current, spot: { ...current.spot, ...v } })} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" disabled={!hasContent(current.spot)} onClick={() => saveSpot(current)}>
                  Spara stället
                </Button>
                {spots.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setEdit(null)}>
                    Avbryt
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <h4>Var och hur gör det ont?</h4>
              <PainSpotList spots={spots} onEdit={(index) => setEdit({ index, spot: spots[index] })} onRemove={(index) => setSpots(spots.filter((_, i) => i !== index))} />
              <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setEdit({ index: -1, spot: { area: [], type: [] } })}>
                <PlusIcon className="size-4" weight="bold" /> Lägg till ett ställe
              </Button>
            </>
          )}
        </Card>
      )}
      <Button variant="default" size="xl" className="w-full" disabled={pain == null} onClick={attach}>
        Bifoga till meddelandet
      </Button>
    </SheetDialog>
  );
}
