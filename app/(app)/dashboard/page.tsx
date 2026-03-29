import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Users,
  Calendar,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
  Clock3,
  Package,
} from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  // Buscar contagem de pacientes
  const { count: pacientesCount } = await supabase
    .from('pacientes')
    .select('*', { count: 'exact', head: true })

  // Buscar contagem de agendamentos pendentes
  const { count: agendadosCount } = await supabase
    .from('agendamentos')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'agendado')

  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())

  const { count: atendimentosHojeCount } = await supabase
    .from('agendamentos')
    .select('*', { count: 'exact', head: true })
    .eq('data', today)

  // Buscar contagem de atendimentos concluídos
  const { count: concluidosCount } = await supabase
    .from('agendamentos')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'concluido')

  // Buscar dados financeiros
  const { data: lancamentos } = await supabase
    .from('financeiro')
    .select('tipo, valor, status_pagamento')

  const totalEntradas = lancamentos
    ?.filter(l => l.tipo === 'entrada')
    .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const totalSaidas = lancamentos
    ?.filter(l => l.tipo === 'saida')
    .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const saldo = totalEntradas - totalSaidas

  const totalRecebido = lancamentos
    ?.filter(l => l.tipo === 'entrada' && l.status_pagamento === 'pago')
    .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const totalPendente = lancamentos
    ?.filter(l => l.tipo === 'entrada' && l.status_pagamento === 'pendente')
    .reduce((acc, l) => acc + Number(l.valor), 0) ?? 0

  const { data: itensEstoque } = await supabase
    .from('estoque')
    .select('id, nome, quantidade_atual, quantidade_minima')
    .order('nome', { ascending: true })

  const itensAlertaEstoque = itensEstoque
    ?.filter((item) => item.quantidade_atual <= item.quantidade_minima)
    .slice(0, 5) ?? []

  // Buscar próximos 5 agendamentos
  const { data: proximosAgendamentos } = await supabase
    .from('agendamentos')
    .select(`
      id,
      data,
      hora,
      servico,
      status,
      paciente:pacientes(nome)
    `)
    .eq('status', 'agendado')
    .gte('data', today)
    .order('data', { ascending: true })
    .order('hora', { ascending: true })
    .limit(5)

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-')
    return `${day}/${month}/${year}`
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Bem-vindo ao seu sistema de gestão de podologia
        </p>
      </div>

      {/* Cards de atendimento */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total de Pacientes
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pacientesCount ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              pacientes cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Agendamentos
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{agendadosCount ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              aguardando atendimento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Atendimentos
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{concluidosCount ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              concluídos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cards financeiros */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Entradas
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(totalEntradas)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Saídas
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(totalSaidas)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Saldo
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(saldo)}
            </div>
            <Link href="/financeiro" className="text-xs text-primary hover:underline">
              Ver detalhes
            </Link>
          </CardContent>
        </Card>

      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Recebido
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(totalRecebido)}
            </div>
            <p className="text-xs text-muted-foreground">
              entradas com status pago
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pendente
            </CardTitle>
            <Clock3 className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {formatCurrency(totalPendente)}
            </div>
            <p className="text-xs text-muted-foreground">
              entradas aguardando recebimento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Estoque em alerta
            </CardTitle>
            <Package className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {itensAlertaEstoque.length}
            </div>
            <p className="text-xs text-muted-foreground">
              itens abaixo do minimo
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Estoque em alerta</CardTitle>
          <CardDescription>
            Itens com quantidade atual igual ou abaixo do minimo
          </CardDescription>
        </CardHeader>
        <CardContent>
          {itensAlertaEstoque.length > 0 ? (
            <div className="space-y-4">
              {itensAlertaEstoque.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{item.nome}</span>
                    <span className="text-sm text-muted-foreground">
                      Atual: {item.quantidade_atual} | Minimo: {item.quantidade_minima}
                    </span>
                  </div>
                  <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                    Alerta
                  </Badge>
                </div>
              ))}
              <Link
                href="/estoque"
                className="mt-4 block text-center text-sm text-primary hover:underline"
              >
                Ver estoque
              </Link>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <Package className="mx-auto h-12 w-12 opacity-50" />
              <p className="mt-2">Nenhum item em alerta</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Próximos Agendamentos</CardTitle>
          <CardDescription>
            Seus próximos 5 atendimentos agendados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {proximosAgendamentos && proximosAgendamentos.length > 0 ? (
            <div className="space-y-4">
              {proximosAgendamentos.map((ag) => {
                const paciente = Array.isArray(ag.paciente) ? ag.paciente[0] : ag.paciente

                return (
                <div 
                  key={ag.id} 
                  className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">
                      {paciente?.nome || 'Paciente'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {ag.servico || 'Serviço não especificado'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm font-medium">{formatDate(ag.data)}</div>
                      <div className="text-sm text-muted-foreground">{ag.hora}</div>
                    </div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                      Agendado
                    </Badge>
                  </div>
                </div>
                )
              })}
              <Link 
                href="/agendamentos" 
                className="mt-4 block text-center text-sm text-primary hover:underline"
              >
                Ver todos os agendamentos
              </Link>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <Calendar className="mx-auto h-12 w-12 opacity-50" />
              <p className="mt-2">Nenhum agendamento próximo</p>
              <Link 
                href="/agendamentos" 
                className="mt-2 inline-block text-sm text-primary hover:underline"
              >
                Criar novo agendamento
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
