import {
	callGemini,
	jsonResponse,
	parseGeminiJson,
	verifySupabaseUser,
} from "../_lib/gemini.js";

interface LerFichaRequest {
	mimeType?: string;
	base64?: string;
}

interface ProdutoExtraidoRaw {
	nome?: string;
	dosagemHa?: number | string;
	unidade?: string;
	coberturaPct?: number | string;
}

interface GlebaExtraidaRaw {
	nome?: string;
	cultura?: string;
	areaHa?: number | string;
	observacao?: string;
	produtos?: ProdutoExtraidoRaw[];
}

interface FichaExtraidaRaw {
	glebas?: GlebaExtraidaRaw[];
}

export interface ProdutoFichaExtraido {
	nome: string;
	dosagemHa: number;
	unidade: "L" | "kg" | "mL" | "g";
	coberturaPct: number;
}

export interface GlebaFichaExtraida {
	nome: string;
	cultura: string;
	areaHa: number;
	observacao: string;
	produtos: ProdutoFichaExtraido[];
}

const ALLOWED_MIMES = new Set([
	"application/pdf",
	"image/jpeg",
	"image/jpg",
	"image/png",
	"image/webp",
]);

function normalizeUnidade(raw?: string): "L" | "kg" | "mL" | "g" {
	const u = (raw ?? "").trim().toLowerCase();
	if (u.startsWith("kg") || u.includes("quilo")) return "kg";
	if (u === "ml" || u.startsWith("ml/")) return "mL";
	if (u === "g" || u.startsWith("g/") || u === "gr") return "g";
	return "L";
}

function toNumber(raw: number | string | undefined, fallback: number): number {
	if (typeof raw === "number") return Number.isFinite(raw) ? raw : fallback;
	if (typeof raw === "string") {
		const cleaned = raw.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
		const n = Number(cleaned);
		if (Number.isFinite(n)) return n;
	}
	return fallback;
}

function toDoseNumber(raw: number | string | undefined): number {
	if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
	if (typeof raw === "string") {
		const cleaned = raw.replace(",", ".").replace(/[^\d.]/g, "");
		const n = Number(cleaned);
		return Number.isFinite(n) ? n : 0;
	}
	return 0;
}

export async function POST(request: Request): Promise<Response> {
	const isAuthed = await verifySupabaseUser(
		request.headers.get("authorization"),
	);
	if (!isAuthed) {
		return jsonResponse({ error: "Não autenticado" }, 401);
	}

	let body: LerFichaRequest;
	try {
		body = (await request.json()) as LerFichaRequest;
	} catch {
		return jsonResponse({ error: "JSON inválido" }, 400);
	}

	const mimeType = body.mimeType?.trim().toLowerCase() ?? "";
	const rawBase64 = body.base64?.replace(/^data:[^;]+;base64,/, "").trim() ?? "";

	if (!ALLOWED_MIMES.has(mimeType)) {
		return jsonResponse(
			{ error: "Formato não suportado. Envie PDF, JPG, PNG ou WebP." },
			400,
		);
	}
	if (!rawBase64 || rawBase64.length > 5_500_000) {
		return jsonResponse(
			{ error: "Arquivo vazio ou muito grande (máximo ~4 MB)." },
			400,
		);
	}

	const prompt = [
		"Você é um assistente agronômico que extrai dados de Fichas de Campo / Receituários Agronômicos de pulverização (PDF ou imagem).",
		"Extraia APENAS as recomendações de pulverização (defensivos/adjuvantes/foliares) por imóvel/gleba/talhão.",
		"NÃO inclua sementes nem fertilizantes de plantio/cobertura sólida.",
		"IGNORE páginas finais de resumo consolidado ('Recomendações por cultura', 'Recomendações por imóvel' ou totais gerais repetidos).",
		"Responda APENAS JSON válido no formato exato:",
		'{"glebas":[{"nome":"string (imóvel + gleba, ex: SIT PASSO FINO - Gleba 01)","cultura":"string","areaHa":number,"observacao":"string","produtos":[{"nome":"string","dosagemHa":number,"unidade":"L|kg|mL|g","coberturaPct":number}]}]}',
		"Regras:",
		"- dosagemHa e areaHa devem usar ponto decimal (ex: 79.4, 0.15, 0.6).",
		"- Se a unidade for LT ou LT/ha use 'L'; se for KG ou KG/ha use 'kg'; se for ML use 'mL'; se for G use 'g'.",
		"- coberturaPct é a porcentagem de cobertura (ex: 50 para 'Cobertura: 50%', padrão 100 se não informada).",
		"- Se não houver nenhuma recomendação de pulverização legível, retorne {\"glebas\":[]}.",
	].join("\n");

	const result = await callGemini({
		prompt,
		inlineData: {
			mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
			data: rawBase64,
		},
		jsonMode: true,
		maxOutputTokens: 1600,
		temperature: 0.1,
		timeoutMs: 25_000,
	});

	if (!result.ok) {
		return jsonResponse({ error: result.error }, result.status);
	}

	const parsed = parseGeminiJson<FichaExtraidaRaw>(result.text);
	const rawGlebas = Array.isArray(parsed?.glebas) ? parsed.glebas : [];

	const glebas: GlebaFichaExtraida[] = rawGlebas
		.map((g, idx) => {
			const produtos: ProdutoFichaExtraido[] = (
				Array.isArray(g.produtos) ? g.produtos : []
			)
				.map((p) => {
					const nome = (p.nome ?? "").trim();
					const dosagemHa = toDoseNumber(p.dosagemHa);
					const coberturaRaw = toNumber(p.coberturaPct, 100);
					const coberturaPct = Math.min(100, Math.max(1, Math.round(coberturaRaw)));
					return {
						nome,
						dosagemHa,
						unidade: normalizeUnidade(p.unidade),
						coberturaPct,
					};
				})
				.filter((p) => p.nome.length >= 2 && p.dosagemHa >= 0);

			return {
				nome: (g.nome ?? "").trim() || `Gleba ${idx + 1}`,
				cultura: (g.cultura ?? "").trim(),
				areaHa: Math.max(0, toDoseNumber(g.areaHa)),
				observacao: (g.observacao ?? "").trim(),
				produtos,
			};
		})
		.filter((g) => g.produtos.length > 0);

	if (glebas.length === 0) {
		return jsonResponse(
			{ error: "Nenhuma recomendação de pulverização encontrada no arquivo." },
			422,
		);
	}

	return jsonResponse({ glebas, modelo: result.model });
}
