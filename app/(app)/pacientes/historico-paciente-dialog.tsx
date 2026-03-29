'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { LancamentoFinanceiro } from '../financeiro/lancamento-form-dialog'
import type { Pacote } from './pacotes-dialog'
import type { Paciente } from './pacientes-table'

export type HistoricoAgendamento = {
  id: string
  paciente_id: string
  data: string
  hora: string
  servico: string | null
  status: 'agendado' | 'concluido' | 'cancelado' | 'faltou'
  lembrete_ativo: boolean | null
  observacao_atendimento: string | null
  pacote:
    | {
        id: string
        nome: string | null
        total_sessoes: number
        sessoes_utilizadas: number | null
      }[]
    | {
        id: string
        nome: string | null
        total_sessoes: number
        sessoes_utilizadas: number | null
      }
    | null
}

type HistoricoPacienteDialogProps = {
  paciente: Paciente | null
  pacotes: Pacote[]
  agendamentos: HistoricoAgendamento[]
  lancamentosFinanceiros: (LancamentoFinanceiro & {
    pacote:
      | {
          id: string
          nome: string | null
        }[]
      | {
          id: string
          nome: string | null
        }
      | null
  })[]
  onClose: () => void
}

const statusColors: Record<string, string> = {
  agendado: 'bg-blue-100 text-blue-800',
  concluido: 'bg-green-100 text-green-800',
  cancelado: 'bg-red-100 text-red-800',
  faltou: 'bg-slate-200 text-slate-800',
}

const statusLabels: Record<string, string> = {
  agendado: 'Agendado',
  concluido: 'Concluido',
  cancelado: 'Cancelado',
  faltou: 'Faltou',
}

const tipoLancamentoColors: Record<'entrada' | 'saida', string> = {
  entrada: 'bg-emerald-100 text-emerald-800',
  saida: 'bg-red-100 text-red-800',
}

const statusPagamentoColors: Record<'pago' | 'pendente', string> = {
  pago: 'bg-emerald-100 text-emerald-800',
  pendente: 'bg-amber-100 text-amber-800',
}

const statusPagamentoLabels: Record<'pago' | 'pendente', string> = {
  pago: 'Pago',
  pendente: 'Pendente',
}

export function HistoricoPacienteDialog({
  paciente,
  pacotes,
  agendamentos,
  lancamentosFinanceiros,
  onClose,
}: HistoricoPacienteDialogProps) {
  const pacotesPaciente = paciente
    ? pacotes
        .filter((pacote) => pacote.paciente_id === paciente.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    : []

  const atendimentosPaciente = paciente
    ? agendamentos
        .filter((agendamento) => agendamento.paciente_id === paciente.id)
        .sort((a, b) => {
          const dataA = new Date(`${a.data}T${a.hora}`).getTime()
          const dataB = new Date(`${b.data}T${b.hora}`).getTime()
          return dataB - dataA
        })
    : []

  const ultimoAtendimento = atendimentosPaciente[0]
  const lancamentosPaciente = paciente
    ? lancamentosFinanceiros
        .filter((lancamento) => lancamento.paciente_id === paciente.id)
        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
    : []

  const resumoFinanceiro = lancamentosPaciente.reduce(
    (acc, lancamento) => {
      const valor = Number(lancamento.valor) || 0

      if (lancamento.tipo === 'entrada') {
        acc.totalEntradas += valor

        if (lancamento.status_pagamento === 'pago') {
          acc.totalRecebido += valor
        }

        if (lancamento.status_pagamento === 'pendente') {
          acc.totalPendente += valor
        }
      }

      if (lancamento.tipo === 'saida') {
        acc.totalSaidas += valor
      }

      return acc
    },
    {
      totalEntradas: 0,
      totalRecebido: 0,
      totalPendente: 0,
      totalSaidas: 0,
    },
  )

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-')
    return `${day}/${month}/${year}`
  }

  const formatCurrency = (value: number | null) => {
    if (value == null) return '-'

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Number(value))
  }

  return (
    <Dialog open={!!paciente} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Historico do paciente</DialogTitle>
          <DialogDescription>
            {paciente ? `Visualizacao completa de ${paciente.nome}.` : 'Selecione um paciente.'}
          </DialogDescription>
        </DialogHeader>

        {paciente ? (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Resumo rapido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Total de atendimentos:</span>{' '}
                    {atendimentosPaciente.length}
                  </p>
                  <p>
                    <span className="font-medium">Ultimo atendimento:</span>{' '}
                    {ultimoAtendimento ? formatDate(ultimoAtendimento.data) : '-'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Dados do paciente</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Nome:</span> {paciente.nome}
                  </p>
                  <p>
                    <span className="font-medium">Telefone:</span> {paciente.telefone || '-'}
                  </p>
                  <p>
                    <span className="font-medium">Data de nascimento:</span>{' '}
                    {paciente.data_nascimento ? formatDate(paciente.data_nascimento) : '-'}
                  </p>
                  <p>
                    <span className="font-medium">Observacoes gerais:</span>{' '}
                    {paciente.observacoes || 'Sem observacoes'}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Resumo de pacotes</CardTitle>
              </CardHeader>
              <CardContent>
                {pacotesPaciente.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum pacote cadastrado</p>
                ) : (
                  <div className="space-y-3">
                    {pacotesPaciente.map((pacote, index) => {
                      const utilizadas = pacote.sessoes_utilizadas ?? 0
                      const restantes = Math.max(pacote.total_sessoes - utilizadas, 0)
                      const destaque =
                        index === 0 && restantes > 0
                          ? 'Pacote ativo'
                          : index === 0
                            ? 'Mais recente'
                            : null

                      return (
                        <div
                          key={pacote.id}
                          className="flex flex-col gap-3 rounded-lg border p-4 md:flex-row md:items-start md:justify-between"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{pacote.nome || 'Pacote sem nome'}</p>
                              {destaque ? (
                                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                                  {destaque}
                                </Badge>
                              ) : null}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {utilizadas}/{pacote.total_sessoes} sessoes utilizadas
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-sm md:min-w-[260px]">
                            <p>Total: {pacote.total_sessoes}</p>
                            <p>Utilizadas: {utilizadas}</p>
                            <p>Restantes: {restantes}</p>
                            <p>Valor: {formatCurrency(pacote.valor_total)}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Resumo financeiro</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Total de entradas
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                      {formatCurrency(resumoFinanceiro.totalEntradas)}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-emerald-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                      Total recebido
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-emerald-800">
                      {formatCurrency(resumoFinanceiro.totalRecebido)}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-amber-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
                      Total pendente
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-amber-800">
                      {formatCurrency(resumoFinanceiro.totalPendente)}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-red-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-red-700">
                      Total de saidas
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-red-800">
                      {formatCurrency(resumoFinanceiro.totalSaidas)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Historico de atendimentos</CardTitle>
              </CardHeader>
              <CardContent>
                {atendimentosPaciente.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum atendimento ou agendamento encontrado.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {atendimentosPaciente.map((agendamento) => {
                      const pacote = Array.isArray(agendamento.pacote)
                        ? agendamento.pacote[0]
                        : agendamento.pacote

                      return (
                        <div key={agendamento.id} className="rounded-lg border p-4">
                          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div className="space-y-1">
                              <p className="font-medium">
                                {formatDate(agendamento.data)} as {agendamento.hora}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {agendamento.servico || 'Servico nao informado'}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge
                                variant="secondary"
                                className={statusColors[agendamento.status]}
                              >
                                {statusLabels[agendamento.status]}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className={
                                  agendamento.lembrete_ativo
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-700'
                                }
                              >
                                {agendamento.lembrete_ativo
                                  ? 'Lembrete ativado'
                                  : 'Lembrete desativado'}
                              </Badge>
                            </div>
                          </div>

                          {pacote ? (
                            <div className="mt-3 rounded-md bg-muted/40 p-3 text-sm">
                              <p className="font-medium">{pacote.nome || 'Pacote sem nome'}</p>
                              <p className="text-muted-foreground">
                                Pacote: {(pacote.sessoes_utilizadas ?? 0)}/{pacote.total_sessoes}
                              </p>
                            </div>
                          ) : null}

                          <div className="mt-3 rounded-md border border-dashed p-3 text-sm">
                            <p className="font-medium">Observacao do atendimento</p>
                            <p className="mt-1 text-muted-foreground">
                              {agendamento.observacao_atendimento || 'Sem observacoes'}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Historico financeiro</CardTitle>
              </CardHeader>
              <CardContent>
                {lancamentosPaciente.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum lancamento financeiro vinculado
                  </p>
                ) : (
                  <div className="space-y-3">
                    {lancamentosPaciente.map((lancamento) => {
                      const pacote = Array.isArray(lancamento.pacote)
                        ? lancamento.pacote[0]
                        : lancamento.pacote
                      const isEntrada = lancamento.tipo === 'entrada'
                      const statusPagamento = isEntrada ? lancamento.status_pagamento : null

                      return (
                        <div key={lancamento.id} className="rounded-lg border p-4">
                          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div className="space-y-1">
                              <p className="font-medium">{formatDate(lancamento.data)}</p>
                              <p className="text-sm text-muted-foreground">
                                {lancamento.descricao || 'Sem descricao'}
                              </p>
                            </div>
                            <div className="text-sm font-medium">
                              {formatCurrency(Number(lancamento.valor))}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <Badge
                              variant="secondary"
                              className={tipoLancamentoColors[lancamento.tipo]}
                            >
                              {lancamento.tipo === 'entrada' ? 'Entrada' : 'Saida'}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className={
                                statusPagamento
                                  ? statusPagamentoColors[statusPagamento]
                                  : 'bg-slate-100 text-slate-700'
                              }
                            >
                              {statusPagamento ? statusPagamentoLabels[statusPagamento] : '-'}
                            </Badge>
                            <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                              {lancamento.forma_pagamento || '-'}
                            </Badge>
                          </div>

                          <div className="mt-4 grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
                            <div>
                              <p className="font-medium text-foreground">Tipo</p>
                              <p>{lancamento.tipo === 'entrada' ? 'Entrada' : 'Saida'}</p>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Status do pagamento</p>
                              <p>{statusPagamento ? statusPagamentoLabels[statusPagamento] : '-'}</p>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Forma de pagamento</p>
                              <p>{lancamento.forma_pagamento || '-'}</p>
                            </div>
                            <div className="md:col-span-3">
                              <p className="font-medium text-foreground">Pacote vinculado</p>
                              <p>{pacote?.nome || '-'}</p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
