import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "../../api/clima/previsao";

describe("GET /api/clima/previsao", () => {
	const originalEnv = { ...process.env };
	const originalFetch = global.fetch;

	beforeEach(() => {
		process.env.SUPABASE_URL = "https://example.supabase.co";
		process.env.SUPABASE_ANON_KEY = "anon-key";
		process.env.OPENWEATHER_API_KEY = "owm-secret";
		delete process.env.VITE_FORECAST_API_KEY;
	});

	afterEach(() => {
		process.env = { ...originalEnv };
		global.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	it("retorna 401 sem token de autorização", async () => {
		const res = await GET(
			new Request("https://app.test/api/clima/previsao?q=Passo+Fundo,BR"),
		);
		expect(res.status).toBe(401);
	});

	it("retorna 400 quando faltam coordenadas ou cidade válida", async () => {
		global.fetch = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 200 }));
		const res = await GET(
			new Request("https://app.test/api/clima/previsao?lat=999&lon=0", {
				headers: { Authorization: "Bearer valid-jwt" },
			}),
		);
		expect(res.status).toBe(400);
	});

	it("retorna climaAtual e previsao diária filtrada (1 a cada 8 slots)", async () => {
		const fakeForecast = Array.from({ length: 16 }, (_, i) => ({
			dt: 1700000000 + i * 10800,
			dt_txt: `2026-12-22 ${String((i % 8) * 3).padStart(2, "0")}:00:00`,
		}));

		global.fetch = vi
			.fn()
			.mockResolvedValueOnce(new Response("{}", { status: 200 })) // Supabase auth
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({ name: "Passo Fundo", main: { temp: 24, humidity: 65 } }),
					{ status: 200 },
				),
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ list: fakeForecast }), { status: 200 }),
			);

		const res = await GET(
			new Request("https://app.test/api/clima/previsao?q=Passo+Fundo,BR", {
				headers: { Authorization: "Bearer valid-jwt" },
			}),
		);

		expect(res.status).toBe(200);
		expect(res.headers.get("Cache-Control")).toContain("max-age=300");
		const json = await res.json();
		expect(json.climaAtual.name).toBe("Passo Fundo");
		expect(json.previsao).toHaveLength(2);
	});
});
