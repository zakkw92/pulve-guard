import type { CategoriaProduto, UnidadeMedida } from "@/types/produto.types";

export class ValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ValidationError";
	}
}

export const validations = {
	validateProdutoNome(nome: string): void {
		if (!nome || typeof nome !== "string") {
			throw new ValidationError("Nome do produto é obrigatório");
		}
		if (nome.trim().length < 2) {
			throw new ValidationError(
				"Nome do produto deve ter pelo menos 2 caracteres",
			);
		}
		if (nome.length > 255) {
			throw new ValidationError(
				"Nome do produto não pode exceder 255 caracteres",
			);
		}
	},

	validateQuantidade(
		quantidade: number,
		fieldName: string = "Quantidade",
	): void {
		if (typeof quantidade !== "number" || isNaN(quantidade)) {
			throw new ValidationError(`${fieldName} deve ser um número`);
		}
		if (quantidade < 0) {
			throw new ValidationError(`${fieldName} não pode ser negativa`);
		}
	},

	validateCategoria(categoria: string): void {
		const categorias: CategoriaProduto[] = [
			"Herbicida",
			"Fungicida",
			"Inseticida",
			"Acaricida",
		];
		if (!categorias.includes(categoria as CategoriaProduto)) {
			throw new ValidationError(
				`Categoria inválida. Valores permitidos: ${categorias.join(", ")}`,
			);
		}
	},

	validateUnidade(unidade: string): void {
		const unidades: UnidadeMedida[] = ["L", "mL", "kg", "g"];
		if (!unidades.includes(unidade as UnidadeMedida)) {
			throw new ValidationError(
				`Unidade inválida. Valores permitidos: ${unidades.join(", ")}`,
			);
		}
	},

	validateProdutoData(
		nome: string,
		categoria: string,
		quantidade_atual: number,
		unidade: string,
		estoque_minimo: number,
	): void {
		this.validateProdutoNome(nome);
		this.validateCategoria(categoria);
		this.validateQuantidade(quantidade_atual, "Quantidade atual");
		this.validateUnidade(unidade);
		this.validateQuantidade(estoque_minimo, "Estoque mínimo");
	},
};
