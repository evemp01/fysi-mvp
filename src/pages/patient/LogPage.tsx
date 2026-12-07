import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { LogSession } from "@/components/patient/LogSession";
import type { SessionResult } from "@/components/patient/RunSession";
import { usePatient } from "@/state/app-context";

/** Log a session (new, from a guided session, or ?id= to edit one) as its own page. */
export function LogPage() {
  const patient = usePatient(useParams().patientId);
  const navigate = useNavigate();
  const logId = useSearchParams()[0].get("id") ?? undefined;
  const fromRun = (useLocation().state as { fromRun?: SessionResult } | null)?.fromRun;
  return <LogSession key={logId ?? "new"} patient={patient} logId={logId} fromRun={fromRun} onClose={() => navigate("..", { relative: "path" })} />;
}
