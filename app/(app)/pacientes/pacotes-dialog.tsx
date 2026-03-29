'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { LancamentoFinanceiro } from '../financeiro/lancamento-form-dialog'
import type { Paciente } from './pacientes-table'

export type Pacote = {
  id: string
  paciente_id: string
  nome: string | null
  total_sessoes: number
  sessoes_utilizadas: number | null
  valor_total: number | null
  created_at: string
}

type PacotesDialogProps = {
  paciente: Paciente | null
  pacotes: Pacote[]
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

export function PacotesDialog({
  paciente,
  pacotes,
  lancamentosFinanceiros,
  onClose,
}: PacotesDialogProps) {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [totalSessoes, setTotalSessoes] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const formatCurrency = (value: number | null) => {
    if (value == null) return '-'

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Number(value))
  }

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-')
    return `${day}/${month}/${year}`
  }

  const pacotesPaciente = useMemo(() => {
    if (!paciente) return []

    return pacotes
      .filter((pacote) => pacote.paciente_id === paciente.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }, [paciente, pacotes])

  const resetForm = () => {
    setNome('')
    setTotalSessoes('')
    setValorTotal('')
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paciente) return

    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('Usuario nao autenticado')
      }

      const total = Number(totalSessoes)

      if (!Number.isInteger(total) || total <= 0) {
        throw new Error('Informe um total de sessoes valido.')
      }

      const { error: insertError } = await supabase.from('pacotes').insert({
        user_id: user.id,
        paciente_id: paciente.id,
        nome: nome.trim() || null,
        total_sessoes: total,
        sessoes_utilizadas: 0,
        valor_total: valorTotal ? Number(valorTotal) : null,
      })

      if (insertError) {
        throw new Error(insertError.message)
      }

      resetForm()
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar pacote')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={!!paciente} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Pacotes do paciente</DialogTitle>
          <DialogDescription>
            {paciente ? `Controle os pacotes de sessoes de ${paciente.nome}.` : 'Selecione um paciente.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)] lg:items-start">
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Pacotes cadastrados</h3>
            {pacotesPaciente.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                Nenhum pacote cadastrado para este paciente.
              </div>
            ) : (
              <div className="space-y-4">
                {pacotesPaciente.map((pacote) => {
                  const utilizadas = pacote.sessoes_utilizadas ?? 0
                  const restantes = Math.max(pacote.total_sessoes - utilizadas, 0)
                  const movimentacoesPacote = lancamentosFinanceiros
                    .filter((lancamento) => lancamento.pacote_id === pacote.id)
                    .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())

                  const resumoFinanceiro = movimentacoesPacote.reduce(
                    (acc, lancamento) => {
                      const valor = Number(lancamento.valor) || 0

                      if (lancamento.tipo === 'entrada') {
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
                      totalRecebido: 0,
                      totalPendente: 0,
                      totalSaidas: 0,
                    },
                  )

                  return (
                    <div key={pacote.id} className="rounded-xl border bg-card p-5 shadow-sm">
                      <div className="flex flex-col gap-4 border-b pb-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-1">
                          <p className="text-base font-semibold">
                            {pacote.nome || 'Pacote sem nome'}
                          </p>
                          <p className="text-sm text-muted-foreground">Pacote de sessoes</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge
                            variant="secondary"
                            className={
                              restantes > 0
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-700'
                            }
                          >
                            {restantes} restantes
                          </Badge>
                          <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                            {movimentacoesPacote.length} moviment
                            {movimentacoesPacote.length === 1 ? 'acao' : 'acoes'}
                          </Badge>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div>
                          <p className="text-muted-foreground">Utilizadas</p>
                          <p className="mt-1 text-lg font-semibold">{utilizadas}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total de sessoes</p>
                          <p className="mt-1 text-lg font-semibold">{pacote.total_sessoes}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Restantes</p>
                          <p className="mt-1 text-lg font-semibold">{restantes}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Valor total</p>
                          <p className="mt-1 text-lg font-semibold">{formatCurrency(pacote.valor_total)}</p>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3 rounded-lg border bg-muted/20 p-4">
                        <h4 className="text-sm font-medium">Resumo financeiro</h4>
                        <div className="grid gap-3 md:grid-cols-3">
                          <div className="rounded-lg bg-background px-4 py-3">
                            <p className="text-sm text-muted-foreground">Total recebido</p>
                            <p className="mt-1 text-lg font-semibold text-emerald-700">
                              {formatCurrency(resumoFinanceiro.totalRecebido)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-background px-4 py-3">
                            <p className="text-sm text-muted-foreground">Total pendente</p>
                            <p className="mt-1 text-lg font-semibold text-amber-700">
                              {formatCurrency(resumoFinanceiro.totalPendente)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-background px-4 py-3">
                            <p className="text-sm text-muted-foreground">Total de saidas</p>
                            <p className="mt-1 text-lg font-semibold text-red-700">
                              {formatCurrency(resumoFinanceiro.totalSaidas)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3">
                        <h5 className="text-sm font-medium">Movimentacoes financeiras do pacote</h5>

                        {movimentacoesPacote.length === 0 ? (
                          <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            Nenhuma movimentacao financeira vinculada a este pacote
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {movimentacoesPacote.map((lancamento) => {
                              const isEntrada = lancamento.tipo === 'entrada'
                              const statusPagamento = isEntrada
                                ? lancamento.status_pagamento
                                : null

                              return (
                                <div key={lancamento.id} className="rounded-lg border bg-background p-4">
                                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                    <div className="space-y-1">
                                      <p className="text-sm text-muted-foreground">
                                        {formatDate(lancamento.data)}
                                      </p>
                                      <p className="font-medium">
                                        {lancamento.descricao || 'Sem descricao'}
                                      </p>
                                    </div>
                                    <p className="text-base font-semibold">
                                      {formatCurrency(Number(lancamento.valor))}
                                    </p>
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
                                      {statusPagamento
                                        ? statusPagamentoLabels[statusPagamento]
                                        : '-'}
                                    </Badge>
                                    <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                                      {lancamento.forma_pagamento || '-'}
                                    </Badge>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border p-5 lg:sticky lg:top-0">
            <div className="mb-4 flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium">Novo Pacote</h3>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="pacote-nome">Nome do pacote</Label>
                <Input
                  id="pacote-nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Tratamento onicocriptose"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pacote-total">Total de sessoes *</Label>
                <Input
                  id="pacote-total"
                  type="number"
                  min="1"
                  step="1"
                  value={totalSessoes}
                  onChange={(e) => setTotalSessoes(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pacote-valor">Valor total</Label>
                <Input
                  id="pacote-valor"
                  type="number"
                  min="0"
                  step="0.01"
                  value={valorTotal}
                  onChange={(e) => setValorTotal(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <DialogFooter className="sm:justify-start">
                <Button type="submit" disabled={isLoading || !paciente}>
                  {isLoading ? 'Salvando...' : '+ Novo Pacote'}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
