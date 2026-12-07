import { SmileyIcon, SmileyMehIcon, SmileySadIcon } from "@phosphor-icons/react";
import type { Feel, Flag } from "@/data/types";

/** How one exercise felt and, if it was uncomfortable or hurt, how much, where, how, and what the patient wrote. */
export interface ExerciseCheckValue {
  feel: Feel | null;
  pain: number | null;
  area: string[];
  type: string[];
  comment: string;
}

export const EMPTY_CHECK: ExerciseCheckValue = { feel: null, pain: null, area: [], type: [], comment: "" };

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
