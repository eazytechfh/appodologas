export const AGENDAMENTO_REMINDER_WEBHOOK_URL =
  'https://eazytech-n8n.gsl3ku.easypanel.host/webhook/a403677d-6542-4a0e-9eed-940d91f0fce5'

export type AgendamentoStatus = 'agendado' | 'concluido' | 'cancelado'

type SupabaseLikeClient = {
  from: (table: string) => any
}

export type PacoteRow = {
  id: string
  user_id: string
  paciente_id: string
  nome: string | null
  total_sessoes: number
  sessoes_utilizadas: number | null
  valor_total: number | null
}

type PacienteWebhookData = {
  nome: string | null
  telefone: string | null
}

export type AgendamentoWebhookSource = {
  id: string
  paciente_id: string
  data: string
  hora: string
  servico: string | null
  status: AgendamentoStatus
  lembrete_ativo: boolean | null
  paciente: PacienteWebhookData | PacienteWebhookData[] | null
}

export function buildAgendamentoWebhookPayload(agendamento: AgendamentoWebhookSource) {
  const paciente = Array.isArray(agendamento.paciente)
    ? (agendamento.paciente[0] ?? null)
    : agendamento.paciente

  return {
    agendamento_id: agendamento.id,
    paciente_id: agendamento.paciente_id,
    paciente_nome: paciente?.nome ?? '',
    telefone: paciente?.telefone ?? '',
    data: agendamento.data,
    hora: agendamento.hora,
    servico: agendamento.servico ?? '',
    status: agendamento.status,
    lembrete_ativo: Boolean(agendamento.lembrete_ativo),
  }
}

export async function sendAgendamentoReminderWebhook(agendamento: AgendamentoWebhookSource) {
  const payload = buildAgendamentoWebhookPayload(agendamento)

  try {
    const response = await fetch(AGENDAMENTO_REMINDER_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error('Falha ao enviar webhook de lembrete do agendamento.', {
        status: response.status,
        agendamentoId: agendamento.id,
      })
    }
  } catch (error) {
    console.error('Erro ao enviar webhook de lembrete do agendamento.', {
      agendamentoId: agendamento.id,
      error,
    })
  }
}

async function getPacoteById(supabase: SupabaseLikeClient, pacoteId: string) {
  const { data, error } = await supabase
    .from('pacotes')
    .select('id, user_id, paciente_id, nome, total_sessoes, sessoes_utilizadas, valor_total')
    .eq('id', pacoteId)
    .single()

  if (error || !data) {
    throw new Error('Pacote nao encontrado.')
  }

  return data
}

export async function consumirSessaoPacote(
  supabase: SupabaseLikeClient,
  pacoteId: string,
  userId: string,
  pacienteId: string,
) {
  const pacote = await getPacoteById(supabase, pacoteId)

  if (pacote.user_id !== userId) {
    throw new Error('Pacote nao pertence ao usuario autenticado.')
  }

  if (pacote.paciente_id !== pacienteId) {
    throw new Error('O pacote selecionado nao pertence ao paciente informado.')
  }

  const sessoesUtilizadas = pacote.sessoes_utilizadas ?? 0

  if (sessoesUtilizadas >= pacote.total_sessoes) {
    throw new Error('Este pacote ja atingiu o total de sessoes.')
  }

  const { error } = await supabase
    .from('pacotes')
    .update({ sessoes_utilizadas: sessoesUtilizadas + 1 })
    .eq('id', pacoteId)
    .select('id')
    .single()

  if (error) {
    throw new Error(error.message)
  }
}

export async function liberarSessaoPacote(supabase: SupabaseLikeClient, pacoteId: string) {
  const pacote = await getPacoteById(supabase, pacoteId)
  const sessoesUtilizadas = pacote.sessoes_utilizadas ?? 0
  const novoTotal = sessoesUtilizadas > 0 ? sessoesUtilizadas - 1 : 0

  const { error } = await supabase
    .from('pacotes')
    .update({ sessoes_utilizadas: novoTotal })
    .eq('id', pacoteId)
    .select('id')
    .single()

  if (error) {
    throw new Error(error.message)
  }
}
