import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { leadsApi, stagesApi } from '@/api'
import { Button, Input, PageHeader, PageLoader, toast } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { brl } from '@/lib/format'
import type { Lead } from '@/types'
import { LeadModal } from './components/LeadModal'
import { StageColumn } from './components/StageColumn'

export default function FunnelPage() {
  const { can } = useAuth()
  const qc = useQueryClient()
  const canWrite = can('commercial:write')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ lead: Lead | null; stage: number } | null>(null)
  const stages = useQuery({ queryKey: ['stages'], queryFn: stagesApi.list })
  const leads = useQuery({ queryKey: ['leads'], queryFn: () => leadsApi.list() })

  const move = async (leadId: number, stageId: number) => {
    const prev = qc.getQueryData<Lead[]>(['leads'])
    const lead = prev?.find((l) => l.id === leadId)
    if (!lead || lead.stage === stageId) return
    const stageName = stages.data?.find((s) => s.id === stageId)?.name ?? ''
    qc.setQueryData<Lead[]>(['leads'], (old) => old?.map((l) => (l.id === leadId ? { ...l, stage: stageId, stage_name: stageName } : l)))
    try {
      await leadsApi.move(leadId, stageId)
      qc.invalidateQueries({ queryKey: ['stages'] })
    } catch (e) {
      qc.setQueryData(['leads'], prev)
      toast.error((e as Error).message)
    }
  }

  if (stages.isLoading || leads.isLoading) return <PageLoader />
  const term = search.trim().toLowerCase()
  const all = (leads.data ?? []).filter((l) => !term || `${l.name} ${l.phone} ${l.interest} ${l.source}`.toLowerCase().includes(term))
  const openTotal = all.filter((l) => stages.data?.find((s) => s.id === l.stage)?.kind === 'OPEN').reduce((s, l) => s + l.value_cents, 0)
  const firstStage = stages.data?.[0]?.id ?? 0

  return (
    <>
      <PageHeader
        title="Funil comercial"
        subtitle={`${all.length} leads · ${brl(openTotal)} em negociação`}
        actions={
          <>
            <Input placeholder="Buscar lead" value={search} onChange={(e) => setSearch(e.target.value)} leading={<Search className="size-4" />} />
            {canWrite && <Button icon={<Plus className="size-4" />} onClick={() => setModal({ lead: null, stage: firstStage })}>Novo lead</Button>}
          </>
        }
      />
      <div className="scrollbar-thin -mx-4 flex gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        {(stages.data ?? []).map((s) => (
          <StageColumn
            key={s.id}
            stage={s}
            leads={all.filter((l) => l.stage === s.id)}
            canWrite={canWrite}
            onDropLead={(id) => move(id, s.id)}
            onOpen={(lead) => setModal({ lead, stage: lead.stage })}
            onAdd={() => setModal({ lead: null, stage: s.id })}
          />
        ))}
      </div>
      {modal && <LeadModal lead={modal.lead} stageId={modal.stage} stages={stages.data ?? []} onClose={() => setModal(null)} />}
    </>
  )
}
