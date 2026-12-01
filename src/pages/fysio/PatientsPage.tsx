import { AddPatientButton } from "@/components/fysio/AddPatientButton";
import { PatientTable } from "@/components/fysio/PatientTable";

export function PatientsPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Patienter</h1>
        <AddPatientButton />
      </div>
      <PatientTable />
    </>
  );
}
