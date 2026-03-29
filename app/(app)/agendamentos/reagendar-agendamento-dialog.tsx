'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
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
import { Textarea } from '@/components/ui/textarea'
import type { Agendamento } from './agendamentos-table'

type ReagendarAgendamentoDialogProps = {
  agendamento: Agendamento | null
  onClose: () => void
}

function formatDateTime(date: string, time: string) {
  return `${format(parseISO(`${date}T12:00:00`), 'dd/MM/yyyy')} ${time}`
}

export function ReagendarAgendamentoDialog({
  agendamento,
  onClose,
}: ReagendarAgendamentoDialogProps) {
  const router = useRouter()
  const [data, setData] = useState('')
  const [hora, setHora] = useState('')
  const [motivo, setMotivo] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (agendamento) {
      setData(agendamento.data)
      setHora(agendamento.hora)
      setMotivo('')
      setError(null)
    }
  }, [agendamento])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agendamento) return

    setIsLoading(true)
    setError(null)

    const originalDateTime = formatDateTime(agendamento.data, agendamento.hora)
    const newDateTime = formatDateTime(data, hora)
    const motivoLimpo = motivo.trim()
    const historicoReagendamento =
      `Reagendado de ${originalDateTime} para ${newDateTime}` +
      (motivoLimpo ? `. Motivo: ${motivoLimpo}` : '')

    const observacoes = [agendamento.observacao_atendimento?.trim(), historicoReagendamento]
      .filter(Boolean)
      .join('\n\n')

    try {
      const response = await fetch(`/api/agendamentos/${agendamento.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paciente_id: agendamento.paciente_id,
          pacote_id: agendamento.pacote_id,
          data,
          hora,
          servico: agendamento.servico,
          observacao_atendimento: observacoes,
          status: agendamento.status,
          lembrete_ativo: agendamento.lembrete_ativo,
        }),
      })

      const result = (await response.json()) as { error?: string }

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao reagendar atendimento')
      }

      onClose()
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao reagendar atendimento')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={!!agendamento} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Reagendar atendimento</DialogTitle>
            <DialogDescription>
              Atualize a data e o horario do mesmo agendamento.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="reagendar-data">Data</Label>
                <Input
                  id="reagendar-data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="reagendar-hora">Hora</Label>
                <Input
                  id="reagendar-hora"
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="reagendar-motivo">Motivo do reagendamento</Label>
              <Textarea
                id="reagendar-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Opcional"
                rows={3}
              />
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
