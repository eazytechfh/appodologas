'use client'

import { useEffect, useMemo, useState } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export type FinanceiroPacienteOption = {
  id: string
  nome: string
}

export type FinanceiroPacoteOption = {
  id: string
  paciente_id: string
  nome: string | null
  total_sessoes: number
  sessoes_utilizadas: number | null
}

export type LancamentoFinanceiro = {
  id: string
  data: string
  tipo: 'entrada' | 'saida'
  descricao: string | null
  valor: number
  paciente_id: string | null
  pacote_id: string | null
  status_pagamento: 'pago' | 'pendente' | null
  forma_pagamento: string | null
  parcelas: number | null
  categoria_saida: string | null
  observacao_financeira: string | null
}

type LancamentoFormDialogProps = {
  pacientes: FinanceiroPacienteOption[]
  pacotes: FinanceiroPacoteOption[]
  lancamento?: LancamentoFinanceiro | null
  triggerMode: 'new' | 'edit'
  forceOpen?: boolean
  onClose?: () => void
}

export function LancamentoFormDialog({
  pacientes,
  pacotes,
  lancamento = null,
  triggerMode,
  forceOpen = false,
  onClose,
}: LancamentoFormDialogProps) {
  const categoriasSaida = [
    'Material',
    'Produto',
    'Equipamento',
    'Aluguel',
    'Conta fixa',
    'Transporte',
    'Marketing',
    'Outros',
  ] as const

  const router = useRouter()
  const [open, setOpen] = useState(forceOpen)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tipo, setTipo] = useState<'entrada' | 'saida'>('entrada')
  const [data, setData] = useState(new Date().toISOString().split('T')[0])
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [pacienteId, setPacienteId] = useState('')
  const [pacoteId, setPacoteId] = useState('')
  const [statusPagamento, setStatusPagamento] = useState<'pago' | 'pendente'>('pago')
  const [formaPagamento, setFormaPagamento] = useState('')
  const [parcelas, setParcelas] = useState('1')
  const [categoriaSaida, setCategoriaSaida] = useState('')
  const [observacaoFinanceira, setObservacaoFinanceira] = useState('')

  const isEntrada = tipo === 'entrada'
  const tipoHint = isEntrada ? 'Entrada = recebimento' : 'Saida = despesa'

  const pacotesPaciente = useMemo(
    () => pacotes.filter((pacote) => pacote.paciente_id === pacienteId),
    [pacotes, pacienteId],
  )

  const resetForm = () => {
    setTipo('entrada')
    setData(new Date().toISOString().split('T')[0])
    setDescricao('')
    setValor('')
    setPacienteId('')
    setPacoteId('')
    setStatusPagamento('pago')
    setFormaPagamento('')
    setParcelas('1')
    setCategoriaSaida('')
    setObservacaoFinanceira('')
    setError(null)
  }

  useEffect(() => {
    if (triggerMode === 'edit' && lancamento) {
      setOpen(forceOpen)
      setTipo(lancamento.tipo)
      setData(lancamento.data)
      setDescricao(lancamento.descricao || '')
      setValor(lancamento.valor?.toString() || '')
      setPacienteId(lancamento.paciente_id || '')
      setPacoteId(lancamento.pacote_id || '')
      setStatusPagamento(lancamento.status_pagamento || 'pago')
      setFormaPagamento(lancamento.forma_pagamento || '')
      setParcelas((lancamento.parcelas ?? 1).toString())
      setCategoriaSaida(lancamento.categoria_saida || '')
      setObservacaoFinanceira(lancamento.observacao_financeira || '')
      setError(null)
    }
  }, [forceOpen, lancamento, triggerMode])

  useEffect(() => {
    if (!pacoteId) return

    const pacoteValido = pacotesPaciente.some((pacote) => pacote.id === pacoteId)

    if (!pacoteValido) {
      setPacoteId('')
    }
  }, [pacoteId, pacotesPaciente])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)

    if (!nextOpen) {
      if (triggerMode === 'new') {
        resetForm()
      }

      onClose?.()
    }
  }

  const handleTipoChange = (nextTipo: 'entrada' | 'saida') => {
    if (nextTipo === tipo) return

    setTipo(nextTipo)
    setError(null)

    if (nextTipo === 'saida') {
      setPacienteId('')
      setPacoteId('')
      setStatusPagamento('pago')
      setFormaPagamento('')
      setParcelas('1')
      return
    }

    setCategoriaSaida('')
    setStatusPagamento('pago')
    setParcelas('1')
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

      if (!isEntrada && !categoriaSaida) {
        throw new Error('Selecione a categoria da saida')
      }

      const payload = {
        user_id: user.id,
        tipo,
        data,
        descricao: descricao.trim() || null,
        valor: parseFloat(valor) || 0,
        paciente_id: isEntrada ? pacienteId || null : null,
        pacote_id: isEntrada ? pacoteId || null : null,
        status_pagamento: isEntrada ? statusPagamento : null,
        forma_pagamento: isEntrada ? formaPagamento.trim() || null : null,
        parcelas: isEntrada ? (Number(parcelas) > 0 ? Number(parcelas) : 1) : null,
        categoria_saida: isEntrada ? null : categoriaSaida,
        observacao_financeira: observacaoFinanceira.trim() || null,
      }

      const query =
        triggerMode === 'edit' && lancamento
          ? supabase.from('financeiro').update(payload).eq('id', lancamento.id)
          : supabase.from('financeiro').insert(payload)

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
      setError(err instanceof Error ? err.message : 'Erro ao salvar lancamento')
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
            Novo Lancamento
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{triggerMode === 'edit' ? 'Editar Lancamento' : 'Novo Lancamento'}</DialogTitle>
          <DialogDescription>
            {triggerMode === 'edit'
              ? 'Atualize os dados do lancamento financeiro.'
              : 'Registre uma nova entrada ou saida.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Select value={tipo} onValueChange={(value) => handleTipoChange(value as 'entrada' | 'saida')}>
                <SelectTrigger id="tipo">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrada">Entrada</SelectItem>
                  <SelectItem value="saida">Saida</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{tipoHint}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="data">Data</Label>
              <Input id="data" type="date" value={data} onChange={(e) => setData(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="descricao">Descricao</Label>
            <Textarea
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex: Pagamento do pacote onicocriptose"
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="valor">Valor (R$)</Label>
            <Input
              id="valor"
              type="number"
              step="0.01"
              min="0"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00"
              required
            />
          </div>

          {isEntrada ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paciente">Paciente</Label>
                  <Select
                    value={pacienteId || 'none'}
                    onValueChange={(value) => setPacienteId(value === 'none' ? '' : value)}
                  >
                    <SelectTrigger id="paciente">
                      <SelectValue placeholder="Nenhum paciente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum paciente</SelectItem>
                      {pacientes.map((paciente) => (
                        <SelectItem key={paciente.id} value={paciente.id}>
                          {paciente.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pacote">Pacote</Label>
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
                      {pacotesPaciente.map((pacote) => (
                        <SelectItem key={pacote.id} value={pacote.id}>
                          {(pacote.nome || 'Pacote sem nome') +
                            ` (${pacote.sessoes_utilizadas ?? 0}/${pacote.total_sessoes})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status_pagamento">Status do pagamento</Label>
                  <Select
                    value={statusPagamento}
                    onValueChange={(value) => setStatusPagamento(value as 'pago' | 'pendente')}
                  >
                    <SelectTrigger id="status_pagamento">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pago">Pago</SelectItem>
                      <SelectItem value="pendente">Pendente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="parcelas">Parcelas</Label>
                  <Input
                    id="parcelas"
                    type="number"
                    min="1"
                    step="1"
                    value={parcelas}
                    onChange={(e) => setParcelas(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="forma_pagamento">Forma de pagamento</Label>
                <Select
                  value={formaPagamento || 'none'}
                  onValueChange={(value) => setFormaPagamento(value === 'none' ? '' : value)}
                >
                  <SelectTrigger id="forma_pagamento">
                    <SelectValue placeholder="Selecione ou deixe vazio" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nao informar</SelectItem>
                    <SelectItem value="pix">Pix</SelectItem>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="cartao credito">Cartao credito</SelectItem>
                    <SelectItem value="cartao debito">Cartao debito</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="categoria_saida">Categoria da despesa</Label>
              <Select value={categoriaSaida || 'none'} onValueChange={(value) => setCategoriaSaida(value === 'none' ? '' : value)}>
                <SelectTrigger id="categoria_saida">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Selecione</SelectItem>
                  {categoriasSaida.map((categoria) => (
                    <SelectItem key={categoria} value={categoria}>
                      {categoria}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="observacao_financeira">Observacao financeira</Label>
            <Textarea
              id="observacao_financeira"
              value={observacaoFinanceira}
              onChange={(e) => setObservacaoFinanceira(e.target.value)}
              placeholder="Observacoes opcionais do lancamento"
              rows={3}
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
