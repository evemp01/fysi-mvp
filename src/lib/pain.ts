import { SmileyIcon, SmileyMehIcon, SmileySadIcon } from "@phosphor-icons/react";
import type { Feel, Flag, PainSpot } from "@/data/types";

/** The places of a log, one by one. Older logs without spots count as one place with everything in it. */
export const spotsOf = (x: { area: string[]; type: string[]; spots?: PainSpot[] }): PainSpot[] => x.spots ?? (x.area.length || x.type.length ? [{ area: x.area, type: x.type }] : []);

/** All places and types of the spots together (for overviews that count places and types). */
export const mergeSpots = (spots: PainSpot[]) => ({ area: [...new Set(spots.flatMap((s) => s.area))], type: [...new Set(spots.flatMap((s) => s.type))] });

export const hasContent = (s: PainSpot) => s.area.length > 0 || s.type.length > 0;

/** "Vänster lår, insida: brännande, stelt" */
export const spotText = (s: PainSpot) => [s.area.join(", ") || "Inget ställe valt", s.type.join(", ").toLowerCase()].filter(Boolean).join(": ");

/** When a place in a session log hurt: "Under knäböj" or "Efter passet". */
export const spotWhen = (s: PainSpot, exerciseName: (id: string) => string | undefined) => {
  const name = s.exerciseId && exerciseName(s.exerciseId);
  return name ? `Under ${name.toLowerCase()}` : "Efter passet";
};

/** How one exercise felt and, if it was uncomfortable or hurt, how much, where, how, and what the patient wrote. */
export interface ExerciseCheckValue {
  feel: Feel | null;
  pain: number | null;
  /** Where and how, one place at a time. */
  spots: PainSpot[];
  comment: string;
}

export const EMPTY_CHECK: ExerciseCheckValue = { feel: null, pain: null, spots: [], comment: "" };

/** Uncomfortable or hurt: these are the ones the physio should look at. */
export const needsAttention = (feel: Feel | null | undefined) => feel === "Kändes obekvämt" || feel === "Gjorde ont";

/** The physio's flag for a feel (so flag lists and counts keep working). */
export const flagFor = (feel: Feel | null): Flag | null => (feel === "Gjorde ont" ? "Gjorde ont" : feel === "Kändes obekvämt" ? "Kändes obekvämt" : null);

/** The three answers to "Hur kändes övningen?", with icon and colour. */
export const FEELS: { feel: Feel; description: string; icon: typeof SmileyIcon; className: string }[] = [
  { feel: "Kändes bra", description: "Inga problem", icon: SmileyIcon, className: "text-success" },
  { feel: "Kändes obekvämt", description: "Något kändes fel eller jobbigt", icon: SmileyMehIcon, className: "text-warning-foreground" },
  { feel: "Gjorde ont", description: "Det gjorde ont under övningen", icon: SmileySadIcon, className: "text-danger" },
];
