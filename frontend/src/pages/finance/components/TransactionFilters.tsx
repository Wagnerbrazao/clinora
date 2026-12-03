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
    <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <Input placeholder="Buscar descrição ou paciente" value={value.search} onChange={set('search')} leading={<Search className="size-4" />} wrapperClassName="lg:col-span-2" />
      <Select value={value.type} onChange={set('type')} placeholder="Entradas e saídas" options={[{ value: 'INCOME', label: 'Entradas' }, { value: 'EXPENSE', label: 'Saídas' }]} />
      <Select
        value={value.status}
        onChange={set('status')}
        placeholder="Todos os status"
        options={[{ value: 'PENDING', label: 'Pendente' }, { value: 'PAID', label: 'Pago' }, { value: 'CANCELED', label: 'Cancelado' }]}
      />
      <div className="flex gap-2">
        <Input type="date" value={value.from} onChange={set('from')} aria-label="De" />
        <Input type="date" value={value.to} onChange={set('to')} aria-label="Até" />
      </div>
    </div>
  )
}
