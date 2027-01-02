import Link from 'next/link'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faSliders } from '@fortawesome/free-solid-svg-icons'
import { FormSelect } from './FormSelect'
import { SearchSelect } from './SearchSelect'
import { propertyTypeOptions } from '@/collections/Projects'
import { NO_MATCH } from '@/lib/fold'
import { lp, t, type Lang } from '@/lib/i18n'
import type { PF } from '@/lib/projectFilters'

/** The filter bar of the projects page and the search page. */
export function ProjectFilters({ lang, f, path, areas }: { lang: Lang; f: PF; path: string; areas: { slug?: string | null; name: string }[] }) {
  const l = t(lang).list
  const se = t(lang).search
  return (
    <div className="filters-wrap">
      <input type="checkbox" id="ft" className="ft-toggle" hidden />
      <label htmlFor="ft" className="ft-btn"><FontAwesomeIcon icon={faSliders} /> {l.filter}</label>
      <form className="filters" action={lp(lang, path)} method="get">
        <h3>{l.filter}</h3>
        <div className="field f-q"><label htmlFor="fq">{l.search}</label><input id="fq" name="q" defaultValue={f.q} placeholder={l.searchPh} /></div>
        <div className="field"><label htmlFor="fs">{l.status}</label>
          <FormSelect id="fs" name="status" label={l.status} defaultValue={f.status || ''} options={[{ v: '', l: se.all }, { v: 'offplan', l: se.offplan }, { v: 'ready', l: t(lang).nav.ready }, { v: 'rent', l: se.rent }]} />
        </div>
        <div className="field"><label htmlFor="fty">{l.type}</label>
          <FormSelect id="fty" name="type" label={l.type} defaultValue={f.type || ''} options={[{ v: '', l: se.all }, ...propertyTypeOptions.map((o) => ({ v: o.value, l: o.label[lang] }))]} />
        </div>
        <div className="field"><label htmlFor="fa">{l.area}</label>
          <SearchSelect none={NO_MATCH[lang === 'en' ? 'en' : 'ar']} id="fa" name="area" label={l.area} defaultValue={f.area || ''} options={[{ v: '', l: l.allAreas }, ...areas.map((a) => ({ v: a.slug || '', l: a.name }))]} />
        </div>
        {f.developer && <input type="hidden" name="developer" value={f.developer} />}
        <div className="field"><label htmlFor="fb">{l.beds}</label>
          <FormSelect id="fb" name="beds" label={l.beds} defaultValue={f.beds || ''} options={[{ v: '', l: l.anyBeds }, { v: '0', l: se.studio }, ...['1', '2', '3', '4'].map((n) => ({ v: n, l: n })), { v: '5', l: '+5' }]} />
        </div>
        <div className="f-two">
          <div className="field"><label htmlFor="fmin">{l.min}</label><input id="fmin" name="min" type="number" inputMode="numeric" min={0} defaultValue={f.min} /></div>
          <div className="field"><label htmlFor="fmax">{l.max}</label><input id="fmax" name="max" type="number" inputMode="numeric" min={0} defaultValue={f.max} /></div>
        </div>
        {f.feature && <input type="hidden" name="feature" value={f.feature} />}
        <button className="btn btn-dark btn-block" type="submit">{l.show}</button>
        <Link href={lp(lang, path)} className="muted f-clear">{l.clear}</Link>
      </form>
    </div>
  )
}
