'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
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

export type ItemEstoque = {
  id: string
  nome: string
  quantidade_atual: number
  quantidade_minima: number
  custo_unitario: number | null
  created_at: string
  updated_at: string
}

type ItemFormDialogProps = {
  item?: ItemEstoque | null
  triggerMode: 'new' | 'edit'
  forceOpen?: boolean
  onClose?: () => void
}

export function ItemFormDialog({
  item = null,
  triggerMode,
  forceOpen = false,
  onClose,
}: ItemFormDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(forceOpen)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [quantidadeAtual, setQuantidadeAtual] = useState('0')
  const [quantidadeMinima, setQuantidadeMinima] = useState('0')
  const [custoUnitario, setCustoUnitario] = useState('0')

  const resetForm = () => {
    setNome('')
    setQuantidadeAtual('0')
    setQuantidadeMinima('0')
    setCustoUnitario('0')
    setError(null)
  }

  useEffect(() => {
    if (triggerMode === 'edit' && item) {
      setOpen(forceOpen)
      setNome(item.nome)
      setQuantidadeAtual(String(item.quantidade_atual))
      setQuantidadeMinima(String(item.quantidade_minima))
      setCustoUnitario(String(item.custo_unitario ?? 0))
      setError(null)
    }
  }, [forceOpen, item, triggerMode])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)

    if (!nextOpen) {
      if (triggerMode === 'new') {
        resetForm()
      }

      onClose?.()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('Usuario nao autenticado')
      }

      const payload = {
        user_id: user.id,
        nome: nome.trim(),
        quantidade_atual: Math.max(0, Number(quantidadeAtual) || 0),
        quantidade_minima: Math.max(0, Number(quantidadeMinima) || 0),
        custo_unitario: Math.max(0, Number(custoUnitario) || 0),
        updated_at: new Date().toISOString(),
      }

      if (!payload.nome) {
        throw new Error('Informe o nome do item')
      }

      const query =
        triggerMode === 'edit' && item
          ? supabase.from('estoque').update(payload).eq('id', item.id)
          : supabase.from('estoque').insert(payload)

      const { error: saveError } = await query

      if (saveError) {
        throw new Error(saveError.message)
      }

      if (triggerMode === 'new') {
        resetForm()
      }

      setOpen(false)
      onClose?.()
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar item')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {triggerMode === 'new' ? (
        <DialogTrigger asChild>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Novo Item
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{triggerMode === 'edit' ? 'Editar Item' : 'Novo Item'}</DialogTitle>
          <DialogDescription>
            {triggerMode === 'edit'
              ? 'Atualize os dados do item em estoque.'
              : 'Cadastre um novo item no estoque.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome</Label>
            <Input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Luva descartavel"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantidade_atual">Quantidade atual</Label>
              <Input
                id="quantidade_atual"
                type="number"
                min="0"
                step="1"
                value={quantidadeAtual}
                onChange={(e) => setQuantidadeAtual(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantidade_minima">Quantidade minima</Label>
              <Input
                id="quantidade_minima"
                type="number"
                min="0"
                step="1"
                value={quantidadeMinima}
                onChange={(e) => setQuantidadeMinima(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="custo_unitario">Custo unitario (R$)</Label>
            <Input
              id="custo_unitario"
              type="number"
              min="0"
              step="0.01"
              value={custoUnitario}
              onChange={(e) => setCustoUnitario(e.target.value)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
