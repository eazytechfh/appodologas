import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HojeTable } from './hoje-table'

export default async function HojePage() {
  const supabase = await createClient()
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())

  const { data: agendamentos } = await supabase
    .from('agendamentos')
    .select(`
      *,
      paciente:pacientes(id, nome),
      pacote:pacotes(id, nome, total_sessoes, sessoes_utilizadas)
    `)
    .eq('data', today)
    .order('hora', { ascending: true })

  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('id, nome')
    .order('nome', { ascending: true })

  const { data: pacotes } = await supabase
    .from('pacotes')
    .select('id, paciente_id, nome, total_sessoes, sessoes_utilizadas')
    .order('created_at', { ascending: false })

  const totalHoje = agendamentos?.length ?? 0
  const totalAgendados = agendamentos?.filter((item) => item.status === 'agendado').length ?? 0
  const totalConcluidos = agendamentos?.filter((item) => item.status === 'concluido').length ?? 0
  const totalCancelados = agendamentos?.filter((item) => item.status === 'cancelado').length ?? 0
  const totalFaltaram = agendamentos?.filter((item) => item.status === 'faltou').length ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hoje</h1>
        <p className="text-muted-foreground">Visao rapida da agenda e operacao do dia</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de atendimentos hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalHoje}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agendados hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{totalAgendados}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Concluidos hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totalConcluidos}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cancelados hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totalCancelados}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faltaram hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-700">{totalFaltaram}</div>
          </CardContent>
        </Card>
      </div>

      <HojeTable
        agendamentos={agendamentos ?? []}
        pacientes={pacientes ?? []}
        pacotes={pacotes ?? []}
      />
    </div>
  )
}
