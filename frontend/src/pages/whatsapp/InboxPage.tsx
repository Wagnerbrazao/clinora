import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, PageHeader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ConversationList } from './components/ConversationList'
import { SimulatePanel } from './components/SimulatePanel'
import { Thread } from './components/Thread'

export default function InboxPage() {
  const { can } = useAuth()
  const qc = useQueryClient()
  const [selected, setSelected] = useState<number | null>(null)
  const select = (id: number) => {
    setSelected(id)
    qc.invalidateQueries({ queryKey: ['conversations', 'list'] })
  }
  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[520px] flex-col gap-4">
      <PageHeader title="Caixa de entrada" subtitle="Conversas do WhatsApp da clínica — a IA responde com a base de conhecimento e você aprova." />
      {can('whatsapp:write') && <SimulatePanel onSent={select} />}
      <Card className="flex min-h-0 flex-1 overflow-hidden">
        <div className={selected ? 'hidden md:flex' : 'flex w-full md:w-auto'}>
          <ConversationList selected={selected} onSelect={select} />
        </div>
        <div className={selected ? 'flex min-w-0 flex-1' : 'hidden min-w-0 flex-1 md:flex'}>
          <Thread id={selected} />
        </div>
      </Card>
    </div>
  )
}
