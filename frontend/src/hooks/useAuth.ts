import { createContext, useContext } from 'react'
import type { AuthResponse, Me } from '@/types'

export interface AuthState {
  user: Me | null
  loading: boolean
  login: (email: string, password: string) => Promise<Me>
  acceptSession: (res: AuthResponse) => void
  logout: () => void
  refreshMe: () => Promise<void>
  can: (...perms: string[]) => boolean
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fora do AuthProvider')
  return ctx
}

/** true se o usuário tem TODAS as permissões informadas. */
export function useCan(...perms: string[]): boolean {
  return useAuth().can(...perms)
}
