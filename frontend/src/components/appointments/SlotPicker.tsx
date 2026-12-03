import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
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
  /** Horário (HH:MM) a pré-selecionar quando estiver livre — ex.: o ponto clicado na agenda. */
  preferTime?: string
}

/** Grade de horários livres (GET /appointments/slots). */
export function SlotPicker({ professional, date, duration, value, onChange, preferTime }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['slots', professional, date, duration],
    queryFn: () => appointmentsApi.slots(professional!, date, duration),
    enabled: Boolean(professional && date),
  })
  useEffect(() => {
    if (value || !preferTime || !data) return
    const match = data.find((iso) => time(iso) === preferTime)
    if (match) onChange(match)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, preferTime])
  if (!professional) return <p className="text-xs text-slate-400">Escolha o profissional para ver os horários.</p>
  if (isLoading) return <Spinner className="size-4 text-slate-400" />
  if (!data?.length) return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Nenhum horário livre nesta data. Tente outro dia ou outro profissional.</p>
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
