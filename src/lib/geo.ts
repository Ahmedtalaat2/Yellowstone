/** Reads the latitude / longitude out of a Google Maps link, so a pasted link puts the pin on our own map. */

const inRange = (lat: number, lng: number) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)

export function coordsFromText(link: string): { lat: number; lng: number } | null {
  if (!link) return null
  let s = link
  try { s = decodeURIComponent(link) } catch {}
  const patterns = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, // place pin (most exact)
    /@(-?\d+\.\d+),(-?\d+\.\d+)/, // map centre
    /[?&](?:q|query|ll|center|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,
    /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/, // plain "25.1, 55.2"
  ]
  for (const p of patterns) {
    const m = s.match(p)
    if (m) {
      const lat = Number(m[1])
      const lng = Number(m[2])
      if (inRange(lat, lng)) return { lat, lng }
    }
  }
  return null
}

const SHORT = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//

/** Same, but also follows a short maps.app.goo.gl link (one request, 4 seconds at most). */
export async function coordsFromLink(link?: string | null): Promise<{ lat: number; lng: number } | null> {
  const direct = coordsFromText(String(link || ''))
  if (direct || !link || !SHORT.test(link)) return direct
  try {
    let url = link
    for (let i = 0; i < 3; i++) {
      const r = await fetch(url, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(4000) })
      const next = r.headers.get('location')
      if (!next) break
      const found = coordsFromText(next)
      if (found) return found
      url = new URL(next, url).toString()
    }
  } catch {}
  return null
}
