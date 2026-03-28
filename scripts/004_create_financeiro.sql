-- Tabela financeiro para controle de entradas e saídas
-- PodoGestão - Módulo Financeiro

-- Criar tabela financeiro
CREATE TABLE IF NOT EXISTS public.financeiro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  descricao TEXT,
  valor NUMERIC NOT NULL CHECK (valor >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.financeiro ENABLE ROW LEVEL SECURITY;

-- Policies RLS
CREATE POLICY "financeiro_select_own" ON public.financeiro
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "financeiro_insert_own" ON public.financeiro
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "financeiro_update_own" ON public.financeiro
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "financeiro_delete_own" ON public.financeiro
  FOR DELETE USING (auth.uid() = user_id);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_financeiro_user_id ON public.financeiro(user_id);
CREATE INDEX IF NOT EXISTS idx_financeiro_data ON public.financeiro(data);
CREATE INDEX IF NOT EXISTS idx_financeiro_tipo ON public.financeiro(tipo);
