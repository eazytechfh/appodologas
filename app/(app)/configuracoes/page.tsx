import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { User, Mail } from 'lucide-react'
import { ConfiguracoesForm } from './configuracoes-form'

export default async function ConfiguracoesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: configuracoes } = await supabase
    .from('configuracoes')
    .select('nome_profissional, nome_consultorio, telefone, mensagem_lembrete')
    .maybeSingle()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configuracoes</h1>
        <p className="text-muted-foreground">Gerencie suas configuracoes de conta e consultorio</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informacoes da Conta</CardTitle>
          <CardDescription>Dados do seu perfil no sistema</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">ID do Usuario</p>
              <p className="text-sm text-muted-foreground">{user?.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">E-mail</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfiguracoesForm
        initialValues={{
          nome_profissional: configuracoes?.nome_profissional ?? null,
          nome_consultorio: configuracoes?.nome_consultorio ?? null,
          telefone: configuracoes?.telefone ?? null,
          mensagem_lembrete: configuracoes?.mensagem_lembrete ?? null,
        }}
      />
    </div>
  )
}
