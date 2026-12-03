import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { formsApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Button, CopyButton, Modal } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { FormTemplate } from '@/types'

export function SendFormModal({ template, onClose }: { template: FormTemplate; onClose: () => void }) {
  const [patient, setPatient] = useState<PickedPatient | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const send = useAction(() => formsApi.send(template.id, patient!.id), {
    success: 'Formulário enviado por WhatsApp',
    invalidate: [['form-responses'], ['patients', patient?.id]],
    onSuccess: (r) => setUrl(r.url ?? `${window.location.origin}/formulario/${r.token}`),
  })
  return (
    <Modal
      open
      onClose={onClose}
      title="Enviar formulário"
      subtitle={template.name}
      footer={
        url ? (
          <Button onClick={onClose}>Concluir</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={!patient} loading={send.isPending} onClick={() => send.mutate()}>
              Enviar
            </Button>
          </>
        )
      }
    >
      {url ? (
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto size-10 text-emerald-500" />
          <p className="text-sm text-slate-600">O link foi enviado para {patient?.name}. Você também pode copiá-lo:</p>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-left">
            <span className="flex-1 truncate text-xs text-slate-600">{url}</span>
            <CopyButton text={url} label="Copiar link" />
          </div>
        </div>
      ) : (
        <PatientPicker value={patient} onChange={setPatient} />
      )}
    </Modal>
  )
}
