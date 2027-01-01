export const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const
export type Weekday = (typeof weekdays)[number]

export interface Settings {
  fastingHours: number
  startTimes: Record<Weekday, string>
}

export interface Fast {
  startedAt: number
  fastingHours: number
}

export interface FastingState {
  settings: Settings
  active: Fast | null
}

export const storageKey = 'mafast:v1'

export function defaultSettings(): Settings {
  return {
    fastingHours: 16,
    startTimes: {
      Monday: '20:00',
      Tuesday: '20:00',
      Wednesday: '20:00',
      Thursday: '20:00',
      Friday: '20:00',
      Saturday: '20:00',
      Sunday: '20:00',
    },
  }
}

export function readState(raw: string | null): FastingState {
  if (raw === null) return { settings: defaultSettings(), active: null }
  return JSON.parse(raw) as FastingState
}

const timeFormat = { hour: 'numeric', minute: '2-digit' } as const
const weekdayTimeFormat = { ...timeFormat, weekday: 'short' } as const

function localTime(timestamp: number, timeZone: string) {
  return Temporal.Instant.fromEpochMilliseconds(timestamp).toZonedDateTimeISO(timeZone)
}

export function formatSuggestion(
  timestamp: number,
  timeZone: string,
  startTimes: Settings['startTimes'],
): string {
  const local = localTime(timestamp, timeZone)
  const day = weekdays[local.dayOfWeek - 1]
  const weekday = local.toLocaleString(undefined, { weekday: 'long' })
  const time = Temporal.PlainTime.from(startTimes[day]).toLocaleString(undefined, timeFormat)
  return `${weekday} · ${time}`
}

export function formatStart(timestamp: number, timeZone: string): string {
  return localTime(timestamp, timeZone).toLocaleString(undefined, weekdayTimeFormat)
}

export function formatTarget(startedAt: number, targetAt: number, timeZone: string): string {
  const start = localTime(startedAt, timeZone).toPlainDate()
  const target = localTime(targetAt, timeZone)
  return target.toLocaleString(
    undefined,
    start.equals(target.toPlainDate()) ? timeFormat : weekdayTimeFormat,
  )
}

export function startInputValue(timestamp: number, timeZone: string): string {
  return localTime(timestamp, timeZone).toPlainDateTime().toString({ smallestUnit: 'minute' })
}

export function parseStart(value: string, timeZone: string): number | null {
  try {
    const local = Temporal.PlainDateTime.from(value)
    return local.toZonedDateTime(timeZone, { disambiguation: 'reject' }).epochMilliseconds
  } catch {
    return null
  }
}

export function measureFast(fast: Fast, now: number) {
  const start = Temporal.Instant.fromEpochMilliseconds(fast.startedAt)
  const target = start.add({ hours: fast.fastingHours })
  const current = Temporal.Instant.fromEpochMilliseconds(Math.max(now, fast.startedAt))
  const elapsed = start.until(current).total('milliseconds')
  const goal = start.until(target).total('milliseconds')

  return {
    elapsed,
    targetAt: target.epochMilliseconds,
    goalReached: elapsed >= goal,
    remaining: Math.max(0, goal - elapsed),
    extra: Math.max(0, elapsed - goal),
    progress: Math.min(elapsed / goal, 1),
  }
}

export function timerText(milliseconds: number): string {
  const parts = Temporal.Duration.from({ milliseconds }).round({
    largestUnit: 'hour',
    smallestUnit: 'second',
    roundingMode: 'trunc',
  })
  return [parts.hours, parts.minutes, parts.seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

export function durationText(milliseconds: number): string {
  const duration = Temporal.Duration.from({ milliseconds }).round({
    largestUnit: 'hour',
    smallestUnit: 'minute',
    roundingMode: 'trunc',
  })
  const { hours, minutes } = duration
  if (typeof Intl.DurationFormat === 'function') {
    return new Intl.DurationFormat('en', { style: 'long' }).format({
      hours,
      minutes: minutes || (hours ? undefined : 0),
    })
  }
  if (!hours) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
  const hourText = `${hours} ${hours === 1 ? 'hour' : 'hours'}`
  return minutes ? `${hourText} and ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : hourText
}
