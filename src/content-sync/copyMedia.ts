import { GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { Payload } from 'payload'

/**
 * One-time move of the photos to new storage (e.g. Supabase → Cloudflare R2).
 * Set OLD_S3_BUCKET, OLD_S3_ENDPOINT, OLD_S3_REGION, OLD_S3_ACCESS_KEY_ID, OLD_S3_SECRET_ACCESS_KEY next to the new S3_* values:
 * on start every file the new bucket does not have yet is copied over (in the background, the site keeps running).
 * Safe to leave on; remove the OLD_S3_* values once the log says the copy is done.
 */
export async function copyOldMedia(payload: Payload) {
  const e = process.env
  if (!e.OLD_S3_BUCKET || !e.OLD_S3_ENDPOINT || !e.OLD_S3_ACCESS_KEY_ID || !e.OLD_S3_SECRET_ACCESS_KEY || !e.S3_BUCKET) return
  if (e.OLD_S3_BUCKET === e.S3_BUCKET && e.OLD_S3_ENDPOINT === e.S3_ENDPOINT) return
  const client = (endpoint?: string, region?: string, id?: string, secret?: string) =>
    new S3Client({ endpoint, region: region || 'us-east-1', forcePathStyle: true, credentials: { accessKeyId: id || '', secretAccessKey: secret || '' } })
  const from = client(e.OLD_S3_ENDPOINT, e.OLD_S3_REGION, e.OLD_S3_ACCESS_KEY_ID, e.OLD_S3_SECRET_ACCESS_KEY)
  const to = client(e.S3_ENDPOINT, e.S3_REGION, e.S3_ACCESS_KEY_ID, e.S3_SECRET_ACCESS_KEY)
  let copied = 0
  let skipped = 0
  let failed = 0
  let token: string | undefined
  payload.logger.info('Media copy: started (old storage → new storage)')
  do {
    const page = await from.send(new ListObjectsV2Command({ Bucket: e.OLD_S3_BUCKET, ContinuationToken: token }))
    for (const obj of page.Contents ?? []) {
      const Key = obj.Key
      if (!Key) continue
      try {
        const has = await to.send(new HeadObjectCommand({ Bucket: e.S3_BUCKET, Key })).then(() => true, () => false)
        if (has) { skipped++; continue }
        const src = await from.send(new GetObjectCommand({ Bucket: e.OLD_S3_BUCKET, Key }))
        const Body = await src.Body?.transformToByteArray()
        if (!Body) { failed++; continue }
        await to.send(new PutObjectCommand({ Bucket: e.S3_BUCKET, Key, Body, ContentType: src.ContentType }))
        copied++
      } catch (err) {
        failed++
        payload.logger.error(`Media copy: ${Key} failed: ${(err as Error).message}`)
      }
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  payload.logger.info(`Media copy: done. ${copied} copied, ${skipped} already there, ${failed} failed`)
}
