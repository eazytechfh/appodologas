import type { FinanceiroPacienteOption, FinanceiroPacoteOption } from './lancamento-form-dialog'
import { LancamentoFormDialog } from './lancamento-form-dialog'

export function NovoLancamentoDialog({
  pacientes,
  pacotes,
}: {
  pacientes: FinanceiroPacienteOption[]
  pacotes: FinanceiroPacoteOption[]
}) {
  return <LancamentoFormDialog pacientes={pacientes} pacotes={pacotes} triggerMode="new" />
}