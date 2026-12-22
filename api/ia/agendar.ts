import {
	callGemini,
	jsonResponse,
	parseGeminiJson,
	verifySupabaseUser,
} from "../_lib/gemini";

interface AgendarIaBody {
	texto?: string;
	dataReferencia?: string; // YYYY-MM-DD
	culturas?: Array<{ id: string; nome: string }>;
	produtos?: Array<{ id: string; nome: string; unidade: string }>;
}

export interface AgendamentoExtraido {
	culturaId: string | null;
	data: string | null;
	horario: string | null;
	produto: string | null;
	dosagem: string | null;
	volumeCalda: string | null;
	observacao: string | null;
}

export async function POST(request: Request): Promise<Response> {
	try {
		if (!(await verifySupabaseUser(request.headers.get("authorization")))) {
			return jsonResponse({ error: "Usuário não autenticado" }, 401);
		}

		const body = (await request.json().catch(() => null)) as AgendarIaBody | null;
		const texto = body?.texto?.trim();
		if (!texto || texto.length < 3) {
			return jsonResponse(
				{ error: "Descreva ou fale os dados da pulverização" },
				400,
			);
		}

		const dataRef =
			body?.dataReferencia && /^\d{4}-\d{2}-\d{2}$/.test(body.dataReferencia)
				? body.dataReferencia
				: new Date().toISOString().slice(0, 10);

		const listaCulturas = (body?.culturas ?? [])
			.slice(0, 40)
			.map((c) => `${c.id} => ${c.nome}`)
			.join(", ");

		const listaProdutos = (body?.produtos ?? [])
			.slice(0, 60)
			.map((p) => `${p.nome} (${p.unidade})`)
			.join(", ");

		const prompt = [
			"Extraia os campos de um agendamento de pulverização agrícola a partir do comando em português do usuário.",
			`Data de hoje (referência para 'hoje', 'amanhã', dias da semana): ${dataRef}`,
			listaCulturas
				? `Culturas cadastradas (use exatamente o id correspondente em culturaId se houver correspondência): ${listaCulturas}`
				: "Nenhuma cultura cadastrada.",
			listaProdutos
				? `Produtos cadastrados no estoque (se o usuário citar algum parecido, use exatamente o nome cadastrado): ${listaProdutos}`
				: "",
			"Retorne APENAS um JSON válido com exatamente estas chaves:",
			'{"culturaId": string|null, "data": "YYYY-MM-DD"|null, "horario": "HH:mm"|null, "produto": string|null, "dosagem": string|null, "volumeCalda": string|null, "observacao": string|null}',
			"Regras: horario sempre em 24h HH:mm (ex: 06:00). Se um campo não for citado, retorne null.",
			"",
			`Comando do usuário: "${texto}"`,
		]
			.filter(Boolean)
			.join("\n");

		const result = await callGemini({
			prompt,
			jsonMode: true,
			temperature: 0.1,
			maxOutputTokens: 300,
			timeoutMs: 12_000,
		});

		if (!result.ok) {
			return jsonResponse({ error: result.error }, result.status);
		}

		const parsed = parseGeminiJson<Partial<AgendamentoExtraido>>(result.text);
		if (!parsed) {
			return jsonResponse(
				{ error: "Não foi possível interpretar o comando. Tente ser mais específico." },
				422,
			);
		}

		const dataValida =
			parsed.data && /^\d{4}-\d{2}-\d{2}$/.test(parsed.data) ? parsed.data : null;
		const horarioValido =
			parsed.horario && /^\d{2}:\d{2}$/.test(parsed.horario)
				? parsed.horario
				: null;

		const payload: AgendamentoExtraido = {
			culturaId: typeof parsed.culturaId === "string" ? parsed.culturaId : null,
			data: dataValida,
			horario: horarioValido,
			produto: typeof parsed.produto === "string" ? parsed.produto.trim() : null,
			dosagem: typeof parsed.dosagem === "string" ? parsed.dosagem.trim() : null,
			volumeCalda:
				typeof parsed.volumeCalda === "string" ? parsed.volumeCalda.trim() : null,
			observacao:
				typeof parsed.observacao === "string" ? parsed.observacao.trim() : null,
		};

		return jsonResponse(payload, 200);
	} catch (err: unknown) {
		console.error("[api/ia/agendar] Unexpected error:", err);
		return jsonResponse({ error: "Erro interno ao interpretar comando" }, 500);
	}
}
