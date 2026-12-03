import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, Webhook } from 'lucide-react'
import { useState } from 'react'
import { API_URL, clinicApi } from '@/api'
import { Button, Card, CardHeader, Input, PageHeader, PageLoader, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { maskPhone } from '@/lib/format'
import type { Clinic } from '@/types'
import { LinkRow } from './components/LinkRow'

const HOURS = Array.from({ length: 25 }, (_, h) => ({ value: h, label: `${String(h).padStart(2, '0')}:00` }))

export default function ClinicSettingsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['clinic'], queryFn: clinicApi.get })
  if (isLoading || !data) return <PageLoader />
  return <ClinicForm key={data.id} clinic={data} />
}

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

function ClinicForm({ clinic }: { clinic: Clinic }) {
  const { can, refreshMe } = useAuth()
  const writable = can('settings:manage')
  const [form, setForm] = useState({
    name: clinic.name, document: clinic.document, phone: clinic.phone, email: clinic.email,
    address: clinic.address, opening_hour: clinic.opening_hour, closing_hour: clinic.closing_hour,
    working_days: clinic.working_days ?? [0, 1, 2, 3, 4, 5],
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const save = useAction(() => clinicApi.update(form), {
    success: 'Dados da clínica salvos',
    invalidate: [['clinic']],
    onSuccess: () => void refreshMe(),
  })
  const bookingUrl = `${window.location.origin}/agendar/${clinic.slug}`
  const webhookUrl = `${API_URL}/webhooks/whatsapp/${clinic.slug}`

  return (
    <>
      <PageHeader title="Clínica" subtitle="Dados cadastrais, horário de funcionamento e links de integração." />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Card>
          <CardHeader title="Dados da clínica" subtitle={writable ? undefined : 'Somente administradores podem editar'} />
          <form
            className="grid gap-4 px-5 pb-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate()
            }}
          >
            <fieldset disabled={!writable} className="contents">
              <Input label="Nome" value={form.name} onChange={(e) => set('name', e.target.value)} wrapperClassName="sm:col-span-2" />
              <Input label="CNPJ" value={form.document} onChange={(e) => set('document', e.target.value)} />
              <Input label="Telefone" inputMode="tel" placeholder="(11) 99999-9999" value={maskPhone(form.phone)} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 11))} />
              <Input label="E-mail" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} wrapperClassName="sm:col-span-2" />
              <Input label="Endereço" value={form.address} onChange={(e) => set('address', e.target.value)} wrapperClassName="sm:col-span-2" />
              <Select label="Abre às" value={form.opening_hour} onChange={(e) => set('opening_hour', Number(e.target.value))} options={HOURS.slice(0, 24)} />
              <Select label="Fecha às" value={form.closing_hour} onChange={(e) => set('closing_hour', Number(e.target.value))} options={HOURS.slice(1)} />
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">Dias de atendimento</span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dias de atendimento">
                  {WEEKDAYS.map((label, i) => {
                    const on = form.working_days.includes(i)
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set('working_days', on ? form.working_days.filter((d) => d !== i) : [...form.working_days, i].sort())}
                        className={on ? 'h-9 rounded-xl bg-ink px-3.5 text-sm font-medium text-white' : 'h-9 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-500 hover:border-slate-300'}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-slate-400">A agenda online e a IA só oferecem horários nesses dias.</p>
              </div>
            </fieldset>
            {writable && (
              <div className="flex justify-end sm:col-span-2">
                <Button type="submit" loading={save.isPending} disabled={form.closing_hour <= form.opening_hour || !form.name.trim() || !form.working_days.length}>
                  Salvar alterações
                </Button>
              </div>
            )}
          </form>
        </Card>
        <div className="space-y-6">
          <Card className="space-y-5 p-5">
            <LinkRow
              icon={<CalendarCheck className="size-4" />}
              title="Agendamento online"
              description="Compartilhe no Instagram, Google e WhatsApp: o paciente escolhe serviço, profissional e horário."
              url={bookingUrl}
              openable
            />
          </Card>
          <Card className="space-y-5 p-5">
            <LinkRow
              icon={<Webhook className="size-4" />}
              title="Webhook do WhatsApp"
              description="Configure na Meta (WhatsApp Cloud API) para receber as mensagens da clínica."
              url={webhookUrl}
            />
          </Card>
        </div>
      </div>
    </>
  )
}
