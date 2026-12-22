import type { Tables } from "@/integrations/supabase/types";

export type PulverizacaoProduto = Tables<"pulverizacao_produtos">;

export interface PulverizacaoItemInput {
	produtoId?: string | null;
	nomeProduto: string;
	dosagem: string;
	quantidadeTotal?: number | null;
	unidade?: string | null;
}

export type Pulverizacao = Tables<"pulverizacoes"> & {
	produtos?: PulverizacaoProduto[];
};
