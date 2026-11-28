const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactCurrencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat('pt-BR')

export function formatCurrency(value: number, compact = false) {
  return compact ? compactCurrencyFormatter.format(value) : currencyFormatter.format(value)
}

/** Compact currency for cards: R$ 184,3 mil */
export function formatCurrencyShort(value: number) {
  if (Math.abs(value) >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    })} mi`
  }
  if (Math.abs(value) >= 1_000) {
    return `R$ ${(value / 1_000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    })} mil`
  }
  return compactCurrencyFormatter.format(value)
}

export function formatNumber(value: number) {
  return numberFormatter.format(value)
}

export function formatPercent(value: number, digits = 1) {
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`
}

export function formatDelta(value: number) {
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatPercent(value)}`
}

export function formatFileSize(bytes: number) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** index
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: index === 0 ? 0 : 1 })} ${units[index]}`
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}

export function truncate(text: string, length = 80) {
  if (text.length <= length) return text
  return `${text.slice(0, length).trimEnd()}…`
}

export function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

const avatarPalette = [
  'linear-gradient(145deg, #7d9ed1, #5b7cb4)',
  'linear-gradient(145deg, #83b9a2, #5e9a81)',
  'linear-gradient(145deg, #b5a3d8, #8c78b8)',
  'linear-gradient(145deg, #d6ae83, #b98b5b)',
  'linear-gradient(145deg, #d39797, #b56f6f)',
  'linear-gradient(145deg, #86abc0, #648ba3)',
  'linear-gradient(145deg, #b9a78a, #99866a)',
  'linear-gradient(145deg, #9aa8bf, #74839c)',
]

export function avatarGradient(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  return avatarPalette[Math.abs(hash) % avatarPalette.length]
}
