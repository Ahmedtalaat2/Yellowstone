/** Recordings of the chat, kept only in this browser so they can be played again after a reload. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('jx-voice', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('a')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
const use = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  try {
    const db = await open()
    return await new Promise<T>((ok, no) => {
      const t = db.transaction('a', mode)
      const r = fn(t.objectStore('a'))
      t.oncomplete = () => { db.close(); ok(r.result) }
      t.onerror = t.onabort = () => { db.close(); no(t.error) }
    })
  } catch { return undefined } // private windows: the sound lives until the page closes
}
export const saveVoice = (id: string, b: Blob) => use('readwrite', (s) => s.put(b, id))
export const readVoice = (id: string) => use<Blob>('readonly', (s) => s.get(id))
export const clearVoices = () => use('readwrite', (s) => s.clear())
/** Drops the recordings of messages that are no longer in the chat. */
export async function pruneVoices(ids: string[]) {
  const keys = await use('readonly', (s) => s.getAllKeys())
  for (const k of keys || []) if (!ids.includes(String(k))) await use('readwrite', (s) => s.delete(k))
}

export type Voice = { id: string; secs: number; peaks: number[] }
const BARS = 34
/** Length and loudness of a recording, for its bubble. */
export async function measure(id: string, b: Blob, secs = 0): Promise<Voice> {
  try {
    const buf = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await b.arrayBuffer())
    const d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / BARS))
    const loud = Array.from({ length: BARS }, (_, i) => {
      let sum = 0, n = 0
      for (let k = i * step; k < Math.min(d.length, (i + 1) * step); k += 8) { sum += d[k] * d[k]; n++ }
      return Math.sqrt(sum / (n || 1))
    })
    const top = Math.max(...loud, 0.001)
    return { id, secs: buf.duration, peaks: loud.map((v) => Math.round(Math.max(0.14, v / top) * 100) / 100) }
  } catch { return { id, secs, peaks: Array.from({ length: BARS }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7))) } }
}
