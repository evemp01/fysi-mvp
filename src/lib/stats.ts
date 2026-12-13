import type { Exercise, ExerciseResult, Patient, Program, ProgramItem, Reminder, SessionLog, Tone } from '@/data/types'
import { TODAY, TODAY_KEY, addDays, dayLabel, daysBetween, fromKey, toKey, weekStart, weekday } from './dates'
import { spotsOf } from './pain'

/* Derived numbers for a patient: adherence, pain trend, weeks, reminders. */

/** More than one session on a training day. */
export const severalPerDay = (p: Pick<Program, 'perDay'>) => (p.perDay || 1) > 1

/** "3 pass i veckan", "3 dagar i veckan, 3 pass per dag", "2 pass om dagen, varje dag". */
export const frequencyText = (p: Program) => {
  const perDay = p.perDay || 1
  if (p.days >= 7) return perDay === 1 ? '1 pass om dagen, varje dag' : `${perDay} pass om dagen, varje dag`
  if (perDay === 1) return p.days === 1 ? '1 pass i veckan' : `${p.days} pass i veckan`
  return `${p.days} ${p.days === 1 ? 'dag' : 'dagar'} i veckan, ${perDay} pass per dag`
}

/** How the sessions on one training day are timed: "med några timmars mellanrum" or "direkt efter varandra". */
export const spreadText = (p: Pick<Program, 'spread'>) => (p.spread ? 'med några timmars mellanrum' : 'direkt efter varandra')

export const doseText = (item: Pick<ProgramItem, 'sets' | 'reps'>, exercise?: Exercise) =>
  `${item.sets} set × ${item.reps} ${exercise?.unit === 'sek' ? 'sek' : 'rep'}`

const amountDone = (r?: ExerciseResult) => (r ? r.sets.reduce((a, b) => a + b, 0) : 0)

/** Share (0–1) of the prescribed amount done for one exercise. */
export const shareDone = (item: ProgramItem, r?: ExerciseResult) => (r ? Math.min(1, amountDone(r) / (item.sets * item.reps)) : 0)

/** Share (0–1) of the whole session done. */
export const sessionVolume = (p: Patient, log: SessionLog) => {
  const items = p.program.items
  if (!items.length) return 1
  return items.reduce((s, it) => s + shareDone(it, log.items[it.exerciseId]), 0) / items.length
}

export const logsOn = (p: Patient, key: string) => p.logs.filter((l) => l.date === key)
export const logsBetween = (p: Patient, from: Date, to: Date) => p.logs.filter((l) => l.date >= toKey(from) && l.date <= toKey(to))
export const sessionsThisWeek = (p: Patient) => logsBetween(p, weekStart(TODAY), addDays(weekStart(TODAY), 6)).length

/** Days with at least one session this week. */
export const trainingDaysThisWeek = (p: Patient) => new Set(logsBetween(p, weekStart(TODAY), addDays(weekStart(TODAY), 6)).map((l) => l.date)).size

/** Sessions logged beyond the plan, on the day (over sessions per day) or in the week containing `dateKey`, whichever is more. */
export function extraSessions(p: Patient, dateKey: string) {
  const day = logsOn(p, dateKey).length - (p.program.perDay || 1)
  const from = weekStart(fromKey(dateKey))
  const week = logsBetween(p, from, addDays(from, 6)).length - p.program.perWeek
  return Math.max(0, day, week)
}

export const programWeek = (p: Patient) =>
  p.since ? Math.min(p.weeks, Math.floor(daysBetween(weekStart(fromKey(p.since)), TODAY) / 7) + 1) : 0

export const programEnd = (p: Patient) => (p.since ? addDays(weekStart(fromKey(p.since)), p.weeks * 7 - 1) : null)

/** Planned sessions in program week w (the first week may be partial). */
export const weekPlan = (p: Patient, w: number) => {
  const per = p.program.perWeek
  if (w !== 1 || !p.since) return per
  return Math.max(1, Math.round((per * (7 - weekday(fromKey(p.since)))) / 7))
}

export const weekRange = (p: Patient, w: number) => {
  const from = addDays(weekStart(fromKey(p.since!)), (w - 1) * 7)
  return { from, to: addDays(from, 6) }
}

export function adherence(p: Patient, days = 14) {
  let from = addDays(TODAY, -(days - 1))
  if (p.since && fromKey(p.since) > from) from = fromKey(p.since)
  const plan = Math.max(1, Math.round((p.program.perWeek * (daysBetween(from, TODAY) + 1)) / 7))
  const logs = logsBetween(p, from, TODAY)
  return {
    plan,
    done: logs.length,
    pct: p.since && p.program.items.length ? Math.min(100, Math.round((logs.length / plan) * 100)) : null,
    volume: logs.length ? Math.round((logs.reduce((s, l) => s + sessionVolume(p, l), 0) / logs.length) * 100) : null,
    from,
    logs,
  }
}

/**
 * Adherence per program week, matching the week chart: finished weeks count (extra sessions
 * are capped at the plan), the current week is reported separately since it isn't over yet.
 */
export function weekAdherence(p: Patient) {
  const current = programWeek(p)
  let done = 0
  let plan = 0
  const logs: SessionLog[] = []
  for (let w = 1; w < current; w++) {
    const { from, to } = weekRange(p, w)
    const inWeek = logsBetween(p, from, to)
    done += Math.min(inWeek.length, weekPlan(p, w))
    plan += weekPlan(p, w)
    logs.push(...inWeek)
  }
  const now = current ? logsBetween(p, weekRange(p, current).from, weekRange(p, current).to).length : 0
  return {
    done,
    plan,
    finishedWeeks: Math.max(0, current - 1),
    pct: plan && p.program.items.length ? Math.round((done / plan) * 100) : null,
    volume: logs.length ? Math.round((logs.reduce((s, l) => s + sessionVolume(p, l), 0) / logs.length) * 100) : null,
    current: { week: current, done: now, plan: current ? weekPlan(p, current) : 0 },
  }
}

export function painInfo(p: Patient) {
  const series = p.logs.filter((l): l is SessionLog & { pain: number } => l.pain != null).sort((a, b) => (a.date < b.date ? -1 : 1))
  if (!series.length) return null
  const avg = (a: { pain: number }[]) => a.reduce((s, l) => s + l.pain, 0) / a.length
  const recent = series.slice(-3), before = series.slice(-6, -3)
  return { first: series[0], last: series[series.length - 1], trend: before.length ? avg(recent) - avg(before) : 0, series }
}

export interface FlagEntry { logId: string; date: string; exerciseId: string | null; flag: string | null; comment: string }
export function flags(p: Patient, days = 21): FlagEntry[] {
  const from = toKey(addDays(TODAY, -days))
  const out: FlagEntry[] = []
  for (const l of p.logs) {
    if (l.date < from) continue
    for (const [exerciseId, r] of Object.entries(l.items)) if (r.flag || r.comment) out.push({ logId: l.id, date: l.date, exerciseId, flag: r.flag, comment: r.comment })
    if (l.note) out.push({ logId: l.id, date: l.date, exerciseId: null, flag: null, comment: l.note })
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1))
}

/**
 * How one exercise in the program goes, last `days` days: average amount done per session
 * (reps or seconds, all sets together) against the prescribed sets × reps, and the patient's flags.
 */
export function exerciseStats(p: Patient, item: ProgramItem, days = 14) {
  const { logs } = adherence(p, days)
  const plan = item.sets * item.reps
  const withFlag = logs.filter((l) => l.items[item.exerciseId]?.flag)
  const last = withFlag[withFlag.length - 1]
  return {
    plan,
    sessions: logs.length,
    avg: logs.length ? Math.round(logs.reduce((s, l) => s + amountDone(l.items[item.exerciseId]), 0) / logs.length) : null,
    flagCount: withFlag.length,
    lastFlag: last ? { date: last.date, flag: last.items[item.exerciseId].flag! } : null,
    lastPain: lastExercisePain(logs, item.exerciseId),
  }
}

/** Latest pain the patient gave for one exercise (newest log that has one), or null. */
function lastExercisePain(logs: SessionLog[], exerciseId: string) {
  for (let i = logs.length - 1; i >= 0; i--) {
    const it = logs[i].items[exerciseId]
    const pain = it?.pain
    if (pain != null) return { date: logs[i].date, pain, spots: spotsOf({ area: it.area ?? [], type: it.type ?? [], spots: it.spots }) }
  }
  return null
}

export function patientStatus(p: Patient): [string, Tone] {
  if (!p.program.items.length) return ['Inget program', 'info']
  const pi = painInfo(p)
  if (pi && pi.last.pain > p.painLimit) return ['Över smärtgräns', 'danger']
  if (pi && pi.trend > 0.5) return ['Smärta ökar', 'warning']
  const a = weekAdherence(p)
  if (a.pct != null && a.pct < 60) return ['Låg följsamhet', 'warning']
  return ['På spår', 'success']
}

export const daysSinceLastSession = (p: Patient) => (p.logs.length ? daysBetween(fromKey(p.logs[p.logs.length - 1].date), TODAY) : null)

export function weekSeries(p: Patient) {
  if (!p.since) return []
  return Array.from({ length: programWeek(p) }, (_, i) => {
    const w = i + 1
    const { from, to } = weekRange(p, w)
    const logs = logsBetween(p, from, to)
    const withPain = logs.filter((l) => l.pain != null)
    return { week: w, sessions: logs.length, goal: weekPlan(p, w), pain: withPain.length ? withPain.reduce((x, l) => x + (l.pain ?? 0), 0) / withPain.length : null }
  })
}

/** Last message if it's from the patient and still unanswered. */
export const waitingMessage = (p: Patient) => {
  const m = p.messages[p.messages.length - 1]
  return m && m.from === 'patient' ? m : null
}

/** Reply deadline: two working days later, 16:00. */
export function replyBy(time: number) {
  const x = new Date(time)
  for (let n = 0; n < 2; ) {
    x.setDate(x.getDate() + 1)
    if (x.getDay() !== 0 && x.getDay() !== 6) n++
  }
  x.setHours(16, 0, 0, 0)
  return x
}
export const replyByText = (d: Date) => `${dayLabel(d)} kl 16`

export function reminderText(p: Patient, r: Reminder = p.reminder) {
  if (!r.on) return 'Påminnelser är avstängda'
  const [hh, mm] = r.time.split(':').map(Number)
  const now = new Date()
  for (let i = 0; i < 8; i++) {
    const d = addDays(TODAY, i)
    d.setHours(hh, mm, 0, 0)
    if (!r.days.includes(weekday(d)) || d < now) continue
    // No reminder on a day the patient has already trained.
    if (i === 0 && logsOn(p, TODAY_KEY).length) continue
    return `Nästa påminnelse ${dayLabel(d)} kl ${r.time}`
  }
  return 'Inga påminnelsedagar valda'
}

export function journalText(p: Patient, getExercise: (id: string) => Exercise | undefined, opts: { notes: boolean; flags: boolean }) {
  const a = adherence(p), w = weekAdherence(p), pi = painInfo(p)
  const count = (list: string[]) => list.reduce<Record<string, number>>((acc, x) => ((acc[x] = (acc[x] ?? 0) + 1), acc), {})
  // Per place, with the feelings given for it, so the journal keeps which feeling belongs where.
  const places: Record<string, { n: number; types: Set<string> }> = {}
  for (const s of a.logs.flatMap((l) => spotsOf(l)))
    for (const area of s.area) {
      const pl = (places[area] ??= { n: 0, types: new Set() })
      pl.n++
      s.type.forEach((t) => pl.types.add(t.toLowerCase()))
    }
  const efforts = count(a.logs.flatMap((l) => (l.effort ? [l.effort] : [])))
  const lines = [
    `Hemträning, sammanfattning ${TODAY_KEY}`,
    `Patient: ${p.name}, ${p.age} år. ${p.diagnosis}.`,
    `Program vecka ${programWeek(p)} av ${p.weeks} (${frequencyText(p.program)}, smärtgräns ${p.painLimit}/10): ${p.program.items.map((it) => `${getExercise(it.exerciseId)?.name} ${doseText(it, getExercise(it.exerciseId))}`).join('; ')}.`,
    (w.finishedWeeks
      ? `Genomförda pass vecka ${w.finishedWeeks === 1 ? '1' : `1–${w.finishedWeeks}`}: ${w.done} av ${w.plan} planerade (${w.pct} %).${w.volume != null ? ` När patienten tränade gjordes i snitt ${w.volume} % av ordinerade set och repetitioner.` : ''}`
      : 'Ingen programvecka avslutad än.') + ` Vecka ${w.current.week} pågår: ${w.current.done} av ${w.current.plan} pass hittills.`,
    `Upplevd ansträngning: ${Object.entries(efforts).map(([k, v]) => `${k.toLowerCase()} ${v}`).join(', ') || '–'}.`,
    `Smärta (VAS): ${pi ? `start ${pi.first.pain}/10, senast ${pi.last.pain}/10, trend ${pi.trend > 0.5 ? 'ökande' : pi.trend < -0.5 ? 'minskande' : 'stabil'}` : 'ej loggad'}.`,
    `Smärta per ställe: ${Object.entries(places).sort((x, y) => y[1].n - x[1].n).map(([area, pl]) => `${area} ${pl.n} ggr${pl.types.size ? ` (${[...pl.types].join(', ')})` : ''}`).join('; ') || '–'}.`,
  ]
  if (opts.notes && p.physioNotes.length) lines.push(`Fysioterapeutens anteckningar: ${p.physioNotes.map((n) => `${toKey(new Date(n.time))}: ${n.text}`).join(' | ')}.`)
  if (opts.flags)
    lines.push(`Flaggat av patienten: ${flags(p, 14).map((f) => `${f.date} ${f.exerciseId ? getExercise(f.exerciseId)?.name : 'passet'}${f.flag ? ` (${f.flag})` : ''}${f.comment ? `: ${f.comment}` : ''}`).join(' | ') || '–'}`)
  return lines.join('\n')
}

/** VAS colour from green (0) to red (10). */
export const vasColor = (v: number) => `hsl(${140 - 13.5 * v} 62% ${74 - v * 1.2}%)`

/**
 * Rough length of a session in minutes, for "ca 15 min": about 4 s per repetition (or the hold time),
 * 45 s rest between sets and 30 s to get set up per exercise, rounded to 5 minutes (at least 5).
 */
export function sessionMinutes(items: ProgramItem[], getExercise: (id: string) => Exercise | undefined) {
  const sec = items.reduce((sum, it) => {
    const perSet = getExercise(it.exerciseId)?.unit === 'sek' ? it.reps : it.reps * 4
    return sum + it.sets * perSet + (it.sets - 1) * 45 + 30
  }, 0)
  return Math.max(5, Math.round(sec / 300) * 5)
}
