import { Link, useNavigate } from '@/lib/next-router-compat'
import { motion } from 'framer-motion'
import { ArrowLeft, Compass, SearchX } from 'lucide-react'
import { Button } from '../components/ui/Button'

const shortcuts = [
  { to: '/', label: 'Dashboard' },
  { to: '/leads', label: 'Leads' },
  { to: '/crm', label: 'CRM' },
  { to: '/agendamentos', label: 'Agendamentos' },
]

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-[calc(100vh-190px)] items-center justify-center py-6 sm:py-10">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="card w-full max-w-[640px] overflow-hidden px-6 py-10 text-center sm:px-10 sm:py-12"
      >
        <div className="pointer-events-none relative mx-auto mb-6 flex h-[132px] w-[132px] items-center justify-center">
          <div
            className="absolute inset-0 rounded-full"
            style={{ boxShadow: 'var(--shadow-in-sm)' }}
          />
          <div
            className="absolute inset-4 rounded-full"
            style={{ boxShadow: 'var(--shadow-md)' }}
          />
          <Compass
            size={44}
            strokeWidth={1.5}
            className="relative text-accent"
            aria-hidden="true"
          />
          <span
            className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full text-danger"
            style={{ background: 'var(--bg)', boxShadow: 'var(--shadow-sm)' }}
          >
            <SearchX size={16} aria-hidden="true" />
          </span>
        </div>

        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-faint">
          Erro 404
        </p>
        <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.04em] text-ink sm:text-[36px]">
          Página não encontrada
        </h1>
        <p className="mx-auto mt-3 max-w-[420px] text-[13px] leading-relaxed text-muted">
          O endereço que você tentou acessar não existe, foi movido ou você não tem
          permissão para visualizá-lo.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <Button variant="accent" onClick={() => navigate('/')}>
            <Compass size={15} />
            Ir para o Dashboard
          </Button>
          <Button variant="soft" onClick={() => navigate(-1)}>
            <ArrowLeft size={15} />
            Voltar
          </Button>
        </div>

        <div className="mt-9 pt-5" style={{ borderTop: '1px solid var(--line)' }}>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
            Acesso rápido
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {shortcuts.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-full px-3.5 py-1.5 text-[12px] font-medium text-muted transition-colors hover:text-accent"
                style={{
                  background: 'var(--bg)',
                  boxShadow: 'var(--shadow-xs)',
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
