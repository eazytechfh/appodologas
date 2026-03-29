'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EditarAgendamentoDialog } from './editar-agendamento-dialog'

export type Agendamento = {
  id: string
  paciente_id: string
  pacote_id: string | null
  data: string
  hora: string
  servico: string | null
  observacao_atendimento: string | null
  status: 'agendado' | 'concluido' | 'cancelado' | 'faltou'
  lembrete_ativo: boolean | null
  paciente: {
    id: string
    nome: string
  } | null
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
  created_at: string
}

export type PacienteOption = {
  id: string
  nome: string
}

export type PacoteOption = {
  id: string
  paciente_id: string
  nome: string | null
  total_sessoes: number
  sessoes_utilizadas: number | null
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

const lembreteColors = {
  ativo: 'bg-emerald-100 text-emerald-800',
  desativado: 'bg-slate-100 text-slate-700',
}

export function AgendamentosTable({
  agendamentos,
  pacientes,
  pacotes,
}: {
  agendamentos: Agendamento[]
  pacientes: PacienteOption[]
  pacotes: PacoteOption[]
}) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editAgendamento, setEditAgendamento] = useState<Agendamento | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este agendamento?')) return

    setDeleting(id)
    const response = await fetch(`/api/agendamentos/${id}`, {
      method: 'DELETE',
    })
    const result = (await response.json()) as { error?: string }

    if (!response.ok) {
      alert('Erro ao excluir agendamento: ' + (result.error || 'Erro desconhecido'))
      setDeleting(null)
      return
    }

    setDeleting(null)
    router.refresh()
  }

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-')
    return `${day}/${month}/${year}`
  }

  if (agendamentos.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Calendar className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-lg font-semibold">Nenhum agendamento</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Clique em &quot;Novo Agendamento&quot; para criar o primeiro.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Hora</TableHead>
                <TableHead>Servico</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Lembrete</TableHead>
                <TableHead className="w-[100px]">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agendamentos.map((agendamento) => {
                const pacote = Array.isArray(agendamento.pacote)
                  ? agendamento.pacote[0]
                  : agendamento.pacote

                return (
                  <TableRow key={agendamento.id}>
                    <TableCell className="font-medium">
                      {agendamento.paciente?.nome || '-'}
                    </TableCell>
                    <TableCell>{formatDate(agendamento.data)}</TableCell>
                    <TableCell>{agendamento.hora}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <p>{agendamento.servico || '-'}</p>
                        {pacote ? (
                          <p className="text-xs text-muted-foreground">
                            Pacote: {(pacote.sessoes_utilizadas ?? 0)}/{pacote.total_sessoes}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={statusColors[agendamento.status]}>
                        {statusLabels[agendamento.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          agendamento.lembrete_ativo
                            ? lembreteColors.ativo
                            : lembreteColors.desativado
                        }
                      >
                        {agendamento.lembrete_ativo
                          ? 'Lembrete ativado'
                          : 'Lembrete desativado'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditAgendamento(agendamento)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(agendamento.id)}
                          disabled={deleting === agendamento.id}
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
        </CardContent>
      </Card>

      <EditarAgendamentoDialog
        agendamento={editAgendamento}
        pacientes={pacientes}
        pacotes={pacotes}
        onClose={() => setEditAgendamento(null)}
      />
    </>
  )
}
