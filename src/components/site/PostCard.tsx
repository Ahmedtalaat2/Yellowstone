import Link from 'next/link'
import type { Post } from '@/payload-types'
import { categoryLabel, dateAr, mediaUrl } from '@/lib/format'
import { IcArrow, IcClock } from './Icons'
import { lp, t, type Lang } from '@/lib/i18n'

/** Blog card in the same overlay style as the featured project cards. */
export function PostCard({ post, lang = 'ar' }: { post: Post; lang?: Lang }) {
  const img = mediaUrl(post.cover, 'hero') || mediaUrl(post.cover, 'card')
  return (
    <article className="ocard pcard">
      {img && <img className="ocard-img" src={img} alt={post.title} loading="lazy" />}
      <div className="ocard-shade" />
      <div className="ocard-top">
        <div className="ocard-pills">
          {post.category && <span className="pill solid">{categoryLabel(post.category, lang)}</span>}
        </div>
      </div>
      <div className="ocard-body">
        <h3><Link href={lp(lang, `/blog/${post.slug}`)} className="ocard-link">{post.title}</Link></h3>
        {post.excerpt && <p className="pcard-ex">{post.excerpt}</p>}
        <div className="ocard-meta">
          {post.publishedAt && <span><IcClock style={{ width: 14, height: 14 }} />{dateAr(post.publishedAt, lang)}</span>}
          <span className="ocard-price">{t(lang).card.read} <IcArrow style={{ width: 13, height: 13 }} /></span>
        </div>
      </div>
    </article>
  )
}
