/** Pain for one exercise: how much (0–10) and, if it hurts, where and how. */
export interface ExercisePainValue {
  pain: number | null;
  area: string[];
  type: string[];
}

export const NO_PAIN: ExercisePainValue = { pain: null, area: [], type: [] };
