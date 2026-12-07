import { useNavigate, useParams } from "react-router";
import { RunSession } from "@/components/patient/RunSession";
import { usePatient } from "@/state/app-context";

/** Guided session as its own page. Finishing it goes on to the log, pre-filled. */
export function SessionPage() {
  const patient = usePatient(useParams().patientId);
  const navigate = useNavigate();
  const toToday = () => navigate("..", { relative: "path" });
  return (
    <RunSession
      patient={patient}
      onClose={toToday}
      onLog={(fromRun, fromRunChecks) => navigate("../log", { relative: "path", replace: true, state: { fromRun, fromRunChecks } })}
      onAsk={(name) => navigate("../chat", { relative: "path", replace: true, state: { prefill: `Fråga om ${name.toLowerCase()}: ` } })}
    />
  );
}
