import { createClient } from '@/lib/supabase/server'
import { PacientesTable } from './pacientes-table'
import { NovoPacienteDialog } from './novo-paciente-dialog'

export default async function PacientesPage() {
  const supabase = await createClient()
  
  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
          <p className="text-muted-foreground">
            Gerencie seus pacientes cadastrados
          </p>
        </div>
        <NovoPacienteDialog />
      </div>

      <PacientesTable pacientes={pacientes ?? []} />
    </div>
  )
}
