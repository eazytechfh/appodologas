'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { EditarAgendamentoDialog } from './editar-agendamento-dialog'

export type Agendamento = {
  id: string
  paciente_id: string
  data: string
  hora: string
  servico: string | null
  valor: number
  status: 'agendado' | 'concluido' | 'cancelado'
  paciente: {
    id: string
    nome: string
  } | null
  created_at: string
}

export type PacienteOption = {
  id: string
  nome: string
}

const statusColors: Record<string, string> = {
  agendado: 'bg-blue-100 text-blue-800',
  concluido: 'bg-green-100 text-green-800',
  cancelado: 'bg-red-100 text-red-800',
}

const statusLabels: Record<string, string> = {
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export function AgendamentosTable({ 
  agendamentos,
  pacientes 
}: { 
  agendamentos: Agendamento[]
  pacientes: PacienteOption[]
}) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editAgendamento, setEditAgendamento] = useState<Agendamento | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este agendamento?')) return
    
    setDeleting(id)
    const supabase = createClient()
    
    const { error } = await supabase
      .from('agendamentos')
      .delete()
      .eq('id', id)
    
    if (error) {
      alert('Erro ao excluir agendamento: ' + error.message)
    }
    
    setDeleting(null)
    router.refresh()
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
                <TableHead>Serviço</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agendamentos.map((agendamento) => (
                <TableRow key={agendamento.id}>
                  <TableCell className="font-medium">
                    {agendamento.paciente?.nome || '-'}
                  </TableCell>
                  <TableCell>{formatDate(agendamento.data)}</TableCell>
                  <TableCell>{agendamento.hora}</TableCell>
                  <TableCell>{agendamento.servico || '-'}</TableCell>
                  <TableCell>{formatCurrency(agendamento.valor)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={statusColors[agendamento.status]}>
                      {statusLabels[agendamento.status]}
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
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <EditarAgendamentoDialog 
        agendamento={editAgendamento} 
        pacientes={pacientes}
        onClose={() => setEditAgendamento(null)} 
      />
    </>
  )
}
