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

function timeoutSignal(ms: number): AbortSignal | undefined {
	return typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
		? AbortSignal.timeout(ms)
		: undefined;
}

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}

async function verifySupabaseUser(authHeader: string | null): Promise<boolean> {
	if (!authHeader?.startsWith("Bearer ")) return false;
	const supabaseUrl = (
		process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
	)?.replace(/\/$/, "");
	const supabaseAnonKey =
		process.env.SUPABASE_ANON_KEY ||
		process.env.VITE_SUPABASE_ANON_KEY ||
		process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

	if (!supabaseUrl || !supabaseAnonKey) return false;

	const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
		headers: {
			Authorization: authHeader,
			apikey: supabaseAnonKey,
		},
		signal: timeoutSignal(5_000),
	});

	return res.ok;
}

export async function POST(request: Request): Promise<Response> {
	try {
		const isValidUser = await verifySupabaseUser(
			request.headers.get("authorization"),
		);
		if (!isValidUser) {
			return jsonResponse({ error: "Usuário não autenticado" }, 401);
		}

		const apiKey = process.env.GEMINI_API_KEY?.trim();
		if (!apiKey) {
			return jsonResponse(
				{
					error:
						"Análise com IA indisponível: configure GEMINI_API_KEY nas variáveis de ambiente da Vercel.",
				},
				503,
			);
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

		const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
		const response = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal: timeoutSignal(12_000),
				body: JSON.stringify({
					contents: [{ parts: [{ text: prompt }] }],
					generationConfig: {
						temperature: 0.3,
						maxOutputTokens: 260,
					},
				}),
			},
		);

		const data = (await response.json().catch(() => null)) as {
			candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
			error?: { message?: string };
		} | null;

		if (!response.ok) {
			console.error("[api/clima/analise] Gemini API error:", data?.error?.message);
			return jsonResponse(
				{ error: data?.error?.message || "Erro ao consultar Gemini API" },
				502,
			);
		}

		const texto = data?.candidates?.[0]?.content?.parts
			?.map((p) => p.text ?? "")
			.join("")
			.trim();

		if (!texto) {
			return jsonResponse({ error: "Resposta vazia da IA" }, 502);
		}

		return jsonResponse({ recomendacao: texto, modelo: model }, 200);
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
