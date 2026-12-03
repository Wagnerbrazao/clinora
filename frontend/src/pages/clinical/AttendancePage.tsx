import { useQuery } from '@tanstack/react-query'
import { Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { patientsApi, recordsApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Card, EmptyState, PageHeader, PageLoader, Select } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useProfessionals } from '@/hooks/useLookups'
import type { MedicalRecord } from '@/types'
import { DocumentPanel } from './components/DocumentPanel'
import { RecordList } from './components/RecordList'
import { SoapEditor } from './components/SoapEditor'
import { TranscribePanel } from './components/TranscribePanel'

const num = (v: string | null) => (v ? Number(v) : null)

export default function AttendancePage() {
  const { user, can } = useAuth()
  const [params] = useSearchParams()
  const paramPatient = num(params.get('patient'))
  const appointmentId = num(params.get('appointment'))
  const { data: professionals = [] } = useProfessionals()

  const [picked, setPicked] = useState<PickedPatient | null | undefined>(undefined)
  const [professional, setProfessional] = useState<number | null>(num(params.get('professional')) ?? user?.professional_id ?? null)
  const [sel, setSel] = useState<number | null | undefined>(undefined)
  const [lastSaved, setLastSaved] = useState<MedicalRecord | null>(null)

  const { data: fromParam } = useQuery({
    queryKey: ['patients', paramPatient],
    queryFn: () => patientsApi.get(paramPatient!),
    enabled: paramPatient !== null && picked === undefined,
  })
  const patient: PickedPatient | null = picked !== undefined ? picked : fromParam ? { id: fromParam.id, name: fromParam.name, phone: fromParam.phone } : null

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['records', { patient: patient?.id }],
    queryFn: () => recordsApi.list({ patient: patient!.id }),
    enabled: Boolean(patient),
  })

  const canWrite = can('records:write')
  const selectedId = sel === undefined ? (canWrite ? null : (records[0]?.id ?? null)) : sel
  const record = selectedId === null ? null : (records.find((r) => r.id === selectedId) ?? (lastSaved?.id === selectedId ? lastSaved : null))

  const onSaved = (r: MedicalRecord | null) => {
    setLastSaved(r)
    setSel(r ? r.id : null)
  }

  return (
    <>
      <PageHeader title="Atendimento" subtitle="Prontuário eletrônico com SOAP, transcrição por IA e documentos" />
      <Card className="mb-6 grid gap-4 p-5 md:grid-cols-[1fr_280px]">
        <PatientPicker
          value={patient}
          onChange={(p) => {
            setPicked(p)
            setSel(undefined)
          }}
          allowCreate={false}
        />
        <Select
          label="Profissional"
          placeholder="Selecione"
          value={professional ?? ''}
          onChange={(e) => setProfessional(num(e.target.value))}
          options={professionals.map((p) => ({ value: p.id, label: `${p.name} · ${p.specialty}` }))}
        />
      </Card>

      {!patient ? (
        <Card>
          <EmptyState icon={<Stethoscope className="size-5" />} title="Selecione um paciente" description="Busque o paciente para abrir o prontuário, ou inicie pelo botão “Prontuário” de uma consulta na agenda." />
        </Card>
      ) : isLoading ? (
        <PageLoader />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[240px_1fr_340px]">
          <div className="space-y-3">
            <RecordList records={records} selected={selectedId} canWrite={canWrite} onSelect={setSel} />
            <Link to={`/pacientes/${patient.id}`} className="block px-2 text-xs font-medium text-brand-600 hover:underline">
              Ver ficha completa →
            </Link>
          </div>
          {record || canWrite ? (
            <SoapEditor
              key={`${patient.id}-${record?.id ?? 'new'}-${record?.updated_at ?? ''}-${record?.signed_at ?? ''}`}
              record={record}
              patientId={patient.id}
              professionalId={professional}
              appointmentId={appointmentId}
              onSaved={onSaved}
            />
          ) : (
            <Card>
              <EmptyState title="Nenhuma evolução" />
            </Card>
          )}
          {canWrite && (
            <div className="space-y-6">
              <TranscribePanel patientId={patient.id} professionalId={professional} appointmentId={appointmentId} onDraft={onSaved} />
              {can('documents:write') && <DocumentPanel patientId={patient.id} professionalId={professional} />}
            </div>
          )}
        </div>
      )}
    </>
  )
}
