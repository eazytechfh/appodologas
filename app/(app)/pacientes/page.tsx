import { createClient } from '@/lib/supabase/server'
import { getCurrentUserPlan } from '@/lib/plans-server'
import { NovoPacienteDialog } from './novo-paciente-dialog'
import { PacientesTable } from './pacientes-table'

export default async function PacientesPage() {
  const supabase = await createClient()
  const userPlan = await getCurrentUserPlan()

  const { data: pacientes } = await supabase
    .from('pacientes')
    .select('*')
    .order('created_at', { ascending: false })

  const { data: pacotes } = await supabase
    .from('pacotes')
    .select('id, paciente_id, nome, total_sessoes, sessoes_utilizadas, valor_total, created_at')
    .order('created_at', { ascending: false })

  const { data: agendamentos } = await supabase
    .from('agendamentos')
    .select(`
      id,
      paciente_id,
      data,
      hora,
      servico,
      status,
      lembrete_ativo,
      observacao_atendimento,
      pacote:pacotes(id, nome, total_sessoes, sessoes_utilizadas)
    `)
    .order('data', { ascending: false })
    .order('hora', { ascending: false })

  const { data: lancamentosFinanceiros } = await supabase
    .from('financeiro')
    .select(`
      id,
      data,
      tipo,
      descricao,
      valor,
      paciente_id,
      pacote_id,
      status_pagamento,
      forma_pagamento,
      parcelas,
      categoria_saida,
      observacao_financeira,
      pacote:pacotes(id, nome)
    `)
    .order('data', { ascending: false })
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
          <p className="text-muted-foreground">Gerencie seus pacientes cadastrados</p>
        </div>
        <NovoPacienteDialog />
      </div>

      <PacientesTable
        pacientes={pacientes ?? []}
        pacotes={pacotes ?? []}
        agendamentos={agendamentos ?? []}
        lancamentosFinanceiros={lancamentosFinanceiros ?? []}
        userPlan={userPlan}
      />
    </div>
  )
}
