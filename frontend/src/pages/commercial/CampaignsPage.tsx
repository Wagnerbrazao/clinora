import { useQuery } from '@tanstack/react-query'
import { Megaphone, Plus } from 'lucide-react'
import { useState } from 'react'
import { campaignsApi } from '@/api'
import { Button, Card, EmptyState, PageHeader, PageLoader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { CampaignModal } from './components/CampaignModal'
import { CampaignRow } from './components/CampaignRow'

export default function CampaignsPage() {
  const { can } = useAuth()
  const [creating, setCreating] = useState(false)
  const { data = [], isLoading } = useQuery({ queryKey: ['campaigns'], queryFn: campaignsApi.list })
  return (
    <>
      <PageHeader
        title="Campanhas"
        subtitle="Reative pacientes e divulgue novidades pelo WhatsApp"
        actions={can('commercial:write') && <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>Nova campanha</Button>}
      />
      {isLoading ? (
        <PageLoader />
      ) : data.length === 0 ? (
        <Card><EmptyState icon={<Megaphone className="size-5" />} title="Nenhuma campanha" description="Crie uma campanha, confira o público e envie." /></Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {data.map((c) => <CampaignRow key={c.id} campaign={c} />)}
        </div>
      )}
      <CampaignModal open={creating} onClose={() => setCreating(false)} onCreated={() => undefined} />
    </>
  )
}
