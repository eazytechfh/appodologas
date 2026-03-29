'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Pencil, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ItemFormDialog, type ItemEstoque } from './item-form-dialog'
import { NovoItemDialog } from './novo-item-dialog'

type EstoqueTableProps = {
  itens: ItemEstoque[]
}

export function EstoqueTable({ itens }: EstoqueTableProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editItem, setEditItem] = useState<ItemEstoque | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return

    setDeleting(id)
    const supabase = createClient()

    const { error } = await supabase.from('estoque').delete().eq('id', id)

    if (!error) {
      router.refresh()
    }

    setDeleting(null)
  }

  const formatCurrency = (value: number | null) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Number(value ?? 0))
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Itens em estoque</CardTitle>
          <NovoItemDialog />
        </CardHeader>
        <CardContent>
          {itens.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <Package className="mx-auto h-12 w-12 opacity-50" />
              <p className="mt-2">Nenhum item cadastrado</p>
              <p className="text-sm">Clique em &quot;Novo Item&quot; para comecar</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Quantidade Atual</TableHead>
                    <TableHead>Quantidade Minima</TableHead>
                    <TableHead>Custo Unitario</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itens.map((item) => {
                    const emAlerta = item.quantidade_atual <= item.quantidade_minima

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.nome}</TableCell>
                        <TableCell>{item.quantidade_atual}</TableCell>
                        <TableCell>{item.quantidade_minima}</TableCell>
                        <TableCell>{formatCurrency(item.custo_unitario)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={
                              emAlerta
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }
                          >
                            {emAlerta ? 'Abaixo do minimo' : 'OK'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" title="Editar" onClick={() => setEditItem(item)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Excluir"
                              onClick={() => handleDelete(item.id)}
                              disabled={deleting === item.id}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {editItem ? (
        <ItemFormDialog
          item={editItem}
          triggerMode="edit"
          forceOpen
          onClose={() => setEditItem(null)}
        />
      ) : null}
    </>
  )
}
