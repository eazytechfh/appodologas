'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { endOfDay, endOfMonth, endOfWeek, format, isWithinInterval, parseISO, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle2, Clock3, Pencil, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  LancamentoFormDialog,
  type FinanceiroPacienteOption,
  type FinanceiroPacoteOption,
  type LancamentoFinanceiro,
} from './lancamento-form-dialog'
import { NovoLancamentoDialog } from './novo-lancamento-dialog'

type LancamentoRow = LancamentoFinanceiro & {
  paciente: { id: string; nome: string }[] | { id: string; nome: string } | null
  pacote:
    | { id: string; nome: string | null; total_sessoes: number; sessoes_utilizadas: number | null }[]
    | { id: string; nome: string | null; total_sessoes: number; sessoes_utilizadas: number | null }
    | null
}

interface FinanceiroTableProps {
  lancamentos: LancamentoRow[]
  pacientes: FinanceiroPacienteOption[]
  pacotes: FinanceiroPacoteOption[]
}

const statusPagamentoColors: Record<string, string> = {
  pago: 'bg-green-100 text-green-800',
  pendente: 'bg-amber-100 text-amber-800',
}

const statusPagamentoLabels: Record<string, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
}

type PeriodFilter = 'hoje' | 'semana' | 'mes' | 'personalizado'

export function FinanceiroTable({ lancamentos, pacientes, pacotes }: FinanceiroTableProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [markingAsPaid, setMarkingAsPaid] = useState<string | null>(null)
  const [editLancamento, setEditLancamento] = useState<LancamentoFinanceiro | null>(null)
  const [periodo, setPeriodo] = useState<PeriodFilter>('mes')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [lancamentosState, setLancamentosState] = useState(lancamentos)

  useEffect(() => {
    setLancamentosState(lancamentos)
  }, [lancamentos])

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este lancamento?')) return

    setDeleting(id)
    const supabase = createClient()

    const { error } = await supabase.from('financeiro').delete().eq('id', id)

    if (!error) {
      setLancamentosState((current) => current.filter((lancamento) => lancamento.id !== id))
      router.refresh()
    }

    setDeleting(null)
  }

  const handleMarkAsPaid = async (id: string) => {
    setMarkingAsPaid(id)
    const supabase = createClient()

    const { error } = await supabase
      .from('financeiro')
      .update({ status_pagamento: 'pago' })
      .eq('id', id)
      .eq('tipo', 'entrada')
      .eq('status_pagamento', 'pendente')

    if (!error) {
      setLancamentosState((current) =>
        current.map((lancamento) =>
          lancamento.id === id ? { ...lancamento, status_pagamento: 'pago' } : lancamento,
        ),
      )
      router.refresh()
    }

    setMarkingAsPaid(null)
  }

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-')
    return `${day}/${month}/${year}`
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  const lancamentosFiltrados = useMemo(() => {
    const now = new Date()

    if (periodo === 'personalizado') {
      if (!dataInicio && !dataFim) return lancamentosState

      return lancamentosState.filter((lancamento) => {
        const dataLancamento = parseISO(lancamento.data)
        const inicio = dataInicio ? startOfDay(parseISO(dataInicio)) : null
        const fim = dataFim ? endOfDay(parseISO(dataFim)) : null

        if (inicio && fim) {
          return isWithinInterval(dataLancamento, { start: inicio, end: fim })
        }

        if (inicio) return dataLancamento >= inicio
        if (fim) return dataLancamento <= fim

        return true
      })
    }

    const interval =
      periodo === 'hoje'
        ? { start: startOfDay(now), end: endOfDay(now) }
        : periodo === 'semana'
          ? { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
          : { start: startOfMonth(now), end: endOfMonth(now) }

    return lancamentosState.filter((lancamento) =>
      isWithinInterval(parseISO(lancamento.data), interval),
    )
  }, [dataFim, dataInicio, lancamentosState, periodo])

  const valoresAReceber = lancamentosFiltrados.filter(
    (lancamento) => lancamento.tipo === 'entrada' && lancamento.status_pagamento === 'pendente',
  )

  const totalEntradas = lancamentosFiltrados
    .filter((lancamento) => lancamento.tipo === 'entrada')
    .reduce((acc, lancamento) => acc + Number(lancamento.valor), 0)

  const totalSaidas = lancamentosFiltrados
    .filter((lancamento) => lancamento.tipo === 'saida')
    .reduce((acc, lancamento) => acc + Number(lancamento.valor), 0)

  const totalRecebido = lancamentosFiltrados
    .filter((lancamento) => lancamento.tipo === 'entrada' && lancamento.status_pagamento === 'pago')
    .reduce((acc, lancamento) => acc + Number(lancamento.valor), 0)

  const totalPendente = lancamentosFiltrados
    .filter((lancamento) => lancamento.tipo === 'entrada' && lancamento.status_pagamento === 'pendente')
    .reduce((acc, lancamento) => acc + Number(lancamento.valor), 0)

  const saldo = totalEntradas - totalSaidas

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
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
            <CheckCircle2 className="h-4 w-4 text-green-600" />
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
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle>Lancamentos</CardTitle>
            <NovoLancamentoDialog pacientes={pacientes} pacotes={pacotes} />
          </div>

          <div className="flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={periodo === 'hoje' ? 'default' : 'outline'}
                onClick={() => setPeriodo('hoje')}
              >
                Hoje
              </Button>
              <Button
                type="button"
                variant={periodo === 'semana' ? 'default' : 'outline'}
                onClick={() => setPeriodo('semana')}
              >
                Essa semana
              </Button>
              <Button
                type="button"
                variant={periodo === 'mes' ? 'default' : 'outline'}
                onClick={() => setPeriodo('mes')}
              >
                Esse mes
              </Button>
              <Button
                type="button"
                variant={periodo === 'personalizado' ? 'default' : 'outline'}
                onClick={() => setPeriodo('personalizado')}
              >
                Personalizado
              </Button>
            </div>

            {periodo === 'personalizado' ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="data-inicio">Data inicio</Label>
                  <Input
                    id="data-inicio"
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="data-fim">Data fim</Label>
                  <Input
                    id="data-fim"
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Exibindo periodo de {format(new Date(), "MMMM 'de' yyyy", { locale: ptBR })}
                {periodo === 'hoje' ? ' com foco no dia atual.' : periodo === 'semana' ? ' com foco na semana atual.' : '.'}
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {lancamentosFiltrados.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <Wallet className="mx-auto h-12 w-12 opacity-50" />
              <p className="mt-2">Nenhum lancamento encontrado</p>
              <p className="text-sm">
                Ajuste o periodo selecionado ou clique em &quot;Novo Lancamento&quot; para comecar
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descricao</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Pacote / Categoria</TableHead>
                    <TableHead>Status Pagamento</TableHead>
                    <TableHead>Forma Pagamento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="w-[180px]">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lancamentosFiltrados.map((lancamento) => {
                    const paciente = Array.isArray(lancamento.paciente)
                      ? lancamento.paciente[0]
                      : lancamento.paciente
                    const pacote = Array.isArray(lancamento.pacote)
                      ? lancamento.pacote[0]
                      : lancamento.pacote
                    const statusPagamento = lancamento.status_pagamento
                    const isEntrada = lancamento.tipo === 'entrada'

                    return (
                      <TableRow key={lancamento.id}>
                        <TableCell>{formatDate(lancamento.data)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={
                              lancamento.tipo === 'entrada'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }
                          >
                            {lancamento.tipo === 'entrada' ? 'Entrada' : 'Saida'}
                          </Badge>
                        </TableCell>
                        <TableCell>{lancamento.descricao || '-'}</TableCell>
                        <TableCell>{isEntrada ? paciente?.nome || '-' : '-'}</TableCell>
                        <TableCell>{isEntrada ? pacote?.nome || '-' : lancamento.categoria_saida || '-'}</TableCell>
                        <TableCell>
                          {isEntrada && statusPagamento ? (
                            <Badge variant="secondary" className={statusPagamentoColors[statusPagamento]}>
                              {statusPagamentoLabels[statusPagamento]}
                            </Badge>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>{isEntrada ? lancamento.forma_pagamento || '-' : '-'}</TableCell>
                        <TableCell
                          className={`text-right font-medium ${
                            lancamento.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {lancamento.tipo === 'entrada' ? '+' : '-'} {formatCurrency(Number(lancamento.valor))}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {isEntrada && statusPagamento === 'pendente' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleMarkAsPaid(lancamento.id)}
                                disabled={markingAsPaid === lancamento.id}
                              >
                                {markingAsPaid === lancamento.id ? 'Salvando...' : 'Marcar como recebido'}
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar"
                              onClick={() => setEditLancamento(lancamento)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Excluir"
                              onClick={() => handleDelete(lancamento.id)}
                              disabled={deleting === lancamento.id}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Valores a receber</CardTitle>
        </CardHeader>
        <CardContent>
          {valoresAReceber.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Nenhum valor em aberto
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Pacote</TableHead>
                    <TableHead>Descricao</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status Pagamento</TableHead>
                    <TableHead>Forma Pagamento</TableHead>
                    <TableHead className="w-[170px]">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {valoresAReceber.map((lancamento) => {
                    const paciente = Array.isArray(lancamento.paciente)
                      ? lancamento.paciente[0]
                      : lancamento.paciente
                    const pacote = Array.isArray(lancamento.pacote)
                      ? lancamento.pacote[0]
                      : lancamento.pacote
                    const statusPagamento = 'pendente'

                    return (
                      <TableRow key={`receber-${lancamento.id}`}>
                        <TableCell>{formatDate(lancamento.data)}</TableCell>
                        <TableCell>{paciente?.nome || '-'}</TableCell>
                        <TableCell>{pacote?.nome || '-'}</TableCell>
                        <TableCell>{lancamento.descricao || '-'}</TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          {formatCurrency(Number(lancamento.valor))}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={statusPagamentoColors[statusPagamento]}>
                            {statusPagamentoLabels[statusPagamento]}
                          </Badge>
                        </TableCell>
                        <TableCell>{lancamento.forma_pagamento || '-'}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarkAsPaid(lancamento.id)}
                            disabled={markingAsPaid === lancamento.id}
                          >
                            {markingAsPaid === lancamento.id ? 'Salvando...' : 'Marcar como recebido'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {editLancamento ? (
        <LancamentoFormDialog
          pacientes={pacientes}
          pacotes={pacotes}
          lancamento={editLancamento}
          triggerMode="edit"
          forceOpen
          onClose={() => setEditLancamento(null)}
        />
      ) : null}
    </>
  )
}
