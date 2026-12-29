const DUBAI = 4 * 3600e3 // UTC+4, no daylight saving
export const SLOT_MIN = 30
export const OPEN_HOUR = 9
export const CLOSE_HOUR = 17
const DAY_OFF = 0 // Sunday

export type Busy = { start: string; end: string }

/** Every 30-minute consultation start in office hours (Dubai): Monday to Saturday 9:00-17:00, Sunday off. The last one starts 16:30. */
export function openSlots(days = 14, now = Date.now()) {
  const out: string[] = []
  for (let d = 0; d <= days; d++) {
    const local = new Date(now + DUBAI + d * 86400e3)
    if (local.getUTCDay() === DAY_OFF) continue
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - DUBAI
    for (let min = OPEN_HOUR * 60; min + SLOT_MIN <= CLOSE_HOUR * 60; min += SLOT_MIN) {
      const t = midnight + min * 60e3
      if (t > now + 2 * 3600e3) out.push(new Date(t).toISOString())
    }
  }
  return out
}

export const endOf = (startsAt: string | Date, minutes = SLOT_MIN) => new Date(new Date(startsAt).getTime() + minutes * 60e3).toISOString()

/** Slots that do not touch any busy period (site bookings and Google Calendar). */
export function freeSlots(slots: string[], busy: Busy[]) {
  const b = busy.map((x) => [Date.parse(x.start), Date.parse(x.end)] as const)
  return slots.filter((s) => {
    const from = Date.parse(s), to = from + SLOT_MIN * 60e3
    return !b.some(([bs, be]) => bs < to && be > from)
  })
}
