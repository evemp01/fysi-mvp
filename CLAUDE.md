# Fysi MVP

Clickable MVP for user tests: a home-exercise platform for physiotherapy (patient app, physio view). Test feedback is collected in an external Google Form (`src/data/links.ts`), opened in a new tab. Swedish UI. All data is fake mock data in memory.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4 (`@tailwindcss/vite`)
- shadcn/ui (style `radix-nova`, config in `components.json`, components in `src/components/ui/`)
- Always use the latest stable release of packages (no previews/betas).

## UI rule: shadcn first

**Before writing any UI element, check the shadcn registry for a matching component. Do not use plain HTML tags for things shadcn covers.**

- Look it up: `npx shadcn@latest search @shadcn -q "<thing>"` or `npx shadcn@latest view @shadcn/<name>`, or browse https://ui.shadcn.com/docs/components.
- Add it: `npx shadcn@latest add <name>` (never hand-copy component code).
- Use `Button` instead of `<button>`, `Input`/`Textarea`/`Select`/`Switch`/`Checkbox`/`RadioGroup` instead of form tags, `Card` (+ `CardHeader`/`CardTitle`/`CardDescription`/`CardAction`) instead of card divs, `Badge` for tags, `Dialog`/`AlertDialog` for modals, `Tabs`, `Toggle`/`ToggleGroup` for pressable chips and segmented controls, `Table` for tables, `Collapsible` instead of `<details>`, `Progress` for bars, `Avatar` for initials, `sonner` (`toast`, `toast.success`, `toast.warning`, `toast.info`) for toasts.
- Forms: `Field`, `FieldLabel`, `FieldDescription`, `FieldSet`/`FieldLegend`, `FieldGroup`. Inputs with an icon or button inside: `InputGroup`. Joined buttons (− 4 +): `ButtonGroup`.
- Lists of rows (avatar/icon + title + description + action): `Item` (`ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`) inside `ItemGroup`. A whole clickable row is `Item asChild` around a `<button>` or `Link`.
- Callouts and info boxes: `Alert` with a tone variant (`brand`, `success`, `warning`, `danger`, `info`), a Phosphor icon as first child, and `AlertTitle`/`AlertDescription`. Wrap mixed inline content in `AlertDescription` (Alert is a grid).
- Empty states: `Empty` (`EmptyHeader`, `EmptyMedia variant="icon"`, `EmptyTitle`, `EmptyDescription`).
- Chat: `MessageGroup`/`Message`/`MessageHeader`/`MessageFooter` with `Bubble`/`BubbleContent` (variants `hero` for own messages, `card` for the other side), `Attachment*` for picked files, `Marker` for status lines. Keyboard hints: `Kbd`.
- No underlined text links for actions (they read as "more info", not as buttons, per user tests). Use a real `Button` (`outline`, usually `size="sm"`) with a Phosphor icon. The `link` variant is kept only for actual links inside running text.
- Icons: Phosphor (`@phosphor-icons/react`), imported with the `Icon` suffix (`CheckIcon`, `CaretRightIcon`). Use `weight="bold"` for emphasis and `weight="fill"` for filled states; size with Tailwind `size-*`. Never text glyphs (`×`, `+`, `−`, `↑`, `›`): glyphs don't centre.
- If the look must differ, add a variant or size to the component in `src/components/ui/` (as done for `Button`, `Toggle`, `Badge`, `Card`, `Switch`, `Alert`, `Item`, `Bubble`, `Field`, `InputGroup`) rather than bypassing it. Adding with the CLI: answer "no" to overwriting existing files so the customisations stay.
- Plain tags are fine for layout (`div`, `section`, `nav`, headings, text) and for SVG figures/charts.

## Product rules (rehab safety)

- Never push patients to make up missed sessions: each week starts from 0, nothing carries over to the next week (overload risk).
- Frequency is training days per week (`days`, 1–7, the patient picks which) × sessions per training day (`perDay`, 1–4). `perWeek` is stored as `days × perDay`. 7 days = every day. With `perDay` > 1, `spread` (default true) says whether the sessions are spread over the day (early rehab) or done back to back in one training session. For now it only changes texts; logging and adherence are the same.
- Extra sessions may be logged, but 2+ over the plan (on one day over `perDay`, or in a week over `perWeek`) shows a rest warning (`extraSessions` in `lib/stats.ts`).
- How each exercise felt (`ExerciseResult.feel`: Kändes bra / Kändes obekvämt / Gjorde ont) is asked right after the exercise in the guided session (`ExerciseCheck`), or in the log's "Gjorde någon övning ont eller kändes obekvämt?" step. The first screen has "Kändes bra" as the green default button at the bottom and one "Kändes obekvämt eller gjorde ont" button above it; that goes on to where and how, one place at a time (`PainSpotsStep`: Var kändes det? on the body map, Hur kändes det där? with pain types, then the list of places with "Lägg till ett ställe"), Hur ont gjorde det? (0–10), then a note to the physio, each optional (Nästa works without an answer). Pain types end with "Annat" + a text field; it is saved as "Annat: <ord>" in `type`. Pain 1+ is saved as "Gjorde ont", otherwise "Kändes obekvämt"; it sets `flag` (`flagFor`) so the physio's flags keep working. Pain for the whole session (`SessionLog.pain`) is still asked once in the log. Where and how is described the same way (`PainSpotsStep`, saved in `spots` on the log, on each `ExerciseResult` and on a chat `PainReport`, whose sheet does it one place at a time too), pre-filled with one place per exercise marked (`exerciseId` on the spot: shown as "Under <övning>", places without it as "Efter passet", for patient and physio alike). `area`/`type` next to `spots` are the union of the spots; read places with `spotsOf` (`lib/pain.ts`), which also handles older logs without spots. The physio sees the latest per exercise in `CurrentProgramList`, red over the pain limit.
- Adherence is counted per program week (`weekAdherence`): finished weeks only, extra sessions capped at the plan, the current week shown separately. The first week is prorated if the program starts mid-week. Don't reintroduce rolling 14-day adherence.

## Project layout

Frontend-only prototype: all data is mock data in memory, a reload resets it. No backend, no persistence.

- `src/router.tsx` – React Router (hash router, works on GitHub Pages). Routes: `/`, `/patient/:patientId/(progress|chat|profile|session|log)`, `/fysio` (overview, patients, `patients/:patientId/(program|messages)`, bank, messages), `/settings` (text size).
- The header holds the role switch, the test-patient picker (only on patient routes) and the settings link.
- `src/pages/` – one file per route, grouped by section (`patient/`, `fysio/`, `fysio/profile/`). Pages compose components; keep logic out of them where possible.
- `src/components/` – feature components (`patient/`, `fysio/`, `chat/`, `exercise/`, `pain/`, `charts/`, `progress/`, `layout/`) and small shared ones in `common/`. `ui/` is shadcn only.
- Guided session (`RunSession`, page `/patient/:id/session`) and logging (`LogSession`, page `/patient/:id/log`, `?id=` edits a log) are full pages, not dialogs; the patient layout hides its greeting and bottom menu on them. Logging is one question per screen (`StepScreen`, big answers with `ChoiceButton`). On these pages the frame has a fixed height and the content scrolls inside it, so the step buttons never move: the main button (Nästa/Klar/Skicka) is the only big button at the bottom. Optional questions say "Valfritt" and Nästa works without an answer; there is no separate "Hoppa över" in the questions. In the guided session "Hoppa över" (skip a whole exercise) is plain accent-coloured text in the top row, between the round back arrow and the cross. Closing screens (session done, log sent) use `EndScreen`: message centred, button at the bottom. The body-map step (`PainPicker part="area"`) shows front and back side by side and a compact zoom, so it fits without scrolling on a normal phone. Read at the top, tap at the bottom: the title stays at the top; answers sit low next to the buttons (`answersLow`), and the middle is filled with something useful (`hero`: the exercise figure, the chosen pain big with `PainValue`) instead of empty space. "Hur kändes passet?" has nothing to show there (the week card comes on the done screen right after), so its question sits big in the middle instead (`titleMiddle`). Long content (body map, text field) just starts under the title. after a guided session only pain now, how it felt and a note are left; without one it starts with "Gjorde du passet som planerat?" (date, then sets only on "Inte riktigt") and which exercises felt uncomfortable. Answers decide the steps (pain 0 skips the body map). It ends on a done screen with the week card and, for 2+ extra sessions, the rest warning. Keep it short: don't add questions that repeat earlier ones.
- Back vs close: "Tillbaka" always goes exactly one step back and keeps everything (set 2 → set 1 with its number to change; first set → the previous exercise's question; the question → the last set; the log's first question → back into the session). Back is a round arrow top left (`BackButton`, labelled "Tillbaka" for screen readers), the mirror of the cross top right (`CloseButton`, `onClose`), leaves and asks whether to save. `SessionPage` keeps `RunSession` and its `LogSession` mounted together (one shown) for this; the log reads sets and answers from the session as they are when saving.
- Guided session fits on one screen without scrolling: Avsluta / Övning x av y / Hoppa över on one row, the picture fills what is left (`ExerciseMedia fill`), then name, a compact set card (− reps +), and "Hela övningen klar" + "Set n klart" fixed at the bottom.
- Guided session: "Hur gör jag?" next to the exercise name opens the same `ExerciseInstructionsDialog` as the home screen, on top of the session. Opening it pauses the timer and keeps the session progress. "Fråga" from there asks for confirmation first, since going to the chat discards the session.
- Start page (`TodayPage`) shows two things: the week as one line with a check per finished session (`WeekHeroCard compact`, small flat circles, not numbered) and one "Dagens pass" card (thumbnails, number of exercises, `sessionMinutes`, today's status, a booked call; the patient's own tips show per exercise in the sheet, not on the card). "Visa övningar" (or the thumbnails) opens the exercises in a sheet. "Starta träningspass" (big, green) and a small "Har du redan tränat? Logga passet" sit on the page background right under the card (not docked at the bottom, which left an empty gap). After training: "Du har tränat i dag" in the card with a green "Ändra" text button on the same row; under the card a short "Bra jobbat!" and one "Ett pass till" button that asks Träna ett pass / Logga ett pass. A new message from the physio is the yellow "Nytt från Erik" card with a chat-bubble icon. Check the page at the largest text size: rows wrap instead of squeezing into columns. Don't add more boxes here.
- The profile (`/patient/:id/profile`) is a page you close: the initials top right become a cross (back to the start page), the bottom menu is hidden and the header stays while the content scrolls.
- `PatientDock` (`components/layout/`) portals a page's main action into a sticky bar just above the patient bottom menu (used for "Skriv till Erik" in the chat).
- `src/state/` – `AppProvider` (React context + `useState`) and hooks `useApp`, `usePatient`, `useExercises`. Text size (`textSize`, `TEXT_SIZES`) lives here too, outside the demo data so "reset" keeps it. Change data with `update((draft) => { ... })`; keep toasts and other side effects outside the callback. UI-only state (forms, open dialogs, drafts) stays local in components.
- `src/data/` – types, mock seed, exercise library, poses, body-map regions, templates, external links.
- `src/lib/` – pure helpers: dates, stats (adherence, pain trend…), search, body-map geometry, media.
- `src/hooks/` – custom hooks.
- Charts use shadcn `chart` (recharts).
- Styling: Tailwind classes only. Theme tokens (palette, radius, font) live in `src/index.css`; use them as `bg-brand-soft`, `text-warning-foreground`, `bg-danger-soft` etc. No separate CSS files. Green fills (buttons, bars, rings) use `--primary`, which is the same in light and dark mode; green text and icons use `--brand`, which is lighter in dark mode so it stays readable. `--sky` marks the current week in charts.
- Theme: `next-themes` (`src/main.tsx`) sets `color-scheme` and `.dark` on `<html>`, and the palette uses `light-dark()`. Keep `build.cssTarget` in `vite.config.ts` (Chrome/Edge 123, Firefox 120, Safari 17.5 or newer): with Vite's default target the production build replaces `light-dark()` with a `prefers-color-scheme` fallback, so colors follow the device instead of the choice in the app. The dev server does not show this; check theme changes with `npm run build` and `npx vite preview`.
- `legacy/index.html` – the original single-file version, kept for reference only.

## Commands

- `npm run dev` – dev server
- `npm run build` – typecheck + production build (`dist/`, relative paths so it works on GitHub Pages)
- `npx vite preview` – serves the production build (`dist/`) locally; run `npm run build` first
- `npm run lint` – ESLint (typescript-eslint, react-hooks, react-refresh)

TypeScript is pinned to 6.0.x because typescript-eslint does not support TS 7 yet.
