import { Mic, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { recordsApi } from '@/api'
import { Button, Card, CardHeader, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { MedicalRecord } from '@/types'

interface Props {
  patientId: number
  professionalId: number | null
  appointmentId: number | null
  onDraft: (r: MedicalRecord) => void
}

/** Cola a transcrição da consulta → a IA devolve um rascunho SOAP para revisão. */
export function TranscribePanel({ patientId, professionalId, appointmentId, onDraft }: Props) {
  const [text, setText] = useState('')
  const run = useAction(
    () => recordsApi.transcribe({ patient: patientId, professional: professionalId!, appointment: appointmentId, transcript: text }),
    {
      success: 'Rascunho gerado — revise antes de assinar',
      invalidate: [['records'], ['patients', patientId]],
      onSuccess: (r) => {
        setText('')
        onDraft(r)
      },
    },
  )
  return (
    <Card>
      <CardHeader icon={<Mic className="size-4" />} title="Transcrever consulta" subtitle="Cole a conversa da consulta; a IA separa médico e paciente e monta o SOAP." />
      <div className="space-y-3 px-5 pb-5">
        <Textarea rows={6} placeholder="Médico: Bom dia, o que trouxe você hoje?&#10;Paciente: Estou com dor de cabeça há 3 dias…" value={text} onChange={(e) => setText(e.target.value)} />
        <Button
          className="w-full"
          variant="soft"
          icon={<Sparkles className="size-4" />}
          loading={run.isPending}
          disabled={text.trim().length < 10 || !professionalId}
          onClick={() => run.mutate()}
        >
          Gerar rascunho com IA
        </Button>
        {!professionalId && <p className="text-xs text-amber-600">Selecione o profissional.</p>}
      </div>
    </Card>
  )
}
