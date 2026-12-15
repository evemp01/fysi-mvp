import { ChatCircleIcon } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ThemeField, TextSizeField } from "@/components/common/AppearanceFields";
import { isThemeChoice, type ThemeChoice } from "@/lib/theme";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { TODAY, capitalize, formatLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { TEXT_SIZES, useApp } from "@/state/app-context";

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Sample of the physio view for the preview. */
function PhysioPreview() {
  return (
    <>
      <div className="leading-tight">
        <p className="text-[1.15rem] font-extrabold">God morgon, Erik</p>
        <p className="text-[.85rem] text-muted-foreground">{capitalize(formatLong(TODAY))}</p>
      </div>
      <Item variant="card" size="sm">
        <ItemMedia variant="icon" className="bg-warning-soft text-warning-foreground">
          <ChatCircleIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Anna väntar på svar</ItemTitle>
          <ItemDescription>Svara senast i morgon kl 16.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm">Svara</Button>
        </ItemActions>
      </Item>
      <div className="flex flex-wrap gap-2">
        <Badge variant="success">På spår</Badge>
        <Badge variant="danger">Över smärtgräns</Badge>
        <Badge variant="info">På plats</Badge>
      </div>
    </>
  );
}

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the preview shows. Defaults to a sample of the physio view. */
  preview?: ReactNode;
}

/** Text size and theme. Changes show in a preview first and only apply on "Spara". */
export function SettingsDialog({ open, onOpenChange, preview }: SettingsDialogProps) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent showCloseButton={!saving} className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        {/* Content unmounts when the dialog closes, so the drafts start from the saved values on every open. */}
        <SettingsForm saving={saving} setSaving={setSaving} preview={preview} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

interface SettingsFormProps {
  saving: boolean;
  setSaving: (saving: boolean) => void;
  preview?: ReactNode;
  onDone: () => void;
}

function SettingsForm({ saving, setSaving, preview = <PhysioPreview />, onDone }: SettingsFormProps) {
  const { textSize, setTextSize } = useApp();
  const { theme = "system", systemTheme, setTheme } = useTheme();
  const [size, setSize] = useState(textSize);
  const [themeDraft, setThemeDraft] = useState<ThemeChoice>(isThemeChoice(theme) ? theme : "system");

  const previewScheme = themeDraft === "system" ? (systemTheme ?? "light") : themeDraft;
  // The whole UI is sized in rem, so zooming the preview by new/current root size shows the real result.
  const zoom = parseFloat(TEXT_SIZES[size].value) / parseFloat(TEXT_SIZES[textSize].value);

  async function save() {
    setSaving(true);
    await nextFrame(); // paint the spinner before the whole page re-lays out
    setTheme(themeDraft);
    setTextSize(size);
    await nextFrame(); // the new root size is applied and laid out...
    await nextFrame(); // ...and painted
    setSaving(false);
    onDone();
    toast.success("Inställningarna är sparade");
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Inställningar</DialogTitle>
        <DialogDescription>Anpassa appen så att den känns rätt för dig.</DialogDescription>
      </DialogHeader>

      <ThemeField value={themeDraft} onChange={setThemeDraft} disabled={saving} />
      <TextSizeField id="settings-text-size" value={size} onChange={setSize} disabled={saving} description="Gäller hela appen, både patientappen och fysioterapeutens vy." />

      <FieldSet>
        <FieldLegend>Förhandsvisning</FieldLegend>
        <FieldDescription>Så här ser appen ut med dina val. Inget ändras förrän du sparar.</FieldDescription>
        {/* color-scheme drives the light-dark() palette; the class covers shadcn's dark: variants. */}
        <div className={cn("overflow-hidden rounded-[14px] border", previewScheme === "dark" && "dark")} style={{ colorScheme: previewScheme }}>
          <div inert className="grid gap-3 bg-background p-3.5 text-foreground" style={{ zoom }}>
            {preview}
          </div>
        </div>
      </FieldSet>

      <DialogFooter>
        <DialogClose asChild>
          <Button disabled={saving}>Avbryt</Button>
        </DialogClose>
        <Button variant="default" onClick={save} disabled={saving}>
          {saving && <Spinner />}
          {saving ? "Sparar…" : "Spara"}
        </Button>
      </DialogFooter>
    </>
  );
}
