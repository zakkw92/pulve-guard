import {
	callGemini,
	jsonResponse,
	parseGeminiJson,
	verifySupabaseUser,
} from "../_lib/gemini";

const CATEGORIAS = ["Herbicida", "Fungicida", "Inseticida", "Acaricida"] as const;
const UNIDADES = ["L", "mL", "kg", "g"] as const;

type Categoria = (typeof CATEGORIAS)[number];
type Unidade = (typeof UNIDADES)[number];

interface LerProdutoBody {
	imageBase64?: string;
	mimeType?: string;
}

export interface ProdutoExtraido {
	nome: string;
	categoria: Categoria;
	quantidade_atual: number;
	unidade: Unidade;
	estoque_minimo: number;
	observacao?: string;
}

export async function POST(request: Request): Promise<Response> {
	try {
		if (!(await verifySupabaseUser(request.headers.get("authorization")))) {
			return jsonResponse({ error: "Usuário não autenticado" }, 401);
		}

		const body = (await request.json().catch(() => null)) as LerProdutoBody | null;
		const rawBase64 = body?.imageBase64?.replace(/^data:[^;]+;base64,/, "").trim();
		const mimeType = body?.mimeType?.trim() || "image/jpeg";

		if (!rawBase64 || !mimeType.startsWith("image/")) {
			return jsonResponse(
				{ error: "Envie uma imagem válida do rótulo ou nota fiscal" },
				400,
			);
		}

		// Guard against oversized payloads (~3.5 MB base64 ≈ 2.6 MB image)
		if (rawBase64.length > 4_800_000) {
			return jsonResponse(
				{ error: "Imagem muito grande. Tente uma foto menor." },
				413,
			);
		}

		const prompt = [
			"Analise esta foto de rótulo de defensivo agrícola, embalagem ou nota fiscal.",
			"Extraia os dados do insumo agrícola principal visível na imagem.",
			"Retorne APENAS um JSON válido com estas chaves:",
			'{"nome": string, "categoria": "Herbicida"|"Fungicida"|"Inseticida"|"Acaricida", "quantidade_atual": number, "unidade": "L"|"mL"|"kg"|"g", "estoque_minimo": number, "observacao": string}',
			"Regras:",
			"- Se não tiver certeza da categoria, infira pelo princípio ativo ou use 'Herbicida'.",
			"- Se a embalagem mostrar volume/peso (ex: 5L, 20 L, 1 kg, 500 mL), coloque esse número em quantidade_atual e a unidade correspondente em unidade.",
			"- Se houver múltiplos itens na nota fiscal, extraia o primeiro defensivo agrícola e mencione os outros brevemente em observacao.",
			"- Sugira estoque_minimo como ~20% de quantidade_atual (mínimo 1).",
		].join("\n");

		const result = await callGemini({
			prompt,
			inlineData: { mimeType, data: rawBase64 },
			jsonMode: true,
			temperature: 0.1,
			maxOutputTokens: 320,
			timeoutMs: 18_000,
		});

		if (!result.ok) {
			return jsonResponse({ error: result.error }, result.status);
		}

		const parsed = parseGeminiJson<Partial<ProdutoExtraido>>(result.text);
		if (!parsed || !parsed.nome) {
			return jsonResponse(
				{ error: "Não foi possível identificar o defensivo na foto. Tente com mais luz/foco." },
				422,
			);
		}

		const categoria: Categoria = CATEGORIAS.includes(parsed.categoria as Categoria)
			? (parsed.categoria as Categoria)
			: "Herbicida";
		const unidade: Unidade = UNIDADES.includes(parsed.unidade as Unidade)
			? (parsed.unidade as Unidade)
			: "L";
		const quantidade =
			typeof parsed.quantidade_atual === "number" &&
			Number.isFinite(parsed.quantidade_atual) &&
			parsed.quantidade_atual >= 0
				? parsed.quantidade_atual
				: 0;
		const minimo =
			typeof parsed.estoque_minimo === "number" &&
			Number.isFinite(parsed.estoque_minimo) &&
			parsed.estoque_minimo >= 0
				? parsed.estoque_minimo
				: Math.max(1, Math.round(quantidade * 0.2));

		const payload: ProdutoExtraido = {
			nome: String(parsed.nome).trim().slice(0, 120),
			categoria,
			quantidade_atual: quantidade,
			unidade,
			estoque_minimo: minimo,
			observacao:
				typeof parsed.observacao === "string"
					? parsed.observacao.trim()
					: undefined,
		};

		return jsonResponse(payload, 200);
	} catch (err: unknown) {
		console.error("[api/ia/ler-produto] Unexpected error:", err);
		return jsonResponse({ error: "Erro interno ao analisar imagem" }, 500);
	}
}
