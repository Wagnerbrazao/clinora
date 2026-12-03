import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { authApi } from '@/api'
import { Button, Input } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { AuthShell } from './components/AuthShell'

export default function SignupPage() {
  const { user, acceptSession } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ clinic_name: '', name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  if (user) return <Navigate to="/" replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      acceptSession(await authApi.signup({ ...form, email: form.email.trim().toLowerCase() }))
      navigate('/', { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Cadastre sua clínica" subtitle="Funil, automações e anamnese padrão já vêm configurados.">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Nome da clínica" required minLength={2} value={form.clinic_name} onChange={set('clinic_name')} placeholder="Clínica Bem Estar" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Seu nome" required minLength={2} value={form.name} onChange={set('name')} />
          <Input label="WhatsApp" value={form.phone} onChange={set('phone')} placeholder="(11) 99999-9999" />
        </div>
        <Input label="E-mail" type="email" required value={form.email} onChange={set('email')} />
        <Input label="Senha" type="password" required minLength={6} value={form.password} onChange={set('password')} hint="Mínimo de 6 caracteres" />
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Criar conta
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Já tem conta?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthShell>
  )
}
