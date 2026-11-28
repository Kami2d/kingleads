/** Opções e normalização usadas pelas seções de mídia dos projetos. */

export const PROJECT_VIDEO_FORMATS = ['MP4', 'MOV', 'WEBM', 'AVI', 'MKV', 'MPEG']
export const PROJECT_IMAGE_FORMATS = ['PNG', 'JPG', 'JPEG', 'SVG', 'WEBP', 'GIF', 'PSD', 'PDF']

export const PROJECT_VIDEO_ACCEPT = '.mp4,.mov,.webm,.avi,.mkv,.mpeg,.mpg,video/*'
export const PROJECT_IMAGE_ACCEPT =
  '.png,.jpg,.jpeg,.svg,.webp,.gif,.psd,.pdf,image/*,application/pdf'

/**
 * Aceita tanto links completos quanto endereços digitados sem `https://`.
 * Só http/https são liberados para o iframe e para o link de redirecionamento.
 */
export function normalizeSiteUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname || (!url.hostname.includes('.') && url.hostname !== 'localhost')) {
      return null
    }
    return url.toString()
  } catch {
    return null
  }
}
