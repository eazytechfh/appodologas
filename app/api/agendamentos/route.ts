import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  consumirSessaoPacote,
  liberarSessaoPacote,
  sendAgendamentoReminderWebhook,
} from '@/lib/agendamentos'

type CreateAgendamentoBody = {
  paciente_id?: string
  pacote_id?: string | null
  data?: string
  hora?: string
  servico?: string | null
  observacao_atendimento?: string | null
  status?: 'agendado' | 'concluido' | 'cancelado'
  lembrete_ativo?: boolean
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Usuario nao autenticado' }, { status: 401 })
  }

  const body = (await request.json()) as CreateAgendamentoBody

  if (!body.paciente_id || !body.data || !body.hora) {
    return NextResponse.json(
      { error: 'Paciente, data e hora sao obrigatorios' },
      { status: 400 },
    )
  }

  const lembreteAtivo = Boolean(body.lembrete_ativo)
  const pacoteId = body.pacote_id || null

  try {
    if (pacoteId) {
      await consumirSessaoPacote(supabase, pacoteId, user.id, body.paciente_id)
    }

    const { data: agendamento, error } = await supabase
      .from('agendamentos')
      .insert({
        user_id: user.id,
        paciente_id: body.paciente_id,
        pacote_id: pacoteId,
        data: body.data,
        hora: body.hora,
        servico: body.servico?.trim() ? body.servico.trim() : null,
        observacao_atendimento: body.observacao_atendimento?.trim()
          ? body.observacao_atendimento.trim()
          : null,
        status: body.status ?? 'agendado',
        lembrete_ativo: lembreteAtivo,
      })
      .select(
        `
          id,
          paciente_id,
          pacote_id,
          data,
          hora,
          servico,
          observacao_atendimento,
          status,
          lembrete_ativo,
          paciente:pacientes(nome, telefone)
        `,
      )
      .single()

    if (error) {
      if (pacoteId) {
        await liberarSessaoPacote(supabase, pacoteId)
      }

      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    if (lembreteAtivo) {
      await sendAgendamentoReminderWebhook(agendamento)
    }

    return NextResponse.json({ data: agendamento })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao criar agendamento' },
      { status: 400 },
    )
  }
}