/**
 * Turns the lines of a DLD open-data CSV into rows, one line at a time (the files can be large).
 * Those files wrap every value in quotes but do not escape quotes or line breaks typed inside a
 * description, so for a fully quoted file the values are cut at `","` and a row only ends once it
 * has all its columns. Other CSV files follow the usual quoting rules.
 */
const MAX_LINES = 300 // a row never spans more lines than this: past it, the first line is skipped

/** Splits one CSV record (quotes and "" escapes handled). */
export function splitCsv(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === sep) { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

export class CsvRecords {
  private held: string[] = []
  private quoted: boolean | null = null
  /** Rows that could not be read. */
  bad = 0
  constructor(private sep: string, private width: number) {}

  /** Adds a line; returns the row it completes, or null while the row goes on (or the line is blank). */
  push(line: string): string[] | null {
    if (!this.held.length && !line.trim()) return null
    if (this.quoted === null) this.quoted = this.allQuoted(line)
    this.held.push(line)
    const row = this.quoted ? this.cutQuoted() : this.cutPlain()
    if (row) this.held = []
    else if (this.held.length > MAX_LINES) { this.held = []; this.bad++ }
    return row
  }

  /** Call after the last line: counts a row that never ended. */
  end() { if (this.held.length) { this.held = []; this.bad++ } }

  /** From the first row (which may itself be cut by a line break): is every value in quotes? */
  private allQuoted(line: string) {
    const cells = line.split(`"${this.sep}"`).length
    return line.startsWith('"') && cells > 1 && (cells > this.width / 2 || !line.replaceAll(`"${this.sep}"`, '').includes(`"${this.sep}`))
  }

  private cutQuoted(): string[] | null {
    if (!this.held[this.held.length - 1].endsWith('"')) return null
    const cells = this.held.join('\n').slice(1, -1).split(`"${this.sep}"`)
    return cells.length >= this.width ? cells.map((s) => s.replace(/""/g, '"').trim()) : null
  }

  private cutPlain(): string[] | null {
    const text = this.held.join('\n')
    return (text.match(/"/g) || []).length % 2 ? null : splitCsv(text, this.sep)
  }
}
