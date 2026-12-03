import { Search } from 'lucide-react'
import { Input, Select } from '@/components/ui'

export interface TxFilters {
  type: string
  status: string
  from: string
  to: string
  search: string
}

export function TransactionFilters({ value, onChange }: { value: TxFilters; onChange: (v: TxFilters) => void }) {
  const set = (k: keyof TxFilters) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value })
  return (
    <div className="flex flex-wrap gap-3 p-4">
      <Input placeholder="Buscar descrição ou paciente" value={value.search} onChange={set('search')} leading={<Search className="size-4" />} wrapperClassName="min-w-56 flex-[2]" />
      <Select wrapperClassName="min-w-40 flex-1" aria-label="Tipo" value={value.type} onChange={set('type')} placeholder="Entradas e saídas" options={[{ value: 'INCOME', label: 'Entradas' }, { value: 'EXPENSE', label: 'Saídas' }]} />
      <Select
        wrapperClassName="min-w-40 flex-1"
        aria-label="Status"
        value={value.status}
        onChange={set('status')}
        placeholder="Todos os status"
        options={[{ value: 'PENDING', label: 'Pendente' }, { value: 'PAID', label: 'Pago' }, { value: 'CANCELED', label: 'Cancelado' }]}
      />
      <div className="flex min-w-72 flex-1 gap-2">
        <Input type="date" value={value.from} onChange={set('from')} aria-label="De" wrapperClassName="min-w-0 flex-1" />
        <Input type="date" value={value.to} onChange={set('to')} aria-label="Até" wrapperClassName="min-w-0 flex-1" />
      </div>
    </div>
  )
}
