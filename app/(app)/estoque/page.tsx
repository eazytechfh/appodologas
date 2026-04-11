import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, Package } from 'lucide-react'
import { requirePremiumAccess } from '@/lib/plans-server'
import { EstoqueTable } from './estoque-table'

export default async function EstoquePage() {
  await requirePremiumAccess()

  const supabase = await createClient()

  const { data: itens } = await supabase
    .from('estoque')
    .select('*')
    .order('nome', { ascending: true })

  const totalItens = itens?.length ?? 0
  const itensAbaixoMinimo =
    itens?.filter((item) => item.quantidade_atual <= item.quantidade_minima).length ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Estoque</h1>
        <p className="text-muted-foreground">Controle simples dos itens do consultorio</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de itens cadastrados</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItens}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Itens abaixo do minimo</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{itensAbaixoMinimo}</div>
          </CardContent>
        </Card>
      </div>

      <EstoqueTable itens={itens ?? []} />
    </div>
  )
}
