import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "../../api/ia/ler-ficha";

describe("POST /api/ia/ler-ficha", () => {
	const originalEnv = { ...process.env };
	const originalFetch = global.fetch;

	beforeEach(() => {
		process.env.SUPABASE_URL = "https://example.supabase.co";
		process.env.SUPABASE_ANON_KEY = "anon-key";
		process.env.GEMINI_API_KEY = "gemini-secret";
	});

	afterEach(() => {
		process.env = { ...originalEnv };
		global.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	it("retorna 401 sem token de autorização", async () => {
		const res = await POST(
			new Request("https://app.test/api/ia/ler-ficha", {
				method: "POST",
				body: JSON.stringify({ mimeType: "application/pdf", base64: "JVBERi0x" }),
			}),
		);
		expect(res.status).toBe(401);
	});

	it("retorna 400 para formato não suportado", async () => {
		global.fetch = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 200 }));
		const res = await POST(
			new Request("https://app.test/api/ia/ler-ficha", {
				method: "POST",
				headers: { Authorization: "Bearer valid-jwt" },
				body: JSON.stringify({ mimeType: "text/plain", base64: "abc" }),
			}),
		);
		expect(res.status).toBe(400);
	});

	it("extrai e normaliza múltiplas glebas, unidades e cobertura (%)", async () => {
		const geminiPayload = {
			candidates: [
				{
					content: {
						parts: [
							{
								text: JSON.stringify({
									glebas: [
										{
											nome: "SIT PASSO FINO - Gleba 01",
											cultura: "SOJA NORMAL",
											areaHa: "79,40",
											observacao: "Monitorar e solicitar visita.",
											produtos: [
												{
													nome: "ADSIS",
													dosagemHa: "0,150",
													unidade: "LT/ha",
													coberturaPct: 50,
												},
												{
													nome: "FEROCE",
													dosagemHa: 0.6,
													unidade: "KG/ha",
													coberturaPct: 100,
												},
											],
										},
									],
								}),
							},
						],
					},
				},
			],
		};

		global.fetch = vi
			.fn()
			.mockResolvedValueOnce(new Response("{}", { status: 200 }))
			.mockResolvedValueOnce(
				new Response(JSON.stringify(geminiPayload), { status: 200 }),
			);

		const res = await POST(
			new Request("https://app.test/api/ia/ler-ficha", {
				method: "POST",
				headers: { Authorization: "Bearer valid-jwt" },
				body: JSON.stringify({ mimeType: "application/pdf", base64: "JVBERi0x" }),
			}),
		);

		expect(res.status).toBe(200);
		const json = await res.json();
		expect(json.glebas).toHaveLength(1);
		expect(json.glebas[0].areaHa).toBe(79.4);
		expect(json.glebas[0].produtos).toEqual([
			{ nome: "ADSIS", dosagemHa: 0.15, unidade: "L", coberturaPct: 50 },
			{ nome: "FEROCE", dosagemHa: 0.6, unidade: "kg", coberturaPct: 100 },
		]);
	});
});
