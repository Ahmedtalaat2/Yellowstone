import { ProjectCard } from '@/components/site/ProjectCard'
import type { Lang } from '@/lib/i18n'
import type { Project } from '@/payload-types'

const TX = {
  ar: { ready: 'مشاريع مسلّمة', offplan: 'تحت الإنشاء', upcoming: 'تحت التخطيط' },
  en: { ready: 'Delivered', offplan: 'Under construction', upcoming: 'Planned' },
}

/** Projects split by stage: delivered, being built (still to hand over), planned. Empty groups are hidden. */
export function ProjectGroups({ projects, lang, whatsapp, phone, empty }: {
  projects: Project[]; lang: Lang; whatsapp?: string | null; phone?: string | null; empty: React.ReactNode
}) {
  const x = TX[lang === 'en' ? 'en' : 'ar']
  const groups = (['ready', 'offplan', 'upcoming'] as const).map((k) => ({ k, list: projects.filter((p) => p.status === k) })).filter((g) => g.list.length)
  if (!groups.length) return <>{empty}</>
  return (
    <>
      {groups.map((g) => (
        <section key={g.k} className="pf-sec pf-group" id={`g-${g.k}`}>
          <div className="pf-group-head"><i className={`pf-dot ${g.k}`} aria-hidden="true" /><h2 className="h3">{x[g.k]}</h2><span className="pf-count">{g.list.length}</span></div>
          <div className="grid">{g.list.map((p) => <ProjectCard key={p.id} p={p} whatsapp={whatsapp} phone={phone} lang={lang} />)}</div>
        </section>
      ))}
    </>
  )
}
