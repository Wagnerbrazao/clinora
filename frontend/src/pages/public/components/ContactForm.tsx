import { useState } from 'react'
import { Button, Input } from '@/components/ui'

export interface ContactData {
  name: string
  phone: string
  email: string
}

export function ContactForm({ loading, onSubmit }: { loading: boolean; onSubmit: (d: ContactData) => void }) {
  const [d, setD] = useState<ContactData>({ name: '', phone: '', email: '' })
  const digits = d.phone.replace(/\D/g, '')
  const valid = d.name.trim().length >= 2 && digits.length >= 10
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit({ ...d, name: d.name.trim(), phone: digits })
      }}
    >
      <Input label="Nome completo" autoComplete="name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} required />
      <Input label="WhatsApp (com DDD)" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value })} required />
      <Input label="E-mail (opcional)" type="email" autoComplete="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} />
      <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!valid}>
        Confirmar agendamento
      </Button>
    </form>
  )
}
