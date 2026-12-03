import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { formsApi } from '@/api'
import { Badge, Card, CardHeader, EmptyState, Table } from '@/components/ui'
import { dateTime } from '@/lib/format'

export function ResponsesList() {
  const { data = [] } = useQuery({ queryKey: ['form-responses'], queryFn: () => formsApi.responses() })
  return (
    <Card>
      <CardHeader title="Envios recentes" subtitle="Respostas ficam também na ficha do paciente (aba Formulários)" />
      <Table
        rows={data.slice(0, 50)}
        rowKey={(r) => r.id}
        empty={<EmptyState title="Nenhum formulário enviado ainda" />}
        columns={[
          { key: 'patient', header: 'Paciente', render: (r) => <Link className="font-medium hover:text-brand-600" to={`/pacientes/${r.patient}`}>{r.patient_name}</Link> },
          { key: 'form', header: 'Formulário', render: (r) => r.template_name },
          { key: 'sent', header: 'Enviado', render: (r) => dateTime(r.created_at) },
          { key: 'status', header: 'Status', render: (r) => (r.submitted_at ? <Badge tone="green">Respondido {dateTime(r.submitted_at)}</Badge> : <Badge tone="amber">Aguardando</Badge>) },
          { key: 'sign', header: 'Assinatura', render: (r) => r.signed_name || '—' },
        ]}
      />
    </Card>
  )
}
