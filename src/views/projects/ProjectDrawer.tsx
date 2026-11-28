import { useEffect, useState, type CSSProperties } from 'react'
import {
  CalendarDays,
  Check,
  Clapperboard,
  Clock3,
  Download,
  FileImage,
  Globe2,
  ListChecks,
  Pencil,
  Plus,
  Send,
  Trash,
  Wallet,
} from 'lucide-react'
import type { Project } from '../../types'
import { PROJECT_STATUS_META } from '../../data/catalog'
import { normalizeSiteUrl } from '../../data/projectMedia'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Drawer } from '../../components/ui/Drawer'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Progress } from '../../components/ui/Progress'
import { getProjectFileUrl } from '../../services/projectFiles'
import { formatCurrency, formatFileSize } from '../../utils/format'
import {
  daysBetween,
  formatDateTime,
  formatLongDate,
  formatShortDate,
  relativeTime,
  startOfDay,
} from '../../utils/date'
import { cn } from '../../utils/cn'

interface ProjectDrawerProps {
  project: Project | null
  open: boolean
  onClose: () => void
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}

export function ProjectDrawer({ project, open, onClose, onEdit, onDelete }: ProjectDrawerProps) {
  const {
    profile,
    owners,
    updateProjectProgress,
    updateProjectNotes,
    addProjectTask,
    toggleProjectTask,
    addProjectUpdate,
  } = useAppData()
  const { toast } = useToast()

  const [progress, setProgress] = useState(0)
  const [notes, setNotes] = useState('')
  const [newTask, setNewTask] = useState('')
  const [taskAssignee, setTaskAssignee] = useState(profile.name)
  const [taskDue, setTaskDue] = useState('')
  const [updateText, setUpdateText] = useState('')
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    const attachments = project?.attachments ?? []
    let active = true
    setFileUrls({})
    if (attachments.length === 0) return () => { active = false }

    Promise.all(
      attachments.map(async (item) => [item.path, await getProjectFileUrl(item.path)] as const),
    )
      .then((entries) => {
        if (!active) return
        setFileUrls(
          Object.fromEntries(
            entries.filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
          ),
        )
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [project?.id, project?.attachments])

  useEffect(() => {
    if (!project) return
    setProgress(project.progress)
    setNotes(project.notes)
    setNewTask('')
    setTaskDue('')
    setUpdateText('')
  }, [project?.id, project?.progress, project?.notes, project])

  if (!project) {
    return (
      <Drawer open={false} onClose={onClose} title="Detalhes do projeto">
        <span />
      </Drawer>
    )
  }

  const statusMeta = PROJECT_STATUS_META[project.status]
  const siteUrl = project.siteUrl ? normalizeSiteUrl(project.siteUrl) : null
  const attachments = project.attachments ?? []
  const videoFormats = project.videoFormats ?? []
  const imageFormats = project.imageFormats ?? []
  const doneTasks = project.tasks.filter((task) => task.done).length
  const daysLeft = daysBetween(startOfDay(new Date()), startOfDay(new Date(project.dueDate)))
  const progressDirty = progress !== project.progress
  const notesDirty = notes.trim() !== project.notes.trim()

  const saveProgress = () => {
    if (!progressDirty) return
    updateProjectProgress(project.id, progress)
    toast({
      title: 'Progresso atualizado',
      description: `${project.name} está em ${Math.round(progress)}%.`,
      tone: 'success',
    })
  }

  const submitTask = () => {
    if (!newTask.trim()) return
    addProjectTask(project.id, newTask.trim(), taskAssignee, taskDue || undefined)
    setNewTask('')
    setTaskDue('')
    toast({
      title: 'Tarefa adicionada',
      description: 'A tarefa entrou no checklist do projeto.',
      tone: 'success',
    })
  }

  const submitUpdate = () => {
    if (!updateText.trim()) return
    addProjectUpdate(project.id, updateText.trim())
    setUpdateText('')
    toast({
      title: 'Atualização publicada',
      description: 'O histórico do projeto foi atualizado.',
      tone: 'success',
    })
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={project.name}
      width={508}
      header={
        <div className="flex items-start gap-3">
          <Avatar name={project.company} size={44} />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink">
              {project.name}
            </h2>
            <p className="truncate text-[11.5px] text-muted">{project.company}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              <Badge tone="neutral">{doneTasks}/{project.tasks.length} tarefas</Badge>
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button variant="danger" size="sm" onClick={() => onDelete(project)}>
            <Trash size={14} />
            Excluir
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fechar
            </Button>
            <Button variant="accent" size="sm" onClick={() => onEdit(project)}>
              <Pencil size={14} />
              Editar
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <div className="inset-surface col-span-2 p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
                  Valor do projeto
                </p>
                <p className="mt-1 text-[19px] font-semibold tabular-nums tracking-[-0.03em] text-ink">
                  {formatCurrency(project.value)}
                </p>
              </div>
              <span className="grid h-9 w-9 flex-none place-items-center rounded-[9px] bg-[color:var(--success-soft)] text-[color:var(--success-ink)]">
                <Wallet size={16} />
              </span>
            </div>
            <p className="mt-1 text-[9.5px] text-muted">
              Início em {formatLongDate(project.startDate)}
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Responsável
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <Avatar name={project.owner} size={18} />
              <span className="truncate">{project.owner}</span>
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Prazo de entrega
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <CalendarDays size={13} className="text-faint" />
              {formatShortDate(project.dueDate)}
            </p>
            <p
              className={cn(
                'mt-0.5 text-[9px]',
                daysLeft < 0
                  ? 'text-[color:var(--danger-ink)]'
                  : daysLeft <= 7
                    ? 'text-[color:var(--warning-ink)]'
                    : 'text-faint',
              )}
            >
              {daysLeft < 0
                ? `${Math.abs(daysLeft)} dias em atraso`
                : daysLeft === 0
                  ? 'Entrega hoje'
                  : `${daysLeft} dias restantes`}
            </p>
          </div>
        </div>

        {siteUrl || videoFormats.length > 0 || imageFormats.length > 0 || attachments.length > 0 ? (
          <div>
            <div className="mb-2.5 flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-[color:var(--bg)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
                <Globe2 size={13} />
              </span>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
                Site e entregas
              </p>
            </div>

            {siteUrl ? (
              <div className="overflow-hidden rounded-[11px] border border-[color:var(--line)] bg-[color:var(--surface-soft)]">
                <div className="flex items-center justify-between gap-2 border-b border-[color:var(--line)] px-3 py-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-medium text-ink">
                    <Globe2 size={12} className="flex-none text-faint" />
                    <span className="truncate">{siteUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <a
                    href={siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-none text-[9.5px] font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
                  >
                    Abrir site ↗
                  </a>
                </div>
                <div className="relative h-[150px] bg-white">
                  <iframe
                    src={siteUrl}
                    title={`Prévia do site de ${project.name}`}
                    loading="lazy"
                    sandbox="allow-scripts allow-same-origin allow-popups"
                    className="pointer-events-none h-full w-full border-0"
                  />
                  <a
                    href={siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir o site de ${project.name} em uma nova aba`}
                    className="absolute inset-0"
                  />
                </div>
                <p className="px-3 py-2 text-[9px] leading-relaxed text-faint">
                  Clique na prévia para abrir o site em uma nova aba. Alguns sites bloqueiam a
                  exibição em iframe.
                </p>
              </div>
            ) : null}

            {videoFormats.length > 0 ? (
              <div className="mt-2.5">
                <p className="mb-1 text-[9px] font-medium uppercase tracking-[0.08em] text-faint">
                  Formatos de vídeo
                </p>
                <div className="flex flex-wrap gap-1">
                  {videoFormats.map((format) => (
                    <Badge key={format} tone="violet">
                      {format}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {imageFormats.length > 0 ? (
              <div className="mt-2.5">
                <p className="mb-1 text-[9px] font-medium uppercase tracking-[0.08em] text-faint">
                  Formatos de imagem
                </p>
                <div className="flex flex-wrap gap-1">
                  {imageFormats.map((format) => (
                    <Badge key={format} tone="accent">
                      {format}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {attachments.length > 0 ? (
              <div className="mt-2.5 space-y-1.5">
                {attachments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-[9px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] px-2.5 py-2"
                  >
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-[7px] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]">
                      {item.category === 'video' ? (
                        <Clapperboard size={13} />
                      ) : (
                        <FileImage size={13} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10.5px] font-medium text-ink">
                        {item.name}
                      </span>
                      <span className="text-[9px] text-faint">
                        {item.category === 'video' ? 'Edição de vídeo' : 'Artes gráficas'} ·{' '}
                        {formatFileSize(item.size)}
                      </span>
                    </span>
                    {fileUrls[item.path] ? (
                      <a
                        href={fileUrls[item.path]}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={item.name}
                        aria-label={`Abrir ${item.name}`}
                        className="icon-btn icon-btn-sm icon-btn-ghost flex-none"
                      >
                        <Download size={13} />
                      </a>
                    ) : (
                      <span className="flex-none text-[9px] text-faint">—</span>
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Progresso da entrega
            </p>
            <span className="text-[11px] font-semibold tabular-nums text-ink">{progress}%</span>
          </div>
          <div className="inset-surface p-3.5">
            <Progress value={progress} height={7} />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(event) => setProgress(Number(event.target.value))}
              onKeyUp={saveProgress}
              onPointerUp={saveProgress}
              aria-label="Ajustar progresso do projeto"
              className="neo-range mt-4"
              style={{ '--fill': `${progress}%` } as CSSProperties}
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {[25, 50, 75, 100].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setProgress(value)
                      updateProjectProgress(project.id, value)
                    }}
                    className={cn(
                      'rounded-[6px] px-2 py-1 text-[9.5px] font-semibold transition-colors',
                      project.progress === value
                        ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                        : 'text-muted hover:bg-[color:var(--hover)] hover:text-ink',
                    )}
                  >
                    {value}%
                  </button>
                ))}
              </div>
              <Button
                variant="soft"
                size="sm"
                onClick={saveProgress}
                disabled={!progressDirty}
              >
                Salvar
              </Button>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Checklist
            </p>
            <span className="text-[9.5px] text-muted">
              {doneTasks} de {project.tasks.length} concluídas
            </span>
          </div>

          <div className="space-y-1.5">
            {project.tasks.length === 0 ? (
              <p className="rounded-[9px] border border-dashed border-[color:var(--line-strong)] px-3 py-4 text-center text-[10.5px] text-muted">
                Nenhuma tarefa cadastrada. Adicione a primeira ao lado.
              </p>
            ) : (
              project.tasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-start gap-2.5 rounded-[9px] border border-[color:var(--line)] bg-[color:var(--surface-soft)] px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleProjectTask(project.id, task.id)}
                    aria-label={task.done ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                    className={cn(
                      'mt-0.5 grid h-[17px] w-[17px] flex-none place-items-center rounded-[5px] transition-all',
                      task.done
                        ? 'bg-[color:var(--success)] text-white shadow-[var(--shadow-xs)]'
                        : 'bg-[color:var(--bg)] text-transparent shadow-[var(--shadow-in-sm)] hover:text-[color:var(--text-3)]',
                    )}
                  >
                    <Check size={10} strokeWidth={3.3} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-[10.5px] font-medium leading-snug',
                        task.done ? 'text-faint line-through' : 'text-ink',
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[8.5px] text-faint">
                      <span className="flex items-center gap-1">
                        <Avatar name={task.assignee} size={12} />
                        {task.assignee}
                      </span>
                      {task.dueDate ? (
                        <span className="flex items-center gap-0.5">
                          <Clock3 size={8} />
                          {formatShortDate(task.dueDate)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-2.5 space-y-2 rounded-[9px] border border-[color:var(--line)] p-2.5">
            <Input
              placeholder="Nova tarefa…"
              value={newTask}
              onChange={(event) => setNewTask(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitTask()
                }
              }}
              className="h-9"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={taskAssignee}
                onChange={(event) => setTaskAssignee(event.target.value)}
                options={owners.map((owner) => ({ value: owner, label: owner }))}
                containerClassName="min-w-[132px] flex-1"
                className="h-9"
                aria-label="Responsável pela tarefa"
              />
              <Input
                type="date"
                value={taskDue}
                onChange={(event) => setTaskDue(event.target.value)}
                containerClassName="w-[132px]"
                className="h-9"
                aria-label="Prazo da tarefa"
              />
              <Button
                variant="accent"
                size="sm"
                onClick={submitTask}
                disabled={!newTask.trim()}
                aria-label="Adicionar tarefa"
                className="h-9 w-9 px-0"
              >
                <Plus size={15} />
              </Button>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Notas do projeto
            </p>
            {notesDirty ? (
              <button
                type="button"
                onClick={() => {
                  updateProjectNotes(project.id, notes)
                  toast({
                    title: 'Notas salvas',
                    description: 'As observações do projeto foram atualizadas.',
                    tone: 'success',
                  })
                }}
                className="text-[10px] font-semibold text-[color:var(--accent-ink)] hover:opacity-75"
              >
                Salvar notas
              </button>
            ) : null}
          </div>
          <Textarea
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Observações internas, alinhamentos e pendências…"
          />
        </div>

        <div>
          <div className="mb-2.5 flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-[color:var(--bg)] text-[color:var(--accent-ink)] shadow-[var(--shadow-in-sm)]">
              <ListChecks size={13} />
            </span>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Histórico de atualizações
            </p>
          </div>

          <div className="flex items-end gap-2">
            <Input
              placeholder="Publicar uma atualização…"
              value={updateText}
              onChange={(event) => setUpdateText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitUpdate()
                }
              }}
            />
            <Button
              variant="accent"
              size="sm"
              className="h-10 w-10 flex-none px-0"
              onClick={submitUpdate}
              disabled={!updateText.trim()}
              aria-label="Publicar atualização"
            >
              <Send size={15} />
            </Button>
          </div>

          <div className="timeline mt-4 space-y-3.5">
            {project.updates.length === 0 ? (
              <p className="pb-2 pl-9 text-[10.5px] text-muted">
                Nenhuma atualização publicada ainda.
              </p>
            ) : (
              project.updates.map((item) => (
                <div key={item.id} className="relative flex gap-3">
                  <span className="relative z-10 grid h-[26px] w-[26px] flex-none place-items-center rounded-full shadow-[var(--shadow-xs)]">
                    <Avatar name={item.author} size={26} />
                  </span>
                  <div className="min-w-0 flex-1 pb-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-semibold text-ink">{item.author}</span>
                      <span
                        className="flex-none text-[9px] text-faint"
                        title={formatDateTime(item.date)}
                      >
                        {relativeTime(item.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Drawer>
  )
}
