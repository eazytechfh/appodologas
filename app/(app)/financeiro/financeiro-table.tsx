'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Plus, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { NovoLancamentoDialog } from './novo-lancamento-dialog'

interface Lancamento {
  id: string
  data: string
  tipo: 'entrada' | 'saida'
  descricao: string | null
  valor: number
  created_at: string
}

interface FinanceiroTableProps {
  lancamentos: Lancamento[]
}

export function FinanceiroTable({ lancamentos }: FinanceiroTableProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este lançamento?')) return

    setDeleting(id)
    const supabase = createClient()
    
    const { error } = await supabase
      .from('financeiro')
      .delete()
      .eq('id', id)

    if (!error) {
      router.refresh()
    }
    setDeleting(null)
  }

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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Lançamentos</CardTitle>
        <NovoLancamentoDialog />
      </CardHeader>
      <CardContent>
        {lancamentos.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <Wallet className="mx-auto h-12 w-12 opacity-50" />
            <p className="mt-2">Nenhum lançamento encontrado</p>
            <p className="text-sm">Clique em &quot;Novo Lançamento&quot; para começar</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-[80px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lancamentos.map((lancamento) => (
                <TableRow key={lancamento.id}>
                  <TableCell>{formatDate(lancamento.data)}</TableCell>
                  <TableCell>
                    <Badge 
                      variant="secondary"
                      className={
                        lancamento.tipo === 'entrada' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }
                    >
                      {lancamento.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                    </Badge>
                  </TableCell>
                  <TableCell>{lancamento.descricao || '-'}</TableCell>
                  <TableCell className={`text-right font-medium ${
                    lancamento.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {lancamento.tipo === 'entrada' ? '+' : '-'} {formatCurrency(lancamento.valor)}
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      title="Excluir"
                      onClick={() => handleDelete(lancamento.id)}
                      disabled={deleting === lancamento.id}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
