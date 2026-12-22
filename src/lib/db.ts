import { api, ApiError } from "@/services/api";
import type { Cultura } from "@/types/cultura.types";
import type { Pulverizacao } from "@/types/pulverizacao.types";
import type { Area, AreaCultura } from "@/types/area.types";
import type {
	ProdutoEstoque,
	CategoriaProduto,
	UnidadeMedida,
} from "@/types/produto.types";
import { ValidationError, validations } from "./validations";
import { logger } from "./logger";

export type { Cultura, Pulverizacao, Area, AreaCultura, ProdutoEstoque };

// ==================== PRODUTOS & ESTOQUE ====================

export async function getProdutos(): Promise<ProdutoEstoque[]> {
	try {
		const data = await api.get<ProdutoEstoque[]>("/produtos");
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter produtos via API", error);
		throw error;
	}
}

export async function addProdutoEstoque(
	nome: string,
	categoria: CategoriaProduto,
	quantidade_atual: number,
	unidade: UnidadeMedida,
	estoque_minimo: number,
): Promise<ProdutoEstoque> {
	try {
		validations.validateProdutoData(
			nome,
			categoria,
			quantidade_atual,
			unidade,
			estoque_minimo,
		);

		const data = await api.post<ProdutoEstoque>("/produtos", {
			nome: nome.trim(),
			categoria,
			quantidade_atual,
			unidade,
			estoque_minimo,
		});

		logger.info("Produto criado com sucesso na API", { produto_id: data.id });
		return data;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar produto via API", error);
		throw error;
	}
}

export async function updateProdutoEstoque(
	id: string,
	updates: Partial<ProdutoEstoque>,
): Promise<ProdutoEstoque> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID do produto inválido");
		}

		if (updates.quantidade_atual !== undefined) {
			validations.validateQuantidade(updates.quantidade_atual, "Nova quantidade");
		}

		if (updates.estoque_minimo !== undefined) {
			validations.validateQuantidade(updates.estoque_minimo, "Novo estoque mínimo");
		}

		if (updates.nome !== undefined) {
			validations.validateProdutoNome(updates.nome);
		}

		if (updates.categoria !== undefined) {
			validations.validateCategoria(updates.categoria);
		}

		if (updates.unidade !== undefined) {
			validations.validateUnidade(updates.unidade);
		}

		const data = await api.put<ProdutoEstoque>(`/produtos/${id}`, updates);
		logger.info("Produto atualizado com sucesso na API", { produto_id: id });
		return data;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao atualizar produto via API", error, { produto_id: id });
		throw error;
	}
}

export async function deleteProdutoEstoque(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID do produto inválido");
		}

		await api.delete(`/produtos/${id}`);
		logger.info("Produto deletado com sucesso na API", { produto_id: id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar produto via API", error, { produto_id: id });
		throw error;
	}
}

export async function deduzirEstoqueProduto(
	produtoIdOuNome: string,
	quantidadeDeduzir: number,
): Promise<void> {
	try {
		validations.validateQuantidade(quantidadeDeduzir, "Quantidade a deduzir");

		if (quantidadeDeduzir <= 0) {
			logger.warn("Tentativa de deduzir quantidade zero ou negativa", {
				quantidade: quantidadeDeduzir,
			});
			return;
		}

		await api.post("/produtos/deduzir", {
			produtoIdOuNome,
			quantidadeDeduzir,
		});

		logger.info("Dedução de estoque realizada com sucesso na API", {
			produto: produtoIdOuNome,
			quantidade: quantidadeDeduzir,
		});
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deduzir estoque via API", error, {
			produto: produtoIdOuNome,
			quantidade: quantidadeDeduzir,
		});
		throw error;
	}
}

// ==================== CULTURAS ====================

export async function getCulturas(): Promise<Cultura[]> {
	try {
		const data = await api.get<Cultura[]>("/culturas");
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter culturas via API", error);
		throw error;
	}
}

export async function addCultura(nome: string, cor: string): Promise<Cultura> {
	try {
		if (!nome || nome.trim().length < 2) {
			throw new ValidationError("Nome da cultura deve ter pelo menos 2 caracteres");
		}

		if (!cor || !/^#[0-9A-F]{6}$/i.test(cor)) {
			throw new ValidationError("Cor deve ser um valor hexadecimal válido (ex: #1B5E20)");
		}

		const data = await api.post<Cultura>("/culturas", {
			nome: nome.trim(),
			cor,
		});

		logger.info("Cultura criada com sucesso na API", { cultura_id: data.id });
		return data;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar cultura via API", error, { nome });
		throw error;
	}
}

export async function deleteCultura(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da cultura inválido");
		}

		await api.delete(`/culturas/${id}`);
		logger.info("Cultura deletada com sucesso na API", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar cultura via API", error, { id });
		throw error;
	}
}

// ==================== PULVERIZAÇÕES ====================

export async function getPulverizacoes(): Promise<Pulverizacao[]> {
	try {
		const data = await api.get<Pulverizacao[]>("/pulverizacoes");
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter pulverizações via API", error);
		throw error;
	}
}

export async function addPulverizacao(
	culturaId: string,
	data: string,
	horario: string,
	produto: string,
	dosagem: string,
	volumeCalda: string,
	observacao: string,
): Promise<Pulverizacao> {
	try {
		if (!culturaId || typeof culturaId !== "string") {
			throw new ValidationError("ID da cultura inválido");
		}

		if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
			throw new ValidationError("Data deve estar no formato YYYY-MM-DD");
		}

		if (!horario || !/^\d{2}:\d{2}$/.test(horario)) {
			throw new ValidationError("Horário deve estar no formato HH:mm");
		}

		if (!produto || produto.trim().length < 2) {
			throw new ValidationError("Produto deve ter pelo menos 2 caracteres");
		}

		const pulverizacao = await api.post<Pulverizacao>("/pulverizacoes", {
			culturaId,
			data,
			horario,
			produto: produto.trim(),
			dosagem: dosagem.trim(),
			volumeCalda: volumeCalda.trim(),
			observacao: observacao.trim(),
		});

		logger.info("Pulverização criada com sucesso na API", { id: pulverizacao.id });
		return pulverizacao;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar pulverização via API", error);
		throw error;
	}
}

export async function togglePulverizacao(
	id: string,
	concluida: boolean,
): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da pulverização inválido");
		}

		await api.patch(`/pulverizacoes/${id}/toggle`, { concluida: !concluida });
		logger.info("Status da pulverização alternado na API", { id, novo_status: !concluida });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao alternar status da pulverização via API", error, { id });
		throw error;
	}
}

export async function deletePulverizacao(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da pulverização inválido");
		}

		await api.delete(`/pulverizacoes/${id}`);
		logger.info("Pulverização deletada na API", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar pulverização via API", error, { id });
		throw error;
	}
}

// ==================== ÁREAS & VÍNCULOS ====================

export async function getAreas(): Promise<Area[]> {
	try {
		const data = await api.get<Area[]>("/areas");
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter áreas via API", error);
		throw error;
	}
}

export async function addArea(nome: string): Promise<Area> {
	try {
		if (!nome || nome.trim().length < 2) {
			throw new ValidationError("Nome da área deve ter pelo menos 2 caracteres");
		}

		const data = await api.post<Area>("/areas", { nome: nome.trim() });
		logger.info("Área criada com sucesso na API", { area_id: data.id });
		return data;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar área via API", error, { nome });
		throw error;
	}
}

export async function deleteArea(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da área inválido");
		}

		await api.delete(`/areas/${id}`);
		logger.info("Área deletada com sucesso na API", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar área via API", error, { id });
		throw error;
	}
}

export async function addAreaCultura(values: {
	area_id: string;
	cultura_id: string;
	ano: number;
}): Promise<AreaCultura> {
	try {
		if (!values.area_id || typeof values.area_id !== "string") {
			throw new ValidationError("ID da área inválido");
		}

		if (!values.cultura_id || typeof values.cultura_id !== "string") {
			throw new ValidationError("ID da cultura inválido");
		}

		if (
			typeof values.ano !== "number" ||
			values.ano < 1900 ||
			values.ano > 2100
		) {
			throw new ValidationError("Ano deve estar entre 1900 e 2100");
		}

		const data = await api.post<AreaCultura>("/area-culturas", values);
		logger.info("Área-Cultura associada com sucesso na API", {
			area_id: values.area_id,
		});
		return data;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar associação área-cultura via API", error);
		throw error;
	}
}

export async function deleteAreaCultura(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da associação inválido");
		}

		await api.delete(`/area-culturas/${id}`);
		logger.info("Associação área-cultura deletada na API", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar associação área-cultura via API", error, { id });
		throw error;
	}
}

export async function getAreaCulturas(
	areaId: string,
): Promise<(AreaCultura & { cultura: Cultura })[]> {
	try {
		if (!areaId || typeof areaId !== "string") {
			throw new ValidationError("ID da área inválido");
		}

		const data = await api.get<(AreaCultura & { cultura: Cultura })[]>(`/areas/${areaId}/culturas`);
		return data ?? [];
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao obter culturas da área via API", error, { area_id: areaId });
		throw error;
	}
}
