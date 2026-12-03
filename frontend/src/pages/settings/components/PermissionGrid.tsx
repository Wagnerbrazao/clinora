import { cn } from '@/lib/cn'
import { PERMISSION_LABELS } from '@/lib/labels'
import type { PermissionOverrides } from '@/types'

type State = 'default' | 'grant' | 'deny'

interface Props {
  permissions: string[]
  rolePermissions: string[]
  overrides: PermissionOverrides
  onChange: (o: PermissionOverrides) => void
}

const OPTIONS: { key: State; label: string }[] = [
  { key: 'default', label: 'Padrão' },
  { key: 'grant', label: 'Conceder' },
  { key: 'deny', label: 'Negar' },
]

/** Ajuste fino: cada permissão segue o cargo, ou é concedida/negada individualmente. */
export function PermissionGrid({ permissions, rolePermissions, overrides, onChange }: Props) {
  const grant = new Set(overrides.grant ?? [])
  const deny = new Set(overrides.deny ?? [])
  const stateOf = (p: string): State => (grant.has(p) ? 'grant' : deny.has(p) ? 'deny' : 'default')

  const set = (p: string, s: State) => {
    grant.delete(p)
    deny.delete(p)
    if (s === 'grant') grant.add(p)
    if (s === 'deny') deny.add(p)
    onChange({ grant: [...grant], deny: [...deny] })
  }

  const groups = permissions.reduce<Record<string, string[]>>((acc, p) => {
    const g = p.split(':')[0]
    ;(acc[g] ??= []).push(p)
    return acc
  }, {})

  return (
    <div className="scrollbar-thin max-h-[45vh] space-y-1 overflow-y-auto rounded-xl border border-slate-200">
      {Object.values(groups).flat().map((p) => {
        const fromRole = rolePermissions.includes(p)
        const st = stateOf(p)
        const effective = st === 'grant' || (st === 'default' && fromRole)
        return (
          <div key={p} className="flex items-center gap-3 border-b border-slate-50 px-3 py-2 last:border-0">
            <span className={cn('size-2 shrink-0 rounded-full', effective ? 'bg-emerald-500' : 'bg-slate-200')} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-slate-800">{PERMISSION_LABELS[p] ?? p}</p>
              <p className="text-[11px] text-slate-400">
                {p} · {fromRole ? 'incluída no cargo' : 'fora do cargo'}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
              {OPTIONS.map((o) => (
                <button
                  type="button"
                  key={o.key}
                  onClick={() => set(p, o.key)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                    st === o.key
                      ? o.key === 'grant'
                        ? 'bg-emerald-500 text-white'
                        : o.key === 'deny'
                          ? 'bg-red-500 text-white'
                          : 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
