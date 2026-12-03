import { Plus } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateTime } from '@/lib/format'
import type { MedicalRecord } from '@/types'

interface Props {
  records: MedicalRecord[]
  selected: number | null
  canWrite: boolean
  onSelect: (id: number | null) => void
}

export function RecordList({ records, selected, canWrite, onSelect }: Props) {
  return (
    <Card className="p-3">
      <div className="mb-2 flex items-center justify-between px-2 pt-1">
        <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Histórico</p>
        {canWrite && (
          <Button size="sm" variant="ghost" icon={<Plus className="size-3.5" />} onClick={() => onSelect(null)}>
            Nova
          </Button>
        )}
      </div>
      {!records.length && <p className="px-2 py-4 text-sm text-slate-400">Nenhuma evolução ainda.</p>}
      <div className="space-y-1">
        {records.map((r) => (
          <button
            key={r.id}
            onClick={() => onSelect(r.id)}
            className={cn('w-full rounded-xl px-3 py-2.5 text-left transition-colors', selected === r.id ? 'bg-brand-50' : 'hover:bg-slate-50')}
          >
            <p className="text-sm font-medium text-slate-800">{dateTime(r.created_at)}</p>
            <p className="truncate text-xs text-slate-500">{r.professional_name}</p>
            <div className="mt-1 flex gap-1">
              {r.ai_generated && <Badge tone="violet">IA</Badge>}
              {r.signed_at ? <Badge tone="green">Assinado</Badge> : <Badge tone="amber">Rascunho</Badge>}
            </div>
          </button>
        ))}
      </div>
    </Card>
  )
}
