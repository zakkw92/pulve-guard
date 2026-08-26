import { supabase } from "@/integrations/supabase/client";
import type { Cultura } from "@/types/cultura.types";
import type { Pulverizacao } from "@/types/pulverizacao.types";
import type { Area, AreaCultura } from "@/types/area.types";
import type { ProdutoEstoque, CategoriaProduto, UnidadeMedida } from "@/types/produto.types";

export type { Cultura, Pulverizacao, Area, AreaCultura, ProdutoEstoque };

const LOCAL_PRODUTOS_KEY = import.meta.env.VITE_LOCAL_PRODUTOS_KEY;

const PRODUTOS_INICIAIS_MOCK: ProdutoEstoque[] = [
  { id: "p1", nome: "HEAT", categoria: "Herbicida", quantidade_atual: 50, unidade: "L", estoque_minimo: 10 },
  { id: "p2", nome: "AMINOL 806", categoria: "Herbicida", quantidade_atual: 120, unidade: "L", estoque_minimo: 20 },
  { id: "p3", nome: "OPERA", categoria: "Fungicida", quantidade_atual: 30, unidade: "L", estoque_minimo: 15 },
  { id: "p4", nome: "KARATE ZEON", categoria: "Inseticida", quantidade_atual: 15, unidade: "L", estoque_minimo: 5 },
];

export async function getProdutos(): Promise<ProdutoEstoque[]> {
  try {
    const { data, error } = await supabase
      .from("produtos" as any)
      .select("*")
      .order("nome", { ascending: true });
    
    if (!error && data && data.length > 0) {
      return data as unknown as ProdutoEstoque[];
    }
  } catch (_err) {
    // Fallback caso a tabela no Supabase ainda não exista
  }

  const stored = localStorage.getItem(LOCAL_PRODUTOS_KEY);
  if (!stored) {
    localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(PRODUTOS_INICIAIS_MOCK));
    return PRODUTOS_INICIAIS_MOCK;
  }
  return JSON.parse(stored);
}

export async function addProdutoEstoque(
  nome: string,
  categoria: CategoriaProduto,
  quantidade_atual: number,
  unidade: UnidadeMedida,
  estoque_minimo: number
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  
  try {
    const { error } = await supabase.from("produtos" as any).insert({
      nome,
      categoria,
      quantidade_atual,
      unidade,
      estoque_minimo,
      user_id: user?.id,
    });
    if (!error) return;
  } catch (_e) {
    // Fallback
  }

  const produtos = await getProdutos();
  const novo: ProdutoEstoque = {
    id: "p_" + Date.now(),
    nome,
    categoria,
    quantidade_atual,
    unidade,
    estoque_minimo,
    user_id: user?.id,
  };
  produtos.push(novo);
  localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(produtos));
}

export async function updateProdutoEstoque(
  id: string,
  updates: Partial<ProdutoEstoque>
): Promise<void> {
  try {
    const { error } = await supabase.from("produtos" as any).update(updates).eq("id", id);
    if (!error) return;
  } catch (_e) {
    // Fallback
  }

  const produtos = await getProdutos();
  const index = produtos.findIndex((p) => p.id === id);
  if (index !== -1) {
    produtos[index] = { ...produtos[index], ...updates };
    localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(produtos));
  }
}

export async function deleteProdutoEstoque(id: string): Promise<void> {
  try {
    const { error } = await supabase.from("produtos" as any).delete().eq("id", id);
    if (!error) return;
  } catch (_e) {
    // Fallback
  }

  const produtos = await getProdutos();
  const filtrados = produtos.filter((p) => p.id !== id);
  localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(filtrados));
}

export async function deduzirEstoqueProduto(produtoIdOuNome: string, quantidadeDeduzir: number): Promise<void> {
  if (quantidadeDeduzir <= 0) return;
  const produtos = await getProdutos();
  const item = produtos.find((p) => p.id === produtoIdOuNome || p.nome.toLowerCase() === produtoIdOuNome.toLowerCase());
  
  if (item) {
    const novaQtd = Math.max(0, item.quantidade_atual - quantidadeDeduzir);
    await updateProdutoEstoque(item.id, { quantidade_atual: novaQtd });
  }
}

export async function getPulverizacoes(): Promise<Pulverizacao[]> {
  const { data, error } = await supabase
    .from("pulverizacoes")
    .select("*")
    .order("data", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getCulturas(): Promise<Cultura[]> {
  const { data, error } = await supabase
    .from("culturas")
    .select("*")
    .order("nome", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function togglePulverizacao(id: string, concluida: boolean): Promise<void> {
  const { error } = await supabase
    .from("pulverizacoes")
    .update({ concluida: !concluida })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePulverizacao(id: string): Promise<void> {
  const { error } = await supabase
    .from("pulverizacoes")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function addCultura(nome: string, cor: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não autenticado");
  const { error } = await supabase.from("culturas").insert({ nome, cor, user_id: user.id });
  if (error) throw error;
}

export async function deleteCultura(id: string): Promise<void> {
  const { error } = await supabase.from("culturas").delete().eq("id", id);
  if (error) throw error;
}

export async function addPulverizacao(
  culturaId: string,
  data: string,
  horario: string,
  produto: string,
  dosagem: string,
  volumeCalda: string,
  observacao: string,
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não autenticado");
  const { error } = await supabase.from("pulverizacoes").insert({
    cultura_id: culturaId,
    data,
    horario,
    produto,
    dosagem,
    volume_calda: volumeCalda,
    observacao,
    user_id: user.id,
  });
  if (error) throw error;
}

export async function getAreas(): Promise<Area[]> {
  const { data, error } = await supabase.from("areas").select("*").order("nome", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addArea(nome: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não autenticado");
  const { error } = await supabase.from("areas").insert({ nome, user_id: user.id });
  if (error) throw error;
}

export async function deleteArea(id: string): Promise<void> {
  const { error } = await supabase.from("areas").delete().eq("id", id);
  if (error) throw error;
}

export async function addAreaCultura(values: { area_id: string; cultura_id: string; ano: number }): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não autenticado");

  const { error } = await supabase
    .from("area_culturas")
    .insert({ ...values, user_id: user.id });

  if (error) throw error;
}

export async function deleteAreaCultura(id: string): Promise<void> {
  const { error } = await supabase.from("area_culturas").delete().eq("id", id);
  if (error) throw error;
}

export async function getAreaCulturas(areaId: string): Promise<(AreaCultura & { cultura: Cultura })[]> {
  const { data, error } = await supabase
    .from("area_culturas")
    .select("*, cultura:culturas(*)")
    .eq("area_id", areaId)
    .order("ano", { ascending: false });
  if (error) throw error;
  return (data ?? []) as (AreaCultura & { cultura: Cultura })[];
}

