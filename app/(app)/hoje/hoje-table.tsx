'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { EditarAgendamentoDialog } from '../agendamentos/editar-agendamento-dialog'
import { ReagendarAgendamentoDialog } from '../agendamentos/reagendar-agendamento-dialog'
import type {
  Agendamento,
  PacienteOption,
  PacoteOption,
} from '../agendamentos/agendamentos-table'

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

type HojeTableProps = {
  agendamentos: Agendamento[]
  pacientes: PacienteOption[]
  pacotes: PacoteOption[]
}

export function HojeTable({ agendamentos, pacientes, pacotes }: HojeTableProps) {
  const router = useRouter()
  const [loadingStatus, setLoadingStatus] = useState<string | null>(null)
  const [editAgendamento, setEditAgendamento] = useState<Agendamento | null>(null)
  const [reagendarAgendamento, setReagendarAgendamento] = useState<Agendamento | null>(null)

  const proximoAtendimento = useMemo(
    () => agendamentos.find((agendamento) => !['concluido', 'cancelado'].includes(agendamento.status)),
    [agendamentos],
  )

  const updateStatus = async (
    agendamento: Agendamento,
    status: 'concluido' | 'cancelado',
  ) => {
    setLoadingStatus(`${agendamento.id}-${status}`)

    try {
      const response = await fetch(`/api/agendamentos/${agendamento.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paciente_id: agendamento.paciente_id,
          pacote_id: agendamento.pacote_id,
          data: agendamento.data,
          hora: agendamento.hora,
          servico: agendamento.servico,
          observacao_atendimento: agendamento.observacao_atendimento,
          status,
          lembrete_ativo: agendamento.lembrete_ativo,
        }),
      })

      const result = (await response.json()) as { error?: string }

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao atualizar status')
      }

      router.refresh()
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Erro ao atualizar status')
    } finally {
      setLoadingStatus(null)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Proximo atendimento</CardTitle>
        </CardHeader>
        <CardContent>
          {proximoAtendimento ? (
            <div className="flex flex-col gap-1">
              <p className="font-medium">{proximoAtendimento.paciente?.nome || 'Paciente'}</p>
              <p className="text-sm text-muted-foreground">
                {proximoAtendimento.hora} - {proximoAtendimento.servico || 'Servico nao informado'}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum proximo atendimento</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Agenda de hoje</CardTitle>
        </CardHeader>
        <CardContent>
          {agendamentos.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              Nenhum agendamento para hoje
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hora</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Servico</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Lembrete</TableHead>
                    <TableHead>Pacote</TableHead>
                    <TableHead className="min-w-[320px]">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agendamentos.map((agendamento) => {
                    const pacote = Array.isArray(agendamento.pacote)
                      ? agendamento.pacote[0]
                      : agendamento.pacote

                    return (
                      <TableRow key={agendamento.id}>
                        <TableCell className="font-medium">{agendamento.hora}</TableCell>
                        <TableCell>{agendamento.paciente?.nome || '-'}</TableCell>
                        <TableCell>{agendamento.servico || '-'}</TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={statusColors[agendamento.status] || 'bg-slate-100 text-slate-700'}
                          >
                            {statusLabels[agendamento.status] || agendamento.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={
                              agendamento.lembrete_ativo
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }
                          >
                            {agendamento.lembrete_ativo ? 'Ativo' : 'Desativado'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {pacote
                            ? `Pacote ${pacote.sessoes_utilizadas ?? 0}/${pacote.total_sessoes}`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(agendamento, 'concluido')}
                              disabled={loadingStatus === `${agendamento.id}-concluido`}
                            >
                              Concluir
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(agendamento, 'cancelado')}
                              disabled={loadingStatus === `${agendamento.id}-cancelado`}
                            >
                              Cancelar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setReagendarAgendamento(agendamento)}
                            >
                              Reagendar
                            </Button>
                            <Button size="sm" onClick={() => setEditAgendamento(agendamento)}>
                              Editar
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

      <EditarAgendamentoDialog
        agendamento={editAgendamento}
        pacientes={pacientes}
        pacotes={pacotes}
        onClose={() => setEditAgendamento(null)}
      />
      <ReagendarAgendamentoDialog
        agendamento={reagendarAgendamento}
        onClose={() => setReagendarAgendamento(null)}
      />
    </>
  )
}
