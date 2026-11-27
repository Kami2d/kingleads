import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/inter'
import '@fontsource/audiowide/400.css'
import '../src/index.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'KingLeads — CRM & Client Management',
  description: 'KingLeads — CRM e gestão comercial para equipes que querem vender com clareza.',
  icons: { icon: '/favicon.svg' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#E9EDF2',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="light">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
