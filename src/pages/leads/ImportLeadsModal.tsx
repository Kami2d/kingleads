import { useRef, useState } from 'react'
import { CloudUpload, Download, FileSpreadsheet, Upload } from 'lucide-react'
import type { LeadOrigin, LeadStatus } from '../../types'
import { LEAD_ORIGIN_META, LEAD_ORIGIN_OPTIONS, LEAD_STATUS_META } from '../../data/catalog'
import { importedLeadsSeed } from '../../data/mockData'
import { useAppData, type NewLeadInput } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { downloadCsv } from '../../utils/csv'
import { formatCurrency } from '../../utils/format'
import { cn } from '../../utils/cn'

interface ImportLeadsModalProps {
  open: boolean
  onClose: () => void
}

function normalizeHeader(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function parseCsv(text: string): NewLeadInput[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const delimiter = lines[0].includes(';') ? ';' : ','
  const headers = lines[0].split(delimiter).map(normalizeHeader)

  const originKeys = new Map<string, LeadOrigin>()
  Object.entries(LEAD_ORIGIN_META).forEach(([key, meta]) => {
    originKeys.set(normalizeHeader(key), key as LeadOrigin)
    originKeys.set(normalizeHeader(meta.label), key as LeadOrigin)
  })
  const statusKeys = new Map<string, LeadStatus>()
  Object.entries(LEAD_STATUS_META).forEach(([key, meta]) => {
    statusKeys.set(normalizeHeader(key), key as LeadStatus)
    statusKeys.set(normalizeHeader(meta.label), key as LeadStatus)
  })

  const rows: NewLeadInput[] = []
  for (const line of lines.slice(1)) {
    const cells = line
      .split(delimiter)
      .map((cell) => cell.replace(/^"|"$/g, '').replace(/""/g, '"').trim())
    const record: Record<string, string> = {}
    headers.forEach((header, index) => {
      record[header] = cells[index] ?? ''
    })

    const name = record.nome || record.name || record.contato || ''
    const email = record.email || record['e-mail'] || ''
    if (!name && !email) continue

    const rawValue = record.valor || record.value || '0'
    const numericValue = Number(
      rawValue.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'),
    )

    rows.push({
      name: name || email,
      company: record.empresa || record.company || 'Empresa não informada',
      email,
      phone: record.telefone || record.phone || record.whatsapp || '',
      whatsapp: record.whatsapp || undefined,
      website: record.website || record.site || undefined,
      instagram: record.instagram || undefined,
      origin: originKeys.get(normalizeHeader(record.origem || record.origin || '')) ?? 'outros',
      status: statusKeys.get(normalizeHeader(record.status || '')) ?? 'novo',
      value: Number.isFinite(numericValue) ? numericValue : 0,
      owner: record.responsavel || record.owner || '',
      notes: record.observacoes || record.notes || 'Lead importado via arquivo CSV.',
      createdAt: new Date().toISOString(),
    })
  }

  return rows
}

export function ImportLeadsModal({ open, onClose }: ImportLeadsModalProps) {
  const { addLeads, profile } = useAppData()
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<NewLeadInput[]>([])

  const reset = () => {
    setFileName('')
    setRows([])
    setDragging(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const close = () => {
    reset()
    onClose()
  }

  const readFile = (file: File) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result ?? ''))
      if (parsed.length === 0) {
        setRows([])
        toast({
          title: 'Nada para importar',
          description: 'Não encontramos leads válidos no arquivo. Verifique as colunas.',
          tone: 'error',
        })
        return
      }
      setRows(parsed)
    }
    reader.onerror = () => {
      toast({
        title: 'Falha na leitura',
        description: 'Não foi possível ler o arquivo selecionado.',
        tone: 'error',
      })
    }
    reader.readAsText(file)
  }

  const useDemo = () => {
    setFileName('lista-exemplo.csv')
    setRows(importedLeadsSeed.map((lead) => ({ ...lead, owner: lead.owner || profile.name })))
  }

  const confirmImport = () => {
    if (rows.length === 0) return
    addLeads(
      rows.map((row) => ({
        ...row,
        owner: row.owner || profile.name,
        notes: row.notes || 'Lead importado via arquivo CSV.',
      })),
    )
    toast({
      title: 'Importação concluída',
      description: `${rows.length} leads foram adicionados à sua base.`,
      tone: 'success',
    })
    close()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Importar leads"
      description="Envie um arquivo CSV ou use a lista de exemplo para testar o fluxo."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button variant="accent" disabled={rows.length === 0} onClick={confirmImport}>
            <Upload size={15} />
            Importar {rows.length > 0 ? `${rows.length} leads` : 'leads'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            const file = event.dataTransfer.files?.[0]
            if (file) readFile(file)
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed px-5 py-8 text-center transition-colors',
            dragging
              ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)]'
              : 'border-[color:var(--line-strong)] bg-[color:var(--bg)]/40 hover:border-[color:var(--accent-border)]',
          )}
          style={{
            background: dragging ? undefined : 'var(--surface-soft)',
            boxShadow: 'var(--shadow-in-sm)',
          }}
        >
          <span className="grid h-11 w-11 place-items-center rounded-[11px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
            <CloudUpload size={20} />
          </span>
          <p className="mt-3 text-[12.5px] font-semibold text-ink">
            {fileName || 'Arraste seu CSV aqui'}
          </p>
          <p className="mt-1 text-[10.5px] text-muted">
            ou clique para selecionar um arquivo · até 5 MB
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[color:var(--accent-ink)]">
            <FileSpreadsheet size={12} />
            {fileName ? 'Trocar arquivo' : 'Selecionar arquivo'}
          </span>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) readFile(file)
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv('modelo-importacao-leads.csv', [
                {
                  nome: 'Nome do contato',
                  empresa: 'Empresa',
                  email: 'email@empresa.com.br',
                  telefone: '(11) 90000-0000',
                  origem: 'Instagram',
                  status: 'Novo',
                  valor: 12000,
                  responsavel: profile.name,
                },
              ])
            }
            className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <Download size={12} />
            Baixar modelo CSV
          </button>
          <button
            type="button"
            onClick={useDemo}
            className="text-[10.5px] font-semibold text-[color:var(--accent-ink)] transition-opacity hover:opacity-75"
          >
            Usar lista de exemplo
          </button>
        </div>

        {rows.length > 0 ? (
          <div className="overflow-hidden rounded-[11px] border border-[color:var(--line)]">
            <div className="flex items-center justify-between gap-3 border-b border-[color:var(--line)] bg-[color:var(--surface-soft)] px-3.5 py-2.5">
              <p className="text-[10.5px] font-semibold text-ink">Prévia da importação</p>
              <Badge tone="success">{rows.length} leads válidos</Badge>
            </div>
            <div className="max-h-[230px] overflow-y-auto">
              <table className="neo-table">
                <thead>
                  <tr>
                    <th>Contato</th>
                    <th className="hidden sm:table-cell">Empresa</th>
                    <th className="hidden sm:table-cell">Origem</th>
                    <th className="text-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 20).map((row, index) => (
                    <tr key={`${row.email}-${index}`}>
                      <td>
                        <p className="text-[11.5px] font-semibold text-ink">{row.name}</p>
                        <p className="text-[9.5px] text-muted">{row.email || row.phone}</p>
                      </td>
                      <td className="hidden text-[11px] text-muted sm:table-cell">
                        {row.company}
                      </td>
                      <td className="hidden sm:table-cell">
                        <Badge tone="neutral">{LEAD_ORIGIN_META[row.origin].label}</Badge>
                      </td>
                      <td className="text-right text-[11px] font-semibold tabular-nums text-ink">
                        {formatCurrency(row.value, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-[10px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] px-3.5 py-3">
            <p className="text-[10.5px] font-semibold text-ink">Colunas reconhecidas</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              nome, empresa, email, telefone, whatsapp, website, instagram, origem, status,
              valor, responsavel e observacoes.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {LEAD_ORIGIN_OPTIONS.map((option) => (
                <span
                  key={option.value}
                  className="rounded-[5px] bg-[color:var(--bg)] px-1.5 py-0.5 text-[9px] text-muted shadow-[var(--shadow-in-sm)]"
                >
                  {option.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
