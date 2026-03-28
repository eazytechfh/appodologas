'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  parcial: 'bg-blue-100 text-blue-800',
}

const statusPagamentoLabels: Record<string, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  parcial: 'Parcial',
}

export function FinanceiroTable({ lancamentos, pacientes, pacotes }: FinanceiroTableProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editLancamento, setEditLancamento] = useState<LancamentoFinanceiro | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este lancamento?')) return

    setDeleting(id)
    const supabase = createClient()

    const { error } = await supabase.from('financeiro').delete().eq('id', id)

    if (!error) {
      router.refresh()
    }

    setDeleting(null)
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

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Lancamentos</CardTitle>
          <NovoLancamentoDialog pacientes={pacientes} pacotes={pacotes} />
        </CardHeader>
        <CardContent>
          {lancamentos.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <Wallet className="mx-auto h-12 w-12 opacity-50" />
              <p className="mt-2">Nenhum lancamento encontrado</p>
              <p className="text-sm">Clique em &quot;Novo Lancamento&quot; para comecar</p>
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
                    <TableHead>Pacote</TableHead>
                    <TableHead>Status Pagamento</TableHead>
                    <TableHead>Forma Pagamento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="w-[100px]">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lancamentos.map((lancamento) => {
                    const paciente = Array.isArray(lancamento.paciente)
                      ? lancamento.paciente[0]
                      : lancamento.paciente
                    const pacote = Array.isArray(lancamento.pacote)
                      ? lancamento.pacote[0]
                      : lancamento.pacote
                    const statusPagamento = lancamento.status_pagamento || 'pago'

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
                        <TableCell>{paciente?.nome || '-'}</TableCell>
                        <TableCell>{pacote?.nome || '-'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={statusPagamentoColors[statusPagamento]}>
                            {statusPagamentoLabels[statusPagamento]}
                          </Badge>
                        </TableCell>
                        <TableCell>{lancamento.forma_pagamento || '-'}</TableCell>
                        <TableCell
                          className={`text-right font-medium ${
                            lancamento.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {lancamento.tipo === 'entrada' ? '+' : '-'} {formatCurrency(Number(lancamento.valor))}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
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
