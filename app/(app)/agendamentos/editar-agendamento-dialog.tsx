'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Agendamento, PacienteOption } from './agendamentos-table'

type EditarAgendamentoDialogProps = {
  agendamento: Agendamento | null
  pacientes: PacienteOption[]
  onClose: () => void
}

export function EditarAgendamentoDialog({ 
  agendamento, 
  pacientes, 
  onClose 
}: EditarAgendamentoDialogProps) {
  const [pacienteId, setPacienteId] = useState('')
  const [data, setData] = useState('')
  const [hora, setHora] = useState('')
  const [servico, setServico] = useState('')
  const [valor, setValor] = useState('')
  const [status, setStatus] = useState('agendado')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (agendamento) {
      setPacienteId(agendamento.paciente_id)
      setData(agendamento.data)
      setHora(agendamento.hora)
      setServico(agendamento.servico || '')
      setValor(agendamento.valor.toString())
      setStatus(agendamento.status)
    }
  }, [agendamento])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agendamento) return
    
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const { error: updateError } = await supabase
        .from('agendamentos')
        .update({
          paciente_id: pacienteId,
          data,
          hora,
          servico: servico || null,
          valor: valor ? parseFloat(valor) : 0,
          status,
        })
        .eq('id', agendamento.id)

      if (updateError) throw updateError

      onClose()
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar agendamento')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={!!agendamento} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Editar Agendamento</DialogTitle>
            <DialogDescription>
              Atualize os dados do agendamento.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-paciente">Paciente *</Label>
              <Select value={pacienteId} onValueChange={setPacienteId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um paciente" />
                </SelectTrigger>
                <SelectContent>
                  {pacientes.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-data">Data *</Label>
                <Input
                  id="edit-data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-hora">Hora *</Label>
                <Input
                  id="edit-hora"
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-servico">Serviço</Label>
              <Input
                id="edit-servico"
                value={servico}
                onChange={(e) => setServico(e.target.value)}
                placeholder="Ex: Tratamento de unha encravada"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-valor">Valor (R$)</Label>
                <Input
                  id="edit-valor"
                  type="number"
                  step="0.01"
                  min="0"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder="0,00"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="agendado">Agendado</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading || !pacienteId}>
              {isLoading ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
