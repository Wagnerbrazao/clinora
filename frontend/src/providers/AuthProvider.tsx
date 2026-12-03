import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, authApi, setUnauthorizedHandler, tokens } from '@/api'
import { AuthContext, type AuthState } from '@/hooks/useAuth'
import type { AuthResponse, Me } from '@/types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [user, setUser] = useState<Me | null>(null)
  const [loading, setLoading] = useState(() => Boolean(tokens.access))

  const logout = useCallback(() => {
    tokens.clear()
    setUser(null)
    qc.clear()
  }, [qc])

  const refreshMe = useCallback(async () => {
    setUser(await authApi.me())
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    if (!tokens.access) return
    authApi
      .me()
      .then(setUser)
      // Só descarta a sessão se o servidor recusar o token. Falha de rede ou recarregar a página no meio
      // da requisição não pode deslogar ninguém.
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) tokens.clear()
      })
      .finally(() => setLoading(false))
  }, [])

  const acceptSession = useCallback((res: AuthResponse) => {
    tokens.set(res.access, res.refresh)
    setUser(res.user)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login(email, password)
      acceptSession(res)
      return res.user
    },
    [acceptSession],
  )

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      login,
      acceptSession,
      logout,
      refreshMe,
      can: (...perms) => Boolean(user) && perms.every((p) => user!.permissions.includes(p)),
    }),
    [user, loading, login, acceptSession, logout, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
