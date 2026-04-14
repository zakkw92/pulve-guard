
-- Tabela de áreas
CREATE TABLE public.areas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.areas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own areas" ON public.areas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own areas" ON public.areas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own areas" ON public.areas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own areas" ON public.areas FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_areas_updated_at BEFORE UPDATE ON public.areas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Tabela de vínculo área <-> cultura (por ano)
CREATE TABLE public.area_culturas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  area_id UUID NOT NULL REFERENCES public.areas(id) ON DELETE CASCADE,
  cultura_id UUID NOT NULL REFERENCES public.culturas(id) ON DELETE CASCADE,
  ano INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(area_id, cultura_id, ano)
);

ALTER TABLE public.area_culturas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own area_culturas" ON public.area_culturas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own area_culturas" ON public.area_culturas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own area_culturas" ON public.area_culturas FOR DELETE USING (auth.uid() = user_id);
