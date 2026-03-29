'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Footprints } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function RedefinirSenhaPage() {
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [hasRecoverySession, setHasRecoverySession] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()

    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      setHasRecoverySession(!!session)
    }

    checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setHasRecoverySession(!!session)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

    const supabase = createClient()

    try {
      if (!novaSenha.trim() || !confirmarSenha.trim()) {
        throw new Error('Preencha os dois campos de senha')
      }

      if (novaSenha !== confirmarSenha) {
        throw new Error('As senhas informadas nao coincidem')
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: novaSenha,
      })

      if (updateError) {
        throw new Error(updateError.message)
      }

      setSuccess('Senha atualizada com sucesso')
      setNovaSenha('')
      setConfirmarSenha('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel atualizar a senha')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-center gap-2 text-primary">
            <Footprints className="h-8 w-8" />
            <span className="text-xl font-semibold">PodoGestao</span>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Redefinir senha</CardTitle>
              <CardDescription>
                Escolha uma nova senha para acessar sua conta.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {hasRecoverySession === false ? (
                  <p className="text-sm text-muted-foreground">
                    Abra esta pagina pelo link enviado ao seu e-mail para redefinir a senha.
                  </p>
                ) : null}

                <div className="grid gap-2">
                  <Label htmlFor="nova-senha">Nova senha</Label>
                  <Input
                    id="nova-senha"
                    type="password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="confirmar-senha">Confirmar nova senha</Label>
                  <Input
                    id="confirmar-senha"
                    type="password"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    required
                  />
                </div>

                {success ? <p className="text-sm text-emerald-700">{success}</p> : null}
                {error ? <p className="text-sm text-destructive">{error}</p> : null}

                {success ? (
                  <Button asChild className="w-full">
                    <Link href="/login">Voltar para login</Link>
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loading || hasRecoverySession === false}
                  >
                    {loading ? 'Atualizando...' : 'Atualizar senha'}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
