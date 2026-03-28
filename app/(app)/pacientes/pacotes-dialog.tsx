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
  onClose: () => void
}

export function PacotesDialog({ paciente, pacotes, onClose }: PacotesDialogProps) {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [totalSessoes, setTotalSessoes] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>Pacotes do paciente</DialogTitle>
          <DialogDescription>
            {paciente ? `Controle os pacotes de sessoes de ${paciente.nome}.` : 'Selecione um paciente.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Pacotes cadastrados</h3>
            {pacotesPaciente.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                Nenhum pacote cadastrado para este paciente.
              </div>
            ) : (
              <div className="space-y-3">
                {pacotesPaciente.map((pacote) => {
                  const utilizadas = pacote.sessoes_utilizadas ?? 0
                  const restantes = Math.max(pacote.total_sessoes - utilizadas, 0)

                  return (
                    <div key={pacote.id} className="rounded-lg border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="font-medium">{pacote.nome || 'Pacote sem nome'}</p>
                          <p className="text-sm text-muted-foreground">
                            Total: {pacote.total_sessoes} sessoes
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className={restantes > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}
                        >
                          {restantes} restantes
                        </Badge>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground">Utilizadas</p>
                          <p className="font-medium">{utilizadas}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Restantes</p>
                          <p className="font-medium">{restantes}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Valor total</p>
                          <p className="font-medium">
                            {pacote.valor_total != null
                              ? new Intl.NumberFormat('pt-BR', {
                                  style: 'currency',
                                  currency: 'BRL',
                                }).format(Number(pacote.valor_total))
                              : '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-lg border p-4">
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
