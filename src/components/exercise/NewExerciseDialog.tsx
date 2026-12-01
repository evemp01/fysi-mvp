import { CameraIcon, CheckIcon, ImageIcon, LinkSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { AttachmentGrid } from "@/components/chat/AttachmentGrid";
import { Chip } from "@/components/common/Chip";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Disclosure } from "@/components/common/Disclosure";
import { FileButton } from "@/components/common/FileButton";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import { SheetDialog } from "@/components/common/Sheet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AREAS } from "@/data/exercises";
import type { Exercise, MediaItem, Unit } from "@/data/types";
import { capitalize } from "@/lib/dates";
import { filesToMedia, isTouchDevice, linkToMedia } from "@/lib/media";
import { useApp } from "@/state/app-context";

interface Props {
  /** Edit this custom exercise instead of creating one. */
  editing?: Exercise;
  initialName?: string;
  /** Shown in the intro when the new exercise also goes into a patient's program. */
  forPatient?: string;
  onClose: () => void;
  onSaved: (exercise: Exercise) => void;
}

export function NewExerciseDialog({ editing, initialName = "", forPatient, onClose, onSaved }: Props) {
  const { update } = useApp();
  const [name, setName] = useState(editing?.name ?? initialName);
  const [area, setArea] = useState(editing?.area ?? "Knä & höft");
  const [unit, setUnit] = useState<Unit>(editing?.unit ?? "rep");
  const [keywords, setKeywords] = useState(editing?.synonyms ?? "");
  const [media, setMedia] = useState<MediaItem[]>(editing?.media ?? []);
  const [link, setLink] = useState("");
  const [steps, setSteps] = useState(editing?.steps.join("\n") ?? "");
  const [tip, setTip] = useState(editing?.tip ?? "");
  const [avoid, setAvoid] = useState(editing?.avoid ?? "");
  const [why, setWhy] = useState(editing?.why ?? "");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmNoMedia, setConfirmNoMedia] = useState(false);

  const addFiles = (files: File[]) => {
    const { items, skipped } = filesToMedia(files);
    setMedia((m) => [...m, ...items]);
    toast(`${items.length === 1 ? "1 fil tillagd." : `${items.length} filer tillagda.`}${skipped ? ` ${skipped} hoppades över (fel format eller för stor).` : ""}`);
  };
  const addLink = () => {
    if (!link.trim()) return toast.warning("Klistra in en länk först.");
    const item = linkToMedia(link);
    if (!item) return toast.warning("Länken ska börja med https://");
    setMedia((m) => [...m, item]);
    setLink("");
    toast.success("Videolänken är tillagd.");
  };

  const save = (allowNoMedia = false) => {
    const stepList = steps
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name.trim()) return toast.warning("Skriv ett namn på övningen.");
    if (!stepList.length) return toast.warning("Skriv minst ett steg under Så gör du.");
    if (!media.length && !allowNoMedia) return setConfirmNoMedia(true);
    const exercise: Exercise = {
      id: editing?.id ?? `c${Date.now().toString(36)}`,
      name: capitalize(name.trim()),
      area,
      unit,
      // Own exercises never get the stick figure: it would rarely match. Without media they show "Bild saknas".
      pose: "",
      media,
      steps: stepList,
      tip: tip.trim() || "Rör dig lugnt och kontrollerat.",
      avoid: avoid.trim(),
      why: why.trim(),
      position: "",
      equipment: ["Ingen"],
      level: 1,
      goals: [],
      synonyms: keywords.trim().toLowerCase(),
      diagnoses: "",
      tags: `${name} ${area} ${keywords}`.toLowerCase(),
      custom: true,
    };
    update((d) => void (d.customExercises = [...d.customExercises.filter((x) => x.id !== exercise.id), exercise]));
    onSaved(exercise);
  };

  const requestClose = () => (!editing && (name.trim() || steps.trim() || keywords.trim() || media.length) ? setConfirmDiscard(true) : onClose());

  return (
    <>
      <SheetDialog open onClose={requestClose} title={editing ? "Ändra egen övning" : "Ny egen övning"}>
        <p className="text-[.9rem] text-muted-foreground">
          {editing
            ? "Ändringarna gäller i alla program där övningen används."
            : forPatient
              ? `Övningen läggs till i ${forPatient}s program och sparas i din övningsbank, så att du kan använda den för alla patienter.`
              : "Övningen sparas i din övningsbank och kan användas för alla patienter."}
        </p>

        <Card className="p-4">
          <FieldGroup>
          <Field>
            <FieldLabel htmlFor="nx-name">Namn på övningen *</FieldLabel>
            <Input id="nx-name" autoFocus={!initialName} value={name} placeholder="T.ex. Gång baklänges" onChange={(e) => setName(e.target.value)} />
          </Field>
          <FieldSet>
            <FieldLegend variant="label" className="mb-0">Kroppsdel</FieldLegend>
            <div className="flex flex-wrap gap-1.5">
              {AREAS.map((a) => (
                <Chip key={a} size="md" selected={area === a} onSelect={() => setArea(a)}>
                  {a}
                </Chip>
              ))}
            </div>
          </FieldSet>
          <FieldSet>
            <FieldLegend variant="label" className="mb-0">Mäts i</FieldLegend>
            <SegmentedControl
              className="max-w-80"
              value={unit}
              onChange={setUnit}
              options={[
                { value: "rep", label: "Repetitioner" },
                { value: "sek", label: "Sekunder" },
              ]}
            />
          </FieldSet>
          <Field>
            <FieldLabel htmlFor="nx-keywords">Sökord (valfritt)</FieldLabel>
            <Input id="nx-keywords" value={keywords} placeholder="T.ex. gluteus medius, höftabduktion, höftartros" onChange={(e) => setKeywords(e.target.value)} />
            <FieldDescription>Latinska namn, muskelgrupper, diagnoser eller andra ord som du eller kollegor kan söka på.</FieldDescription>
          </Field>
          </FieldGroup>
        </Card>

        <Card className="grid gap-2.5 p-4">
          <CardHeader className="mb-0">
            <CardTitle className="text-base">
              Bilder och video <span className="text-[.9rem] font-medium text-muted-foreground">(valfritt)</span>
            </CardTitle>
            <CardDescription>Ladda upp en eller flera bilder och videor på en gång. Den första blir omslagsbild.{isTouchDevice() && " Du kan också fota eller filma direkt."}</CardDescription>
          </CardHeader>
          <AttachmentGrid items={media} onRemove={(i) => setMedia(media.filter((_, k) => k !== i))} onMakeCover={(i) => setMedia([media[i], ...media.filter((_, k) => k !== i)])} />
          <div className="flex flex-wrap gap-2">
            {isTouchDevice() && (
              <FileButton primary capture onFiles={addFiles}>
                <CameraIcon className="size-4.5" />
                Fota eller filma
              </FileButton>
            )}
            <FileButton primary={!isTouchDevice()} multiple onFiles={addFiles}>
              <UploadSimpleIcon className="size-4.5" />
              {media.length ? "Lägg till fler" : "Ladda upp bilder eller video"}
            </FileButton>
          </div>
          <Field className="gap-1.5">
            <FieldLabel htmlFor="nx-url" className="text-[.9rem] font-medium text-muted-foreground">
              Länk till YouTube eller annan video
            </FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <LinkSimpleIcon />
              </InputGroupAddon>
              <InputGroupInput id="nx-url" inputMode="url" placeholder="https://youtu.be/…" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLink()} />
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="sm" variant="outline" onClick={addLink}>
                  Lägg till
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </Field>
          {!media.length && (
            <Alert variant="info">
              <ImageIcon />
              <AlertDescription>Utan bild eller video står det &quot;Bild saknas&quot; där bilden skulle ha varit. En egen bild eller video gör övningen lättare att förstå.</AlertDescription>
            </Alert>
          )}
        </Card>

        <Card className="grid gap-2.5 p-4">
          <Field>
            <FieldLabel htmlFor="nx-steps">Så gör du *</FieldLabel>
            <FieldDescription>Ett steg per rad. Skriv som du skulle säga det till patienten.</FieldDescription>
            <Textarea id="nx-steps" autoFocus={!!initialName} placeholder={"Stå med fötterna höftbrett isär.\nGå långsamt bakåt tio steg.\nVänd och gå tillbaka."} value={steps} onChange={(e) => setSteps(e.target.value)} />
          </Field>
          <Disclosure summary="Fler fält (valfritt)" defaultOpen={!!(tip || avoid || why)}>
            <FieldGroup className="mt-1.5 gap-3">
              <TextField id="nx-tip" label="Tänk på" value={tip} onChange={setTip} placeholder="T.ex. Titta framåt, inte ner i golvet" />
              <TextField id="nx-avoid" label="Undvik" value={avoid} onChange={setAvoid} placeholder="T.ex. Släpa inte fötterna" />
              <TextField id="nx-why" label="Varför den här övningen?" value={why} onChange={setWhy} placeholder="T.ex. Tränar balans och koordination" />
            </FieldGroup>
          </Disclosure>
        </Card>

        <Button variant="default" size="xl" className="w-full" onClick={() => save()}>
          <CheckIcon className="size-5" weight="bold" /> {editing ? "Spara ändringarna" : forPatient ? "Spara och lägg till i programmet" : "Spara i övningsbanken"}
        </Button>
        <p className="text-center text-[.9rem] text-muted-foreground">* måste fyllas i</p>
      </SheetDialog>
      <ConfirmDialog open={confirmNoMedia} onOpenChange={setConfirmNoMedia} title="Spara utan bild eller video?" description={'Patienten ser "Bild saknas" i stället för en bild. Du kan lägga till en bild eller video senare genom att ändra övningen.'} confirmLabel="Spara ändå" onConfirm={() => save(true)} cancelLabel="Lägg till bild" />
      <ConfirmDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} title="Kasta övningen?" description="Det du har fyllt i sparas inte." confirmLabel="Kasta övningen" onConfirm={onClose} cancelLabel="Fortsätt redigera" />
    </>
  );
}

function TextField({ id, label, value, onChange, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}
