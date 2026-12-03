import { useQuery } from '@tanstack/react-query'
import { Play, Workflow } from 'lucide-react'
import { aiApi } from '@/api'
import { Button, Card, EmptyState, PageHeader, PageLoader } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { AutomationCard } from './components/AutomationCard'

export default function AutomationsPage() {
  const { can } = useAuth()
  const writable = can('ai:configure')
  const { data = [], isLoading } = useQuery({ queryKey: ['ai', 'automations'], queryFn: aiApi.automations })
  const run = useAction(() => aiApi.runAutomations(), {
    success: (r) => (r.created ? `${r.created} sugest${r.created === 1 ? 'ão criada' : 'ões criadas'}` : 'Nenhuma sugestão nova agora'),
    invalidate: [['ai']],
  })
  return (
    <>
      <PageHeader
        title="Automações"
        subtitle="Fluxos proativos: confirmam consultas, recuperam faltas e cobram o que está em aberto — sem encher o paciente."
        actions={writable && <Button icon={<Play className="size-4" />} loading={run.isPending} onClick={() => run.mutate()}>Rodar agora</Button>}
      />
      {isLoading ? (
        <PageLoader />
      ) : !data.length ? (
        <Card>
          <EmptyState icon={<Workflow className="size-5" />} title="Nenhuma automação" />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((a) => (
            <AutomationCard key={a.id} automation={a} writable={writable} />
          ))}
        </div>
      )}
    </>
  )
}
