import { useQuery } from '@tanstack/react-query'
import { patientsApi, professionalsApi, servicesApi } from '@/api'
import { useDebounce } from './useDebounce'

/** Listas de apoio usadas em vários formulários (cache compartilhado). */
export function useProfessionals() {
  return useQuery({ queryKey: ['professionals'], queryFn: professionalsApi.list, staleTime: 60_000 })
}

export function useServices() {
  return useQuery({ queryKey: ['services'], queryFn: servicesApi.list, staleTime: 60_000 })
}

export function usePatientSearch(term: string) {
  const search = useDebounce(term.trim(), 250)
  return useQuery({ queryKey: ['patients', { search }], queryFn: () => patientsApi.list({ search: search || undefined }) })
}
