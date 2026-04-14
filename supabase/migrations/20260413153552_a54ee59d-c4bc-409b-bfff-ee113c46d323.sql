
-- Timestamp trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Culturas table
CREATE TABLE public.culturas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  cor TEXT NOT NULL DEFAULT '#1B5E20',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.culturas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own culturas" ON public.culturas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own culturas" ON public.culturas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own culturas" ON public.culturas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own culturas" ON public.culturas FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_culturas_updated_at BEFORE UPDATE ON public.culturas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Pulverizacoes table
CREATE TABLE public.pulverizacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cultura_id UUID NOT NULL REFERENCES public.culturas(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  horario TIME NOT NULL,
  produto TEXT NOT NULL DEFAULT '',
  dosagem TEXT NOT NULL DEFAULT '',
  volume_calda TEXT NOT NULL DEFAULT '',
  observacao TEXT NOT NULL DEFAULT '',
  concluida BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.pulverizacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pulverizacoes" ON public.pulverizacoes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own pulverizacoes" ON public.pulverizacoes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own pulverizacoes" ON public.pulverizacoes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own pulverizacoes" ON public.pulverizacoes FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_pulverizacoes_updated_at BEFORE UPDATE ON public.pulverizacoes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes
CREATE INDEX idx_pulverizacoes_user_data ON public.pulverizacoes(user_id, data);
CREATE INDEX idx_culturas_user ON public.culturas(user_id);
