-- =============================================================================
-- PULVE GUARD — Schema PostgreSQL 16 Puro (100% Independente de Supabase)
-- Inclui: Users (JWT Auth), Produtos (Estoque), Culturas, Áreas, Safras e
--         Pulverizações com Funções Transacionais de Baixa/Estorno de Estoque
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Função utilitária de atualização automática do campo updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 2. Tabela de Usuários (Substitui auth.users do Supabase)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_users_email_valido CHECK (position('@' in email) > 1)
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (lower(email));

DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 3. Tabela de Produtos em Estoque (Defensivos e Insumos)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.produtos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  quantidade_atual NUMERIC(12, 3) NOT NULL DEFAULT 0,
  unidade TEXT NOT NULL,
  estoque_minimo NUMERIC(12, 3) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_produtos_nome_len CHECK (char_length(trim(nome)) BETWEEN 2 AND 255),
  CONSTRAINT chk_produtos_categoria CHECK (categoria IN ('Herbicida', 'Fungicida', 'Inseticida', 'Acaricida')),
  CONSTRAINT chk_produtos_unidade CHECK (unidade IN ('L', 'mL', 'kg', 'g')),
  CONSTRAINT chk_produtos_qtd_nao_negativa CHECK (quantidade_atual >= 0),
  CONSTRAINT chk_produtos_minimo_nao_negativo CHECK (estoque_minimo >= 0)
);

CREATE INDEX IF NOT EXISTS idx_produtos_user_nome ON public.produtos (user_id, nome);

DROP TRIGGER IF EXISTS update_produtos_updated_at ON public.produtos;
CREATE TRIGGER update_produtos_updated_at
  BEFORE UPDATE ON public.produtos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 4. Tabela de Culturas Agrícolas
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.culturas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  cor TEXT NOT NULL DEFAULT '#1B5E20',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_culturas_nome_len CHECK (char_length(trim(nome)) >= 2),
  CONSTRAINT chk_culturas_cor_hex CHECK (cor ~* '^#[0-9A-F]{6}$')
);

CREATE INDEX IF NOT EXISTS idx_culturas_user ON public.culturas (user_id);

DROP TRIGGER IF EXISTS update_culturas_updated_at ON public.culturas;
CREATE TRIGGER update_culturas_updated_at
  BEFORE UPDATE ON public.culturas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 5. Tabela de Áreas / Talhões
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.areas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tamanho_ha NUMERIC(10, 2) DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_areas_nome_len CHECK (char_length(trim(nome)) >= 2),
  CONSTRAINT chk_areas_tamanho_positivo CHECK (tamanho_ha IS NULL OR tamanho_ha > 0)
);

CREATE INDEX IF NOT EXISTS idx_areas_user ON public.areas (user_id);

DROP TRIGGER IF EXISTS update_areas_updated_at ON public.areas;
CREATE TRIGGER update_areas_updated_at
  BEFORE UPDATE ON public.areas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 6. Tabela de Vínculo Área <-> Cultura por Safra/Ano
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.area_culturas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  area_id UUID NOT NULL REFERENCES public.areas(id) ON DELETE CASCADE,
  cultura_id UUID NOT NULL REFERENCES public.culturas(id) ON DELETE CASCADE,
  ano INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_area_culturas_ano CHECK (ano BETWEEN 1900 AND 2100),
  UNIQUE (area_id, cultura_id, ano)
);

CREATE INDEX IF NOT EXISTS idx_area_culturas_area ON public.area_culturas (area_id, ano DESC);

-- -----------------------------------------------------------------------------
-- 7. Tabela de Pulverizações
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pulverizacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  cultura_id UUID NOT NULL REFERENCES public.culturas(id) ON DELETE CASCADE,
  area_id UUID DEFAULT NULL REFERENCES public.areas(id) ON DELETE SET NULL,
  produto_id UUID DEFAULT NULL REFERENCES public.produtos(id) ON DELETE SET NULL,
  data DATE NOT NULL,
  horario TIME NOT NULL,
  produto TEXT NOT NULL DEFAULT '',
  dosagem TEXT NOT NULL DEFAULT '',
  quantidade_deduzida NUMERIC(12, 3) NOT NULL DEFAULT 0,
  volume_calda TEXT NOT NULL DEFAULT '',
  observacao TEXT NOT NULL DEFAULT '',
  concluida BOOLEAN NOT NULL DEFAULT false,
  temperatura NUMERIC(5, 2) DEFAULT NULL,
  umidade NUMERIC(5, 2) DEFAULT NULL,
  vento NUMERIC(5, 2) DEFAULT NULL,
  clima_alerta TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pulverizacoes_user_data ON public.pulverizacoes (user_id, data);
CREATE INDEX IF NOT EXISTS idx_pulverizacoes_cultura ON public.pulverizacoes (cultura_id);

DROP TRIGGER IF EXISTS update_pulverizacoes_updated_at ON public.pulverizacoes;
CREATE TRIGGER update_pulverizacoes_updated_at
  BEFORE UPDATE ON public.pulverizacoes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 8. Trigger de Estorno Automático de Estoque ao Deletar Pulverização Pendente
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.estornar_estoque_ao_deletar_pulverizacao()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.produto_id IS NOT NULL AND OLD.quantidade_deduzida > 0 AND OLD.concluida = false THEN
    UPDATE public.produtos
       SET quantidade_atual = quantidade_atual + OLD.quantidade_deduzida,
           updated_at = now()
     WHERE id = OLD.produto_id
       AND user_id = OLD.user_id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_estornar_estoque_pulverizacao ON public.pulverizacoes;
CREATE TRIGGER trg_estornar_estoque_pulverizacao
  AFTER DELETE ON public.pulverizacoes
  FOR EACH ROW EXECUTE FUNCTION public.estornar_estoque_ao_deletar_pulverizacao();
