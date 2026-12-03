import { FileText, Save, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { documentsApi } from '@/api'
import { Button, Card, CardHeader, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { DocumentType } from '@/types'

const TYPES: { value: DocumentType; label: string }[] = [
  { value: 'PRESCRIPTION', label: 'Receita' },
  { value: 'CERTIFICATE', label: 'Atestado' },
  { value: 'EXAM_REQUEST', label: 'Pedido de exame' },
  { value: 'REFERRAL', label: 'Encaminhamento' },
]

/** IA redige o documento a partir de instruções; o profissional revisa e salva. */
export function DocumentPanel({ patientId, professionalId }: { patientId: number; professionalId: number | null }) {
  const [type, setType] = useState<DocumentType>('PRESCRIPTION')
  const [instructions, setInstructions] = useState('')
  const [content, setContent] = useState('')
  const draft = useAction(() => documentsApi.draft({ patient: patientId, professional: professionalId!, type, instructions }), {
    onSuccess: (r) => setContent(r.content),
  })
  const save = useAction(() => documentsApi.create({ patient: patientId, professional: professionalId!, type, content }), {
    success: 'Documento salvo no prontuário',
    invalidate: [['patients', patientId], ['documents']],
    onSuccess: () => {
      setContent('')
      setInstructions('')
    },
  })
  return (
    <Card>
      <CardHeader icon={<FileText className="size-4" />} title="Documentos" subtitle="Receita, atestado, pedido de exame ou encaminhamento" />
      <div className="space-y-3 px-5 pb-5">
        <Select value={type} onChange={(e) => setType(e.target.value as DocumentType)} options={TYPES} />
        <Textarea rows={3} placeholder="Ex.: dipirona 1g de 6/6h por 3 dias se dor" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        <Button
          className="w-full"
          variant="soft"
          icon={<Sparkles className="size-4" />}
          loading={draft.isPending}
          disabled={instructions.trim().length < 3 || !professionalId}
          onClick={() => draft.mutate()}
        >
          Redigir com IA
        </Button>
        <Textarea label="Texto do documento" rows={8} placeholder="Escreva ou gere com a IA" value={content} onChange={(e) => setContent(e.target.value)} />
        <Button className="w-full" icon={<Save className="size-4" />} loading={save.isPending} disabled={!content.trim() || !professionalId} onClick={() => save.mutate()}>
          Salvar documento
        </Button>
      </div>
    </Card>
  )
}
