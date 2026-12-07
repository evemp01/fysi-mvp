import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { THEMES, type ThemeChoice } from "@/lib/theme";
import { TEXT_SIZES } from "@/state/app-context";

/** Light, dark or follow the device. */
export function ThemeField({ value, onChange, disabled }: { value: ThemeChoice; onChange: (v: ThemeChoice) => void; disabled?: boolean }) {
  return (
    <FieldSet disabled={disabled}>
      <FieldLegend>Tema</FieldLegend>
      <ToggleGroup
        type="single"
        spacing={1}
        aria-label="Tema"
        value={value}
        onValueChange={(v) => v && onChange(v as ThemeChoice)}
        className="grid w-full grid-cols-3 gap-1 rounded-[14px] border bg-background p-1">
        {THEMES.map(({ value, label, icon: Icon }) => (
          <ToggleGroupItem key={value} variant="seg" size="seg" value={value} className="h-auto flex-col gap-1 py-2 whitespace-nowrap">
            <Icon /> {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}

/** The four text sizes, each option shown in its own size. */
export function TextSizeField({ value, onChange, disabled, id = "text-size", description }: { value: number; onChange: (v: number) => void; disabled?: boolean; id?: string; description?: string }) {
  return (
    <FieldSet disabled={disabled}>
      <FieldLegend>Textstorlek</FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      {/* Container query: four in a row only where there is room (settings dialog), two in the phone frame. */}
      <div className="@container">
      <RadioGroup value={String(value)} onValueChange={(v) => onChange(Number(v))} aria-label="Textstorlek" className="grid-cols-2 @lg:grid-cols-4">
        {TEXT_SIZES.map((s, i) => (
          <FieldLabel key={s.value} htmlFor={`${id}-${i}`}>
            <Field orientation="horizontal">
              <RadioGroupItem value={String(i)} id={`${id}-${i}`} />
              <FieldContent>
                {/* Fixed px so each option shows its own size, whatever is selected. */}
                <span aria-hidden="true" className="leading-none font-extrabold" style={{ fontSize: `${(parseFloat(s.value) / 100) * 22}px` }}>
                  Aa
                </span>
                <FieldTitle className="font-medium">{s.label}</FieldTitle>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      </div>
    </FieldSet>
  );
}
