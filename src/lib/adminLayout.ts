import type { CollectionConfig, Field } from 'payload'

const DOC_NAME = '/components/admin/DocName#DocName'
const WIDE = new Set(['textarea', 'richText', 'upload', 'array', 'blocks', 'group', 'collapsible', 'ui', 'json'])
const inSidebar = (f: Field) => (f as any).admin?.position === 'sidebar'

/**
 * Edit pages have one body, no side column: the side fields join the main ones (or the first tab), and short
 * fields come before full-width ones so the two columns stay full. Layout only: names and data stay as they are.
 * `first`: side fields right at the start (e.g. a client's status). `keep`: leave the order alone.
 */
export function adminLayout(c: CollectionConfig, { first = false, keep = false } = {}): CollectionConfig {
  const side = c.fields.filter(inSidebar).map((f) => ({ ...f, admin: { ...(f as any).admin, position: undefined } }) as Field)
  const place = (list: Field[]) => {
    const all = first ? [...side, ...list] : [...list, ...side]
    return keep ? all : [...all.filter((f) => !WIDE.has(f.type)), ...all.filter((f) => WIDE.has(f.type))]
  }
  const body = c.fields.filter((f) => !inSidebar(f))
  const tabs = body.findIndex((f) => f.type === 'tabs')
  const fields = tabs < 0 ? place(body) : body.map((f, n) =>
    n === tabs && f.type === 'tabs' ? { ...f, tabs: f.tabs.map((t, k) => (k === 0 ? { ...t, fields: place(t.fields) } : t)) } : f)
  const comps = c.admin?.components
  return {
    ...c,
    fields,
    admin: { ...c.admin, disableCopyToLocale: true, components: { ...comps, edit: { ...comps?.edit, beforeDocumentControls: [...(comps?.edit?.beforeDocumentControls || []), DOC_NAME] } } },
  }
}
