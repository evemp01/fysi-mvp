import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";

export const THEMES = [
  { value: "light", label: "Ljust", icon: SunIcon },
  { value: "dark", label: "Mörkt", icon: MoonIcon },
  { value: "system", label: "Som enheten", icon: DesktopIcon },
] as const;
export type ThemeChoice = (typeof THEMES)[number]["value"];
export const isThemeChoice = (v: string): v is ThemeChoice => THEMES.some((t) => t.value === v);
