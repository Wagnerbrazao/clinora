import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, History } from 'lucide-react'
import { useState } from 'react'
import { aiApi } from '@/api'
import { AiActionCard } from '@/components/ai/AiActionCard'
import { Card, EmptyState, PageHeader, PageLoader, Tabs } from '@/components/ui'
import type { AiAction } from '@/types'
import { AiStatsHeader } from './components/AiStatsHeader'
import { AiStatusChip } from './components/AiStatusChip'

type Tab = 'pending' | 'history'

async function fetchHistory(): Promise<AiAction[]> {
  const lists = await Promise.all((['EXECUTED', 'REJECTED', 'FAILED'] as const).map((s) => aiApi.actions(s)))
  return lists.flat().sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export default function ApprovalsPage() {
  const [tab, setTab] = useState<Tab>('pending')
  const pending = useQuery({ queryKey: ['ai', 'actions', 'PROPOSED'], queryFn: () => aiApi.actions('PROPOSED'), refetchInterval: 15_000 })
  const history = useQuery({ queryKey: ['ai', 'actions', 'history'], queryFn: fetchHistory, enabled: tab === 'history' })
  const current = tab === 'pending' ? pending : history
  const list = current.data ?? []

  return (
    <>
      <PageHeader title="Aprovações" subtitle="Seu time de agentes de IA sugere; nada sai sem a clínica aprovar." actions={<AiStatusChip />} />
      <AiStatsHeader />
      <Tabs
        className="mb-6"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'pending', label: 'Aguardando você', count: pending.data?.length },
          { key: 'history', label: 'Histórico' },
        ]}
      />
      {current.isLoading ? (
        <PageLoader />
      ) : !list.length ? (
        <Card>
          {tab === 'pending' ? (
            <EmptyState icon={<BadgeCheck className="size-5" />} title="Tudo em dia" description="Não há sugestões aguardando aprovação. As automações e o WhatsApp vão trazer novas aqui." />
          ) : (
            <EmptyState icon={<History className="size-5" />} title="Sem histórico ainda" description="Ações aprovadas, recusadas ou com falha aparecem aqui." />
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <AiActionCard key={a.id} action={a} compact={tab === 'history'} />
          ))}
        </div>
      )}
    </>
  )
}
