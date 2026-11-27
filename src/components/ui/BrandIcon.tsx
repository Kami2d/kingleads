interface BrandIconProps {
  name: 'instagram' | 'whatsapp' | 'site'
  size?: number
  className?: string
}

export function BrandIcon({ name, size = 14, className }: BrandIconProps) {
  if (name === 'site') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 9h17M3.5 15h17" />
        <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z" />
      </svg>
    )
  }

  if (name === 'instagram') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.2" />
        <circle cx="12" cy="12" r="4.1" />
        <circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.6a8.4 8.4 0 0 1-8.4 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.6a8.4 8.4 0 0 1-.9-3.8A8.4 8.4 0 0 1 12.4 3.2h.5a8.4 8.4 0 0 1 8.1 8.1v.3Z" />
      <path d="M8.7 8.3c.3-.1.6 0 .8.3l.8 1.3c.2.3.1.6-.1.8l-.4.4c-.1.1-.1.3 0 .4.4.7 1.1 1.4 1.8 1.8.1.1.3.1.4 0l.4-.4c.2-.2.5-.3.8-.1l1.3.8c.3.2.4.5.3.8-.3.8-1.1 1.3-1.9 1.2-3-.4-5.3-2.7-5.7-5.7-.1-.8.4-1.5 1.2-1.8Z" />
    </svg>
  )
}
