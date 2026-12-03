import { useQuery } from '@tanstack/react-query'
import { Hand, ShieldCheck, Zap } from 'lucide-react'
import { clinicApi } from '@/api'
import { Card, PageHeader, PageLoader, Segmented } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { AI_ACTION_KINDS } from '@/lib/labels'
import type { AiMode } from '@/types'

const MODES: { key: AiMode; label: string }[] = [
  { key: 'auto', label: 'Automático' },
  { key: 'approval', label: 'Com aprovação' },
  { key: 'off', label: 'Desligado' },
]

const LEGEND = [
  { icon: <Zap className="size-4 text-amber-500" />, title: 'Automático', text: 'A IA executa sozinha e registra tudo na auditoria.' },
  { icon: <ShieldCheck className="size-4 text-brand-500" />, title: 'Com aprovação', text: 'A IA sugere e espera alguém da equipe aprovar.' },
  { icon: <Hand className="size-4 text-slate-400" />, title: 'Desligado', text: 'A IA não propõe este tipo de ação.' },
]

export default function AutonomyPage() {
  const { can } = useAuth()
  const writable = can('ai:configure') && can('settings:manage')
  const { data: clinic, isLoading } = useQuery({ queryKey: ['clinic'], queryFn: clinicApi.get })
  const save = useAction((ai_settings: Record<string, AiMode>) => clinicApi.update({ ai_settings }), {
    success: 'Autonomia atualizada',
    invalidate: [['clinic']],
  })
  if (isLoading || !clinic) return <PageLoader />
  const settings = clinic.ai_settings ?? {}
  const kinds = Array.from(new Set([...Object.keys(AI_ACTION_KINDS), ...Object.keys(settings)]))

  return (
    <>
      <PageHeader title="Autonomia da IA" subtitle="Decida, por tipo de ação, o quanto a IA pode agir sozinha." />
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {LEGEND.map((l) => (
          <Card key={l.title} className="flex gap-3 p-4">
            <span className="mt-0.5">{l.icon}</span>
            <div>
              <p className="text-sm font-medium">{l.title}</p>
              <p className="text-xs text-slate-500">{l.text}</p>
            </div>
          </Card>
        ))}
      </div>
      <Card className="divide-y divide-slate-100">
        {kinds.map((k) => (
          <div key={k} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-slate-900">{AI_ACTION_KINDS[k] ?? k}</p>
              <p className="text-xs text-slate-400">{k}</p>
            </div>
            {writable ? (
              <Segmented items={MODES} value={settings[k] ?? 'approval'} onChange={(mode) => save.mutate({ ...settings, [k]: mode })} />
            ) : (
              <span className="text-sm text-slate-600">{MODES.find((m) => m.key === (settings[k] ?? 'approval'))?.label}</span>
            )}
          </div>
        ))}
      </Card>
      {!writable && <p className="mt-3 text-xs text-slate-400">Somente quem pode configurar a IA e a clínica altera a autonomia.</p>}
    </>
  )
}
