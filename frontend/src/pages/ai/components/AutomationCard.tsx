import { useState } from 'react'
import { aiApi } from '@/api'
import { Button, Card, Input, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { relative } from '@/lib/format'
import type { Automation } from '@/types'

const CONFIG_LABELS: Record<string, string> = {
  hours_before: 'Horas antes',
  max_reminders: 'Máx. lembretes',
  days_before: 'Dias antes',
}

export function AutomationCard({ automation: a, writable }: { automation: Automation; writable: boolean }) {
  const numeric = Object.entries(a.config).filter(([, v]) => typeof v === 'number') as [string, number][]
  const [config, setConfig] = useState<Record<string, string>>(() => Object.fromEntries(numeric.map(([k, v]) => [k, String(v)])))
  const dirty = numeric.some(([k, v]) => String(v) !== config[k])

  const toggle = useAction((active: boolean) => aiApi.updateAutomation(a.id, { active }), {
    success: (r) => (r.active ? `“${r.name}” ativada` : `“${r.name}” desativada`),
    invalidate: [['ai', 'automations']],
  })
  const save = useAction(
    () => aiApi.updateAutomation(a.id, { config: { ...a.config, ...Object.fromEntries(Object.entries(config).map(([k, v]) => [k, Number(v)])) } }),
    { success: 'Configuração salva', invalidate: [['ai', 'automations']] },
  )

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{a.name}</h3>
          <p className="mt-1 text-sm text-slate-500">{a.description}</p>
        </div>
        <Switch checked={a.active} disabled={!writable || toggle.isPending} onChange={(v) => toggle.mutate(v)} label={a.name} />
      </div>
      {numeric.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          {numeric.map(([k]) => (
            <Input
              key={k}
              label={CONFIG_LABELS[k] ?? k}
              type="number"
              min={0}
              wrapperClassName="w-32"
              disabled={!writable}
              value={config[k]}
              onChange={(e) => setConfig((c) => ({ ...c, [k]: e.target.value }))}
            />
          ))}
          {writable && dirty && (
            <Button size="md" variant="soft" loading={save.isPending} onClick={() => save.mutate()}>
              Salvar
            </Button>
          )}
        </div>
      )}
      <p className="mt-4 text-[11px] text-slate-400">{a.last_run_at ? `Última execução ${relative(a.last_run_at)}` : 'Ainda não executada'}</p>
    </Card>
  )
}
