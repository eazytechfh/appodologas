'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Crown, Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { hasPremiumAccess, type UserPlan } from '@/lib/plans'
import type { Paciente } from './pacientes-table'

const defaultPerguntas = {
  multiplaEscolha: [
    { id: 'diabetes', pergunta: 'Possui diabetes?', opcoes: ['Sim', 'Nao'] },
    { id: 'circulatorio', pergunta: 'Possui problemas circulatorios?', opcoes: ['Sim', 'Nao'] },
    { id: 'gestante', pergunta: 'Esta gestante?', opcoes: ['Sim', 'Nao'] },
    { id: 'alergias', pergunta: 'Possui alergias?', opcoes: ['Sim', 'Nao'] },
  ],
  textoAberto: [
    { id: 'medicamentos', pergunta: 'Uso de medicamentos' },
    { id: 'historico', pergunta: 'Historico de problemas nos pes' },
    { id: 'observacoes', pergunta: 'Observacoes gerais' },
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

type PerguntaExtra = {
  id: string
  pergunta: string
}

type Respostas = Record<string, string>

const detalhesCondicionais: Record<
  string,
  { label: string; placeholder: string; fieldType: 'input' | 'textarea' }
> = {
  diabetes: {
    label: 'Detalhes sobre diabetes',
    placeholder: 'Ex: controle glicemico, uso de insulina, acompanhamento...',
    fieldType: 'textarea',
  },
  circulatorio: {
    label: 'Detalhes sobre problemas circulatorios',
    placeholder: 'Ex: ma circulacao, varizes, condutas de cuidado...',
    fieldType: 'textarea',
  },
  gestante: {
    label: 'Observacoes sobre gestacao',
    placeholder: 'Ex: tempo de gestacao, cuidados especiais...',
    fieldType: 'textarea',
  },
  alergias: {
    label: 'Quais alergias?',
    placeholder: 'Ex: pomadas, metais, componentes, medicamentos...',
    fieldType: 'input',
  },
}

const alertaClinicoLabels: Record<string, string> = {
  diabetes: 'Diabetes',
  circulatorio: 'Problemas circulatorios',
  gestante: 'Gestante',
  alergias: 'Alergias',
}

const normalizePerguntasExtras = (value: unknown): PerguntaExtra[] => {
  if (!Array.isArray(value)) return []

  return value.map((item, index) => {
    const pergunta = item as Partial<PerguntaExtra> & { id?: string; pergunta?: string }

    return {
      id: pergunta.id || `extra_${index}`,
      pergunta: pergunta.pergunta || 'Nova pergunta',
    }
  })
}

export function AnamneseDialog({
  paciente,
  userPlan,
  onClose,
}: {
  paciente: Paciente | null
  userPlan: UserPlan
  onClose: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [respostas, setRespostas] = useState<Respostas>({})
  const [perguntasMultipla, setPerguntasMultipla] = useState<PerguntaMultipla[]>(
    defaultPerguntas.multiplaEscolha,
  )
  const [perguntasTexto, setPerguntasTexto] = useState<PerguntaTexto[]>(
    defaultPerguntas.textoAberto,
  )
  const [perguntasExtras, setPerguntasExtras] = useState<PerguntaExtra[]>([])
  const [editMode, setEditMode] = useState(false)
  const canEditPerguntas = hasPremiumAccess(userPlan)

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
      const loadedRespostas: Respostas = {}

      Object.keys(saved).forEach((key) => {
        if (typeof saved[key] === 'string') {
          loadedRespostas[key] = saved[key] as string
        }
      })

      setRespostas(loadedRespostas)

      if (saved._perguntasMultipla) {
        setPerguntasMultipla(saved._perguntasMultipla as PerguntaMultipla[])
      }

      if (saved._perguntasTexto) {
        setPerguntasTexto(saved._perguntasTexto as PerguntaTexto[])
      }

      setPerguntasExtras(normalizePerguntasExtras(saved._perguntasExtras))
    } else {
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

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      alert('Usuario nao autenticado')
      setSaving(false)
      return
    }

    const dadosParaSalvar = {
      ...respostas,
      _perguntasMultipla: perguntasMultipla,
      _perguntasTexto: perguntasTexto,
      _perguntasExtras: perguntasExtras,
    }

    const { data: existing } = await supabase
      .from('anamneses')
      .select('id')
      .eq('paciente_id', paciente.id)
      .single()

    let error

    if (existing) {
      const result = await supabase
        .from('anamneses')
        .update({ respostas: dadosParaSalvar })
        .eq('id', existing.id)

      error = result.error
    } else {
      const result = await supabase.from('anamneses').insert({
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

  const updatePerguntaMultipla = (
    index: number,
    field: 'pergunta' | 'opcoes',
    value: string | string[],
  ) => {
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
    setPerguntasExtras((prev) => [...prev, { id: newId, pergunta: '' }])
  }

  const updatePerguntaExtra = (index: number, value: string) => {
    setPerguntasExtras((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], pergunta: value }
      return updated
    })
  }

  const removePerguntaExtra = (index: number) => {
    const perguntaId = perguntasExtras[index]?.id

    setPerguntasExtras((prev) => prev.filter((_, i) => i !== index))

    if (perguntaId) {
      setRespostas((prev) => {
        const updated = { ...prev }
        delete updated[perguntaId]
        return updated
      })
    }
  }

  const hasRespostaSim = (id: string) => (respostas[id] || '').toLowerCase() === 'sim'

  const alertasClinicos = Object.entries(alertaClinicoLabels)
    .filter(([id]) => hasRespostaSim(id))
    .map(([, label]) => label)

  if (!paciente) return null

  return (
    <Dialog open={!!paciente} onOpenChange={() => onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <DialogTitle>Anamnese</DialogTitle>
              <DialogDescription>Paciente: {paciente.nome}</DialogDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditMode(!editMode)}
              disabled={!canEditPerguntas}
              title={
                canEditPerguntas
                  ? 'Editar perguntas'
                  : 'Disponível apenas no plano premium'
              }
            >
              {editMode ? (
                'Concluir edicao'
              ) : (
                <>
                  <Crown className="mr-2 h-4 w-4 text-amber-500" />
                  Editar perguntas
                </>
              )}
            </Button>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner className="h-6 w-6" />
          </div>
        ) : (
          <div className="space-y-7 py-4">
            {alertasClinicos.length > 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      Paciente com atencao clinica
                    </p>
                    <p className="text-sm text-amber-800">
                      Revise as condicoes marcadas antes do atendimento.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {alertasClinicos.map((alerta) => (
                      <Badge
                        key={alerta}
                        variant="secondary"
                        className="bg-amber-100 text-amber-900"
                      >
                        {alerta}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Historico de saude</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {perguntasMultipla.map((p, index) => (
                  <div key={p.id} className="space-y-3 rounded-lg border p-4">
                    {editMode ? (
                      <div className="space-y-2">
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
                            placeholder="Opcao 1"
                            className="flex-1"
                          />
                          <Input
                            value={p.opcoes[1] || ''}
                            onChange={(e) => {
                              const newOpcoes = [...p.opcoes]
                              newOpcoes[1] = e.target.value
                              updatePerguntaMultipla(index, 'opcoes', newOpcoes)
                            }}
                            placeholder="Opcao 2"
                            className="flex-1"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2">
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
                        </div>

                        {hasRespostaSim(p.id) && detalhesCondicionais[p.id] ? (
                          <div className="space-y-2 rounded-md bg-muted/40 p-3">
                            <Label htmlFor={`${p.id}_detalhes`}>
                              {detalhesCondicionais[p.id].label}
                            </Label>
                            {detalhesCondicionais[p.id].fieldType === 'input' ? (
                              <Input
                                id={`${p.id}_detalhes`}
                                value={respostas[`${p.id}_detalhes`] || ''}
                                onChange={(e) =>
                                  updateResposta(`${p.id}_detalhes`, e.target.value)
                                }
                                placeholder={detalhesCondicionais[p.id].placeholder}
                              />
                            ) : (
                              <Textarea
                                id={`${p.id}_detalhes`}
                                value={respostas[`${p.id}_detalhes`] || ''}
                                onChange={(e) =>
                                  updateResposta(`${p.id}_detalhes`, e.target.value)
                                }
                                placeholder={detalhesCondicionais[p.id].placeholder}
                                rows={3}
                              />
                            )}
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Condicoes de atencao</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(alertaClinicoLabels).map(([id, label]) => (
                    <Badge
                      key={id}
                      variant="secondary"
                      className={
                        hasRespostaSim(id)
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-slate-100 text-slate-700'
                      }
                    >
                      {label}: {hasRespostaSim(id) ? 'Sim' : 'Nao'}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Uso de medicamentos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Informe medicamentos de uso continuo ou relevante para o atendimento
                </p>
                <Textarea
                  id="medicamentos"
                  value={respostas.medicamentos || ''}
                  onChange={(e) => updateResposta('medicamentos', e.target.value)}
                  placeholder="Ex: anticoagulantes, antibioticos, anti-inflamatorios..."
                  rows={3}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Observacoes gerais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {perguntasTexto
                  .filter((pergunta) => pergunta.id !== 'medicamentos')
                  .map((p) => {
                    const originalIndex = perguntasTexto.findIndex((item) => item.id === p.id)

                    return (
                      <div key={p.id} className="space-y-2">
                        {editMode ? (
                          <Input
                            value={p.pergunta}
                            onChange={(e) => updatePerguntaTexto(originalIndex, e.target.value)}
                            placeholder="Texto da pergunta"
                          />
                        ) : (
                          <Label htmlFor={p.id}>{p.pergunta}</Label>
                        )}

                        {!editMode ? (
                          <Textarea
                            id={p.id}
                            value={respostas[p.id] || ''}
                            onChange={(e) => updateResposta(p.id, e.target.value)}
                            placeholder={`Digite ${p.pergunta.toLowerCase()}...`}
                            rows={p.id === 'historico' ? 3 : 2}
                          />
                        ) : null}
                      </div>
                    )
                  })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Observacao da profissional</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Campo interno para registrar percepcoes tecnicas e cuidados relevantes.
                </p>
                <Textarea
                  id="observacao_profissional"
                  value={respostas.observacao_profissional || ''}
                  onChange={(e) => updateResposta('observacao_profissional', e.target.value)}
                  placeholder="Ex: paciente sensivel, pele fina, precisa de mais cuidado, historico recorrente..."
                  rows={4}
                />
              </CardContent>
            </Card>

            {(perguntasExtras.length > 0 || editMode) && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Perguntas personalizadas</CardTitle>
                    {editMode ? (
                      <Button variant="outline" size="sm" onClick={addPerguntaExtra}>
                        <Plus className="mr-1 h-4 w-4" />
                        Adicionar
                      </Button>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {perguntasExtras.map((p, index) => (
                    <div key={p.id} className="space-y-3 rounded-lg border p-4">
                      {editMode ? (
                        <div className="flex gap-2">
                          <Input
                            value={p.pergunta}
                            onChange={(e) => updatePerguntaExtra(index, e.target.value)}
                            placeholder="Digite a pergunta"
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
                          <Label htmlFor={p.id}>{p.pergunta || 'Pergunta sem titulo'}</Label>
                          <Textarea
                            id={p.id}
                            value={respostas[p.id] || ''}
                            onChange={(e) => updateResposta(p.id, e.target.value)}
                            placeholder="Digite sua resposta..."
                            rows={3}
                          />
                        </>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? <Spinner className="mr-2 h-4 w-4" /> : null}
            Salvar anamnese
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
