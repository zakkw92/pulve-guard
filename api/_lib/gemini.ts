export function timeoutSignal(ms: number): AbortSignal | undefined {
	return typeof AbortSignal !== "undefined" &&
		typeof AbortSignal.timeout === "function"
		? AbortSignal.timeout(ms)
		: undefined;
}

export function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}

export async function verifySupabaseUser(
	authHeader: string | null,
): Promise<boolean> {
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

export interface GeminiCallOptions {
	prompt: string;
	inlineData?: { mimeType: string; data: string };
	jsonMode?: boolean;
	maxOutputTokens?: number;
	temperature?: number;
	timeoutMs?: number;
}

export type GeminiCallResult =
	| { ok: true; text: string; model: string }
	| { ok: false; status: number; error: string };

export async function callGemini(
	options: GeminiCallOptions,
): Promise<GeminiCallResult> {
	const apiKey = process.env.GEMINI_API_KEY?.trim();
	if (!apiKey) {
		return {
			ok: false,
			status: 503,
			error:
				"IA indisponível: configure GEMINI_API_KEY nas variáveis de ambiente da Vercel.",
		};
	}

	const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
	const parts: Array<Record<string, unknown>> = [{ text: options.prompt }];
	if (options.inlineData) {
		parts.push({ inlineData: options.inlineData });
	}

	const generationConfig: Record<string, unknown> = {
		temperature: options.temperature ?? 0.2,
		maxOutputTokens: options.maxOutputTokens ?? 400,
	};
	if (options.jsonMode) {
		generationConfig.responseMimeType = "application/json";
	}

	const response = await fetch(
		`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			signal: timeoutSignal(options.timeoutMs ?? 15_000),
			body: JSON.stringify({
				contents: [{ parts }],
				generationConfig,
			}),
		},
	);

	const data = (await response.json().catch(() => null)) as {
		candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
		error?: { message?: string };
	} | null;

	if (!response.ok) {
		console.error("[gemini] API error:", data?.error?.message);
		return {
			ok: false,
			status: 502,
			error: data?.error?.message || "Erro ao consultar Gemini API",
		};
	}

	const text = data?.candidates?.[0]?.content?.parts
		?.map((p) => p.text ?? "")
		.join("")
		.trim();

	if (!text) {
		return { ok: false, status: 502, error: "Resposta vazia da IA" };
	}

	return { ok: true, text, model };
}

export function parseGeminiJson<T>(raw: string): T | null {
	const cleaned = raw
		.replace(/^```(?:json)?\s*/i, "")
		.replace(/\s*```$/i, "")
		.trim();
	try {
		return JSON.parse(cleaned) as T;
	} catch {
		return null;
	}
}
