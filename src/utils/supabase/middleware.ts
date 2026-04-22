// src/utils/supabase/middleware.ts
import { supabase } from "@/integrations/supabase/client";

// Helper para verificar se o usuário está logado
export async function requireAuth() {
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}
