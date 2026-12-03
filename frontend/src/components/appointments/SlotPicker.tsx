import { useQuery } from '@tanstack/react-query'
import { appointmentsApi } from '@/api'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'

interface Props {
  professional: number | null
  date: string
  duration: number
  value: string | null
  onChange: (iso: string) => void
}

/** Grade de horários livres (GET /appointments/slots). */
export function SlotPicker({ professional, date, duration, value, onChange }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['slots', professional, date, duration],
    queryFn: () => appointmentsApi.slots(professional!, date, duration),
    enabled: Boolean(professional && date),
  })
  if (!professional) return <p className="text-xs text-slate-400">Escolha o profissional para ver os horários.</p>
  if (isLoading) return <Spinner className="size-4 text-slate-400" />
  if (!data?.length) return <p className="text-xs text-slate-500">Nenhum horário livre nesta data.</p>
  return (
    <div className="scrollbar-thin grid max-h-40 grid-cols-5 gap-1.5 overflow-y-auto sm:grid-cols-6">
      {data.map((iso) => (
        <button
          type="button"
          key={iso}
          onClick={() => onChange(iso)}
          className={cn(
            'rounded-lg border py-1.5 text-xs font-medium tabular-nums transition-colors',
            value === iso ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 text-slate-700 hover:border-brand-300 hover:bg-brand-50',
          )}
        >
          {time(iso)}
        </button>
      ))}
    </div>
  )
}
