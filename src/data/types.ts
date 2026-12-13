export type Unit = "rep" | "sek";
export type Effort = "Lätt" | "Lagom" | "Tungt";
/** How an exercise felt, asked right after it (guided session) or in the log. */
export type Feel = "Kändes bra" | "Kändes obekvämt" | "Gjorde ont";
/** The physio's flag: set from `Feel` now ("Kändes obekvämt", "Gjorde ont"); the others remain in older logs. */
export type Flag = "Kändes obekvämt" | "Gjorde ont" | "Flaggad" | "Kändes fel" | "För tungt" | "För lätt";
export type Tone = "brand" | "success" | "warning" | "danger" | "info";

/** Image/video attached to an exercise or a message. Lives in memory only. */
export type MediaItem = { kind: "image"; url: string; name?: string } | { kind: "video"; url: string; name?: string } | { kind: "youtube"; id: string } | { kind: "link"; url: string };

export interface Exercise {
  id: string;
  name: string;
  area: string;
  unit: Unit;
  pose: string;
  steps: string[];
  tip: string;
  why: string;
  avoid: string;
  position: string;
  equipment: string[];
  level: number;
  goals: string[];
  synonyms: string;
  diagnoses: string;
  easier?: string;
  harder?: string;
  tags: string;
  custom?: boolean;
  media?: MediaItem[];
}

export interface ProgramItem {
  exerciseId: string;
  sets: number;
  reps: number;
  note: string;
  /** Patient-specific overrides of the library text. */
  steps?: string[];
  tip?: string;
  media?: MediaItem[];
}

export interface Program {
  /** Training days per week (7 = every day). The patient picks which days. */
  days: number;
  /** Sessions on each training day, e.g. 3 = morning, midday, evening. */
  perDay: number;
  /**
   * Only matters when perDay > 1. true: the sessions are spread over the day (morning, midday, evening),
   * typical early in rehab. false: done back to back in one longer training session.
   */
  spread: boolean;
  /** Sessions per week in total: days × perDay. Stored so stats can use it directly. */
  perWeek: number;
  items: ProgramItem[];
}

export interface ProgramTemplate {
  name: string;
  days: number;
  perDay?: number;
  keywords: string;
  items: { exerciseId: string; sets: number; reps: number }[];
}

export interface PainReport {
  pain: number;
  area: string[];
  type: string[];
  /** Where and how, place by place (`area`/`type` are their union). */
  spots?: PainSpot[];
}

export interface ExerciseResult {
  /** Reps (or seconds) done per set. */
  sets: number[];
  flag: Flag | null;
  comment: string;
  /** How it felt, if the patient answered. */
  feel?: Feel | null;
  /** Pain during this exercise, 0–10, if the patient gave one. */
  pain?: number | null;
  /** Where and how this exercise hurt (body-map regions, pain types), if the patient showed it. */
  area?: string[];
  type?: string[];
  /** The same, place by place (`area`/`type` are their union). */
  spots?: PainSpot[];
}

/** One place that hurts (one or more body-map zones) and how it feels there. */
export interface PainSpot {
  area: string[];
  type: string[];
  /** It hurt during this exercise; left out = after the workout. */
  exerciseId?: string;
}

export interface SessionLog {
  id: string;
  date: string;
  items: Record<string, ExerciseResult>;
  pain: number | null;
  /** All places and pain types of the session (the union of `spots`; older logs have only these). */
  area: string[];
  type: string[];
  /** Where and how, place by place, so the physio sees which feeling belongs to which place. */
  spots?: PainSpot[];
  note: string;
  effort: Effort | null;
}

export interface Message {
  from: "patient" | "physio";
  text: string;
  time: number;
  media?: MediaItem[];
  pain?: PainReport | null;
}

export interface Note {
  text: string;
  time: number;
}

export interface Reminder {
  on: boolean;
  time: string;
  days: number[];
}

export interface Patient {
  id: string;
  name: string;
  firstName: string;
  age: number;
  diagnosis: string;
  /** Next return visit (date key), or null when none is booked. */
  nextVisit: string | null;
  since: string | null;
  weeks: number;
  painLimit: number;
  program: Program;
  logs: SessionLog[];
  messages: Message[];
  unread: number;
  seenByPatient: boolean;
  booking: string | null;
  physioNotes: Note[];
  patientNotes: Record<string, Note[]>;
  reminder: Reminder;
}
