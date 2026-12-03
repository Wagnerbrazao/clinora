import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowLeft, Clock, MapPin, SearchX, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError, publicApi } from '@/api'
import { Avatar, Button, Card, EmptyState, PageLoader, toast } from '@/components/ui'
import { PublicLayout } from '@/layouts/PublicLayout'
import { brl, firstOpenDay, isoDay } from '@/lib/format'
import { BookingDone } from './components/BookingDone'
import { ContactForm, type ContactData } from './components/ContactForm'
import { DateStrip } from './components/DateStrip'
import { OptionCard } from './components/OptionCard'
import { PublicSlots } from './components/PublicSlots'
import { Stepper } from './components/Stepper'

const STEPS = ['Serviço', 'Profissional', 'Data e horário', 'Seus dados']

export default function BookingPage() {
  const { slug = '' } = useParams()
  const { data: clinic, isLoading, error } = useQuery({
    queryKey: ['public-clinic', slug],
    queryFn: () => publicApi.clinic(slug),
    retry: false,
  })
  const [step, setStep] = useState(0)
  const [service, setService] = useState<number | null>(null)
  const [professional, setProfessional] = useState<number | null>(null)
  const [pickedDay, setDay] = useState<string | null>(null)
  const day = pickedDay ?? firstOpenDay(isoDay(), clinic?.working_days)
  const [slot, setSlot] = useState<string | null>(null)
  const book = useMutation({
    mutationFn: (c: ContactData) =>
      publicApi.book(slug, { ...c, professional: professional!, service, starts_at: slot! }),
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (error || !clinic) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <PublicLayout>
        <Card>
          <EmptyState
            icon={<SearchX className="size-5" />}
            title={notFound ? 'Clínica não encontrada' : 'Não foi possível carregar'}
            description={notFound ? 'Confira o link de agendamento com a clínica.' : 'Tente novamente em instantes.'}
          />
        </Card>
      </PublicLayout>
    )
  }

  const svc = clinic.services.find((s) => s.id === service)
  const prof = clinic.professionals.find((p) => p.id === professional)
  // Sem serviços cadastrados, pula direto para o profissional.
  const firstStep = clinic.services.length ? 0 : 1
  const current = Math.max(step, firstStep)

  const header = (
    <div className="mb-6 text-center">
      <Avatar name={clinic.name} className="mx-auto mb-3 size-14 text-lg" />
      <h1 className="text-2xl font-semibold tracking-tight">{clinic.name}</h1>
      {clinic.address && (
        <p className="mt-1 flex items-center justify-center gap-1 text-sm text-slate-500">
          <MapPin className="size-3.5" /> {clinic.address}
        </p>
      )}
    </div>
  )

  if (book.data) {
    return (
      <PublicLayout>
        {header}
        <BookingDone clinic={clinic.name} startsAt={book.data.starts_at} professional={book.data.professional} service={svc?.name} />
      </PublicLayout>
    )
  }

  const back = current > firstStep && (
    <button onClick={() => setStep(current - 1)} className="mb-4 flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft className="size-4" /> Voltar
    </button>
  )

  return (
    <PublicLayout>
      {header}
      <Card className="p-5 sm:p-6">
        <Stepper steps={STEPS} current={current} />
        {back}

        {current === 0 && (
          <div className="space-y-2.5">
            <h2 className="mb-3 text-lg font-semibold">Qual atendimento você procura?</h2>
            {clinic.services.map((s) => (
              <OptionCard
                key={s.id}
                title={s.name}
                subtitle={<span className="inline-flex items-center gap-1"><Clock className="size-3" /> {s.duration_min} min</span>}
                aside={s.price_cents ? brl(s.price_cents) : undefined}
                selected={service === s.id}
                onClick={() => {
                  setService(s.id)
                  setSlot(null)
                  setStep(1)
                }}
              />
            ))}
          </div>
        )}

        {current === 1 && (
          <div className="space-y-2.5">
            <h2 className="mb-3 text-lg font-semibold">Com quem você quer ser atendido?</h2>
            {!clinic.professionals.length && <p className="text-sm text-slate-500">Nenhum profissional disponível para agendamento online.</p>}
            {clinic.professionals.map((p) => (
              <OptionCard
                key={p.id}
                icon={<Avatar name={p.name} className="size-10" />}
                title={p.name}
                subtitle={<span className="inline-flex items-center gap-1"><Stethoscope className="size-3" /> {p.specialty}</span>}
                selected={professional === p.id}
                onClick={() => {
                  setProfessional(p.id)
                  setSlot(null)
                  setStep(2)
                }}
              />
            ))}
          </div>
        )}

        {current === 2 && professional && (
          <div>
            <h2 className="mb-1 text-lg font-semibold">Escolha o dia e o horário</h2>
            <p className="mb-4 text-sm text-slate-500">
              {prof?.name}
              {svc && ` · ${svc.name}`}
            </p>
            <DateStrip value={day} workingDays={clinic.working_days} onChange={(d) => { setDay(d); setSlot(null) }} />
            <div className="mt-4">
              <PublicSlots slug={slug} professional={professional} service={service ?? undefined} date={day} value={slot} onChange={setSlot} />
            </div>
            <Button size="lg" className="mt-6 w-full" disabled={!slot} onClick={() => setStep(3)}>
              Continuar
            </Button>
          </div>
        )}

        {current === 3 && (
          <div>
            <h2 className="mb-1 text-lg font-semibold">Seus dados</h2>
            <p className="mb-4 text-sm text-slate-500">Usamos seu WhatsApp para confirmar a consulta.</p>
            <ContactForm loading={book.isPending} onSubmit={(c) => book.mutate(c)} />
          </div>
        )}
      </Card>
    </PublicLayout>
  )
}
