import { createClient } from '@/lib/supabase/server'
import { AgendamentosTable } from './agendamentos-table'
import { NovoAgendamentoDialog } from './novo-agendamento-dialog'

export default async function AgendamentosPage() {
  const supabase = await createClient()
  
  // Buscar agendamentos com dados do paciente
  const { data: agendamentos } = await supabase
    .from('agendamentos')
    .select(`
      *,
      paciente:pacientes(id, nome)
    `)
    .order('data', { ascending: true })
    .order('hora', { ascending: true })

  // Buscar pacientes para o dropdown
  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('id, nome')
    .order('nome', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agendamentos</h1>
          <p className="text-muted-foreground">
            Gerencie seus agendamentos
          </p>
        </div>
        <NovoAgendamentoDialog pacientes={pacientes ?? []} />
      </div>

      <AgendamentosTable agendamentos={agendamentos ?? []} pacientes={pacientes ?? []} />
    </div>
  )
}
