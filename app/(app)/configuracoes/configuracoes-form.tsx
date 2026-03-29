'use client'

import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type ConfiguracoesFormProps = {
  initialValues: {
    nome_profissional: string | null
    nome_consultorio: string | null
    telefone: string | null
    mensagem_lembrete: string | null
  }
}

export function ConfiguracoesForm({ initialValues }: ConfiguracoesFormProps) {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [nomeProfissional, setNomeProfissional] = useState(initialValues.nome_profissional || '')
  const [nomeConsultorio, setNomeConsultorio] = useState(initialValues.nome_consultorio || '')
  const [telefone, setTelefone] = useState(initialValues.telefone || '')
  const [mensagemLembrete, setMensagemLembrete] = useState(initialValues.mensagem_lembrete || '')
  const [saving, setSaving] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [passwordResetFeedback, setPasswordResetFeedback] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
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
        nome_profissional: nomeProfissional.trim() || null,
        nome_consultorio: nomeConsultorio.trim() || null,
        telefone: telefone.trim() || null,
        mensagem_lembrete: mensagemLembrete.trim() || null,
        updated_at: new Date().toISOString(),
      }

      const { error: saveError } = await supabase
        .from('configuracoes')
        .upsert(payload, { onConflict: 'user_id' })

      if (saveError) {
        throw new Error(saveError.message)
      }

      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configuracoes')
    } finally {
      setSaving(false)
    }
  }

  const handleResetPassword = async () => {
    setResettingPassword(true)
    setError(null)
    setPasswordResetFeedback(null)

    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user?.email) {
        throw new Error('Nao foi possivel identificar o e-mail da conta')
      }

      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/redefinir-senha`
          : 'http://localhost:3000/redefinir-senha'

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo,
      })

      if (resetError) {
        throw new Error(resetError.message)
      }

      setPasswordResetFeedback('Enviamos um link de redefinicao para seu e-mail')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar redefinicao de senha')
    } finally {
      setResettingPassword(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Dados do consultorio</CardTitle>
          <CardDescription>
            Configure as informacoes basicas usadas na rotina do consultorio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nome_profissional">Nome da profissional</Label>
                <Input
                  id="nome_profissional"
                  value={nomeProfissional}
                  onChange={(e) => setNomeProfissional(e.target.value)}
                  placeholder="Ex: Dra. Maria Silva"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nome_consultorio">Nome do consultorio</Label>
                <Input
                  id="nome_consultorio"
                  value={nomeConsultorio}
                  onChange={(e) => setNomeConsultorio(e.target.value)}
                  placeholder="Ex: Clinica de Podologia"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone / WhatsApp</Label>
              <Input
                id="telefone"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mensagem_lembrete">Mensagem padrao de lembrete</Label>
              <Textarea
                id="mensagem_lembrete"
                value={mensagemLembrete}
                onChange={(e) => setMensagemLembrete(e.target.value)}
                placeholder="Mensagem opcional para lembrar atendimentos"
                rows={4}
              />
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar configuracoes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aparencia</CardTitle>
          <CardDescription>
            Escolha entre os temas claro e escuro para todo o sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant={theme === 'light' ? 'default' : 'outline'}
              className="justify-start"
              onClick={() => setTheme('light')}
            >
              <Sun className="mr-2 h-4 w-4" />
              Light
            </Button>
            <Button
              type="button"
              variant={theme === 'dark' ? 'default' : 'outline'}
              className="justify-start"
              onClick={() => setTheme('dark')}
            >
              <Moon className="mr-2 h-4 w-4" />
              Dark
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguranca</CardTitle>
          <CardDescription>
            Envie um link de redefinicao para atualizar sua senha com seguranca.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Redefinicao de senha</p>
              <p className="text-sm text-muted-foreground">
                Vamos enviar um link para o e-mail da sua conta.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetPassword}
              disabled={resettingPassword}
            >
              {resettingPassword ? 'Enviando...' : 'Redefinir senha'}
            </Button>
          </div>

          {passwordResetFeedback ? (
            <p className="text-sm text-emerald-700">{passwordResetFeedback}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
