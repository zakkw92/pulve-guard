import {
	callGemini,
	jsonResponse,
	verifySupabaseUser,
} from "../_lib/gemini";

interface RelatorioIaBody {
	periodo?: string;
	total?: number;
	concluidas?: number;
	pendentes?: number;
	taxaConclusao?: number;
	porCultura?: Array<{ nome: string; total: number; concluidas: number }>;
	estoqueAlerta?: Array<{
		nome: string;
		quantidade_atual: number;
		estoque_minimo: number;
		unidade: string;
	}>;
	pendentesPorProduto?: Array<{ produto: string; quantidadeOperacoes: number }>;
}

export async function POST(request: Request): Promise<Response> {
	try {
		if (!(await verifySupabaseUser(request.headers.get("authorization")))) {
			return jsonResponse({ error: "Usuário não autenticado" }, 401);
		}

		const body = (await request.json().catch(() => null)) as RelatorioIaBody | null;
		if (!body || typeof body.total !== "number") {
			return jsonResponse({ error: "Dados do relatório obrigatórios" }, 400);
		}

		const culturasTxt = (body.porCultura ?? [])
			.slice(0, 10)
			.map((c) => `${c.nome}: ${c.concluidas}/${c.total} concluídas`)
			.join("; ");

		const alertasTxt = (body.estoqueAlerta ?? [])
			.slice(0, 10)
			.map(
				(p) =>
					`${p.nome} (${p.quantidade_atual} ${p.unidade} / mínimo ${p.estoque_minimo} ${p.unidade})`,
			)
			.join("; ");

		const pendentesProdTxt = (body.pendentesPorProduto ?? [])
			.slice(0, 10)
			.map((p) => `${p.produto}: ${p.quantidadeOperacoes} pendente(s)`)
			.join("; ");

		const prompt = [
			"Você é um consultor de gestão agrícola preparando um diagnóstico executivo curto para o produtor/gestor da fazenda.",
			"Escreva em português brasileiro, direto ao ponto, sem markdown complexo (use no máximo 3 tópicos curtos iniciados por '•').",
			"Destaque: (1) desempenho das aplicações no período, (2) cruzamento de operações pendentes com riscos de falta de estoque, (3) a ação prioritária recomendada.",
			"",
			`Período: ${body.periodo || "Período selecionado"}`,
			`Resumo: ${body.total} operações totais, ${body.concluidas ?? 0} concluídas, ${body.pendentes ?? 0} pendentes (${body.taxaConclusao ?? 0}% de conclusão).`,
			`Por cultura: ${culturasTxt || "Sem dados"}`,
			`Produtos pendentes de aplicação: ${pendentesProdTxt || "Nenhum"}`,
			`Produtos com estoque baixo/esgotado: ${alertasTxt || "Nenhum alerta de estoque"}`,
		].join("\n");

		const result = await callGemini({
			prompt,
			temperature: 0.3,
			maxOutputTokens: 320,
			timeoutMs: 12_000,
		});

		if (!result.ok) {
			return jsonResponse({ error: result.error }, result.status);
		}

		return jsonResponse({ diagnostico: result.text, modelo: result.model }, 200);
	} catch (err: unknown) {
		console.error("[api/ia/relatorio] Unexpected error:", err);
		return jsonResponse({ error: "Erro interno ao gerar diagnóstico" }, 500);
	}
}
