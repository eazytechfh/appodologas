'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { PacienteOption, PacoteOption } from './agendamentos-table'

export function NovoAgendamentoDialog({
  pacientes,
  pacotes,
}: {
  pacientes: PacienteOption[]
  pacotes: PacoteOption[]
}) {
  const [open, setOpen] = useState(false)
  const [pacienteId, setPacienteId] = useState('')
  const [data, setData] = useState('')
  const [hora, setHora] = useState('')
  const [servico, setServico] = useState('')
  const [observacaoAtendimento, setObservacaoAtendimento] = useState('')
  const [status, setStatus] = useState('agendado')
  const [pacoteId, setPacoteId] = useState('')
  const [lembreteAtivo, setLembreteAtivo] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const pacotesPaciente = useMemo(
    () => pacotes.filter((pacote) => pacote.paciente_id === pacienteId),
    [pacotes, pacienteId],
  )

  useEffect(() => {
    if (!pacoteId) return

    const pacoteValido = pacotesPaciente.some((pacote) => pacote.id === pacoteId)

    if (!pacoteValido) {
      setPacoteId('')
    }
  }, [pacoteId, pacotesPaciente])

  const resetForm = () => {
    setPacienteId('')
    setData('')
    setHora('')
    setServico('')
    setObservacaoAtendimento('')
    setStatus('agendado')
    setPacoteId('')
    setLembreteAtivo(false)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agendamentos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paciente_id: pacienteId,
          pacote_id: pacoteId || null,
          data,
          hora,
          servico: servico || null,
          observacao_atendimento: observacaoAtendimento || null,
          status,
          lembrete_ativo: lembreteAtivo,
        }),
      })

      const result = (await response.json()) as { error?: string }

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao criar agendamento')
      }

      resetForm()
      setOpen(false)
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar agendamento')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen)
        if (!isOpen) resetForm()
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Novo Agendamento
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Novo Agendamento</DialogTitle>
            <DialogDescription>Preencha os dados do agendamento.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="paciente">Paciente *</Label>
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
            <div className="grid gap-2">
              <Label htmlFor="pacote">Selecionar pacote (opcional)</Label>
              <Select
                value={pacoteId || 'none'}
                onValueChange={(value) => setPacoteId(value === 'none' ? '' : value)}
                disabled={!pacienteId}
              >
                <SelectTrigger id="pacote">
                  <SelectValue placeholder="Nenhum pacote" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum pacote</SelectItem>
                  {pacotesPaciente.map((pacote) => {
                    const utilizadas = pacote.sessoes_utilizadas ?? 0
                    const esgotado = utilizadas >= pacote.total_sessoes

                    return (
                      <SelectItem key={pacote.id} value={pacote.id} disabled={esgotado}>
                        {(pacote.nome || 'Pacote sem nome') + ` (${utilizadas}/${pacote.total_sessoes} usadas)`}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="data">Data *</Label>
                <Input
                  id="data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="hora">Hora *</Label>
                <Input
                  id="hora"
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="servico">Servico</Label>
              <Input
                id="servico"
                value={servico}
                onChange={(e) => setServico(e.target.value)}
                placeholder="Ex: Tratamento de unha encravada"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="observacao_atendimento">Observacao do atendimento</Label>
              <Textarea
                id="observacao_atendimento"
                value={observacaoAtendimento}
                onChange={(e) => setObservacaoAtendimento(e.target.value)}
                placeholder="Observacoes opcionais deste atendimento"
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="agendado">Agendado</SelectItem>
                  <SelectItem value="concluido">Concluido</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
              <div className="space-y-1">
                <Label htmlFor="lembrete">Ativar lembrete</Label>
                <p className="text-sm text-muted-foreground">
                  Deixe ligado para salvar este agendamento com lembrete ativo.
                </p>
              </div>
              <Switch
                id="lembrete"
                checked={lembreteAtivo}
                onCheckedChange={setLembreteAtivo}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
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