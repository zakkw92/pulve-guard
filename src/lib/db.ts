import { api, hasExternalApi } from "@/services/api";
import { supabase } from "@/integrations/supabase/client";
import type { Cultura } from "@/types/cultura.types";
import type {
	Pulverizacao,
	PulverizacaoItemInput,
	PulverizacaoProduto,
} from "@/types/pulverizacao.types";
import type { Area, AreaCultura } from "@/types/area.types";
import type {
	ProdutoEstoque,
	CategoriaProduto,
	UnidadeMedida,
} from "@/types/produto.types";
import {
	applyQueuedToggles,
	enqueuePulverizacaoToggle,
	flushOfflineQueue,
	isOfflineNetworkError,
	readOfflineCache,
	writeOfflineCache,
} from "./offlineSync";
import { ValidationError, validations } from "./validations";
import { logger } from "./logger";

export type {
	Cultura,
	Pulverizacao,
	PulverizacaoProduto,
	PulverizacaoItemInput,
	Area,
	AreaCultura,
	ProdutoEstoque,
};

async function getCurrentUserId(): Promise<string> {
	// getSession() lê a sessão local sem exigir rede (essencial para uso offline)
	const { data: sessionData } = await supabase.auth.getSession();
	if (sessionData.session?.user?.id) {
		return sessionData.session.user.id;
	}
	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();
	if (error || !user) {
		throw new Error("Usuário não autenticado");
	}
	return user.id;
}

// ==================== PRODUTOS & ESTOQUE ====================

export async function getProdutos(): Promise<ProdutoEstoque[]> {
	let userId = "";
	try {
		userId = await getCurrentUserId();
		if (hasExternalApi) {
			const data = (await api.get<ProdutoEstoque[]>("/produtos")) ?? [];
			writeOfflineCache(userId, "produtos", data);
			return data;
		}
		const { data, error } = await supabase
			.from("produtos")
			.select("*")
			.eq("user_id", userId)
			.order("nome", { ascending: true });
		if (error) throw error;
		const lista = (data ?? []) as ProdutoEstoque[];
		writeOfflineCache(userId, "produtos", lista);
		return lista;
	} catch (error) {
		if (userId && isOfflineNetworkError(error)) {
			const cached = readOfflineCache<ProdutoEstoque[]>(userId, "produtos");
			if (cached) return cached;
		}
		logger.error("Erro ao obter produtos", error);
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

		if (hasExternalApi) {
			const data = await api.post<ProdutoEstoque>("/produtos", {
				nome: nome.trim(),
				categoria,
				quantidade_atual,
				unidade,
				estoque_minimo,
			});
			logger.info("Produto criado com sucesso", { produto_id: data.id });
			return data;
		}

		const userId = await getCurrentUserId();
		const { data, error } = await supabase
			.from("produtos")
			.insert({
				nome: nome.trim(),
				categoria,
				quantidade_atual,
				unidade,
				estoque_minimo,
				user_id: userId,
			})
			.select()
			.single();
		if (error) throw error;
		logger.info("Produto criado com sucesso", { produto_id: data.id });
		return data as ProdutoEstoque;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar produto", error);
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

		if (hasExternalApi) {
			const data = await api.put<ProdutoEstoque>(`/produtos/${id}`, updates);
			logger.info("Produto atualizado com sucesso", { produto_id: id });
			return data;
		}

		const { id: _id, user_id: _uid, created_at: _cat, ...safeUpdates } = updates;
		const { data, error } = await supabase
			.from("produtos")
			.update({ ...safeUpdates, updated_at: new Date().toISOString() })
			.eq("id", id)
			.select()
			.single();
		if (error) throw error;
		logger.info("Produto atualizado com sucesso", { produto_id: id });
		return data as ProdutoEstoque;
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao atualizar produto", error, { produto_id: id });
		throw error;
	}
}

export async function deleteProdutoEstoque(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID do produto inválido");
		}

		if (hasExternalApi) {
			await api.delete(`/produtos/${id}`);
		} else {
			const { error } = await supabase.from("produtos").delete().eq("id", id);
			if (error) throw error;
		}
		logger.info("Produto deletado com sucesso", { produto_id: id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar produto", error, { produto_id: id });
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

		if (hasExternalApi) {
			await api.post("/produtos/deduzir", {
				produtoIdOuNome,
				quantidadeDeduzir,
			});
		} else {
			const { error } = await supabase.rpc("deduzir_estoque_produto", {
				p_identificador: produtoIdOuNome.trim(),
				p_quantidade: quantidadeDeduzir,
			});
			if (error) throw error;
		}

		logger.info("Dedução de estoque realizada com sucesso", {
			produto: produtoIdOuNome,
			quantidade: quantidadeDeduzir,
		});
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deduzir estoque", error, {
			produto: produtoIdOuNome,
			quantidade: quantidadeDeduzir,
		});
		throw error;
	}
}

// ==================== CULTURAS ====================

export async function getCulturas(): Promise<Cultura[]> {
	let userId = "";
	try {
		userId = await getCurrentUserId();
		if (hasExternalApi) {
			const data = (await api.get<Cultura[]>("/culturas")) ?? [];
			writeOfflineCache(userId, "culturas", data);
			return data;
		}
		const { data, error } = await supabase
			.from("culturas")
			.select("*")
			.eq("user_id", userId)
			.order("nome", { ascending: true });
		if (error) throw error;
		const lista = data ?? [];
		writeOfflineCache(userId, "culturas", lista);
		return lista;
	} catch (error) {
		if (userId && isOfflineNetworkError(error)) {
			const cached = readOfflineCache<Cultura[]>(userId, "culturas");
			if (cached) return cached;
		}
		logger.error("Erro ao obter culturas", error);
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

		if (hasExternalApi) {
			const data = await api.post<Cultura>("/culturas", { nome: nome.trim(), cor });
			logger.info("Cultura criada com sucesso", { cultura_id: data.id });
			return data;
		}

		const userId = await getCurrentUserId();
		const { data, error } = await supabase
			.from("culturas")
			.insert({ nome: nome.trim(), cor, user_id: userId })
			.select()
			.single();
		if (error) throw error;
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

		if (hasExternalApi) {
			await api.delete(`/culturas/${id}`);
		} else {
			const { error } = await supabase.from("culturas").delete().eq("id", id);
			if (error) throw error;
		}
		logger.info("Cultura deletada com sucesso", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar cultura", error, { id });
		throw error;
	}
}

// ==================== PULVERIZAÇÕES ====================

function sortProdutosOrdem(lista: Pulverizacao[]): Pulverizacao[] {
	return lista.map((p) =>
		Array.isArray(p.produtos) && p.produtos.length > 1
			? {
					...p,
					produtos: [...p.produtos].sort((a, b) => a.ordem - b.ordem),
				}
			: p,
	);
}

export async function getPulverizacoes(): Promise<Pulverizacao[]> {
	let userId = "";
	try {
		userId = await getCurrentUserId();
		if (hasExternalApi) {
			const raw = (await api.get<Pulverizacao[]>("/pulverizacoes")) ?? [];
			const merged = applyQueuedToggles(userId, sortProdutosOrdem(raw));
			writeOfflineCache(userId, "pulverizacoes", merged);
			return merged;
		}
		const { data, error } = await supabase
			.from("pulverizacoes")
			.select("*, produtos:pulverizacao_produtos(*)")
			.eq("user_id", userId)
			.order("data", { ascending: true });
		if (error) throw error;
		const lista = applyQueuedToggles(
			userId,
			sortProdutosOrdem((data ?? []) as Pulverizacao[]),
		);
		writeOfflineCache(userId, "pulverizacoes", lista);
		return lista;
	} catch (error) {
		if (userId && isOfflineNetworkError(error)) {
			const cached = readOfflineCache<Pulverizacao[]>(userId, "pulverizacoes");
			if (cached) return applyQueuedToggles(userId, cached);
		}
		logger.error("Erro ao obter pulverizações", error);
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
	itens?: PulverizacaoItemInput[],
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

		if (hasExternalApi) {
			const pulverizacao = await api.post<Pulverizacao>("/pulverizacoes", {
				culturaId,
				data,
				horario,
				produto: produto.trim(),
				dosagem: dosagem.trim(),
				volumeCalda: volumeCalda.trim(),
				observacao: observacao.trim(),
			});
			logger.info("Pulverização criada com sucesso", { id: pulverizacao.id });
			return pulverizacao;
		}

		const userId = await getCurrentUserId();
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
				user_id: userId,
			})
			.select()
			.single();
		if (error) throw error;

		let produtosSalvos: PulverizacaoProduto[] = [];
		const itensValidos = (itens ?? []).filter(
			(item) => item.nomeProduto.trim().length >= 2,
		);
		if (itensValidos.length > 0) {
			const rows = itensValidos.map((item, idx) => ({
				pulverizacao_id: pulverizacao.id,
				user_id: userId,
				produto_id: item.produtoId ?? null,
				nome_produto: item.nomeProduto.trim(),
				dosagem: item.dosagem.trim(),
				quantidade_total:
					item.quantidadeTotal !== undefined &&
					item.quantidadeTotal !== null &&
					item.quantidadeTotal >= 0
						? item.quantidadeTotal
						: null,
				unidade: item.unidade?.trim() || null,
				ordem: idx,
			}));
			const { data: insertedItems, error: itemsError } = await supabase
				.from("pulverizacao_produtos")
				.insert(rows)
				.select();
			if (itemsError) {
				logger.warn("Pulverização salva, mas falha ao gravar itens da mistura", {
					id: pulverizacao.id,
					error: itemsError.message,
				});
			} else {
				produtosSalvos = (insertedItems ?? []) as PulverizacaoProduto[];
			}
		}

		logger.info("Pulverização criada com sucesso", { id: pulverizacao.id });
		return {
			...(pulverizacao as Pulverizacao),
			produtos: produtosSalvos,
		};
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao adicionar pulverização", error);
		throw error;
	}
}

async function applyRemoteToggle(id: string, novoStatus: boolean): Promise<void> {
	if (hasExternalApi) {
		await api.patch(`/pulverizacoes/${id}/toggle`, { concluida: novoStatus });
		return;
	}
	const { error } = await supabase
		.from("pulverizacoes")
		.update({ concluida: novoStatus })
		.eq("id", id);
	if (error) throw error;
}

export async function togglePulverizacao(
	id: string,
	concluida: boolean,
): Promise<{ offlineQueued: boolean }> {
	if (!id || typeof id !== "string") {
		throw new ValidationError("ID da pulverização inválido");
	}
	const novoStatus = !concluida;
	let userId = "";

	try {
		userId = await getCurrentUserId();
		if (typeof navigator !== "undefined" && navigator.onLine === false) {
			enqueuePulverizacaoToggle(userId, id, novoStatus);
			return { offlineQueued: true };
		}

		await applyRemoteToggle(id, novoStatus);
		const cached = readOfflineCache<Pulverizacao[]>(userId, "pulverizacoes");
		if (cached) {
			writeOfflineCache(
				userId,
				"pulverizacoes",
				cached.map((p) => (p.id === id ? { ...p, concluida: novoStatus } : p)),
			);
		}
		logger.info("Status da pulverização alternado", {
			id,
			novo_status: novoStatus,
		});
		return { offlineQueued: false };
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		if (userId && isOfflineNetworkError(error)) {
			enqueuePulverizacaoToggle(userId, id, novoStatus);
			return { offlineQueued: true };
		}
		logger.error("Erro ao alternar status da pulverização", error, { id });
		throw error;
	}
}

export async function sincronizarFilaOffline(): Promise<{
	synced: number;
	remaining: number;
}> {
	const userId = await getCurrentUserId();
	return flushOfflineQueue(userId, applyRemoteToggle);
}

export async function deletePulverizacao(id: string): Promise<void> {
	try {
		if (!id || typeof id !== "string") {
			throw new ValidationError("ID da pulverização inválido");
		}

		if (hasExternalApi) {
			await api.delete(`/pulverizacoes/${id}`);
		} else {
			const { error } = await supabase.from("pulverizacoes").delete().eq("id", id);
			if (error) throw error;
		}
		logger.info("Pulverização deletada", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao deletar pulverização", error, { id });
		throw error;
	}
}

// ==================== ÁREAS & VÍNCULOS ====================

export async function getAreas(): Promise<Area[]> {
	let userId = "";
	try {
		userId = await getCurrentUserId();
		if (hasExternalApi) {
			const data = (await api.get<Area[]>("/areas")) ?? [];
			writeOfflineCache(userId, "areas", data);
			return data;
		}
		const { data, error } = await supabase
			.from("areas")
			.select("*")
			.eq("user_id", userId)
			.order("nome", { ascending: true });
		if (error) throw error;
		const lista = data ?? [];
		writeOfflineCache(userId, "areas", lista);
		return lista;
	} catch (error) {
		if (userId && isOfflineNetworkError(error)) {
			const cached = readOfflineCache<Area[]>(userId, "areas");
			if (cached) return cached;
		}
		logger.error("Erro ao obter áreas", error);
		throw error;
	}
}

export async function addArea(nome: string): Promise<Area> {
	try {
		if (!nome || nome.trim().length < 2) {
			throw new ValidationError("Nome da área deve ter pelo menos 2 caracteres");
		}

		if (hasExternalApi) {
			const data = await api.post<Area>("/areas", { nome: nome.trim() });
			logger.info("Área criada com sucesso", { area_id: data.id });
			return data;
		}

		const userId = await getCurrentUserId();
		const { data, error } = await supabase
			.from("areas")
			.insert({ nome: nome.trim(), user_id: userId })
			.select()
			.single();
		if (error) throw error;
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

		if (hasExternalApi) {
			await api.delete(`/areas/${id}`);
		} else {
			const { error } = await supabase.from("areas").delete().eq("id", id);
			if (error) throw error;
		}
		logger.info("Área deletada com sucesso", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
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

		if (hasExternalApi) {
			const data = await api.post<AreaCultura>("/area-culturas", values);
			logger.info("Área-Cultura associada com sucesso", { area_id: values.area_id });
			return data;
		}

		const userId = await getCurrentUserId();
		const { data, error } = await supabase
			.from("area_culturas")
			.insert({ ...values, user_id: userId })
			.select()
			.single();
		if (error) throw error;
		logger.info("Área-Cultura associada com sucesso", { area_id: values.area_id });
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

		if (hasExternalApi) {
			await api.delete(`/area-culturas/${id}`);
		} else {
			const { error } = await supabase.from("area_culturas").delete().eq("id", id);
			if (error) throw error;
		}
		logger.info("Associação área-cultura deletada", { id });
	} catch (error) {
		if (error instanceof ValidationError) throw error;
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

		if (hasExternalApi) {
			return (
				(await api.get<(AreaCultura & { cultura: Cultura })[]>(
					`/areas/${areaId}/culturas`,
				)) ?? []
			);
		}

		const { data, error } = await supabase
			.from("area_culturas")
			.select("*, cultura:culturas(*)")
			.eq("area_id", areaId)
			.order("ano", { ascending: false });
		if (error) throw error;
		return (data ?? []) as (AreaCultura & { cultura: Cultura })[];
	} catch (error) {
		if (error instanceof ValidationError) throw error;
		logger.error("Erro ao obter culturas da área", error, { area_id: areaId });
		throw error;
	}
}
