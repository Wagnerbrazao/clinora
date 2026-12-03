import { Plus, Search, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { patientsApi } from '@/api'
import { Avatar, Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, Table, type Column } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { usePatientSearch } from '@/hooks/useLookups'
import { age, date, phone } from '@/lib/format'
import type { Patient } from '@/types'
import { PatientForm } from './components/PatientForm'

export default function PatientsPage() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const [term, setTerm] = useState('')
  const [creating, setCreating] = useState(false)
  const { data, isLoading } = usePatientSearch(term)
  const create = useAction(patientsApi.create, {
    success: 'Paciente cadastrado',
    invalidate: [['patients']],
    onSuccess: (p) => navigate(`/pacientes/${p.id}`),
  })

  const columns: Column<Patient>[] = [
    {
      key: 'name',
      header: 'Paciente',
      render: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={p.name} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{p.name}</p>
            <p className="text-xs text-slate-400">{p.email || '—'}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'WhatsApp', render: (p) => phone(p.phone) },
    { key: 'age', header: 'Idade', render: (p) => (age(p.birth_date) !== null ? `${age(p.birth_date)} anos` : '—') },
    { key: 'source', header: 'Origem', render: (p) => p.source || '—' },
    {
      key: 'tags',
      header: 'Etiquetas',
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.tags.slice(0, 3).map((t) => (
            <Badge key={t} tone="blue">
              {t}
            </Badge>
          ))}
        </div>
      ),
    },
    { key: 'return', header: 'Retorno', render: (p) => (p.return_due_at ? date(p.return_due_at) : '—') },
  ]

  return (
    <>
      <PageHeader
        title="Pacientes"
        subtitle={data ? `${data.length} paciente${data.length === 1 ? '' : 's'}` : undefined}
        actions={
          can('patients:write') && (
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              Novo paciente
            </Button>
          )
        }
      />
      <Card>
        <div className="border-b border-slate-100 p-4">
          <Input
            placeholder="Buscar por nome, telefone, CPF ou e-mail"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            leading={<Search className="size-4" />}
            wrapperClassName="max-w-md"
          />
        </div>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            columns={columns}
            rows={data ?? []}
            rowKey={(p) => p.id}
            onRowClick={(p) => navigate(`/pacientes/${p.id}`)}
            empty={<EmptyState icon={<Users className="size-5" />} title="Nenhum paciente encontrado" description={term ? 'Tente outro termo de busca.' : 'Cadastre o primeiro paciente da clínica.'} />}
          />
        )}
      </Card>
      <Modal open={creating} onClose={() => setCreating(false)} title="Novo paciente" size="lg">
        <PatientForm submitLabel="Cadastrar" loading={create.isPending} onSubmit={(d) => create.mutate(d)} onCancel={() => setCreating(false)} />
      </Modal>
    </>
  )
}
