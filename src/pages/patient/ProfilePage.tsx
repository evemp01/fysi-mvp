import { useTheme } from "next-themes";
import { useParams } from "react-router";
import { ThemeField, TextSizeField } from "@/components/common/AppearanceFields";
import { InitialsAvatar } from "@/components/common/InitialsAvatar";
import { ReminderSettings } from "@/components/patient/ReminderSettings";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { formatShort } from "@/lib/dates";
import { initials } from "@/lib/patient";
import { isThemeChoice } from "@/lib/theme";
import { programEnd, programWeek } from "@/lib/stats";
import { useApp, usePatient } from "@/state/app-context";

/** The patient's own page: who they are, reminders and how the app looks. */
export function ProfilePage() {
  const patient = usePatient(useParams().patientId);
  const { textSize, setTextSize } = useApp();
  const { theme = "system", setTheme } = useTheme();
  const end = programEnd(patient);

  return (
    <>
      <Card>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar className="size-16 after:hidden">
              <AvatarFallback className="bg-primary text-[1.4rem] font-extrabold text-primary-foreground">{initials(patient)}</AvatarFallback>
            </Avatar>
            <div className="grid gap-0.5">
              <h2>{patient.name}</h2>
              <span className="text-[.95rem] text-muted-foreground">{patient.diagnosis}</span>
            </div>
          </div>
          <Item variant="outline" size="sm">
            <ItemMedia>
              <InitialsAvatar>E</InitialsAvatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Erik Lund</ItemTitle>
              <ItemDescription>Din fysioterapeut</ItemDescription>
            </ItemContent>
          </Item>
          {patient.program.items.length > 0 && (
            <p className="text-[.95rem] text-muted-foreground">
              Program vecka {programWeek(patient)} av {patient.weeks}
              {end && `, slutar ${formatShort(end)}`}.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Påminnelser</CardTitle>
        </CardHeader>
        <CardContent>
          <ReminderSettings patient={patient} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Utseende</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <ThemeField value={isThemeChoice(theme) ? theme : "system"} onChange={setTheme} />
          <TextSizeField id="profile-text-size" value={textSize} onChange={setTextSize} />
        </CardContent>
      </Card>
    </>
  );
}
