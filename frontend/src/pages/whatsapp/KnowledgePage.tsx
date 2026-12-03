import { useQuery } from '@tanstack/react-query'
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { knowledgeApi } from '@/api'
import { Button, Card, EmptyState, IconButton, Input, Modal, PageHeader, PageLoader, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { relative } from '@/lib/format'
import type { KnowledgeEntry } from '@/types'

type Editing = Partial<KnowledgeEntry> | null

export default function KnowledgePage() {
  const { can } = useAuth()
  const writable = can('ai:configure')
  const [editing, setEditing] = useState<Editing>(null)
  const { data = [], isLoading } = useQuery({ queryKey: ['knowledge'], queryFn: knowledgeApi.list })
  const remove = useAction((id: number) => knowledgeApi.remove(id), { success: 'Entrada removida', invalidate: [['knowledge']] })

  return (
    <>
      <PageHeader
        title="Base de conhecimento"
        subtitle="O que a IA sabe sobre a clínica: convênios, preparo de exames, endereço, políticas…"
        actions={writable && <Button icon={<Plus className="size-4" />} onClick={() => setEditing({ title: '', content: '' })}>Nova entrada</Button>}
      />
      {isLoading ? (
        <PageLoader />
      ) : !data.length ? (
        <Card>
          <EmptyState icon={<BookOpen className="size-5" />} title="Base vazia" description="Adicione informações para a IA responder os pacientes com precisão." />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((k) => (
            <Card key={k.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{k.title}</h3>
                {writable && (
                  <div className="flex shrink-0">
                    <IconButton onClick={() => setEditing(k)} aria-label="Editar"><Pencil className="size-4" /></IconButton>
                    <IconButton
                      onClick={() => confirm(`Remover “${k.title}”?`) && remove.mutate(k.id)}
                      aria-label="Remover"
                      className="hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                )}
              </div>
              <p className="mt-2 line-clamp-6 flex-1 text-sm whitespace-pre-line text-slate-600">{k.content}</p>
              <p className="mt-3 text-[11px] text-slate-400">Criada {relative(k.created_at)}</p>
            </Card>
          ))}
        </div>
      )}
      {editing && <KnowledgeModal entry={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function KnowledgeModal({ entry, onClose }: { entry: Partial<KnowledgeEntry>; onClose: () => void }) {
  const [title, setTitle] = useState(entry.title ?? '')
  const [content, setContent] = useState(entry.content ?? '')
  const save = useAction(
    () => (entry.id ? knowledgeApi.update(entry.id, { title, content }) : knowledgeApi.create({ title, content })),
    { success: 'Base de conhecimento atualizada', invalidate: [['knowledge']], onSuccess: onClose },
  )
  return (
    <Modal
      open
      onClose={onClose}
      title={entry.id ? 'Editar entrada' : 'Nova entrada'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!title.trim() || !content.trim()}>Salvar</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input label="Título" placeholder="Ex.: Convênios aceitos" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea label="Conteúdo" rows={10} placeholder="Escreva como explicaria para um paciente." value={content} onChange={(e) => setContent(e.target.value)} />
      </div>
    </Modal>
  )
}
