import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { publicApi } from '@/api'
import { Button, Card, PageLoader, Textarea, toast } from '@/components/ui'
import { PublicLayout } from '@/layouts/PublicLayout'
import { cn } from '@/lib/cn'
import { PublicError } from './components/PublicError'
import { ResultCard } from './components/ResultCard'

function scoreColor(n: number, selected: boolean): string {
  if (n <= 6) return selected ? 'bg-red-500 text-white border-red-500' : 'border-red-200 text-red-600 hover:bg-red-50'
  if (n <= 8) return selected ? 'bg-amber-500 text-white border-amber-500' : 'border-amber-200 text-amber-600 hover:bg-amber-50'
  return selected ? 'bg-emerald-500 text-white border-emerald-500' : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
}

export default function PublicSurveyPage() {
  const { token = '' } = useParams()
  const { data, isLoading, error } = useQuery({ queryKey: ['public-survey', token], queryFn: () => publicApi.survey(token), retry: false })
  const [score, setScore] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const send = useMutation({
    mutationFn: () => publicApi.answerSurvey(token, score!, comment.trim()),
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (error || !data) return <PublicError what="Pesquisa" />
  if (send.data || data.answered) {
    return (
      <PublicLayout>
        <ResultCard
          title={send.data ? 'Muito obrigado!' : 'Você já respondeu esta pesquisa'}
          description={`Sua opinião ajuda a ${data.clinic} a cuidar cada vez melhor de você.`}
        />
      </PublicLayout>
    )
  }

  return (
    <PublicLayout>
      <Card className="p-6 sm:p-8">
        <p className="text-sm text-slate-500">Olá, {data.patient}!</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">De 0 a 10, quanto você recomendaria a {data.clinic} a um amigo ou familiar?</h1>
        <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-11">
          {Array.from({ length: 11 }, (_, n) => (
            <button
              key={n}
              type="button"
              onClick={() => setScore(n)}
              className={cn('aspect-square rounded-xl border text-base font-semibold tabular-nums transition-colors', scoreColor(n, score === n))}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-slate-400">
          <span>Nada provável</span>
          <span>Muito provável</span>
        </div>
        <Textarea
          wrapperClassName="mt-6"
          label="Quer contar o motivo da sua nota? (opcional)"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <Button size="lg" className="mt-5 w-full" disabled={score === null} loading={send.isPending} onClick={() => send.mutate()}>
          Enviar avaliação
        </Button>
      </Card>
    </PublicLayout>
  )
}
