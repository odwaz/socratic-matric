import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const MAX_HANDWRITING_BYTES = 5 * 1024 * 1024 // Stay safely below Amplify's 6 MB compute cap

export function isS3Configured(): boolean {
  return Boolean(process.env.BUCKET_NAME && process.env.BUCKET_REGION)
}

function getS3Client(): S3Client {
  return new S3Client({ region: process.env.BUCKET_REGION })
}

export function validateHandwritingFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Please upload a JPEG, PNG, or WebP photo of your handwritten working.'
  }
  if (file.size <= 0) {
    return 'The selected image file is empty.'
  }
  if (file.size > MAX_HANDWRITING_BYTES) {
    return 'Photo must be under 5 MB. Tip: take a standard phone photo rather than RAW.'
  }
  return null
}

export async function uploadHandwritingPhoto(
  userId: string,
  file: File
): Promise<{ key: string; bytes: Uint8Array; mediaType: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const key = `handwriting/${userId}/${crypto.randomUUID()}.${ext}`

  if (!isS3Configured()) {
    return { key: `inline-only/${crypto.randomUUID()}.${ext}`, bytes, mediaType: file.type }
  }

  const s3 = getS3Client()
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME!,
      Key: key,
      Body: bytes,
      ContentType: file.type,
    })
  )

  return { key, bytes, mediaType: file.type }
}

export async function fetchHandwritingPhoto(key: string): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
  if (!isS3Configured() || key.startsWith('inline-only/')) return null
  const s3 = getS3Client()
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: process.env.BUCKET_NAME!,
      Key: key,
    })
  )
  if (!res.Body) return null
  const bytes = await res.Body.transformToByteArray()
  return {
    bytes,
    mediaType: res.ContentType ?? 'image/jpeg',
  }
}
