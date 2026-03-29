import { createClient } from '@/lib/supabase/server'
import { AgendaContent } from './agenda-content'
import { formatPeriodLabel, getRange, getTodayInSaoPaulo, normalizeDateParam } from './date-utils'

type AgendaPageProps = {
  searchParams?: Promise<{
    view?: string
    date?: string
  }>
}

export default async function AgendaPage({ searchParams }: AgendaPageProps) {
  const params = (await searchParams) ?? {}
  const today = getTodayInSaoPaulo()
  const selectedDate = normalizeDateParam(params.date)
  const view = params.view === 'week' || params.view === 'month' ? params.view : 'day'

  const supabase = await createClient()
  const range = getRange(selectedDate, view)

  const { data: agendamentos } = await supabase
    .from('agendamentos')
    .select(`
      *,
      paciente:pacientes(id, nome),
      pacote:pacotes(id, nome, total_sessoes, sessoes_utilizadas)
    `)
    .gte('data', range.start)
    .lte('data', range.end)
    .order('data', { ascending: true })
    .order('hora', { ascending: true })

  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('id, nome')
    .order('nome', { ascending: true })

  const { data: pacotes } = await supabase
    .from('pacotes')
    .select('id, paciente_id, nome, total_sessoes, sessoes_utilizadas')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Agenda</h1>
        <p className="text-muted-foreground">Visao dos agendamentos do consultorio por dia, semana e mes</p>
      </div>

      <AgendaContent
        agendamentos={agendamentos ?? []}
        pacientes={pacientes ?? []}
        pacotes={pacotes ?? []}
        selectedDate={selectedDate}
        view={view}
        periodLabel={formatPeriodLabel(selectedDate, view)}
        today={today}
      />
    </div>
  )
}
