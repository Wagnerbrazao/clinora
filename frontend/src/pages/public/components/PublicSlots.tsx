import { useQuery } from '@tanstack/react-query'
import { publicApi } from '@/api'
import { Spinner } from '@/components/ui'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'

interface Props {
  slug: string
  professional: number
  service?: number
  date: string
  value: string | null
  onChange: (iso: string) => void
}

export function PublicSlots({ slug, professional, service, date, value, onChange }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['public-slots', slug, professional, service, date],
    queryFn: () => publicApi.slots(slug, professional, date, service),
  })
  if (isLoading) return <div className="flex justify-center py-6"><Spinner className="text-brand-500" /></div>
  if (!data?.length)
    return <p className="rounded-2xl bg-slate-50 py-6 text-center text-sm text-slate-500">Nenhum horário livre neste dia. Tente outra data.</p>
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
      {data.map((iso) => (
        <button
          type="button"
          key={iso}
          onClick={() => onChange(iso)}
          className={cn(
            'rounded-xl border py-2.5 text-sm font-medium tabular-nums transition-colors',
            value === iso ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50',
          )}
        >
          {time(iso)}
        </button>
      ))}
    </div>
  )
}
