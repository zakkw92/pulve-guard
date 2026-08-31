import { supabase } from "@/integrations/supabase/client";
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

const LOCAL_PRODUTOS_KEY =
	import.meta.env.VITE_LOCAL_PRODUTOS_KEY || "pulve-guard:produtos";

async function getCurrentUser() {
	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();
	if (error || !user) {
		const errorMsg = "Usuário não autenticado";
		logger.error(errorMsg, error);
		throw new Error(errorMsg);
	}
	return user;
}

export async function getProdutos(): Promise<ProdutoEstoque[]> {
	try {
		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("produtos" as never)
			.select("*")
			.eq("user_id", user.id)
			.order("nome", { ascending: true });

		if (error) {
			logger.warn("Erro ao buscar produtos do Supabase", {
				error: error.message,
			});
			throw error;
		}

		if (data && data.length > 0) {
			return data as unknown as ProdutoEstoque[];
		}

		return [];
	} catch (error) {
		if (
			error instanceof Error &&
			error.message === "Usuário não autenticado"
		) {
			throw error;
		}

		logger.error("Erro crítico ao obter produtos", error);
		const stored = localStorage.getItem(LOCAL_PRODUTOS_KEY);
		return stored ? JSON.parse(stored) : [];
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

		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("produtos" as never)
			.insert({
				nome: nome.trim(),
				categoria,
				quantidade_atual,
				unidade,
				estoque_minimo,
				user_id: user.id,
			} as never)
			.select()
			.single();

		if (error) {
			throw error;
		}

		if (!data) {
			throw new Error("Nenhum dado retornado ao criar produto");
		}

		logger.info("Produto criado com sucesso", {
			produto_id: (data as unknown as ProdutoEstoque).id,
		});
		return data as unknown as ProdutoEstoque;
	} catch (error) {
		if (error instanceof ValidationError) {
			throw error;
		}

		logger.error("Erro ao adicionar produto ao estoque", error);

		const produtos = await getProdutos();
		const novo: ProdutoEstoque = {
			id: `p_${Date.now()}`,
			nome: nome.trim(),
			categoria,
			quantidade_atual,
			unidade,
			estoque_minimo,
			user_id: (await getCurrentUser()).id,
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString(),
		};

		produtos.push(novo);
		localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(produtos));
		logger.warn("Produto salvo apenas em localStorage (fallback)", {
			produto_id: novo.id,
		});

		return novo;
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
			validations.validateQuantidade(
				updates.quantidade_atual,
				"Nova quantidade",
			);
		}

		if (updates.estoque_minimo !== undefined) {
			validations.validateQuantidade(
				updates.estoque_minimo,
				"Novo estoque mínimo",
			);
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

		const { data, error } = await supabase
			.from("produtos" as never)
			.update({
				...updates,
				updated_at: new Date().toISOString(),
			} as never)
			.eq("id", id)
			.select()
			.single();

		if (error) {
			throw error;
		}

		if (!data) {
			throw new Error("Nenhum dado retornado ao atualizar produto");
		}

		if (
			updates.quantidade_atual !== undefined &&
			updates.quantidade_atual <
				((data as unknown as ProdutoEstoque).estoque_minimo || 0)
		) {
			logger.warn("Estoque abaixo do mínimo após atualização", {
				produto_id: id,
				quantidade_atual: updates.quantidade_atual,
				estoque_minimo: (data as unknown as ProdutoEstoque)
					.estoque_minimo,
			});
		}

		logger.info("Produto atualizado com sucesso", { produto_id: id });
		return data as unknown as ProdutoEstoque;
	} catch (error) {
		if (error instanceof ValidationError) {
			throw error;
		}

		logger.error("Erro ao atualizar produto", error, { produto_id: id });

		const produtos = await getProdutos();
		const index = produtos.findIndex((p) => p.id === id);

		if (index !== -1) {
			const produtoAtualizado = { ...produtos[index], ...updates };
			produtos[index] = produtoAtualizado;
			localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(produtos));
			logger.warn(
				"Produto atualizado apenas em localStorage (fallback)",
				{
					produto_id: id,
				},
			);
			return produtoAtualizado;
		}

		throw error;
	}
}

export async function deleteProdutoEstoque(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID do produto inválido");
		}

		const { error } = await supabase
			.from("produtos" as never)
			.delete()
			.eq("id", id);

		if (error) {
			throw error;
		}

		logger.info("Produto deletado com sucesso", { produto_id: id });
	} catch (error) {
		if (error instanceof ValidationError) {
			throw error;
		}

		logger.error("Erro ao deletar produto", error, { produto_id: id });

		const produtos = await getProdutos();
		const filtrados = produtos.filter((p) => p.id !== id);
		localStorage.setItem(LOCAL_PRODUTOS_KEY, JSON.stringify(filtrados));
		logger.warn("Produto deletado apenas em localStorage (fallback)", {
			produto_id: id,
		});
	}
}

export async function deduzirEstoqueProduto(
	produtoIdOuNome: string,
	quantidadeDeduzir: number,
): Promise<void> {
	try {
		validations.validateQuantidade(
			quantidadeDeduzir,
			"Quantidade a deduzir",
		);

		if (quantidadeDeduzir <= 0) {
			logger.warn("Tentativa de deduzir quantidade zero ou negativa", {
				quantidade: quantidadeDeduzir,
			});
			return;
		}

		const produtos = await getProdutos();
		const item = produtos.find(
			(p) =>
				p.id === produtoIdOuNome ||
				p.nome.toLowerCase() === produtoIdOuNome.toLowerCase(),
		);

		if (!item) {
			throw new Error(`Produto não encontrado: ${produtoIdOuNome}`);
		}

		const novaQtd = Math.max(0, item.quantidade_atual - quantidadeDeduzir);

		if (novaQtd < item.estoque_minimo) {
			logger.warn("Estoque abaixo do mínimo após dedução", {
				produto_id: item.id,
				quantidade_atual: novaQtd,
				estoque_minimo: item.estoque_minimo,
			});
		}

		await updateProdutoEstoque(item.id, { quantidade_atual: novaQtd });
	} catch (error) {
		if (error instanceof ValidationError) {
			throw error;
		}

		logger.error("Erro ao deduzir estoque do produto", error, {
			produto: produtoIdOuNome,
			quantidade: quantidadeDeduzir,
		});
		throw error;
	}
}

export async function getPulverizacoes(): Promise<Pulverizacao[]> {
	try {
		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("pulverizacoes")
			.select("*")
			.eq("user_id", user.id)
			.order("data", { ascending: true });

		if (error) throw error;
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter pulverizações", error);
		throw error;
	}
}

export async function getCulturas(): Promise<Cultura[]> {
	try {
		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("culturas")
			.select("*")
			.eq("user_id", user.id)
			.order("nome", { ascending: true });

		if (error) throw error;
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter culturas", error);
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

		const { error } = await supabase
			.from("pulverizacoes")
			.update({ concluida: !concluida })
			.eq("id", id);

		if (error) throw error;
		logger.info("Pulverização togglada", { id, novo_status: !concluida });
	} catch (error) {
		logger.error("Erro ao alternar status da pulverização", error, { id });
		throw error;
	}
}

export async function deletePulverizacao(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da pulverização inválido");
		}

		const { error } = await supabase
			.from("pulverizacoes")
			.delete()
			.eq("id", id);
		if (error) throw error;
		logger.info("Pulverização deletada", { id });
	} catch (error) {
		logger.error("Erro ao deletar pulverização", error, { id });
		throw error;
	}
}

export async function addCultura(nome: string, cor: string): Promise<Cultura> {
	try {
		if (!nome || nome.trim().length < 2) {
			throw new ValidationError(
				"Nome da cultura deve ter pelo menos 2 caracteres",
			);
		}

		if (!cor || !/^#[0-9A-F]{6}$/i.test(cor)) {
			throw new ValidationError(
				"Cor deve ser um valor hexadecimal válido (ex: #1B5E20)",
			);
		}

		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("culturas")
			.insert({ nome: nome.trim(), cor, user_id: user.id })
			.select()
			.single();

		if (error) throw error;
		if (!data) throw new Error("Nenhum dado retornado ao criar cultura");

		logger.info("Cultura criada com sucesso", { cultura_id: data.id });
		return data as Cultura;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar cultura", error, { nome });
		throw error;
	}
}

export async function deleteCultura(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da cultura inválido");
		}

		const { error } = await supabase.from("culturas").delete().eq("id", id);
		if (error) throw error;
		logger.info("Cultura deletada com sucesso", { id });
	} catch (error) {
		logger.error("Erro ao deletar cultura", error, { id });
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
			throw new ValidationError(
				"Produto deve ter pelo menos 2 caracteres",
			);
		}

		const user = await getCurrentUser();

		const { data: pulverizacao, error } = await supabase
			.from("pulverizacoes")
			.insert({
				cultura_id: culturaId,
				data,
				horario,
				produto: produto.trim(),
				dosagem: dosagem.trim(),
				volume_calda: volumeCalda.trim(),
				observacao: observacao.trim(),
				user_id: user.id,
			})
			.select()
			.single();

		if (error) throw error;
		if (!pulverizacao)
			throw new Error("Nenhum dado retornado ao criar pulverização");

		logger.info("Pulverização criada com sucesso", { id: pulverizacao.id });
		return pulverizacao as Pulverizacao;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar pulverização", error);
		throw error;
	}
}

export async function getAreas(): Promise<Area[]> {
	try {
		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("areas")
			.select("*")
			.eq("user_id", user.id)
			.order("nome", { ascending: true });

		if (error) throw error;
		return data ?? [];
	} catch (error) {
		logger.error("Erro ao obter áreas", error);
		throw error;
	}
}

export async function addArea(nome: string): Promise<Area> {
	try {
		if (!nome || nome.trim().length < 2) {
			throw new ValidationError(
				"Nome da área deve ter pelo menos 2 caracteres",
			);
		}

		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("areas")
			.insert({ nome: nome.trim(), user_id: user.id })
			.select()
			.single();

		if (error) throw error;
		if (!data) throw new Error("Nenhum dado retornado ao criar área");

		logger.info("Área criada com sucesso", { area_id: data.id });
		return data as Area;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar área", error, { nome });
		throw error;
	}
}

export async function deleteArea(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da área inválido");
		}

		const { error } = await supabase.from("areas").delete().eq("id", id);
		if (error) throw error;
		logger.info("Área deletada com sucesso", { id });
	} catch (error) {
		logger.error("Erro ao deletar área", error, { id });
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

		const user = await getCurrentUser();

		const { data, error } = await supabase
			.from("area_culturas")
			.insert({ ...values, user_id: user.id })
			.select()
			.single();

		if (error) throw error;
		if (!data) throw new Error("Nenhum dado retornado ao criar associação");

		logger.info("Área-Cultura associada com sucesso", {
			area_id: values.area_id,
		});
		return data as AreaCultura;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar associação área-cultura", error);
		throw error;
	}
}

export async function deleteAreaCultura(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da associação inválido");
		}

		const { error } = await supabase
			.from("area_culturas")
			.delete()
			.eq("id", id);
		if (error) throw error;
		logger.info("Associação área-cultura deletada", { id });
	} catch (error) {
		logger.error("Erro ao deletar associação área-cultura", error, { id });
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

		const { data, error } = await supabase
			.from("area_culturas")
			.select("*, cultura:culturas(*)")
			.eq("area_id", areaId)
			.order("ano", { ascending: false });

		if (error) throw error;
		return (data ?? []) as (AreaCultura & { cultura: Cultura })[];
	} catch (error) {
		logger.error("Erro ao obter culturas da área", error, {
			area_id: areaId,
		});
		throw error;
	}
}
