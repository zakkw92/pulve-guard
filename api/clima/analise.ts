import {
	callGemini,
	jsonResponse,
	verifySupabaseUser,
} from "../_lib/gemini";

interface AnaliseClimaBody {
	cidade?: string;
	tempC?: number;
	umidade?: number;
	ventoKmh?: number;
	descricao?: string;
	produto?: string;
	statusJanela?: string;
	motivos?: string[];
	previsao?: Array<{
		dia: string;
		tempC: number;
		umidade: number;
		ventoKmh: number;
		descricao: string;
		probChuva?: number;
	}>;
}

export async function POST(request: Request): Promise<Response> {
	try {
		if (!(await verifySupabaseUser(request.headers.get("authorization")))) {
			return jsonResponse({ error: "Usuário não autenticado" }, 401);
		}

		const body = (await request.json().catch(() => null)) as AnaliseClimaBody | null;
		if (
			!body ||
			typeof body.tempC !== "number" ||
			typeof body.umidade !== "number" ||
			typeof body.ventoKmh !== "number"
		) {
			return jsonResponse(
				{ error: "Dados climáticos obrigatórios: tempC, umidade e ventoKmh" },
				400,
			);
		}

		const previsaoResumo = Array.isArray(body.previsao)
			? body.previsao
					.slice(0, 4)
					.map(
						(p) =>
							`${p.dia}: ${Math.round(p.tempC)}°C, umidade ${Math.round(p.umidade)}%, vento ${Math.round(p.ventoKmh)} km/h, ${p.descricao}${p.probChuva !== undefined ? `, chuva ${Math.round(p.probChuva * 100)}%` : ""}`,
					)
					.join("; ")
			: "Não informada";

		const prompt = [
			"Você é um engenheiro agrônomo especialista em tecnologia de aplicação de defensivos agrícolas no Brasil.",
			"Responda em português brasileiro, de forma direta e prática, em no máximo 3 frases curtas (sem markdown).",
			"Analise se vale pulverizar agora, qual cuidado técnico adotar (tamanho de gota/bico, deriva, evaporação, adjuvante ou aguardar janela) e, se houver previsão melhor nos próximos dias, indique qual.",
			"",
			`Local: ${body.cidade || "Lavoura"}`,
			`Condição atual: ${Math.round(body.tempC)}°C, umidade ${Math.round(body.umidade)}%, vento ${Math.round(body.ventoKmh)} km/h, céu: ${body.descricao || "N/A"}`,
			body.produto ? `Defensivo/Produto informado: ${body.produto}` : "",
			body.statusJanela ? `Classificação preliminar: ${body.statusJanela}` : "",
			body.motivos?.length ? `Alertas detectados: ${body.motivos.join("; ")}` : "",
			`Previsão próximos dias: ${previsaoResumo}`,
		]
			.filter(Boolean)
			.join("\n");

		const result = await callGemini({
			prompt,
			temperature: 0.3,
			maxOutputTokens: 260,
			timeoutMs: 12_000,
		});

		if (!result.ok) {
			return jsonResponse({ error: result.error }, result.status);
		}

		return jsonResponse({ recomendacao: result.text, modelo: result.model }, 200);
	} catch (err: unknown) {
		console.error("[api/clima/analise] Unexpected error:", err);
		const isTimeout = (err as Error)?.name === "TimeoutError";
		return jsonResponse(
			{
				error: isTimeout
					? "Tempo esgotado ao consultar IA"
					: "Erro interno na análise climática",
			},
			isTimeout ? 504 : 500,
		);
	}
}
