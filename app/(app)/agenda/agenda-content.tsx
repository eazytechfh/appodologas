'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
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
import type { Agendamento, PacienteOption, PacoteOption } from '../agendamentos/agendamentos-table'
import { formatDisplayDate, shiftDate } from './date-utils'

type AgendaContentProps = {
  agendamentos: Agendamento[]
  pacientes: PacienteOption[]
  pacotes: PacoteOption[]
  selectedDate: string
  view: 'day' | 'week' | 'month'
  periodLabel: string
  today: string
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

function buildHref(view: 'day' | 'week' | 'month', date: string) {
  return `/agenda?view=${view}&date=${date}`
}

function groupByDate(agendamentos: Agendamento[]) {
  const groups = new Map<string, Agendamento[]>()

  for (const agendamento of agendamentos) {
    const current = groups.get(agendamento.data) ?? []
    current.push(agendamento)
    groups.set(agendamento.data, current)
  }

  return Array.from(groups.entries()).map(([date, items]) => ({
    date,
    items,
  }))
}

export function AgendaContent({
  agendamentos,
  pacientes,
  pacotes,
  selectedDate,
  view,
  periodLabel,
  today,
}: AgendaContentProps) {
  const router = useRouter()
  const [loadingStatus, setLoadingStatus] = useState<string | null>(null)
  const [editAgendamento, setEditAgendamento] = useState<Agendamento | null>(null)
  const [reagendarAgendamento, setReagendarAgendamento] = useState<Agendamento | null>(null)

  const previousDate = shiftDate(selectedDate, -1, view)
  const nextDate = shiftDate(selectedDate, 1, view)
  const proximoAtendimento =
    view === 'day'
      ? agendamentos.find((agendamento) => !['concluido', 'cancelado'].includes(agendamento.status))
      : null
  const groups = groupByDate(agendamentos)

  const total = agendamentos.length
  const totalAgendados = agendamentos.filter((item) => item.status === 'agendado').length
  const totalConcluidos = agendamentos.filter((item) => item.status === 'concluido').length
  const totalCancelados = agendamentos.filter((item) => item.status === 'cancelado').length
  const totalFaltaram = agendamentos.filter((item) => item.status === 'faltou').length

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

  const renderRows = (items: Agendamento[], showDate = false) => (
    <Table>
      <TableHeader>
        <TableRow>
          {showDate ? <TableHead>Data</TableHead> : null}
          <TableHead>Hora</TableHead>
          <TableHead>Paciente</TableHead>
          <TableHead>Servico</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Lembrete</TableHead>
          <TableHead>Pacote</TableHead>
          <TableHead className="min-w-[250px]">Acoes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((agendamento) => {
          const pacote = Array.isArray(agendamento.pacote) ? agendamento.pacote[0] : agendamento.pacote

          return (
            <TableRow key={agendamento.id}>
              {showDate ? <TableCell>{formatDisplayDate(agendamento.data)}</TableCell> : null}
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
                {pacote ? `Pacote ${pacote.sessoes_utilizadas ?? 0}/${pacote.total_sessoes}` : '-'}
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
                  <Button size="sm" variant="outline" onClick={() => setReagendarAgendamento(agendamento)}>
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
  )

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['day', 'week', 'month'] as const).map((option) => (
            <Link key={option} href={buildHref(option, selectedDate)}>
              <Button variant={view === option ? 'default' : 'outline'}>
                {option === 'day' ? 'Dia' : option === 'week' ? 'Semana' : 'Mes'}
              </Button>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={buildHref(view, previousDate)}>
            <Button variant="outline" size="icon">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="min-w-[180px] text-center text-sm font-medium capitalize">{periodLabel}</div>
          <Link href={buildHref(view, nextDate)}>
            <Button variant="outline" size="icon">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href={buildHref(view, today)}>
            <Button variant="outline">Hoje</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Agendados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{totalAgendados}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Concluidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totalConcluidos}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Cancelados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totalCancelados}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Faltaram</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-700">{totalFaltaram}</div>
          </CardContent>
        </Card>
      </div>

      {view === 'day' ? (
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
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            {view === 'day' ? 'Agenda do dia' : view === 'week' ? 'Agenda da semana' : 'Agenda do mes'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {agendamentos.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">Nenhum agendamento neste periodo</div>
          ) : view === 'day' ? (
            <div className="overflow-x-auto">{renderRows(agendamentos)}</div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <div key={group.date} className="space-y-3">
                  <div>
                    <p className="font-medium capitalize">{formatDisplayDate(group.date)}</p>
                    <p className="text-sm text-muted-foreground">{group.items.length} agendamento(s)</p>
                  </div>
                  <div className="overflow-x-auto">{renderRows(group.items)}</div>
                </div>
              ))}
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
