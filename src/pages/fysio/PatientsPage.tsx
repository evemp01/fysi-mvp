import { UserPlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AddPatientDialog } from "@/components/fysio/AddPatientDialog";
import { PatientTable } from "@/components/fysio/PatientTable";
import { Button } from "@/components/ui/button";

export function PatientsPage() {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Patienter</h1>
        <Button variant="default" onClick={() => setAdding(true)}>
          <UserPlusIcon className="size-4.5" />
          Ny patient
        </Button>
      </div>
      <PatientTable />
      {adding && <AddPatientDialog onClose={() => setAdding(false)} />}
    </>
  );
}
