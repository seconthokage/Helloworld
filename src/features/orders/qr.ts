import QRCode from 'qrcode'

export const tableUrl = (slug: string, tableId: string) => `${location.origin}/r/${slug}?table=${tableId}`
export const qrDataUrl = (url: string, width = 480) => QRCode.toDataURL(url, { width, margin: 1, errorCorrectionLevel: 'M' })

/** PNG with the QR, the table name and the restaurant name drawn on a canvas. */
export async function qrCardPng(url: string, tableName: string, restaurantName: string): Promise<Blob> {
  const img = new Image()
  img.src = await qrDataUrl(url, 640)
  await img.decode()
  const c = document.createElement('canvas')
  c.width = 720
  c.height = 900
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#111111'
  g.textAlign = 'center'
  g.font = '700 44px sans-serif'
  g.fillText(restaurantName.slice(0, 28), 360, 80, 660)
  g.drawImage(img, 40, 120, 640, 640)
  g.font = '700 64px sans-serif'
  g.fillText(tableName.slice(0, 18), 360, 840, 660)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export const fileSafe = (s: string) => s.replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '')
