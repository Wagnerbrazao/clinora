import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { patientsApi } from '@/api'
import { NewAppointmentModal } from '@/components/appointments/NewAppointmentModal'
import { Card, EmptyState, PageLoader, Tabs } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { FinanceTab, NpsTab, PackagesTab, QuotesTab, ReferralsTab } from './components/CommercialTabs'
import { FormsTab } from './components/FormsTab'
import { AppointmentsTab, DocumentsTab, RecordsTab } from './components/HistoryTabs'
import { PatientForm } from './components/PatientForm'
import { PatientHeader } from './components/PatientHeader'
import { PhotosTab } from './components/PhotosTab'

type TabKey = 'dados' | 'consultas' | 'prontuario' | 'documentos' | 'fotos' | 'financeiro' | 'orcamentos' | 'pacotes' | 'formularios' | 'nps' | 'indicacoes'

export default function PatientDetailPage() {
  const id = Number(useParams().id)
  const { can } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<TabKey>('dados')
  const [scheduling, setScheduling] = useState(false)
  const { data: patient, isLoading } = useQuery({ queryKey: ['patients', id], queryFn: () => patientsApi.get(id) })
  const { data: tl } = useQuery({ queryKey: ['patients', id, 'timeline'], queryFn: () => patientsApi.timeline(id) })
  const update = useAction((d: Parameters<typeof patientsApi.update>[1]) => patientsApi.update(id, d), {
    success: 'Dados atualizados',
    invalidate: [['patients']],
  })

  if (isLoading) return <PageLoader />
  if (!patient) return <EmptyState title="Paciente não encontrado" />

  const canRecords = can('records:read')
  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'dados', label: 'Dados' },
    { key: 'consultas', label: 'Consultas', count: tl?.appointments.length },
    ...(canRecords
      ? [
          { key: 'prontuario' as const, label: 'Prontuário', count: tl?.records.length },
          { key: 'documentos' as const, label: 'Documentos', count: tl?.documents.length },
          { key: 'fotos' as const, label: 'Fotos antes/depois', count: tl?.photos.length },
        ]
      : []),
    { key: 'financeiro', label: 'Financeiro', count: tl?.charges.length },
    { key: 'orcamentos', label: 'Orçamentos', count: tl?.quotes.length },
    { key: 'pacotes', label: 'Pacotes', count: tl?.packages.length },
    { key: 'formularios', label: 'Formulários', count: tl?.forms.length },
    { key: 'nps', label: 'NPS', count: tl?.surveys.length },
    { key: 'indicacoes', label: 'Indicações', count: tl?.referrals.length },
  ]

  return (
    <>
      <PatientHeader patient={patient} onNewAppointment={() => setScheduling(true)} />
      <Tabs items={tabs} value={tab} onChange={setTab} className="mb-5" />
      {tab === 'dados' && (
        <Card className="p-6">
          <PatientForm key={patient.id + patient.name} initial={patient} disabled={!can('patients:write')} loading={update.isPending} onSubmit={(d) => update.mutate(d)} />
        </Card>
      )}
      {tab !== 'dados' && !tl && <PageLoader />}
      {tl && (
        <>
          {tab === 'consultas' && <AppointmentsTab items={tl.appointments} />}
          {tab === 'prontuario' && <RecordsTab items={tl.records} patientId={id} canRead={canRecords} />}
          {tab === 'documentos' && <DocumentsTab items={tl.documents} />}
          {tab === 'fotos' && <PhotosTab patientId={id} items={tl.photos} canWrite={can('records:write')} />}
          {tab === 'financeiro' && <FinanceTab items={tl.charges} />}
          {tab === 'orcamentos' && <QuotesTab items={tl.quotes} />}
          {tab === 'pacotes' && <PackagesTab items={tl.packages} />}
          {tab === 'formularios' && <FormsTab patientId={id} items={tl.forms} canSend={can('forms:manage')} />}
          {tab === 'nps' && <NpsTab items={tl.surveys} />}
          {tab === 'indicacoes' && <ReferralsTab patient={patient} referrals={tl.referrals} />}
        </>
      )}
      <NewAppointmentModal open={scheduling} onClose={() => setScheduling(false)} defaults={{ patient: { id: patient.id, name: patient.name, phone: patient.phone } }}
        onCreated={() => qc.invalidateQueries({ queryKey: ['patients', id] })}
      />
    </>
  )
}
