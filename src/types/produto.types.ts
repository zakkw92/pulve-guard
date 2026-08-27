// export type CategoriaProduto =
// 	| "Fungicida"
// 	| "Herbicida"
// 	| "Inseticida"
// 	| "Acaricida"
// 	| "Adjuvante"
// 	| "Fertilizante"
// 	| "Outro";

// export type UnidadeMedida = "L" | "kg" | "mL" | "g";

// export interface ProdutoEstoque {
// 	id: string;
// 	nome: string;
// 	categoria: CategoriaProduto;
// 	quantidade_atual: number;
// 	unidade: UnidadeMedida;
// 	estoque_minimo: number;
// 	created_at?: string;
// 	user_id?: string;
// }

export type CategoriaProduto =
	| "Herbicida"
	| "Fungicida"
	| "Inseticida"
	| "Acaricida";

export type UnidadeMedida = "L" | "mL" | "kg" | "g";

export interface ProdutoEstoque {
	id: string;
	user_id: string;
	nome: string;
	categoria: CategoriaProduto;
	quantidade_atual: number;
	unidade: UnidadeMedida;
	estoque_minimo: number;
	created_at: string;
	updated_at: string;
}

export interface ProdutoCreateInput {
	nome: string;
	categoria: CategoriaProduto;
	quantidade_atual: number;
	unidade: UnidadeMedida;
	estoque_minimo: number;
}

export interface ProdutoUpdateInput {
	nome?: string;
	categoria?: CategoriaProduto;
	quantidade_atual?: number;
	unidade?: UnidadeMedida;
	estoque_minimo?: number;
}
