import { Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { firstAllowedPath } from '@/layouts/nav'
import { AuthShell } from './components/AuthShell'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const me = await login(email.trim().toLowerCase(), password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from !== '/login' ? from : firstAllowedPath((p) => me.permissions.includes(p)), { replace: true })
    } catch (err) {
      const msg = (err as Error).message
      setError(msg.includes('active account') || msg.includes('credentials') ? 'E-mail ou senha incorretos' : msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Entrar" subtitle="Acesse a gestão da sua clínica.">
      <form onSubmit={submit} className="space-y-4">
        <Input label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} leading={<Mail className="size-4" />} placeholder="voce@clinica.com.br" />
        <Input label="Senha" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} leading={<Lock className="size-4" />} placeholder="••••••••" />
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Ainda não usa a Clinora?{' '}
        <Link to="/cadastro" className="font-medium text-brand-600 hover:underline">
          Cadastre sua clínica
        </Link>
      </p>
    </AuthShell>
  )
}
