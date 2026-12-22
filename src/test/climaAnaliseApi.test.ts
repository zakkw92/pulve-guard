import { describe, it, expect, vi, afterEach } from "vitest";
import { POST } from "../../api/clima/analise";

describe("POST /api/clima/analise (Vercel Function)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		delete process.env.GEMINI_API_KEY;
		delete process.env.VITE_SUPABASE_URL;
		delete process.env.VITE_SUPABASE_ANON_KEY;
	});

	it("retorna 401 quando falta token Bearer", async () => {
		const req = new Request("https://pulve-guard.vercel.app/api/clima/analise", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ tempC: 25, umidade: 60, ventoKmh: 8 }),
		});

		const res = await POST(req);
		expect(res.status).toBe(401);
	});

	it("retorna 503 quando GEMINI_API_KEY não está configurada", async () => {
		process.env.VITE_SUPABASE_URL = "https://example.supabase.co";
		process.env.VITE_SUPABASE_ANON_KEY = "anon-key";
		vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
			new Response(JSON.stringify({ id: "u1" }), { status: 200 }),
		);

		const req = new Request("https://pulve-guard.vercel.app/api/clima/analise", {
			method: "POST",
			headers: {
				Authorization: "Bearer valid-jwt",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ tempC: 25, umidade: 60, ventoKmh: 8 }),
		});

		const res = await POST(req);
		expect(res.status).toBe(503);
	});

	it("retorna 200 com recomendação quando autenticado e Gemini responde", async () => {
		process.env.VITE_SUPABASE_URL = "https://example.supabase.co";
		process.env.VITE_SUPABASE_ANON_KEY = "anon-key";
		process.env.GEMINI_API_KEY = "test-key";

		vi.spyOn(globalThis, "fetch")
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ id: "u1" }), { status: 200 }),
			)
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						candidates: [
							{ content: { parts: [{ text: "Condição ideal para aplicação." }] } },
						],
					}),
					{ status: 200 },
				),
			);

		const req = new Request("https://pulve-guard.vercel.app/api/clima/analise", {
			method: "POST",
			headers: {
				Authorization: "Bearer valid-jwt",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				cidade: "Passo Fundo",
				tempC: 24,
				umidade: 65,
				ventoKmh: 7,
			}),
		});

		const res = await POST(req);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.recomendacao).toBe("Condição ideal para aplicação.");
	});
});
