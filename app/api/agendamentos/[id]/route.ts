import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  consumirSessaoPacote,
  liberarSessaoPacote,
  sendAgendamentoReminderWebhook,
} from '@/lib/agendamentos'

type UpdateAgendamentoBody = {
  paciente_id?: string
  pacote_id?: string | null
  data?: string
  hora?: string
  servico?: string | null
  observacao_atendimento?: string | null
  status?: 'agendado' | 'concluido' | 'cancelado'
  lembrete_ativo?: boolean
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Usuario nao autenticado' }, { status: 401 })
  }

  const body = (await request.json()) as UpdateAgendamentoBody

  if (!body.paciente_id || !body.data || !body.hora) {
    return NextResponse.json(
      { error: 'Paciente, data e hora sao obrigatorios' },
      { status: 400 },
    )
  }

  const { data: currentAgendamento, error: currentError } = await supabase
    .from('agendamentos')
    .select('id, user_id, paciente_id, pacote_id, lembrete_ativo')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (currentError || !currentAgendamento) {
    return NextResponse.json(
      { error: currentError?.message || 'Agendamento nao encontrado' },
      { status: 404 },
    )
  }

  const lembreteAtivo = Boolean(body.lembrete_ativo)
  const novoPacoteId = body.pacote_id || null
  const pacoteAlterado = currentAgendamento.pacote_id !== novoPacoteId
  const pacienteAlterado = currentAgendamento.paciente_id !== body.paciente_id
  let novoPacoteConsumido = false
  let pacoteAnteriorLiberado = false

  try {
    if ((pacoteAlterado || pacienteAlterado) && novoPacoteId) {
      await consumirSessaoPacote(supabase, novoPacoteId, user.id, body.paciente_id)
      novoPacoteConsumido = true
    }

    if (pacoteAlterado && currentAgendamento.pacote_id) {
      await liberarSessaoPacote(supabase, currentAgendamento.pacote_id)
      pacoteAnteriorLiberado = true
    }

    const { data: agendamento, error } = await supabase
      .from('agendamentos')
      .update({
        paciente_id: body.paciente_id,
        pacote_id: novoPacoteId,
        data: body.data,
        hora: body.hora,
        servico: body.servico?.trim() ? body.servico.trim() : null,
        observacao_atendimento: body.observacao_atendimento?.trim()
          ? body.observacao_atendimento.trim()
          : null,
        status: body.status ?? 'agendado',
        lembrete_ativo: lembreteAtivo,
      })
      .eq('id', id)
      .eq('user_id', user.id)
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
      if (novoPacoteConsumido && novoPacoteId) {
        await liberarSessaoPacote(supabase, novoPacoteId)
      }

      if (pacoteAnteriorLiberado && currentAgendamento.pacote_id) {
        await consumirSessaoPacote(
          supabase,
          currentAgendamento.pacote_id,
          user.id,
          currentAgendamento.paciente_id,
        )
      }

      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    if (!currentAgendamento.lembrete_ativo && lembreteAtivo) {
      await sendAgendamentoReminderWebhook(agendamento)
    }

    return NextResponse.json({ data: agendamento })
  } catch (error) {
    if (novoPacoteConsumido && novoPacoteId) {
      await liberarSessaoPacote(supabase, novoPacoteId)
    }

    if (pacoteAnteriorLiberado && currentAgendamento.pacote_id) {
      await consumirSessaoPacote(
        supabase,
        currentAgendamento.pacote_id,
        user.id,
        currentAgendamento.paciente_id,
      )
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao atualizar agendamento' },
      { status: 400 },
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Usuario nao autenticado' }, { status: 401 })
  }

  const { data: currentAgendamento, error: currentError } = await supabase
    .from('agendamentos')
    .select('id, paciente_id, pacote_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (currentError || !currentAgendamento) {
    return NextResponse.json(
      { error: currentError?.message || 'Agendamento nao encontrado' },
      { status: 404 },
    )
  }

  let pacoteLiberado = false

  try {
    if (currentAgendamento.pacote_id) {
      await liberarSessaoPacote(supabase, currentAgendamento.pacote_id)
      pacoteLiberado = true
    }

    const { error } = await supabase
      .from('agendamentos')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      if (pacoteLiberado && currentAgendamento.pacote_id) {
        await consumirSessaoPacote(
          supabase,
          currentAgendamento.pacote_id,
          user.id,
          currentAgendamento.paciente_id,
        )
      }

      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    if (pacoteLiberado && currentAgendamento.pacote_id) {
      await consumirSessaoPacote(
        supabase,
        currentAgendamento.pacote_id,
        user.id,
        currentAgendamento.paciente_id,
      )
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao excluir agendamento' },
      { status: 400 },
    )
  }
}