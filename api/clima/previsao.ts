import {
	jsonResponse,
	timeoutSignal,
	verifySupabaseUser,
} from "../_lib/gemini.js";

function parseCoord(raw: string | null, min: number, max: number): number | null {
	if (raw === null || raw.trim() === "") return null;
	const n = Number(raw);
	if (!Number.isFinite(n) || n < min || n > max) return null;
	return n;
}

export async function GET(request: Request): Promise<Response> {
	const isAuthed = await verifySupabaseUser(
		request.headers.get("authorization"),
	);
	if (!isAuthed) {
		return jsonResponse({ error: "Não autenticado" }, 401);
	}

	const apiKey = (
		process.env.OPENWEATHER_API_KEY || process.env.VITE_FORECAST_API_KEY
	)?.trim();
	if (!apiKey) {
		return jsonResponse(
			{
				error:
					"Serviço de clima indisponível: configure OPENWEATHER_API_KEY na Vercel.",
			},
			503,
		);
	}

	const url = new URL(request.url);
	const lat = parseCoord(url.searchParams.get("lat"), -90, 90);
	const lon = parseCoord(url.searchParams.get("lon"), -180, 180);
	const q = url.searchParams.get("q")?.trim();

	let owmQuery: string;
	if (lat !== null && lon !== null) {
		owmQuery = `lat=${lat}&lon=${lon}`;
	} else if (q && q.length >= 2 && q.length <= 100) {
		owmQuery = `q=${encodeURIComponent(q)}`;
	} else {
		return jsonResponse(
			{ error: "Informe lat/lon válidos ou o parâmetro q (cidade)." },
			400,
		);
	}

	const common = `${owmQuery}&appid=${encodeURIComponent(apiKey)}&units=metric&lang=pt_br`;

	try {
		const [resAtual, resPrevisao] = await Promise.all([
			fetch(`https://api.openweathermap.org/data/2.5/weather?${common}`, {
				signal: timeoutSignal(8_000),
			}),
			fetch(`https://api.openweathermap.org/data/2.5/forecast?${common}`, {
				signal: timeoutSignal(8_000),
			}),
		]);

		const climaAtual = (await resAtual.json().catch(() => null)) as {
			message?: string;
		} | null;

		if (!resAtual.ok || !climaAtual) {
			const status = resAtual.status === 404 ? 404 : 502;
			return jsonResponse(
				{ error: climaAtual?.message || "Localização não encontrada" },
				status,
			);
		}

		let previsao: unknown[] = [];
		if (resPrevisao.ok) {
			const dataPrevisao = (await resPrevisao.json().catch(() => null)) as {
				list?: unknown[];
			} | null;
			if (Array.isArray(dataPrevisao?.list)) {
				previsao = dataPrevisao.list.filter((_, idx) => idx % 8 === 0);
			}
		}

		return new Response(JSON.stringify({ climaAtual, previsao }), {
			status: 200,
			headers: {
				"Content-Type": "application/json; charset=utf-8",
				"Cache-Control": "private, max-age=300",
			},
		});
	} catch (error) {
		console.error("[clima/previsao] erro OpenWeatherMap:", error);
		return jsonResponse({ error: "Erro ao consultar serviço de clima" }, 502);
	}
}
