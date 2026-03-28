-- =============================================
-- EVOLUÇÃO: Adicionar campos em pacientes e criar tabela agendamentos
-- =============================================

-- 1. ADICIONAR NOVOS CAMPOS NA TABELA PACIENTES
-- =============================================

-- Adicionar campo data_nascimento (opcional)
ALTER TABLE public.pacientes 
ADD COLUMN IF NOT EXISTS data_nascimento date;

-- Adicionar campo observacoes (opcional)
ALTER TABLE public.pacientes 
ADD COLUMN IF NOT EXISTS observacoes text;


-- 2. CRIAR TABELA AGENDAMENTOS
-- =============================================

CREATE TABLE IF NOT EXISTS public.agendamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  data date NOT NULL,
  hora text NOT NULL,
  servico text,
  valor numeric DEFAULT 0,
  status text DEFAULT 'agendado' CHECK (status IN ('agendado', 'concluido', 'cancelado')),
  created_at timestamptz DEFAULT now()
);


-- 3. HABILITAR RLS E CRIAR POLICIES PARA AGENDAMENTOS
-- =============================================

ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

-- Policy: usuário pode ver apenas seus próprios agendamentos
CREATE POLICY "agendamentos_select_own" 
  ON public.agendamentos 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Policy: usuário pode inserir apenas seus próprios agendamentos
CREATE POLICY "agendamentos_insert_own" 
  ON public.agendamentos 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Policy: usuário pode atualizar apenas seus próprios agendamentos
CREATE POLICY "agendamentos_update_own" 
  ON public.agendamentos 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Policy: usuário pode deletar apenas seus próprios agendamentos
CREATE POLICY "agendamentos_delete_own" 
  ON public.agendamentos 
  FOR DELETE 
  USING (auth.uid() = user_id);


-- 4. CRIAR ÍNDICES PARA PERFORMANCE
-- =============================================

-- Índice para buscar agendamentos por data
CREATE INDEX IF NOT EXISTS idx_agendamentos_data ON public.agendamentos(data);

-- Índice para buscar agendamentos por status
CREATE INDEX IF NOT EXISTS idx_agendamentos_status ON public.agendamentos(status);

-- Índice para buscar agendamentos por user_id
CREATE INDEX IF NOT EXISTS idx_agendamentos_user_id ON public.agendamentos(user_id);
