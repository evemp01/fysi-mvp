import { CalendarPlusIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { formatShort, fromKey } from "@/lib/dates";
import { useApp } from "@/state/app-context";
import { NextVisitDialog } from "./NextVisitDialog";

/** Booked calls and return visits. */
export function UpcomingVisits() {
  const { state } = useApp();
  const patients = state.order.map((id) => state.patients[id]);
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ItemGroup className="gap-2">
      {patients
        .filter((p) => p.booking)
        .map((p) => (
          <Item key={`call-${p.id}`} role="listitem" variant="outline" size="sm">
            <ItemMedia>
              <Badge variant="danger" dot={false} className="min-w-[4.5em]">
                Telefon
              </Badge>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{p.name}</ItemTitle>
              <ItemDescription>{p.booking}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      {patients
        .filter((p): p is typeof p & { nextVisit: string } => !!p.nextVisit)
        .sort((a, b) => (a.nextVisit < b.nextVisit ? -1 : 1))
        .map((p) => (
          <Item key={p.id} role="listitem" variant="outline" size="sm">
            <ItemMedia>
              <Badge dot={false} className="min-w-[4.5em]">
                {formatShort(fromKey(p.nextVisit))}
              </Badge>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{p.name}</ItemTitle>
              <ItemDescription>Återbesök på plats</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button size="icon-sm" variant="outline" aria-label={`Ändra återbesöket för ${p.firstName}`} title="Ändra datum" onClick={() => setEditing(p.id)}>
                <PencilSimpleIcon />
              </Button>
            </ItemActions>
          </Item>
        ))}
      {patients
        .filter((p) => !p.nextVisit)
        .map((p) => (
          <Item key={`none-${p.id}`} role="listitem" variant="outline" size="sm" className="border-dashed">
            <ItemMedia>
              <Badge variant="outline" dot={false} className="min-w-[4.5em] text-muted-foreground">
                Ej bokat
              </Badge>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{p.name}</ItemTitle>
              <ItemDescription>Inget återbesök bokat</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button size="sm" onClick={() => setEditing(p.id)}>
                <CalendarPlusIcon className="size-4" /> Boka
              </Button>
            </ItemActions>
          </Item>
        ))}
      {editing && <NextVisitDialog patient={state.patients[editing]} onClose={() => setEditing(null)} />}
    </ItemGroup>
  );
}
