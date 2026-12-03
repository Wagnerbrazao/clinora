import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { authApi, teamApi } from '@/api'
import { Button, Input, Modal, Select, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { ROLES } from '@/lib/labels'
import type { Member, PermissionOverrides, Role } from '@/types'
import { PermissionGrid } from './PermissionGrid'

const ROLE_OPTIONS = (Object.keys(ROLES) as Role[]).map((r) => ({ value: r, label: ROLES[r] }))

export function MemberModal({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const editing = Boolean(member)
  const { data: catalog } = useQuery({ queryKey: ['permissions'], queryFn: authApi.permissions, staleTime: Infinity })
  const [name, setName] = useState(member?.name ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [role, setRole] = useState<Role>(member?.role ?? 'RECEPTION')
  const [password, setPassword] = useState('')
  const [active, setActive] = useState(member?.is_active ?? true)
  const [overrides, setOverrides] = useState<PermissionOverrides>(member?.permission_overrides ?? {})

  const save = useAction(
    () => {
      const base = { name, role, ...(password ? { password } : {}) }
      return member
        ? teamApi.update(member.id, { ...base, is_active: active, permission_overrides: { grant: overrides.grant ?? [], deny: overrides.deny ?? [] } })
        : teamApi.create({ ...base, email })
    },
    { success: editing ? 'Membro atualizado' : 'Membro adicionado à equipe', invalidate: [['team']], onSuccess: onClose },
  )
  const valid = name.trim().length >= 2 && (editing || (/\S+@\S+/.test(email) && password.length >= 6)) && (!password || password.length >= 6)

  return (
    <Modal
      open
      onClose={onClose}
      size={editing ? 'lg' : 'md'}
      title={editing ? `Editar ${member!.name}` : 'Novo membro da equipe'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!valid}>Salvar</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="E-mail" type="email" value={email} disabled={editing} onChange={(e) => setEmail(e.target.value)} />
          <Select label="Cargo" value={role} onChange={(e) => setRole(e.target.value as Role)} options={ROLE_OPTIONS} />
          <Input
            label={editing ? 'Nova senha (opcional)' : 'Senha inicial'}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Mínimo de 6 caracteres"
          />
        </div>
        {editing && (
          <>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <span>
                <span className="block text-sm font-medium">Acesso ativo</span>
                <span className="text-xs text-slate-500">Desative para bloquear o login sem apagar o histórico.</span>
              </span>
              <Switch checked={active} onChange={setActive} label="Acesso ativo" />
            </label>
            {catalog && (
              <div>
                <p className="mb-2 text-xs font-medium text-slate-600">Permissões (ajustes além do cargo)</p>
                <PermissionGrid permissions={catalog.permissions} rolePermissions={catalog.roles[role] ?? []} overrides={overrides} onChange={setOverrides} />
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
