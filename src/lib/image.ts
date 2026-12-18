// Image upload helper. Client side: validates, downsizes and re-encodes to WebP. The service re-checks the result.
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const MAX_INPUT_BYTES = 5 * 1024 * 1024
export const MAX_RESULT_BYTES = 400 * 1024
export type ImageKind = 'logo' | 'cover' | 'product'
export const MAX_SIDE: Record<ImageKind, number> = { logo: 512, cover: 1600, product: 800 }
export type ImageErrorCode = 'type' | 'input_size' | 'decode' | 'result_size'

export class ImageError extends Error {
  readonly code: ImageErrorCode
  constructor(code: ImageErrorCode) {
    super(code)
    this.code = code
    this.name = 'ImageError'
  }
}

const WEBP_URL = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/

/** Decoded byte size of a base64 data URL. */
export function dataUrlBytes(dataUrl: string) {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0)
}

/** Only WebP data URLs up to 400 KB are accepted (SVG / GIF can carry scripts or animation). */
export const isValidImageDataUrl = (s: unknown): boolean => typeof s === 'string' && WEBP_URL.test(s) && dataUrlBytes(s) <= MAX_RESULT_BYTES

/** Magic-byte sniff so a renamed SVG/GIF cannot pass on the declared mime type alone. */
async function sniff(file: Blob) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
  const webp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  return png || jpg || webp
}

export async function processImage(file: File, kind: ImageKind): Promise<string> {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type) || !(await sniff(file))) throw new ImageError('type')
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('input_size')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new ImageError('decode') }
  const scale = Math.min(1, MAX_SIDE[kind] / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const out = canvas.toDataURL('image/webp', 0.85)
  if (!isValidImageDataUrl(out)) throw new ImageError(out.startsWith('data:image/webp') ? 'result_size' : 'decode')
  return out
}
