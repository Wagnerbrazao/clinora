import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toastStore'

interface Options<TData> {
  success?: string | ((data: TData) => string)
  invalidate?: QueryKey[]
  onSuccess?: (data: TData) => void
}

/**
 * Mutação padrão: mostra toast de sucesso, invalida as listas afetadas.
 * Erros viram toast globalmente (MutationCache em main.tsx).
 */
export function useAction<TVars = void, TData = unknown>(fn: (vars: TVars) => Promise<TData>, opts: Options<TData> = {}) {
  const qc = useQueryClient()
  return useMutation<TData, Error, TVars>({
    mutationFn: fn,
    onSuccess: (data) => {
      opts.invalidate?.forEach((key) => qc.invalidateQueries({ queryKey: key }))
      if (opts.success) toast.success(typeof opts.success === 'function' ? opts.success(data) : opts.success)
      opts.onSuccess?.(data)
    },
  })
}
