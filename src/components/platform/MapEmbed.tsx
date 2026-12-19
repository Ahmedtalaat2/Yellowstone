/** One pin on an OpenStreetMap map, shown inside our page (Ahmed: no links that take the client away). */
export function MapEmbed({ lat, lng, title, zoom = 0.012, height = 340 }: { lat?: number | null; lng?: number | null; title: string; zoom?: number; height?: number }) {
  if (lat == null || lng == null) return null
  const bbox = [lng - zoom, lat - zoom * 0.6, lng + zoom, lat + zoom * 0.6].map((n) => n.toFixed(5)).join(',')
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`
  return (
    <div className="pf-map" style={{ height }}>
      <iframe src={src} title={title} loading="lazy" referrerPolicy="no-referrer" />
    </div>
  )
}
