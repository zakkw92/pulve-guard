import { supabase } from "@/integrations/supabase/client";
import type { Cultura } from "@/types/cultura.types";
import type { Pulverizacao } from "@/types/pulverizacao.types";
import type { Area, AreaCultura } from "@/types/area.types";

// exemplo corrigido de getAreaCulturas
export async function getAreaCulturas(areaId: string): Promise<(AreaCultura & { cultura: Cultura })[]> {
  const { data, error } = await supabase
    .from("area_culturas")
    .select("*, cultura:culturas(*)")
    .eq("area_id", areaId)
    .order("ano", { ascending: false });
  if (error) throw error;
  // aqui não precisa mais de `any`, já tipamos corretamente
  return (data ?? []) as (AreaCultura & { cultura: Cultura })[];
}
