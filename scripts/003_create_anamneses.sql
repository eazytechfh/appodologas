-- Criar tabela anamneses
-- Cada paciente terá apenas uma ficha de anamnese

CREATE TABLE IF NOT EXISTS public.anamneses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  paciente_id UUID NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  respostas JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Garante apenas uma anamnese por paciente
  UNIQUE(paciente_id)
);

-- Habilitar RLS
ALTER TABLE public.anamneses ENABLE ROW LEVEL SECURITY;

-- Policies para que cada usuário veja apenas suas anamneses
CREATE POLICY "anamneses_select_own" ON public.anamneses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "anamneses_insert_own" ON public.anamneses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "anamneses_update_own" ON public.anamneses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "anamneses_delete_own" ON public.anamneses
  FOR DELETE USING (auth.uid() = user_id);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_anamneses_user_id ON public.anamneses(user_id);
CREATE INDEX IF NOT EXISTS idx_anamneses_paciente_id ON public.anamneses(paciente_id);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_anamnese_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para updated_at
DROP TRIGGER IF EXISTS trigger_anamnese_updated_at ON public.anamneses;
CREATE TRIGGER trigger_anamnese_updated_at
  BEFORE UPDATE ON public.anamneses
  FOR EACH ROW
  EXECUTE FUNCTION update_anamnese_updated_at();
