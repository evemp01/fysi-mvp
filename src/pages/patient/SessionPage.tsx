import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { LogSession } from "@/components/patient/LogSession";
import { RunSession, type SessionChecks, type SessionResult } from "@/components/patient/RunSession";
import { cn } from "@/lib/utils";
import { usePatient } from "@/state/app-context";

/**
 * Guided session and then its log, on one page. Both stay mounted, so "Tillbaka" from the log's first
 * question goes back into the session with everything kept, and forward again keeps the answers.
 */
export function SessionPage() {
  const patient = usePatient(useParams().patientId);
  const navigate = useNavigate();
  const toToday = () => navigate("..", { relative: "path" });
  const [result, setResult] = useState<{ done: SessionResult; checks: SessionChecks } | null>(null);
  const [phase, setPhase] = useState<"run" | "log">("run");

  return (
    <>
      <div className={cn("min-h-0 flex-1 flex-col", phase === "run" ? "flex" : "hidden")}>
        <RunSession
          patient={patient}
          onClose={toToday}
          onLog={(done, checks) => {
            setResult({ done, checks });
            setPhase("log");
          }}
          onAsk={(name) => navigate("../chat", { relative: "path", replace: true, state: { prefill: `Fråga om ${name.toLowerCase()}: ` } })}
        />
      </div>
      {result && (
        <div className={cn("min-h-0 flex-1 flex-col", phase === "log" ? "flex" : "hidden")}>
          <LogSession patient={patient} fromRun={result.done} fromRunChecks={result.checks} onBackToSession={() => setPhase("run")} onClose={toToday} />
        </div>
      )}
    </>
  );
}
