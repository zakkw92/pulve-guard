import { supabase } from "@/integrations/supabase/client";
import type { Cultura } from "@/types/cultura.types";
import type { Pulverizacao } from "@/types/pulverizacao.types";
import type { Area, AreaCultura } from "@/types/area.types";

export type { Cultura, Pulverizacao, Area, AreaCultura };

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
