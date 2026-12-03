// Signed server-side uploads (credentials never reach the browser): to our own media service
// (github.com/Tuvshee555/media-service) when MEDIA_* is set, else to Cloudinary. Both take the same request.
import { createHash } from 'node:crypto'

function target() {
  const { MEDIA_ORIGIN, MEDIA_CLOUD, MEDIA_API_KEY, MEDIA_API_SECRET } = process.env
  if (MEDIA_ORIGIN && MEDIA_CLOUD && MEDIA_API_KEY && MEDIA_API_SECRET)
    return { origin: MEDIA_ORIGIN, cloud: MEDIA_CLOUD, key: MEDIA_API_KEY, secret: MEDIA_API_SECRET }
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET)
    return {
      origin: 'https://api.cloudinary.com',
      cloud: CLOUDINARY_CLOUD_NAME,
      key: CLOUDINARY_API_KEY,
      secret: CLOUDINARY_API_SECRET,
    }
  return null
}

export function cloudinaryConfigured() {
  return target() !== null
}

const ALLOWED = /^data:image\/(png|jpe?g|webp);base64,/

/** Uploads a browser-resized image (data URL) and returns its HTTPS URL. */
export async function uploadImage(
  dataUrl: string,
  folder: string,
): Promise<{ url: string; width: number; height: number }> {
  const to = target()
  if (!to) throw new Error('Photo uploads are not configured')
  if (!ALLOWED.test(dataUrl)) throw new Error('Unsupported image type')
  if (dataUrl.length > 5_500_000) throw new Error('Image too large')
  const timestamp = Math.floor(Date.now() / 1000)
  const params = `folder=${folder}&timestamp=${timestamp}`
  const signature = createHash('sha1')
    .update(params + to.secret)
    .digest('hex')
  const body = new FormData()
  body.set('file', dataUrl)
  body.set('folder', folder)
  body.set('timestamp', String(timestamp))
  body.set('api_key', to.key)
  body.set('signature', signature)
  const res = await fetch(`${to.origin}/v1_1/${to.cloud}/image/upload`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(30_000),
  })
  const data = (await res.json()) as {
    secure_url?: string
    width?: number
    height?: number
    error?: { message?: string }
  }
  if (!res.ok || !data.secure_url) throw new Error(`Cloudinary upload failed: ${data.error?.message ?? res.status}`)
  return { url: data.secure_url, width: data.width ?? 0, height: data.height ?? 0 }
}
