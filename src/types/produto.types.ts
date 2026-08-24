export type CategoriaProduto = 
  | "Fungicida" 
  | "Herbicida" 
  | "Inseticida" 
  | "Acaricida" 
  | "Adjuvante" 
  | "Fertilizante" 
  | "Outro";

export type UnidadeMedida = "L" | "kg" | "mL" | "g";

export interface ProdutoEstoque {
  id: string;
  nome: string;
  categoria: CategoriaProduto;
  quantidade_atual: number;
  unidade: UnidadeMedida;
  estoque_minimo: number;
  created_at?: string;
  user_id?: string;
}
