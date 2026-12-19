/**
 * Reads the streamed JSON and hands out the "answer" text as it arrives, so the client sees the reply word by word
 * (the answer is the first field of the schema, so it comes first).
 */
export function answerStreamer(emit?: (text: string) => void) {
  let buf = ''
  let pos = -1
  let done = false
  const esc: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' }
  return (delta: string) => {
    if (done || !emit) return
    buf += delta
    if (pos < 0) {
      const m = /"answer"\s*:\s*"/.exec(buf)
      if (!m) return
      pos = m.index + m[0].length
    }
    let out = ''
    while (pos < buf.length) {
      const c = buf[pos]
      if (c === '\\') {
        if (pos + 1 >= buf.length) break // wait for the rest of the escape
        const n = buf[pos + 1]
        if (n === 'u') {
          if (pos + 6 > buf.length) break
          out += String.fromCharCode(parseInt(buf.slice(pos + 2, pos + 6), 16))
          pos += 6
          continue
        }
        out += esc[n] ?? n
        pos += 2
        continue
      }
      if (c === '"') { done = true; break }
      out += c
      pos++
    }
    if (out) emit(out)
  }
}
