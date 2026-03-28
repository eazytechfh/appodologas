'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, Pencil, Trash2, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { EditarPacienteDialog } from './editar-paciente-dialog'
import { AnamneseDialog } from './anamnese-dialog'

export type Paciente = {
  id: string
  nome: string
  telefone: string | null
  data_nascimento: string | null
  observacoes: string | null
  created_at: string
}

export function PacientesTable({ pacientes }: { pacientes: Paciente[] }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editPaciente, setEditPaciente] = useState<Paciente | null>(null)
  const [anamnesePaciente, setAnamnesePaciente] = useState<Paciente | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este paciente?')) return
    
    setDeleting(id)
    const supabase = createClient()
    
    const { error } = await supabase
      .from('pacientes')
      .delete()
      .eq('id', id)
    
    if (error) {
      alert('Erro ao excluir paciente: ' + error.message)
    }
    
    setDeleting(null)
    router.refresh()
  }

  if (pacientes.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Users className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-lg font-semibold">Nenhum paciente</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Clique em &quot;Novo Paciente&quot; para cadastrar o primeiro.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead className="w-[100px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pacientes.map((paciente) => (
                <TableRow key={paciente.id}>
                  <TableCell className="font-medium">{paciente.nome}</TableCell>
                  <TableCell>{paciente.telefone || '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        title="Anamnese"
                        onClick={() => setAnamnesePaciente(paciente)}
                      >
                        <ClipboardList className="h-4 w-4 text-primary" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        title="Editar"
                        onClick={() => setEditPaciente(paciente)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        title="Excluir"
                        onClick={() => handleDelete(paciente.id)}
                        disabled={deleting === paciente.id}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <EditarPacienteDialog 
        paciente={editPaciente} 
        onClose={() => setEditPaciente(null)} 
      />

      <AnamneseDialog
        paciente={anamnesePaciente}
        onClose={() => setAnamnesePaciente(null)}
      />
    </>
  )
}
