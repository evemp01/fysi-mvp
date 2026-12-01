import { CalendarBlankIcon, CalendarPlusIcon, ChatCircleIcon, FileTextIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link } from "react-router";
import { InitialsAvatar } from "@/components/common/InitialsAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Patient } from "@/data/types";
import { formatLong, fromKey } from "@/lib/dates";
import { initials } from "@/lib/patient";
import { patientStatus, programWeek } from "@/lib/stats";
import { JournalDialog } from "./JournalDialog";
import { NextVisitDialog } from "./NextVisitDialog";

export function PatientHeaderCard({ patient }: { patient: Patient }) {
  const [journalOpen, setJournalOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [status, tone] = patientStatus(patient);
  return (
    <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_auto]">
      <InitialsAvatar className="size-14 text-[1.1rem]">{initials(patient)}</InitialsAvatar>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[1.6rem]">{patient.name}</h1>
          <Badge variant={tone === "brand" ? "default" : tone}>{status}</Badge>
        </div>
        <p className="text-[.9rem] text-muted-foreground">
          {patient.age} år · {patient.diagnosis}
          {patient.program.items.length > 0 && ` · Vecka ${programWeek(patient)} av ${patient.weeks}`}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[.9rem]">
          <CalendarBlankIcon className="size-4.5 text-muted-foreground" />
          {patient.nextVisit ? (
            <span>
              Återbesök <strong>{formatLong(fromKey(patient.nextVisit))}</strong>
            </span>
          ) : (
            <span className="text-muted-foreground">Inget återbesök bokat</span>
          )}
          <Button variant="link" size="inline-sm" className="min-h-9" onClick={() => setVisitOpen(true)}>
            {patient.nextVisit ? (
              <>
                <PencilSimpleIcon className="size-3.5" /> Ändra
              </>
            ) : (
              <>
                <CalendarPlusIcon className="size-4" /> Boka återbesök
              </>
            )}
          </Button>
        </div>
      </div>
      <div className="col-span-full flex flex-wrap gap-2 md:col-span-1">
        <Button asChild size="sm">
          <Link to="messages">
            <ChatCircleIcon className="size-4.5" />
            Meddelande
          </Link>
        </Button>
        <Button size="sm" onClick={() => setJournalOpen(true)}>
          <FileTextIcon className="size-4.5" />
          Exportera till journal
        </Button>
        <Button asChild size="sm" variant="default">
          <Link to="program">
            <PencilSimpleIcon className="size-4.5" />
            Justera program
          </Link>
        </Button>
      </div>
      {journalOpen && <JournalDialog patient={patient} onClose={() => setJournalOpen(false)} />}
      {visitOpen && <NextVisitDialog patient={patient} onClose={() => setVisitOpen(false)} />}
    </Card>
  );
}
