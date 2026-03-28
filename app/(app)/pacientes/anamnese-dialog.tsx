'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Spinner } from '@/components/ui/spinner'
import { Plus, Trash2 } from 'lucide-react'
import type { Paciente } from './pacientes-table'

// Perguntas padrão - podem ser editadas pelo usuário
const defaultPerguntas = {
  multiplaEscolha: [
    { id: 'diabetes', pergunta: 'Possui diabetes?', opcoes: ['Sim', 'Não'] },
    { id: 'circulatorio', pergunta: 'Possui problemas circulatórios?', opcoes: ['Sim', 'Não'] },
    { id: 'gestante', pergunta: 'Está gestante?', opcoes: ['Sim', 'Não'] },
    { id: 'alergias', pergunta: 'Possui alergias?', opcoes: ['Sim', 'Não'] },
  ],
  textoAberto: [
    { id: 'medicamentos', pergunta: 'Uso de medicamentos' },
    { id: 'historico', pergunta: 'Histórico de problemas nos pés' },
    { id: 'observacoes', pergunta: 'Observações gerais' },
  ],
}

type PerguntaMultipla = {
  id: string
  pergunta: string
  opcoes: string[]
}

type PerguntaTexto = {
  id: string
  pergunta: string
}

type Respostas = Record<string, string>

export function AnamneseDialog({
  paciente,
  onClose,
}: {
  paciente: Paciente | null
  onClose: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [respostas, setRespostas] = useState<Respostas>({})
  const [perguntasMultipla, setPerguntasMultipla] = useState<PerguntaMultipla[]>(
    defaultPerguntas.multiplaEscolha
  )
  const [perguntasTexto, setPerguntasTexto] = useState<PerguntaTexto[]>(
    defaultPerguntas.textoAberto
  )
  const [perguntasExtras, setPerguntasExtras] = useState<PerguntaTexto[]>([])
  const [editMode, setEditMode] = useState(false)

  useEffect(() => {
    if (paciente) {
      loadAnamnese()
    }
  }, [paciente])

  const loadAnamnese = async () => {
    if (!paciente) return

    setLoading(true)
    const supabase = createClient()

    const { data } = await supabase
      .from('anamneses')
      .select('*')
      .eq('paciente_id', paciente.id)
      .single()

    if (data?.respostas) {
      const saved = data.respostas as Record<string, unknown>
      
      // Carregar respostas
      const loadedRespostas: Respostas = {}
      Object.keys(saved).forEach((key) => {
        if (typeof saved[key] === 'string') {
          loadedRespostas[key] = saved[key] as string
        }
      })
      setRespostas(loadedRespostas)

      // Carregar perguntas personalizadas se existirem
      if (saved._perguntasMultipla) {
        setPerguntasMultipla(saved._perguntasMultipla as PerguntaMultipla[])
      }
      if (saved._perguntasTexto) {
        setPerguntasTexto(saved._perguntasTexto as PerguntaTexto[])
      }
      if (saved._perguntasExtras) {
        setPerguntasExtras(saved._perguntasExtras as PerguntaTexto[])
      }
    } else {
      // Reset para valores padrão
      setRespostas({})
      setPerguntasMultipla(defaultPerguntas.multiplaEscolha)
      setPerguntasTexto(defaultPerguntas.textoAberto)
      setPerguntasExtras([])
    }

    setLoading(false)
  }

  const handleSave = async () => {
    if (!paciente) return

    setSaving(true)
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('Usuário não autenticado')
      setSaving(false)
      return
    }

    // Salvar respostas junto com a estrutura das perguntas
    const dadosParaSalvar = {
      ...respostas,
      _perguntasMultipla: perguntasMultipla,
      _perguntasTexto: perguntasTexto,
      _perguntasExtras: perguntasExtras,
    }

    // Verificar se já existe anamnese
    const { data: existing } = await supabase
      .from('anamneses')
      .select('id')
      .eq('paciente_id', paciente.id)
      .single()

    let error
    if (existing) {
      // Atualizar
      const result = await supabase
        .from('anamneses')
        .update({ respostas: dadosParaSalvar })
        .eq('id', existing.id)
      error = result.error
    } else {
      // Criar
      const result = await supabase
        .from('anamneses')
        .insert({
          user_id: user.id,
          paciente_id: paciente.id,
          respostas: dadosParaSalvar,
        })
      error = result.error
    }

    if (error) {
      alert('Erro ao salvar anamnese: ' + error.message)
    } else {
      onClose()
      router.refresh()
    }

    setSaving(false)
  }

  const updateResposta = (id: string, valor: string) => {
    setRespostas((prev) => ({ ...prev, [id]: valor }))
  }

  const updatePerguntaMultipla = (index: number, field: 'pergunta' | 'opcoes', value: string | string[]) => {
    setPerguntasMultipla((prev) => {
      const updated = [...prev]
      if (field === 'pergunta') {
        updated[index] = { ...updated[index], pergunta: value as string }
      } else {
        updated[index] = { ...updated[index], opcoes: value as string[] }
      }
      return updated
    })
  }

  const updatePerguntaTexto = (index: number, value: string) => {
    setPerguntasTexto((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], pergunta: value }
      return updated
    })
  }

  const addPerguntaExtra = () => {
    const newId = `extra_${Date.now()}`
    setPerguntasExtras((prev) => [...prev, { id: newId, pergunta: 'Nova pergunta' }])
  }

  const updatePerguntaExtra = (index: number, value: string) => {
    setPerguntasExtras((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], pergunta: value }
      return updated
    })
  }

  const removePerguntaExtra = (index: number) => {
    setPerguntasExtras((prev) => prev.filter((_, i) => i !== index))
  }

  if (!paciente) return null

  return (
    <Dialog open={!!paciente} onOpenChange={() => onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Anamnese - {paciente.nome}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditMode(!editMode)}
            >
              {editMode ? 'Concluir edição' : 'Editar perguntas'}
            </Button>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner className="h-6 w-6" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Perguntas de Múltipla Escolha */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Histórico de Saúde</h3>
              
              {perguntasMultipla.map((p, index) => (
                <div key={p.id} className="space-y-2">
                  {editMode ? (
                    <div className="space-y-2 rounded-lg border p-3">
                      <Input
                        value={p.pergunta}
                        onChange={(e) => updatePerguntaMultipla(index, 'pergunta', e.target.value)}
                        placeholder="Texto da pergunta"
                      />
                      <div className="flex gap-2">
                        <Input
                          value={p.opcoes[0] || ''}
                          onChange={(e) => {
                            const newOpcoes = [...p.opcoes]
                            newOpcoes[0] = e.target.value
                            updatePerguntaMultipla(index, 'opcoes', newOpcoes)
                          }}
                          placeholder="Opção 1"
                          className="flex-1"
                        />
                        <Input
                          value={p.opcoes[1] || ''}
                          onChange={(e) => {
                            const newOpcoes = [...p.opcoes]
                            newOpcoes[1] = e.target.value
                            updatePerguntaMultipla(index, 'opcoes', newOpcoes)
                          }}
                          placeholder="Opção 2"
                          className="flex-1"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <Label>{p.pergunta}</Label>
                      <RadioGroup
                        value={respostas[p.id] || ''}
                        onValueChange={(value) => updateResposta(p.id, value)}
                        className="flex gap-4"
                      >
                        {p.opcoes.map((opcao) => (
                          <div key={opcao} className="flex items-center gap-2">
                            <RadioGroupItem value={opcao.toLowerCase()} id={`${p.id}-${opcao}`} />
                            <Label htmlFor={`${p.id}-${opcao}`} className="font-normal">
                              {opcao}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Perguntas de Texto Aberto */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Informações Adicionais</h3>
              
              {perguntasTexto.map((p, index) => (
                <div key={p.id} className="space-y-2">
                  {editMode ? (
                    <Input
                      value={p.pergunta}
                      onChange={(e) => updatePerguntaTexto(index, e.target.value)}
                      placeholder="Texto da pergunta"
                    />
                  ) : (
                    <Label htmlFor={p.id}>{p.pergunta}</Label>
                  )}
                  {!editMode && (
                    <Textarea
                      id={p.id}
                      value={respostas[p.id] || ''}
                      onChange={(e) => updateResposta(p.id, e.target.value)}
                      placeholder={`Digite ${p.pergunta.toLowerCase()}...`}
                      rows={2}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Perguntas Extras */}
            {(perguntasExtras.length > 0 || editMode) && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">Perguntas Personalizadas</h3>
                  {editMode && (
                    <Button variant="outline" size="sm" onClick={addPerguntaExtra}>
                      <Plus className="mr-1 h-4 w-4" />
                      Adicionar
                    </Button>
                  )}
                </div>
                
                {perguntasExtras.map((p, index) => (
                  <div key={p.id} className="space-y-2">
                    {editMode ? (
                      <div className="flex gap-2">
                        <Input
                          value={p.pergunta}
                          onChange={(e) => updatePerguntaExtra(index, e.target.value)}
                          placeholder="Texto da pergunta"
                          className="flex-1"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removePerguntaExtra(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Label htmlFor={p.id}>{p.pergunta}</Label>
                        <Textarea
                          id={p.id}
                          value={respostas[p.id] || ''}
                          onChange={(e) => updateResposta(p.id, e.target.value)}
                          placeholder="Digite sua resposta..."
                          rows={2}
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? <Spinner className="mr-2 h-4 w-4" /> : null}
            Salvar Anamnese
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
