import { ChatCircleIcon, HouseIcon, TrendUpIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router";
import type { PatientOutletContext } from "@/components/layout/PatientDock";
import { CloseButton } from "@/components/common/CloseButton";
import { PatientSwitcher } from "@/components/layout/PatientSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { initials } from "@/lib/patient";
import { cn } from "@/lib/utils";
import { usePatient } from "@/state/app-context";

const TABS = [
  { to: "", label: "Idag", icon: HouseIcon },
  { to: "progress", label: "Framsteg", icon: TrendUpIcon },
  { to: "chat", label: "Chatt", icon: ChatCircleIcon },
];

/** Phone-sized frame with the patient's bottom navigation. */
export function PatientLayout() {
  const { patientId } = useParams();
  const patient = usePatient(patientId);
  const { pathname } = useLocation();
  const section = pathname.split("/")[3] ?? "";
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  // Guided session and logging are focused pages: their own back button, no greeting or bottom menu.
  const focus = section === "session" || section === "log";
  // The profile is a page you close: a cross instead of the initials, no bottom menu, the header stays while it scrolls.
  const sheet = section === "profile";
  const navigate = useNavigate();
  const title = section === "progress" ? "Dina framsteg" : section === "chat" ? "Chatt" : section === "profile" ? "Din profil" : `Hej ${patient.firstName}!`;
  const lastMessage = patient.messages.at(-1);
  const unread = lastMessage?.from === "physio" && !patient.seenByPatient && section !== "chat";

  return (
    <>
    {/* Demo control, outside the phone frame: which test patient the app shows. */}
    <div className="mx-auto flex max-w-120 items-center justify-end px-3 pt-3 sm:px-0">
      <PatientSwitcher patientId={patient.id} />
    </div>
    {/* Focus pages (session, log) get a fixed-height frame and scroll inside it, so step buttons stay put at the bottom. */}
    <div
      className={cn(
        "mx-auto mt-3 mb-7.5 flex max-w-120 flex-col overflow-clip rounded-[30px] border bg-background max-sm:m-0 max-sm:rounded-none max-sm:border-0",
        focus || sheet ? "h-[min(840px,calc(100svh-110px))] max-sm:h-[calc(100svh-64px)]" : "min-h-[min(840px,calc(100svh-110px))] max-sm:min-h-[calc(100svh-64px)]",
      )}>
      {!focus && (
      <div className="flex items-start justify-between gap-3 px-4.5 pt-4.5 pb-1.5">
        <h1 className="self-center">{title}</h1>
        {sheet ? (
          <CloseButton label="Stäng profilen" onClick={() => navigate(`/patient/${patient.id}`)} />
        ) : (
          <Button asChild variant="ghost" size="icon" className="size-11 flex-none rounded-full p-0">
            <Link to="profile" aria-label="Din profil">
              <Avatar className="size-11 after:hidden">
                <AvatarFallback className="bg-primary font-extrabold text-primary-foreground">{initials(patient)}</AvatarFallback>
              </Avatar>
            </Link>
          </Button>
        )}
      </div>
      )}

      {/* Focus pages fill the frame (flex column) so step screens can keep their buttons at the bottom. */}
      <div className={cn("flex-1 gap-3.5 px-4 pb-4.5", focus ? "flex min-h-0 flex-col overflow-y-auto pt-4.5" : sheet ? "grid min-h-0 content-start overflow-y-auto pt-3" : "grid content-start pt-3")}>
        <Outlet context={{ dock } satisfies PatientOutletContext} />
      </div>

      {/* Sticky bottom: a dock for page actions (PatientDock, e.g. "Skriv till Erik") above the menu. */}
      <div className="sticky bottom-0 z-10">
      <div ref={setDock} className="bg-background/95 px-4 py-2.5 backdrop-blur empty:hidden" />
      {!focus && !sheet && (
      <nav aria-label="Patientmeny" className="grid grid-cols-3 border-t bg-card">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink key={label} to={to} end className={({ isActive }) => cn("group relative grid min-h-16.5 justify-items-center gap-0.5 px-1 pt-2 pb-3 text-[.9rem] font-bold", isActive ? "text-brand" : "text-muted-foreground")}>
            <span className="grid h-8 w-14 place-items-center rounded-full group-aria-[current=page]:bg-brand-muted">
              <Icon className="size-6" />
            </span>
            {label}
            {to === "chat" && unread && (
              <Badge variant="destructive" dot={false} className="absolute top-1 left-[calc(50%+12px)] h-5 min-w-5 bg-[#b23a2d] px-1.5 text-white">
                1
              </Badge>
            )}
          </NavLink>
        ))}
      </nav>
      )}
      </div>
    </div>
    </>
  );
}
