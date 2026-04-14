import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Cultura = Tables<"culturas">;
export type Pulverizacao = Tables<"pulverizacoes">;
export type Area = Tables<"areas">;
export type AreaCultura = Tables<"area_culturas">;

// --- Culturas ---

export async function getCulturas(): Promise<Cultura[]> {
  const { data, error } = await supabase
    .from("culturas")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addCultura(nome: string, cor: string): Promise<Cultura> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { data, error } = await supabase
    .from("culturas")
    .insert({ nome, cor, user_id: user.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCultura(id: string): Promise<void> {
  const { error } = await supabase.from("culturas").delete().eq("id", id);
  if (error) throw error;
}

// --- Pulverizações ---

export async function getPulverizacoes(): Promise<Pulverizacao[]> {
  const { data, error } = await supabase
    .from("pulverizacoes")
    .select("*")
    .order("data", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getPulverizacoesByDate(data: string): Promise<Pulverizacao[]> {
  const { data: rows, error } = await supabase
    .from("pulverizacoes")
    .select("*")
    .eq("data", data)
    .order("horario", { ascending: true });
  if (error) throw error;
  return rows ?? [];
}

export async function addPulverizacao(
  culturaId: string,
  data: string,
  horario: string,
  produto: string,
  dosagem: string,
  volumeCalda: string,
  observacao: string
): Promise<Pulverizacao> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { data: row, error } = await supabase
    .from("pulverizacoes")
    .insert({
      user_id: user.id,
      cultura_id: culturaId,
      data,
      horario,
      produto,
      dosagem,
      volume_calda: volumeCalda,
      observacao,
    })
    .select()
    .single();
  if (error) throw error;
  return row;
}

export async function togglePulverizacao(id: string, concluida: boolean): Promise<void> {
  const { error } = await supabase
    .from("pulverizacoes")
    .update({ concluida: !concluida })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePulverizacao(id: string): Promise<void> {
  const { error } = await supabase.from("pulverizacoes").delete().eq("id", id);
  if (error) throw error;
}

// --- Áreas ---

export async function getAreas(): Promise<Area[]> {
  const { data, error } = await supabase
    .from("areas")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addArea(nome: string): Promise<Area> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { data, error } = await supabase
    .from("areas")
    .insert({ nome, user_id: user.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteArea(id: string): Promise<void> {
  const { error } = await supabase.from("areas").delete().eq("id", id);
  if (error) throw error;
}

// --- Área-Culturas ---

export async function getAreaCulturas(areaId: string): Promise<(AreaCultura & { cultura: Cultura })[]> {
  const { data, error } = await supabase
    .from("area_culturas")
    .select("*, cultura:culturas(*)")
    .eq("area_id", areaId)
    .order("ano", { ascending: false });
  if (error) throw error;
  return (data ?? []) as any;
}

export async function addAreaCultura(areaId: string, culturaId: string, ano: number): Promise<AreaCultura> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { data, error } = await supabase
    .from("area_culturas")
    .insert({ area_id: areaId, cultura_id: culturaId, ano, user_id: user.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAreaCultura(id: string): Promise<void> {
  const { error } = await supabase.from("area_culturas").delete().eq("id", id);
  if (error) throw error;
}
