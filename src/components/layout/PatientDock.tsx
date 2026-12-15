import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router";

/** Outlet context from PatientLayout: the bar just above the bottom menu. */
export type PatientOutletContext = { dock: HTMLElement | null };

/** Renders its children fixed just above the patient's bottom menu, so they stay on screen while scrolling. */
export function PatientDock({ children }: { children: ReactNode }) {
  const { dock } = useOutletContext<PatientOutletContext>();
  return dock ? createPortal(children, dock) : null;
}
