import { useQuery } from '@tanstack/react-query'
import { aiApi } from '@/api'
import { cn } from '@/lib/cn'

export function AiStatusChip() {
  const { data } = useQuery({ queryKey: ['ai', 'status'], queryFn: aiApi.status, staleTime: 60_000 })
  if (!data) return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium',
        data.llm ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700',
      )}
      title={data.llm ? 'Modelo de linguagem conectado' : 'Sem chave de API: usando respostas de demonstração'}
    >
      <span className={cn('size-2 rounded-full', data.llm ? 'bg-emerald-500' : 'bg-amber-500')} />
      {data.llm ? `IA conectada · ${data.model}` : 'IA em modo demonstração'}
    </span>
  )
}
