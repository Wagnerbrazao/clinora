import { SearchX } from 'lucide-react'
import { Card, EmptyState } from '@/components/ui'
import { PublicLayout } from '@/layouts/PublicLayout'

export function PublicError({ what }: { what: string }) {
  return (
    <PublicLayout>
      <Card>
        <EmptyState icon={<SearchX className="size-5" />} title={`${what} não encontrado`} description="O link pode ter expirado ou estar incorreto. Fale com a clínica." />
      </Card>
    </PublicLayout>
  )
}
