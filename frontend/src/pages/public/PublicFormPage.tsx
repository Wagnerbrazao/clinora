import { useMutation, useQuery } from '@tanstack/react-query'
import { PenLine } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { publicApi } from '@/api'
import { Button, Card, Input, PageLoader, toast } from '@/components/ui'
import { PublicLayout } from '@/layouts/PublicLayout'
import { FormFieldInput } from './components/FormFieldInput'
import { isFilled } from './components/formValidation'
import { PublicError } from './components/PublicError'
import { ResultCard } from './components/ResultCard'

export default function PublicFormPage() {
  const { token = '' } = useParams()
  const { data, isLoading, error } = useQuery({ queryKey: ['public-form', token], queryFn: () => publicApi.form(token), retry: false })
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [signature, setSignature] = useState('')
  const [tried, setTried] = useState(false)
  const submit = useMutation({
    mutationFn: () => publicApi.submitForm(token, answers, signature.trim()),
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (error || !data) return <PublicError what="Formulário" />

  if (data.submitted || submit.data) {
    return (
      <PublicLayout>
        <ResultCard
          title={submit.data ? 'Formulário enviado!' : 'Este formulário já foi enviado'}
          description={`Obrigado, ${data.patient}. ${data.clinic} já recebeu suas respostas.`}
        />
      </PublicLayout>
    )
  }

  const missing = data.fields.filter((f) => f.required && !isFilled(f, answers[f.id]))
  const signatureOk = signature.trim().length >= 3

  return (
    <PublicLayout title={data.name} subtitle={`${data.clinic} · Olá, ${data.patient}! Leva só alguns minutos.`}>
      <Card className="p-5 sm:p-7">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (missing.length || !signatureOk) {
              toast.error('Preencha os campos obrigatórios e assine o formulário.')
              return
            }
            submit.mutate()
          }}
        >
          {data.fields.map((f) => (
            <FormFieldInput
              key={f.id}
              field={f}
              value={answers[f.id]}
              error={tried && missing.includes(f)}
              onChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
            />
          ))}
          <div className="border-t border-slate-100 pt-5">
            <Input
              label="Assinatura: digite seu nome completo"
              hint="Ao assinar, você confirma que as informações acima são verdadeiras. Registramos data, hora e IP."
              leading={<PenLine className="size-4" />}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              className={tried && !signatureOk ? 'border-red-300 italic' : 'italic'}
            />
          </div>
          <Button type="submit" size="lg" className="w-full" loading={submit.isPending}>
            Enviar respostas
          </Button>
        </form>
      </Card>
    </PublicLayout>
  )
}
