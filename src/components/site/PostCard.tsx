import Link from 'next/link'
import type { Post } from '@/payload-types'
import { categoryLabel, dateAr, mediaUrl } from '@/lib/format'

export function PostCard({ post }: { post: Post }) {
  const img = mediaUrl(post.cover, 'card')
  return (
    <Link href={`/blog/${post.slug}`} className="post">
      <div className="post-img">{img && <img src={img} alt={post.title} loading="lazy" />}</div>
      <small>{categoryLabel(post.category)}{post.publishedAt ? ` · ${dateAr(post.publishedAt)}` : ''}</small>
      <h3>{post.title}</h3>
      {post.excerpt && <p>{post.excerpt}</p>}
    </Link>
  )
}
