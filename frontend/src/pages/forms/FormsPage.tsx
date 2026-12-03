import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Plus } from 'lucide-react'
import { useState } from 'react'
import { formsApi } from '@/api'
import { Badge, Button, Card, EmptyState, PageHeader, PageLoader } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { FormTemplate } from '@/types'
import { ResponsesList } from './components/ResponsesList'
import { SendFormModal } from './components/SendFormModal'
import { TemplateBuilder } from './components/TemplateBuilder'

export default function FormsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['forms'], queryFn: formsApi.list })
  const [sel, setSel] = useState<number | 'new' | null>(null)
  const [sending, setSending] = useState<FormTemplate | null>(null)
  const selectedId = sel ?? data[0]?.id ?? null
  const template = typeof selectedId === 'number' ? (data.find((t) => t.id === selectedId) ?? null) : null

  return (
    <>
      <PageHeader
        title="Formulários"
        subtitle="Anamnese, termos de consentimento e questionários enviados por link"
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setSel('new')}>
            Novo formulário
          </Button>
        }
      />
      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="mb-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          <Card className="h-fit p-2">
            {!data.length && <EmptyState icon={<ClipboardList className="size-5" />} title="Nenhum formulário" />}
            {data.map((t) => (
              <button
                key={t.id}
                onClick={() => setSel(t.id)}
                className={cn('w-full rounded-xl px-3 py-2.5 text-left transition-colors', selectedId === t.id ? 'bg-brand-50' : 'hover:bg-slate-50')}
              >
                <p className="truncate text-sm font-medium">{t.name}</p>
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  {t.fields.length} perguntas {!t.active && <Badge>Inativo</Badge>}
                </p>
              </button>
            ))}
          </Card>
          {selectedId === null ? (
            <Card>
              <EmptyState title="Crie seu primeiro formulário" />
            </Card>
          ) : (
            <TemplateBuilder
              key={`${selectedId}`}
              template={template}
              onSaved={(t) => setSel(t ? t.id : null)}
              onSend={setSending}
            />
          )}
        </div>
      )}
      <ResponsesList />
      {sending && <SendFormModal template={sending} onClose={() => setSending(null)} />}
    </>
  )
}
