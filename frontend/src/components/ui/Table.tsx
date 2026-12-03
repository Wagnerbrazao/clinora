import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface Column<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  className?: string
  align?: 'left' | 'right' | 'center'
}

interface TableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  onRowClick?: (row: T) => void
  empty?: ReactNode
  className?: string
}

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' }

export function Table<T>({ columns, rows, rowKey, onRowClick, empty, className }: TableProps<T>) {
  if (!rows.length && empty) return <>{empty}</>
  return (
    <div className={cn('scrollbar-thin overflow-x-auto', className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100">
            {columns.map((c) => (
              <th key={c.key} className={cn('px-4 py-3 text-xs font-medium whitespace-nowrap text-slate-500', alignClass[c.align ?? 'left'], c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn('border-b border-slate-50 last:border-0', onRowClick && 'cursor-pointer hover:bg-slate-50/70')}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 whitespace-nowrap text-slate-700', alignClass[c.align ?? 'left'], c.className)}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
