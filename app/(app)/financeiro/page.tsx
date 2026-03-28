import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CircleDashed, Clock3, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { FinanceiroTable } from './financeiro-table'

export default async function FinanceiroPage() {
  const supabase = await createClient()

  const { data: lancamentos } = await supabase
    .from('financeiro')
    .select(`
      *,
      paciente:pacientes(id, nome),
      pacote:pacotes(id, nome, total_sessoes, sessoes_utilizadas)
    `)
    .order('data', { ascending: false })
    .order('created_at', { ascending: false })

  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('id, nome')
    .order('nome', { ascending: true })

  const { data: pacotes } = await supabase
    .from('pacotes')
    .select('id, paciente_id, nome, total_sessoes, sessoes_utilizadas')
    .order('created_at', { ascending: false })

  const totalEntradas =
    lancamentos?.filter((l) => l.tipo === 'entrada').reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const totalSaidas =
    lancamentos?.filter((l) => l.tipo === 'saida').reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const saldo = totalEntradas - totalSaidas

  const totalRecebido =
    lancamentos
      ?.filter((l) => l.tipo === 'entrada' && l.status_pagamento === 'pago')
      .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const totalPendente =
    lancamentos
      ?.filter((l) => l.tipo === 'entrada' && l.status_pagamento === 'pendente')
      .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const totalParcial =
    lancamentos
      ?.filter((l) => l.tipo === 'entrada' && l.status_pagamento === 'parcial')
      .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financeiro</h1>
        <p className="text-muted-foreground">Controle de entradas, saidas e recebimentos</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entradas</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalEntradas)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Saidas</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(totalSaidas)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(saldo)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Recebido</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalRecebido)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendente</CardTitle>
            <Clock3 className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{formatCurrency(totalPendente)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Parcial</CardTitle>
            <CircleDashed className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{formatCurrency(totalParcial)}</div>
          </CardContent>
        </Card>
      </div>

      <FinanceiroTable
        lancamentos={lancamentos ?? []}
        pacientes={pacientes ?? []}
        pacotes={pacotes ?? []}
      />
    </div>
  )
}
